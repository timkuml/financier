// Sync UI (fork-only):
// - <fork-sync-status>: the gray circle in the free field above the
//   Kategorien/Konten switch in the budget view, with the last sync time below
// - <fork-sync-settings>: the "Sync" section on the settings page
// - fork-sync-link: "Sync" in the header of the budget overview, opens the
//   same settings in a dialog (a new device has no budget yet, so it can't
//   reach the settings page of a budget)

import syncSettingsHtml from "./syncSettings.html?raw";

const PIE_RADIUS = 38;

// SVG path of a pie slice from 12 o'clock, clockwise, for 0 < p < 1
function piePath(p) {
  const a = Math.max(0.02, Math.min(0.999, p)) * 2 * Math.PI;
  const x = 50 + PIE_RADIUS * Math.sin(a);
  const y = 50 - PIE_RADIUS * Math.cos(a);
  const large = a > Math.PI ? 1 : 0;
  return `M50,50 L50,${50 - PIE_RADIUS} A${PIE_RADIUS},${PIE_RADIUS} 0 ${large} 1 ${x.toFixed(2)},${y.toFixed(2)} Z`;
}

angular
  .module("financier")
  .directive("forkSyncStatus", (forkSync) => ({
    restrict: "E",
    scope: {},
    template: `
      <div class="fork-sync" ng-if="sync.status.configured">
        <button
          type="button"
          class="fork-sync__circle fork-sync__circle--{{sync.status.state}}"
          ng-click="sync.click()"
          title="{{sync.title()}}"
        >
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle class="fork-sync__ring" cx="50" cy="50" r="46" />

            <g ng-if="sync.status.state === 'syncing'">
              <circle
                ng-if="sync.status.progress >= 1"
                class="fork-sync__pie"
                cx="50" cy="50" r="${PIE_RADIUS}"
              />
              <path
                ng-if="sync.status.progress < 1"
                class="fork-sync__pie"
                ng-attr-d="{{sync.pie()}}"
              />
            </g>

            <path
              ng-if="sync.status.state === 'synced' || sync.status.state === 'idle'"
              class="fork-sync__check"
              d="M30,52 L44,66 L71,37"
            />

            <g ng-if="sync.status.state === 'offline'">
              <path
                class="fork-sync__cloud"
                d="M33,64 a11,11 0 0 1 1,-22 a15,15 0 0 1 29,-3 a12,12 0 0 1 4,25 Z"
              />
              <text
                ng-if="sync.status.pending"
                class="fork-sync__count"
                x="50" y="59" text-anchor="middle"
              >{{sync.status.pending > 99 ? '99+' : sync.status.pending}}</text>
            </g>

            <g ng-if="sync.status.state === 'error' || sync.status.state === 'needsKey'">
              <polygon
                class="fork-sync__stop"
                points="38,24 62,24 76,38 76,62 62,76 38,76 24,62 24,38"
              />
              <rect class="fork-sync__stop-bar" x="35" y="46" width="30" height="8" rx="2" />
            </g>
          </svg>
        </button>
        <div class="fork-sync__text" ng-class="{'fork-sync__text--problem': sync.problem()}">
          {{sync.line()}}
        </div>
      </div>
    `,
    controllerAs: "sync",
    controller: function ($filter, $translate) {
      this.status = forkSync.status;

      this.pie = () => piePath(this.status.progress);

      this.problem = () =>
        ["error", "needsKey", "offline"].indexOf(this.status.state) !== -1;

      const lastSync = () =>
        this.status.lastSync
          ? $translate.instant("FORK_SYNC_LAST", {
              time: $filter("date")(this.status.lastSync, "dd.MM.yy HH:mm"),
            })
          : $translate.instant("FORK_SYNC_NEVER");

      this.line = () => {
        switch (this.status.state) {
          case "syncing":
            return $translate.instant("FORK_SYNC_SYNCING");
          case "error":
          case "needsKey":
            return this.status.message;
          case "offline":
            return this.status.pending
              ? $translate.instant("FORK_SYNC_OFFLINE_PENDING", {
                  count: this.status.pending,
                })
              : `${$translate.instant("FORK_SYNC_OFFLINE")} · ${lastSync()}`;
          default:
            return lastSync();
        }
      };

      this.title = () => $translate.instant("FORK_SYNC_NOW");

      this.click = () => {
        forkSync.syncNow();
      };
    },
  }))
  .directive("forkSyncLink", (forkSync, ngDialog, $rootScope, $timeout) => ({
    restrict: "A",
    scope: {},
    template: `<i class="fa" ng-class="icon()"></i> {{'FORK_SYNC' | translate}}`,
    link(scope, element) {
      element.addClass("fork-sync-link");
      const icons = {
        syncing: "fa-refresh fa-spin",
        offline: "fa-cloud",
        error: "fa-exclamation-circle",
        needsKey: "fa-lock",
      };
      scope.icon = () =>
        forkSync.status.configured
          ? icons[forkSync.status.state] || "fa-check-circle-o"
          : "fa-cloud-upload";

      element.on("click", (event) => {
        event.stopPropagation();
        $timeout(() => {
          const dialogScope = $rootScope.$new();
          ngDialog.open({
            template: "<fork-sync-settings></fork-sync-settings>",
            plain: true,
            scope: dialogScope,
            className: "ngdialog-theme-default modal fork-sync-dialog",
            preCloseCallback: () => dialogScope.$destroy(),
          });
        });
      });
    },
  }))
  .directive("forkSyncSettings", (forkSync) => ({
    restrict: "E",
    scope: {},
    template: syncSettingsHtml,
    controllerAs: "syncSettings",
    controller: function ($scope, $q, $filter, $translate, $window) {
      const t = (key) => $translate.instant(key);
      this.status = forkSync.status;
      this.form = angular.copy(forkSync.settings);
      if (!this.form.url) {
        this.form.url = `${$window.location.origin}/sync/sync.php`;
      }
      this.busy = false;
      this.message = "";
      this.error = false;
      this.encrypt = { wanted: false, pass: "", repeat: "", unlock: "" };

      const run = (promiseFn, okMessage) => {
        this.busy = true;
        this.message = "";
        this.error = false;
        return $q
          .when(promiseFn())
          .then((result) => {
            if (okMessage) {
              this.message = okMessage;
            }
            return result;
          })
          .catch((err) => {
            this.error = true;
            this.message = (err && err.message) || String(err);
          })
          .finally(() => {
            this.busy = false;
          });
      };

      this.lastSync = () =>
        this.status.lastSync
          ? $filter("date")(this.status.lastSync, "dd.MM.yy HH:mm")
          : "–";

      this.connect = () => {
        if (!this.form.url || !this.form.password) {
          return;
        }
        run(
          () => forkSync.connect(this.form.url, this.form.password),
          t("FORK_SYNC_CONNECTED"),
        );
      };

      this.disconnect = () => {
        if ($window.confirm(t("FORK_SYNC_DISCONNECT_CONFIRM"))) {
          forkSync.disconnect();
          this.form.password = "";
          this.message = "";
        }
      };

      this.syncNow = () => {
        forkSync.syncNow();
      };

      this.unlock = () => {
        run(() =>
          forkSync.unlock(this.encrypt.unlock).then((ok) => {
            if (!ok) {
              throw new Error(t("FORK_SYNC_KEY_WRONG"));
            }
            this.encrypt.unlock = "";
            this.message = t("FORK_SYNC_KEY_OK");
          }),
        );
      };

      this.passMismatch = () =>
        this.encrypt.pass !== "" && this.encrypt.pass !== this.encrypt.repeat;

      this.enableEncryption = () => {
        if (this.encrypt.pass.length < 8 || this.passMismatch()) {
          return;
        }
        if (!$window.confirm(t("FORK_SYNC_ENCRYPT_CONFIRM"))) {
          return;
        }
        run(
          () => forkSync.setEncryption(this.encrypt.pass),
          t("FORK_SYNC_ENCRYPT_ON_DONE"),
        ).then(() => {
          this.encrypt = { wanted: false, pass: "", repeat: "", unlock: "" };
        });
      };

      this.disableEncryption = () => {
        if (!$window.confirm(t("FORK_SYNC_DECRYPT_CONFIRM"))) {
          return;
        }
        run(
          () => forkSync.setEncryption(null),
          t("FORK_SYNC_ENCRYPT_OFF_DONE"),
        );
      };
    },
  }));
