// Sync UI (fork-only):
// - <fork-sync-button>: the cloud in the header of a budget. A click syncs
//   and shows below it what is going on and when the last sync was
// - <fork-sync-settings>: the "Sync" section on the settings page
// - <fork-sync-cloud>: the cloud symbol, shared by the two above
// - fork-sync-link: the cloud (no text) in the header of the budget overview, opens the
//   same settings in a dialog (a new device has no budget yet, so it can't
//   reach the settings page of a budget)

import { attachPanel } from "./header/panel.js";
import syncSettingsHtml from "./syncSettings.html?raw";

angular
  .module("financier")
  .directive("forkSyncButton", (forkSync) => ({
    restrict: "E",
    scope: {},
    template: `
      <div class="fork-sync-button" ng-if="sync.status.configured">
        <button
          type="button"
          class="fork-bar__button fork-sync-button__cloud"
          ng-class="{'fork-sync-button__cloud--problem': sync.broken()}"
          ng-click="sync.click()"
          aria-expanded="{{sync.panel.open}}"
          title="{{sync.title()}}"
        >
          <fork-sync-cloud></fork-sync-cloud>
        </button>
        <div
          class="fork-panel fork-sync-button__panel"
          ng-class="{'fork-sync-button__panel--problem': sync.broken()}"
          ng-if="sync.panel.open"
        >
          <div>{{sync.line1()}}</div>
          <div>{{sync.line2()}}</div>
        </div>
      </div>
    `,
    controllerAs: "sync",
    controller: function ($scope, $element, $filter, $translate) {
      this.status = forkSync.status;
      this.panel = attachPanel($scope, $element[0]);

      this.broken = () => ["error", "needsKey"].includes(this.status.state);

      const time = () =>
        this.status.lastSync
          ? $filter("date")(this.status.lastSync, "dd.MM.yy HH:mm")
          : "";

      // first line: what is going on, second line: time of the last sync
      this.line1 = () => {
        switch (this.status.state) {
          case "error":
          case "needsKey":
            return this.status.message;
          case "offline":
            return this.status.pending
              ? $translate.instant("FORK_SYNC_OFFLINE_PENDING", {
                  count: this.status.pending,
                })
              : $translate.instant("FORK_SYNC_OFFLINE");
          default:
            return this.status.lastSync
              ? $translate.instant("FORK_SYNC_LAST_LABEL")
              : $translate.instant("FORK_SYNC_NEVER");
        }
      };

      this.line2 = time;

      // The reason of a problem without a click, else the last sync.
      this.title = () =>
        [this.line1(), this.line2()].filter((line) => line).join(" ");

      this.click = () => {
        this.panel.toggle();
        if (this.panel.open) {
          forkSync.syncNow();
        }
      };
    },
  }))
  // The sync cloud itself (outline, progress dots, check, pending count,
  // stop sign). Used in <fork-sync-button> and in fork-sync-link.
  .directive("forkSyncCloud", (forkSync) => ({
    restrict: "E",
    scope: {},
    template: `
      <svg
        class="fork-sync-cloud fork-sync-cloud--{{cloud.status.state}}"
        viewBox="10 20 80 56"
        aria-hidden="true"
      >
        <!-- cloud outline, empty inside -->
        <path
          class="fork-sync__cloud"
          d="M29,72 H71 A15,15 0 0 0 74,42.5 A21,21 0 0 0 34,36 A18,18 0 0 0 29,72 Z"
        />

        <!-- while syncing: three dots from the left (25, 50, 75 %), then the check -->
        <g ng-if="cloud.status.state === 'syncing' && cloud.status.progress < 1">
          <circle ng-if="cloud.status.progress >= 0.25" class="fork-sync__dot" cx="38" cy="58" r="4.5" />
          <circle ng-if="cloud.status.progress >= 0.5" class="fork-sync__dot" cx="51" cy="58" r="4.5" />
          <circle ng-if="cloud.status.progress >= 0.75" class="fork-sync__dot" cx="64" cy="58" r="4.5" />
        </g>

        <path
          ng-if="cloud.showCheck()"
          class="fork-sync__check"
          d="M37.5,51.9 L45.5,58.9 L61.5,43.9"
        />

        <text
          ng-if="cloud.status.state === 'offline' && cloud.status.pending"
          class="fork-sync__count"
          x="49.4" y="56.9" text-anchor="middle"
        >{{cloud.status.pending > 99 ? '99+' : cloud.status.pending}}</text>

        <g ng-if="cloud.status.state === 'error' || cloud.status.state === 'needsKey'">
          <polygon
            class="fork-sync__stop"
            points="44.4,39.4 54.4,39.4 61.4,46.4 61.4,56.4 54.4,63.4 44.4,63.4 37.4,56.4 37.4,46.4"
          />
          <rect class="fork-sync__stop-bar" x="42.4" y="49.4" width="14" height="4" rx="1" />
        </g>
      </svg>
    `,
    controllerAs: "cloud",
    controller: function () {
      this.status = forkSync.status;

      // Not set up yet: the empty cloud only.
      this.showCheck = () =>
        !!this.status.configured &&
        (this.status.state === "synced" ||
          this.status.state === "idle" ||
          (this.status.state === "syncing" && this.status.progress >= 1));
    },
  }))
  .directive(
    "forkSyncLink",
    (forkSync, forkExportReminder, ngDialog, $rootScope, $timeout) => ({
      restrict: "A",
      scope: {},
      // Symbol only; on hover a small label shows the last sync.
      template: `<fork-sync-cloud></fork-sync-cloud><span class="fork-sync-link__tip">{{link.tip()}}</span><span class="fork-sync-link__due" ng-if="link.due()">{{'FORK_BACKUP_DUE' | translate}}</span>`,
      controllerAs: "link",
      controller: function ($filter, $translate) {
        const status = forkSync.status;

        this.due = () => forkExportReminder.due();

        this.tip = () => {
          if (!status.configured) {
            return $translate.instant("FORK_SYNC_SETUP_HINT");
          }
          if (!status.lastSync) {
            return $translate.instant("FORK_SYNC_NEVER");
          }
          return `${$translate.instant("FORK_SYNC_LAST_LABEL")}: ${$filter("date")(status.lastSync, "dd.MM.yy HH:mm")}`;
        };
      },
      link(scope, element) {
        element.addClass("fork-sync-link");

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
    }),
  )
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

      // The server suddenly says "not encrypted" (see checkMeta in sync.js).
      this.resumeEncryption = () =>
        run(() => forkSync.resumeEncryption(), t("FORK_SYNC_ENCRYPT_ON_DONE"));

      this.acceptPlain = () => {
        if ($window.confirm(t("FORK_SYNC_DOWNGRADE_ACCEPT_CONFIRM"))) {
          run(() => forkSync.acceptPlain());
        }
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
