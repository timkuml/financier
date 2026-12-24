// Shows inside the app that a newer version is ready (update.js):
// - <fork-update-dot>: the blue dot. At the gear and the budget name in the
//   header of a budget, at the version number on the start page
// - <fork-update-notice>: first thing on the settings page, with the button to
//   load the new version and a link to the version history
//
// The entry in the menu of the budget name is in header/appHeader.html.

import "./update.scss";

angular
  .module("financier")
  .directive("forkUpdateDot", (forkUpdate) => ({
    restrict: "E",
    scope: {},
    template: `<span class="fork-update-dot" ng-if="update.state === 'ready'" role="img" aria-label="{{ 'FORK_UPDATE_READY' | translate }}"></span>`,
    link(scope) {
      scope.update = forkUpdate;
    },
  }))
  .directive("forkUpdateNotice", (forkUpdate) => ({
    restrict: "E",
    scope: { showHistory: "&" },
    template: `
      <div class="fork-update-notice" ng-if="update.state === 'ready'" role="status">
        <div class="fork-update-notice__text">
          <strong><fork-update-dot></fork-update-dot> {{ 'FORK_UPDATE_READY' | translate }}</strong>
          <button type="button" class="fork-update-notice__link" ng-click="showHistory()">
            {{ 'SETTINGS_TAB_HISTORY' | translate }}
          </button>
        </div>
        <button type="button" class="fork-update__button" ng-click="update.reload()">
          {{ 'FORK_UPDATE_NOW' | translate }}
        </button>
      </div>
    `,
    link(scope) {
      scope.update = forkUpdate;
    },
  }));
