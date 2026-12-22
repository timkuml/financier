// Own data sync via the PHP endpoint on the webhosting (fork-only).
//
// Every PouchDB document (all budgets: transactions, categories, accounts,
// months, budget records, ...) is synced on its own. The server keeps the
// latest revision of every document plus a sequence number, so a device only
// fetches what changed since its last sync. Per document the newer revision
// wins (same rule as CouchDB), deletions travel as tombstones. Documents are
// written with their revision history (new_edits: false, like PouchDB's own
// replication), so revisions stay linked and no conflicts pile up.
//
// Flow: pull first, then push. Runs when the app starts, when a budget is
// opened, a few seconds after every local change, every minute, when the
// device comes back online and when the tab becomes visible again. Offline,
// changes simply wait in the local database and go out with the next sync.
//
// Device settings (server, sync password, sync position, encryption key)
// live in localStorage, never in the budget or the backup.

import { isLockId, lockBudgetId } from "./lock/lockId.js";
import syncCrypto from "./syncCrypto.js";

const STORAGE_KEY = "forkSync";
const PUSH_BATCH = 200;
const PULL_LIMIT = 500;
const PUSH_DELAY = 3000;
const INTERVAL = 60000;
const REVS_KEEP = 20;
const TIMEOUT = 30000;
const MIN_SPINNER = 700;

class SyncError extends Error {
  constructor(code, message, meta) {
    super(message || code);
    this.code = code;
    this.meta = meta;
  }
}

