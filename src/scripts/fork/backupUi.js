// Backup tab in the settings (fork-only): server snapshots of the sync
// (list, download as importable JSON, restore, how many are kept) and a
// reminder for the own JSON export.

import backupSettingsHtml from "./backupSettings.html?raw";
import { CANCELLED } from "./files/passwordDialog.js";

const LAST_EXPORT = "forkLastExport";
const REMIND = "forkExportReminder";
const REMIND_DAYS = 30;

angular
  .module("financier")
  .factory("forkExportReminder", () => {
    const read = (k) => {
      try {
        return localStorage.getItem(k);
      } catch {
        return null;
      }
    };
    const write = (k, v) => {
      try {
        localStorage.setItem(k, v);
      } catch {
        // private mode
      }
    };
    return {
      // Milliseconds, not a Date: a new object each time would keep Angular's
      // digest from settling.
      lastExport() {
        const v = read(LAST_EXPORT);
        return v ? Date.parse(v) : null;
      },
      enabled() {
        return read(REMIND) === "true";
      },
      setEnabled(on) {
        write(REMIND, String(!!on));
      },
      markExport() {
        write(LAST_EXPORT, new Date().toISOString());
      },
      due() {
        if (!this.enabled()) {
          return false;
        }
        const last = this.lastExport();
        return !last || Date.now() - last > REMIND_DAYS * 864e5;
      },
    };
  })
  .config([
    "$provide",
    ($provide) => {
      // remember when the normal JSON export ran
      $provide.decorator("backup", [
        "$delegate",
        "forkExportReminder",
        ($delegate, forkExportReminder) => {
          const original = $delegate.backup;
          $delegate.backup = (...args) =>
            Promise.resolve(original.apply($delegate, args)).then((r) => {
              forkExportReminder.markExport();
              return r;
            });
          return $delegate;
        },
      ]);
    },
  ])
  .directive(
    "forkBackupSettings",
    (forkSync, forkExportReminder, forkBackupFile, forkLock) => ({
      restrict: "E",
      scope: {},
      template: backupSettingsHtml,
      controllerAs: "backup",
      controller: function ($q, $filter, $translate, $window) {
        const t = (key, values) => $translate.instant(key, values);
        this.status = forkSync.status;
        this.reminder = forkExportReminder;
        this.remind = forkExportReminder.enabled();
        this.list = null;
        this.keep = forkSync.status.keep || 30;
        this.busy = false;

        const run = (fn, ok) => {
          this.busy = true;
          this.message = "";
          this.error = false;
          return $q
            .when(fn())
            .then((r) => {
              if (ok) {
                this.message = typeof ok === "function" ? ok(r) : ok;
              }
              return r;
            })
            .catch((err) => {
              if (err === CANCELLED) {
                return;
              }
              this.error = true;
              this.message = (err && err.message) || String(err);
            })
            .finally(() => {
              this.busy = false;
            });
        };

        this.load = () =>
          run(() =>
            forkSync.listSnapshots().then((list) => {
              this.list = list;
              this.keep = forkSync.status.keep || this.keep;
            }),
          );

        this.now = () =>
          run(() => forkSync.snapshotNow(), t("FORK_BACKUP_NOW_DONE")).then(
            () => forkSync.listSnapshots().then((l) => (this.list = l)),
          );

        this.download = (snap) =>
          run(
            () =>
              $q.when(forkSync.snapshotBudgets(snap.key)).then((budgets) => {
                const date = $filter("date")(snap.created, "yyyy-MM-dd HH-mm");
                return forkLock.confirmAll(budgets).then(() =>
                  forkBackupFile.save(
                    budgets.map(({ name, docs }) => ({
                      name: `${name} (Sicherung ${date})`,
                      docs,
                    })),
                  ),
                );
              }),
            (n) => t("FORK_BACKUP_DOWNLOAD_DONE", { count: n }),
          );

        this.hasPlain = () =>
          this.status.serverEncrypted &&
          !!this.list &&
          this.list.some((snap) => snap.plain);

        this.removePlain = () => {
          if ($window.confirm(t("FORK_BACKUP_PLAIN_CONFIRM"))) {
            run(
              () => forkSync.removePlainSnapshots(),
              (count) => t("FORK_BACKUP_PLAIN_DONE", { count }),
            ).then(() => forkSync.listSnapshots().then((l) => (this.list = l)));
          }
        };

        this.restore = (snap) => {
          const date = $filter("date")(snap.created, "dd.MM.yy - HH:mm");
          if (!$window.confirm(t("FORK_BACKUP_RESTORE_CONFIRM", { date }))) {
            return;
          }
          run(() => forkSync.restoreSnapshot(snap.key)).then(() => {
            if (!this.error) {
              $window.alert(t("FORK_BACKUP_RESTORE_DONE", { date }));
              $window.location.reload();
            }
          });
        };

        this.saveKeep = () =>
          run(
            () => forkSync.setKeep(+this.keep),
            t("FORK_BACKUP_KEEP_DONE"),
          ).then(() => forkSync.listSnapshots().then((l) => (this.list = l)));

        if (forkSync.status.configured) {
          this.load();
        }
      },
    }),
  );
