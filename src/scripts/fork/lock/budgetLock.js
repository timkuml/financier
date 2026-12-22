// Lock of a budget: a numeric code or password that is asked for whenever the
// budget is opened, and again after some minutes without use.
//
// It is a lock screen only: it keeps other people who share the device out of
// the budget, but the data in the browser's database is not encrypted by it.
//
// The lock is a document of the budget (lockId.js), so it applies on all
// devices. It holds no password, only a check value (PBKDF2 + AES-GCM, see
// syncCrypto.js):
//   { kind: "code"|"password", minutes, version,
//     salt, verifier,              for the code or password
//     recovery: {salt, verifier} } for the encryption password of the sync,
//                                  which opens a lock nobody remembers
//
// Upstream hooks:
// - app.module.js, state "user.app": resolve forkUnlocked, all data waits
//   for it
// - dbCtrl.js (export, backup) and budgetsCtrl.js, userCtrl.js (delete) ask
//   with confirm()

import moment from "moment";
import { v4 as uuid } from "uuid";

import syncCrypto from "../syncCrypto.js";
import { isLockId, lockBudgetId, lockId } from "./lockId.js";

const STORAGE_KEY = "forkLockFails";
const FREE_TRIES = 5;
const WAIT = 30; // seconds after the 5th wrong try, doubled each time
const MAX_WAIT = 900;

angular
  .module("financier")
  .factory("forkLock", ($q, $translate, db, forkSync, forkPasswordDialog) => {
    const t = (key, values) => $translate.instant(key, values);

    // The open budget: { id, lock, used }
    let current = null;

    async function get(budgetId) {
      try {
        return await db._pouch.get(lockId(budgetId));
      } catch (error) {
        if (error && error.status === 404) {
          return null;
        }
        throw error;
      }
    }

    async function write(budgetId, lock) {
      const old = await get(budgetId);
      const doc = { ...lock, _id: lockId(budgetId) };
      delete doc._rev;
      if (old) {
        doc._rev = old._rev;
      }
      await db._pouch.put(doc);
      if (current && current.id === budgetId) {
        current.lock = doc;
        current.used = Date.now();
      }
    }

    async function checkValue(secret) {
      const salt = syncCrypto.newSalt();
      const key = await syncCrypto.deriveKey(secret, salt);
      return { salt, verifier: await syncCrypto.makeVerifier(key) };
    }

    const matches = async (secret, { salt, verifier }) =>
      syncCrypto.checkVerifier(
        await syncCrypto.deriveKey(secret, salt),
        verifier,
      );

    async function recoveryValue() {
      const known = await forkSync.encryptionKey();
      return known
        ? {
            salt: known.salt,
            verifier: await syncCrypto.makeVerifier(known.key),
          }
        : null;
    }

    // The encryption password may have changed since the lock was set.
    async function refreshRecovery(budgetId, lock) {
      const recovery = await recoveryValue();
      if (
        recovery &&
        (!lock.recovery || lock.recovery.salt !== recovery.salt)
      ) {
        await write(budgetId, { ...lock, recovery });
      }
    }

    // ------------------------------------------------- wrong tries

    const loadFails = () => {
      try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
      } catch {
        return {};
      }
    };

    function noteFail(budgetId, wrong) {
      const fails = loadFails();
      if (wrong) {
        const count = ((fails[budgetId] || {}).count || 0) + 1;
        const wait =
          count < FREE_TRIES
            ? 0
            : Math.min(WAIT * 2 ** (count - FREE_TRIES), MAX_WAIT);
        fails[budgetId] = { count, until: Date.now() + wait * 1000 };
      } else {
        delete fails[budgetId];
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(fails));
      } catch {
        // private mode
      }
    }

    const secondsToWait = (budgetId) =>
      Math.ceil(
        Math.max(0, ((loadFails()[budgetId] || {}).until || 0) - Date.now()) /
          1000,
      );

    /**
     * @param {string} budgetId
     * @param {function} test - async, true if the entry is right
     * @returns {Promise<true|string>} true or a message
     */
    async function attempt(budgetId, test) {
      const wait = secondsToWait(budgetId);
      if (wait) {
        return t("FORK_LOCK_WAIT", {
          time: moment.utc(wait * 1000).format("m:ss"),
        });
      }
      const right = await test();
      noteFail(budgetId, !right);
      return right || t("FORK_PASSWORD_WRONG");
    }

    const tryPassword = (budgetId, lock, secret) =>
      attempt(budgetId, () => matches(secret, lock)).then(async (result) => {
        if (result === true) {
          await refreshRecovery(budgetId, lock);
        }
        return result;
      });

    const service = {
      get,

      isOpen: (budgetId) => !!current && current.id === budgetId,

      opened(budgetId, lock) {
        current = { id: budgetId, lock, used: Date.now() };
      },

      left() {
        current = null;
      },

      // A lock that was set or changed on another device.
      remoteChange({ id, deleted, doc }) {
        if (current && isLockId(id) && lockBudgetId(id) === current.id) {
          current.lock = deleted ? null : doc;
        }
      },

      /**
       * The open budget, if it has not been used for too long.
       * Otherwise notes that it is in use now (if `active`).
       */
      expired(active) {
        const minutes = current && current.lock && current.lock.minutes;
        if (minutes && Date.now() - current.used > minutes * 60000) {
          return current;
        }
        if (active && current) {
          current.used = Date.now();
        }
        return null;
      },

      tryPassword,

      canReset: async (lock) =>
        !!(lock.recovery || (await forkSync.encryptionKey())),

      // The encryption password of the sync removes a forgotten lock.
      tryReset: (budgetId, lock, passphrase) =>
        attempt(budgetId, async () => {
          const recovery = lock.recovery || (await recoveryValue());
          return !!recovery && matches(passphrase, recovery);
        }).then(async (result) => {
          if (result === true) {
            await service.remove(budgetId);
          }
          return result;
        }),

      async set(budgetId, { kind, secret, minutes }) {
        await write(budgetId, {
          kind,
          minutes,
          version: uuid(),
          ...(await checkValue(secret)),
          recovery: await recoveryValue(),
        });
      },

      async setMinutes(budgetId, minutes) {
        await write(budgetId, { ...(await get(budgetId)), minutes });
      },

      async remove(budgetId) {
        const lock = await get(budgetId);
        if (lock) {
          await db._pouch.remove(lock);
        }
        if (current && current.id === budgetId) {
          current.lock = null;
        }
      },

      /**
       * Asks for the password before exporting, deleting or changing the
       * lock. Budgets without a lock pass at once.
       *
       * @param {string} budgetId
       * @param {string} [name] - shown in the question
       * @returns {Promise} rejected if cancelled
       */
      confirm(budgetId, name) {
        return $q.when(get(budgetId)).then((lock) => {
          if (!lock) {
            return true;
          }
          const numeric = lock.kind === "code";
          return forkPasswordDialog.ask({
            title: name
              ? t("FORK_LOCK_CONFIRM_NAME", { name })
              : t("FORK_LOCK_CONFIRM"),
            numeric,
            check: (secret) => tryPassword(budgetId, lock, secret),
          });
        });
      },

      // One after the other, for everything that concerns several budgets.
      confirmAll(budgets) {
        return budgets.reduce(
          (before, { id, name }) =>
            before.then(() => service.confirm(id, name)),
          $q.when(),
        );
      },
    };

    return service;
  });
