// Settings page, reachable via the gear menu in the sidebar.
// Settings are stored in the budget record, so they travel with backups.

import settingsHtml from "./settings.html?raw";

angular
  .module("financier")
  .config(($stateProvider) => {
    $stateProvider.state("user.app.manager.view.settings", {
      url: "/settings",
      template: settingsHtml,
      controller: "settingsCtrl as settingsCtrl",
    });
  })
  .controller("settingsCtrl", function ($timeout) {
    this.saved = false;

    let hideSaved;

    this.save = () => {
      this.saved = true;

      $timeout.cancel(hideSaved);
      hideSaved = $timeout(() => {
        this.saved = false;
      }, 2000);
    };
  });
