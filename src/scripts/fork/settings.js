// Settings page, reachable via the gear menu in the sidebar.
// Flag names are stored in the budget record, so they travel with backups.
// Display options are per device (see displayPrefs.js).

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
    function ($timeout, budgetRecord, flags, flagNames, displayPrefs) {
      this.flags = flags;
      this.flagNames = flagNames.get(budgetRecord);
      this.display = displayPrefs.get();
      this.saved = false;

      let hideSaved;

      this.save = () => {
        displayPrefs.save(this.display);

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
