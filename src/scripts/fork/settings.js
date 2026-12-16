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
  .controller(
    "settingsCtrl",
    function ($timeout, budgetRecord, flags, flagNames) {
      this.flags = flags;
      this.flagNames = flagNames.get(budgetRecord);
      this.saved = false;

      let hideSaved;

      this.save = () => {
        return flagNames.save(budgetRecord, this.flagNames).then(() => {
          this.flagNames = flagNames.get(budgetRecord);
          this.saved = true;

          $timeout.cancel(hideSaved);
          hideSaved = $timeout(() => {
            this.saved = false;
          }, 2000);
        });
      };
    },
  );