angular
  .module("financier")
  .factory("forkSync", ($rootScope, $timeout, $translate, db) => {
    const status = {
      configured: false,
      state: "idle", // idle | syncing | synced | offline | error | needsKey
      progress: 0,
      pending: 0,
      lastSync: null,
      message: "",
      serverEncrypted: false,
      hasKey: false,
      downgraded: false, // server suddenly says "not encrypted"
    };

    let settings = load();
    let cryptoKey = null;
    // plain copies for the sync logic (status is updated asynchronously)
    let serverEncrypted = false;
    let lastState = "idle";
    let running = null;
    let again = false;
    let pushTimer = null;
    let liveChanges = null;
    let livePouch = null;
    // id -> revision the server is known to have (filled by pull and push)
    const knownRevs = new Map();
    // id -> latest Budget record object handed out by db.budgets.get
    const budgetRecords = new Map();

    refreshStatus();

    function load() {
      try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
      } catch {
        return {};
      }
    }

    function persist() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      } catch {
        // private mode: settings only live for this session
      }
    }

    const configured = () => !!(settings.url && settings.password);

    function refreshStatus() {
      status.configured = !!(settings.url && settings.password);
      status.lastSync = settings.lastSync ? new Date(settings.lastSync) : null;
      status.hasKey = !!settings.key;
    }

    function apply(fn) {
      $rootScope.$evalAsync(fn);
    }

    function setState(state, message) {
      lastState = state;
      apply(() => {
        status.state = state;
        status.message = message || "";
      });
    }

    function t(key, values) {
      return $translate.instant(key, values);
    }

    // ------------------------------------------------------------ server

    async function request(action, payload = {}, conn = settings) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), TIMEOUT);
      let res;
      try {
        res = await fetch(conn.url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Financier-Sync": conn.password,
          },
          body: JSON.stringify({ action, ...payload }),
          cache: "no-store",
          credentials: "omit",
          signal: controller.signal,
        });
      } catch {
        throw new SyncError("offline");
      } finally {
        clearTimeout(timer);
      }

      let body = null;
      try {
        body = await res.json();
      } catch {
        // not JSON (e.g. 404 page or PHP not running)
      }

      if (res.ok && body && body.ok) {
        return body;
      }

      const code = (body && body.error) || `http_${res.status}`;
      const messages = {
        unauthorized: "FORK_SYNC_ERR_PASSWORD",
        locked: "FORK_SYNC_ERR_LOCKED",
        not_configured: "FORK_SYNC_ERR_NOT_CONFIGURED",
        https_required: "FORK_SYNC_ERR_HTTPS",
      };
      const message = messages[code]
        ? t(messages[code])
        : (body && body.message) ||
          t("FORK_SYNC_ERR_SERVER", { status: res.status });
      throw new SyncError(code, message, body && body.meta);
    }

    // ------------------------------------------------------------ meta

    // Checks epoch and encryption of the server. Returns false if this
    // device must not sync (encryption key missing or wrong).
    async function checkMeta(meta) {
      // The server alone never decides that encryption is over: whoever has
      // access to it could otherwise make the devices upload plain text. The
      // user decides (resumeEncryption, acceptPlain).
      const downgraded = !meta.encrypted && !!(settings.key || settings.e2e);
      apply(() => {
        status.downgraded = downgraded;
      });
      if (downgraded) {
        serverEncrypted = true; // sends nothing in plain text meanwhile
        throw new SyncError("downgrade", t("FORK_SYNC_ERR_DOWNGRADE"));
      }
      if (meta.encrypted && !settings.e2e) {
        settings.e2e = true;
        persist();
      }

      if (meta.epoch !== settings.epoch) {
        // New server or server data was reset: start from zero. Pulling
        // everything and pushing everything is safe, the newer revision of
        // every document wins.
        settings.epoch = meta.epoch;
        settings.pullSeq = 0;
        settings.pushSeq = 0;
        knownRevs.clear();
        persist();
      }

      serverEncrypted = meta.encrypted;
      apply(() => {
        status.serverEncrypted = meta.encrypted;
        status.lastSnapshot = meta.last_snapshot
          ? new Date(meta.last_snapshot * 1000)
          : null;
        status.keep = meta.keep;
      });

      if (!meta.encrypted) {
        cryptoKey = null;
        return true;
      }

      if (!syncCrypto.available()) {
        throw new SyncError("crypto", t("FORK_SYNC_ERR_CRYPTO"));
      }

      if (settings.key && settings.key.salt === meta.salt) {
        if (!cryptoKey) {
          cryptoKey = await syncCrypto.importKey(settings.key.raw);
        }
        if (await syncCrypto.checkVerifier(cryptoKey, meta.verifier)) {
          return true;
        }
      }

      cryptoKey = null;
      if (settings.key) {
        delete settings.key;
        persist();
      }
      apply(refreshStatus);
      return false;
    }

    // ------------------------------------------------------------ pull

    async function decode(row) {
      const text = serverEncrypted
        ? await syncCrypto.decrypt(cryptoKey, row.data, row.id)
        : row.data;
      return JSON.parse(text);
    }

    // Writes server documents into the local database and tells the open
    // views about them (same event upstream used for CouchDB sync).
    async function applyRemote(rows) {
      if (!rows.length) {
        return;
      }
      const pouch = db._pouch;
      const docs = [];
      for (const row of rows) {
        if (!row.data) {
          continue;
        }
        let doc;
        try {
          doc = await decode(row);
        } catch {
          throw new SyncError("decrypt", t("FORK_SYNC_ERR_DECRYPT"));
        }
        if (doc && doc._id === row.id) {
          docs.push(doc);
        }
      }
      if (!docs.length) {
        return;
      }

      await pouch.bulkDocs(docs, { new_edits: false });

      const changes = [];
      for (const doc of docs) {
        knownRevs.set(doc._id, doc._rev);

        let current = null;
        try {
          current = await pouch.get(doc._id, { conflicts: true });
        } catch (e) {
          if (!e || e.status !== 404) {
            throw e;
          }
        }

        if (current && current._conflicts && current._conflicts.length) {
          // Both devices changed it offline: the winner stays, the other
          // branch is removed so it can't come back later.
          await pouch.bulkDocs(
            current._conflicts.map((rev) => ({
              _id: doc._id,
              _rev: rev,
              _deleted: true,
            })),
          );
        }
        if (current) {
          delete current._conflicts;
        }

        changes.push({
          id: doc._id,
          deleted: !current,
          doc: current || { _id: doc._id, _deleted: true },
        });
      }

      apply(() => {
        changes.forEach((change) => {
          const record = budgetRecords.get(change.id);
          if (record && !change.deleted) {
            record.data = change.doc;
          }
          $rootScope.$broadcast("pouchdb:change", change);
        });
      });
    }

    async function pull(progress) {
      let more = true;
      while (more) {
        const res = await request("pull", {
          since: settings.pullSeq || 0,
          epoch: settings.epoch,
          limit: PULL_LIMIT,
        });
        await applyRemote(res.docs);
        settings.pullSeq = res.last_seq;
        persist();
        more = res.more;
        progress(res.docs.length);
      }
    }

    // ------------------------------------------------------------ push

    // Local changes since the last push that the server doesn't have yet.
    async function localChanges() {
      const pouch = db._pouch;
      const res = await pouch.changes({
        since: settings.pushSeq || 0,
        style: "main_only",
      });
      const list = res.results.filter(
        (c) =>
          c.id.indexOf("_design/") !== 0 &&
          knownRevs.get(c.id) !== c.changes[0].rev,
      );
      return { list, lastSeq: res.last_seq };
    }

    async function encode(doc) {
      if (doc._revisions && doc._revisions.ids.length > REVS_KEEP) {
        doc._revisions.ids = doc._revisions.ids.slice(0, REVS_KEEP);
      }
      const text = JSON.stringify(doc);
      return serverEncrypted
        ? syncCrypto.encrypt(cryptoKey, text, doc._id)
        : text;
    }

    async function push(list, lastSeq, progress) {
      const pouch = db._pouch;
      for (let i = 0; i < list.length; i += PUSH_BATCH) {
        const batch = list.slice(i, i + PUSH_BATCH);
        const fetched = await pouch.bulkGet({
          docs: batch.map((c) => ({ id: c.id, rev: c.changes[0].rev })),
          revs: true,
        });

        const docs = [];
        for (const result of fetched.results) {
          const entry = result.docs[0];
          if (!entry || !entry.ok) {
            continue; // compacted away in the meantime, a newer change follows
          }
          const doc = entry.ok;
          docs.push({
            id: doc._id,
            rev: doc._rev,
            deleted: !!doc._deleted,
            data: await encode(doc),
          });
        }

        if (docs.length) {
          const res = await request("push", {
            epoch: settings.epoch,
            encrypted: serverEncrypted,
            docs,
          });
          docs.forEach((d) => knownRevs.set(d.id, d.rev));
          // the server had a newer revision of these: take it over
          await applyRemote(res.rejected || []);
        }
        progress(batch.length);
      }
      settings.pushSeq = lastSeq;
      persist();
    }

    // ------------------------------------------------------------ run

    async function run() {
      const started = Date.now();
      setState("syncing");
      apply(() => {
        status.progress = 0;
      });

      const info = await request("info");
      if (!(await checkMeta(info.meta))) {
        setState("needsKey", t("FORK_SYNC_NEEDS_KEY"));
        return;
      }

      let total = Math.max(0, info.meta.seq - (settings.pullSeq || 0));
      let done = 0;
      const progress = (n) => {
        done += n;
        apply(() => {
          status.progress = total ? Math.min(1, done / total) : 1;
        });
      };

      await pull(progress);

      const { list, lastSeq } = await localChanges();
      total = done + list.length;
      await push(list, lastSeq, progress);

      settings.lastSync = new Date().toISOString();
      persist();

      // let the pie be visible for a moment, even for tiny syncs
      const wait = MIN_SPINNER - (Date.now() - started);
      if (wait > 0) {
        await new Promise((r) => setTimeout(r, wait));
      }

      apply(() => {
        refreshStatus();
        status.pending = 0;
        status.progress = 1;
      });
      setState("synced");
    }

    async function countPending() {
      try {
        const { list } = await localChanges();
        apply(() => {
          status.pending = list.length;
        });
      } catch {
        // ignore
      }
    }

    async function handleError(err) {
      if (err && err.code === "offline") {
        await countPending();
        setState("offline", t("FORK_SYNC_OFFLINE"));
      } else {
        console.log("fork sync error", err);
        await countPending();
        setState("error", (err && err.message) || String(err));
      }
    }

    function syncNow() {
      if (!configured()) {
        return Promise.resolve();
      }
      if (running) {
        again = true;
        return running;
      }
      ensureLiveChanges();

      running = (async () => {
        let attempts = 0;
        do {
          again = false;
          try {
            await run();
          } catch (err) {
            // server was reset by another device in the meantime: once more
            if (err && err.code === "epoch" && attempts < 2) {
              again = true;
            } else if (err && err.code === "encryption" && attempts < 2) {
              again = true;
            } else {
              await handleError(err);
            }
          }
          attempts++;
        } while (again && attempts < 4);
      })().finally(() => {
        running = null;
      });

      return running;
    }

    function schedulePush() {
      if (pushTimer) {
        $timeout.cancel(pushTimer);
      }
      pushTimer = $timeout(
        () => {
          pushTimer = null;
          syncNow();
        },
        PUSH_DELAY,
        false,
      );
    }

    // Local edits: push a few seconds later (several edits go out together).
    function ensureLiveChanges() {
      const pouch = db._pouch;
      if (!configured() || livePouch === pouch) {
        return;
      }
      if (liveChanges) {
        liveChanges.cancel();
      }
      livePouch = pouch;
      liveChanges = pouch
        .changes({ since: "now", live: true })
        .on("change", (c) => {
          if (knownRevs.get(c.id) === c.changes[0].rev) {
            return; // written by the sync itself
          }
          if (lastState === "offline" || lastState === "error") {
            countPending();
          }
          schedulePush();
        })
        .on("error", () => {
          livePouch = null;
        });
    }

    function stopLiveChanges() {
      if (liveChanges) {
        liveChanges.cancel();
      }
      liveChanges = null;
      livePouch = null;
    }

    // ------------------------------------------------------------ settings

    async function connect(url, password) {
      const conn = { url: url.trim(), password };
      const info = await request("info", {}, conn);
      if (conn.url !== settings.url) {
        // other server: begin from zero there
        settings = { lastSync: null };
        knownRevs.clear();
        cryptoKey = null;
      }
      settings.url = conn.url;
      settings.password = conn.password;
      persist();
      apply(refreshStatus);
      syncNow();
      return info.meta;
    }

    function disconnect() {
      settings = {};
      persist();
      cryptoKey = null;
      serverEncrypted = false;
      lastState = "idle";
      knownRevs.clear();
      stopLiveChanges();
      apply(() => {
        refreshStatus();
        status.state = "idle";
        status.message = "";
        status.serverEncrypted = false;
      });
    }

    async function unlock(passphrase) {
      const info = await request("info");
      if (!info.meta.encrypted) {
        return true;
      }
      const key = await syncCrypto.deriveKey(passphrase, info.meta.salt);
      if (!(await syncCrypto.checkVerifier(key, info.meta.verifier))) {
        return false;
      }
      settings.key = {
        salt: info.meta.salt,
        raw: await syncCrypto.exportKey(key),
      };
      cryptoKey = key;
      persist();
      apply(refreshStatus);
      syncNow();
      return true;
    }

    // Switch encryption on (passphrase given) or off (null). Syncs first so
    // nothing from the other device gets lost, then resets the server and
    // uploads everything again in the new form.
    async function setEncryption(passphrase) {
      await syncNow();
      if (lastState !== "synced") {
        throw new SyncError("not_synced", status.message);
      }

      const info = await request("info");
      const payload = { epoch: info.meta.epoch, encrypted: !!passphrase };
      let newKey = null;
      if (passphrase) {
        payload.salt = syncCrypto.newSalt();
        newKey = await syncCrypto.deriveKey(passphrase, payload.salt);
        payload.verifier = await syncCrypto.makeVerifier(newKey);
      }

      await resetServer(payload, newKey);
    }

    async function resetServer(payload, key) {
      const res = await request("reset", payload);

      settings.epoch = res.meta.epoch;
      settings.pullSeq = 0;
      settings.pushSeq = 0;
      knownRevs.clear();
      settings.e2e = !!key;
      if (key) {
        settings.key = {
          salt: payload.salt,
          raw: await syncCrypto.exportKey(key),
        };
      } else {
        delete settings.key;
      }
      cryptoKey = key;
      serverEncrypted = !!key;
      persist();
      apply(refreshStatus);

      await syncNow();
      // Everything is uploaded in encrypted form: the older backups in plain
      // text (and the one made by the reset) must not stay behind.
      if (key && lastState === "synced") {
        await removePlainSnapshots();
      }
    }

    // After a "downgrade": encrypt the server again with the known password.
    // What lies there in plain text is not taken over, this device uploads
    // its own state (other devices add theirs with their next sync).
    async function resumeEncryption() {
      const { meta } = await request("info");
      if (meta.encrypted) {
        return syncNow();
      }
      const key = await syncCrypto.importKey(settings.key.raw);
      return resetServer(
        {
          epoch: meta.epoch,
          encrypted: true,
          salt: settings.key.salt,
          verifier: await syncCrypto.makeVerifier(key),
        },
        key,
      );
    }

    // After a "downgrade": the user has switched encryption off elsewhere.
    function acceptPlain() {
      delete settings.key;
      delete settings.e2e;
      cryptoKey = null;
      persist();
      apply(refreshStatus);
      return syncNow();
    }

    // The key of this device, for files (backupFile.js) and as a way back
    // into a locked budget (lock/). null without encryption.
    async function encryptionKey() {
      return settings.key
        ? {
            salt: settings.key.salt,
            key: await syncCrypto.importKey(settings.key.raw),
          }
        : null;
    }

    // ------------------------------------------------------------ backups

    // Daily server snapshots (sync.php keeps the last N). Restoring writes the
    // old state as new revisions, so every device takes it over; a snapshot of
    // the current state is made first, so a restore can itself be undone.

    async function readSnapshot(key) {
      const res = await request("snapshot_get", { key });
      const snap = res.snapshot || {};
      const meta = snap.meta || {};
      if (meta.encrypted) {
        if (!cryptoKey || !settings.key || settings.key.salt !== meta.salt) {
          throw new SyncError("snapshot_key", t("FORK_BACKUP_ERR_KEY"));
        }
      }
      const docs = [];
      for (const [id, , deleted, data] of snap.docs || []) {
        if (deleted || !data) {
          continue;
        }
        const text = meta.encrypted
          ? await syncCrypto.decrypt(cryptoKey, data, id)
          : data;
        const doc = JSON.parse(text);
        delete doc._rev;
        delete doc._revisions;
        docs.push(doc);
      }
      return docs;
    }

    function listSnapshots() {
      return request("snapshots").then((res) => {
        apply(() => {
          status.keep = res.meta.keep;
        });
        return res.snapshots.map((s) => ({
          key: s.key,
          docs: s.docs,
          created: new Date(s.created * 1000),
          extra: s.key.length > 10,
          plain: s.encrypted === false,
        }));
      });
    }

    // Only backups the server can read; encrypted ones always stay.
    function removePlainSnapshots() {
      return request("snapshots_remove_plain").then((res) => res.removed);
    }

    function snapshotNow() {
      return request("snapshot_now").then((res) => {
        apply(() => {
          status.lastSnapshot = res.meta.last_snapshot
            ? new Date(res.meta.last_snapshot * 1000)
            : null;
        });
        return res.key;
      });
    }

    function setKeep(keep) {
      return request("settings", { keep }).then((res) => {
        apply(() => {
          status.keep = res.meta.keep;
        });
      });
    }

    // The documents of a backup, one entry per budget, in the format of the
    // normal backup export (importable via "Budget importieren").
    async function snapshotBudgets(key) {
      const docs = await readSnapshot(key);
      const budgets = docs.filter((d) => d._id.indexOf("budget_") === 0);
      return budgets.map((budget) => {
        const id = budget._id.slice(7);
        const own = docs.filter(
          (d) =>
            d._id === budget._id ||
            d._id === `budget-opened_${id}` ||
            d._id.indexOf(`b_${id}_`) === 0,
        );
        return {
          id,
          name: budget.name,
          docs: [budget, ...own.filter((d) => d !== budget)],
        };
      });
    }

    async function restoreSnapshot(key) {
      await syncNow();
      if (lastState !== "synced") {
        throw new SyncError("not_synced", status.message);
      }
      const saved = await readSnapshot(key);
      await snapshotNow();

      const pouch = db._pouch;
      const all = await pouch.allDocs({ include_docs: true });
      const current = new Map(all.rows.map((r) => [r.id, r.doc]));

      // The lock of an existing budget stays as it is today: an old password
      // must not come back, and restoring must not take the lock away.
      const keepsLock = (id) =>
        isLockId(id) && current.has(`budget_${lockBudgetId(id)}`);
      const docs = saved.filter((d) => !keepsLock(d._id));
      const wanted = new Map(docs.map((d) => [d._id, d]));
      const strip = (d) => {
        const copy = { ...d };
        delete copy._rev;
        return JSON.stringify(copy);
      };

      const writes = [];
      for (const doc of docs) {
        const cur = current.get(doc._id);
        if (cur && strip(cur) === strip(doc)) {
          continue;
        }
        writes.push(cur ? { ...doc, _rev: cur._rev } : doc);
      }
      for (const [id, cur] of current) {
        if (
          !wanted.has(id) &&
          id.indexOf("_design/") !== 0 &&
          !(keepsLock(id) && wanted.has(`budget_${lockBudgetId(id)}`))
        ) {
          writes.push({ _id: id, _rev: cur._rev, _deleted: true });
        }
      }

      for (let i = 0; i < writes.length; i += 500) {
        await pouch.bulkDocs(writes.slice(i, i + 500));
      }
      await syncNow();
      return writes.length;
    }

    function registerBudget(record) {
      if (record && record._id) {
        budgetRecords.set(record._id, record);
      }
      return record;
    }

    return {
      status,
      syncNow,
      connect,
      disconnect,
      unlock,
      setEncryption,
      registerBudget,
      countPending,
      listSnapshots,
      snapshotNow,
      setKeep,
      removePlainSnapshots,
      snapshotBudgets,
      resumeEncryption,
      acceptPlain,
      encryptionKey,
      restoreSnapshot,
      get settings() {
        return { url: settings.url || "", password: settings.password || "" };
      },
    };
  })
  .run(($rootScope, $interval, $document, db, forkSync) => {
    // Hand open budget records to the sync, so a pulled change of the record
    // (flag names, account groups, ...) also updates the object in memory.
    const originalGet = db.budgets.get;
    db.budgets.get = (id) => originalGet(id).then(forkSync.registerBudget);

    forkSync.syncNow();

    let lastBudget = null;
    $rootScope.$on("$stateChangeSuccess", (e, to, params) => {
      const budgetId = params && params.budgetId;
      if (budgetId && budgetId !== lastBudget) {
        forkSync.syncNow();
      }
      lastBudget = budgetId || null;
    });

    $interval(
      () => {
        if (document.visibilityState !== "hidden") {
          forkSync.syncNow();
        }
      },
      INTERVAL,
      0,
      false,
    );

    window.addEventListener("online", () => forkSync.syncNow());
    $document[0].addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        forkSync.syncNow();
      }
    });
  });
