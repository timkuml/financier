// Settings page, reachable via the gear menu in the sidebar.
// Flag names and account groups are stored in the budget record, so they travel with backups.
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
    function (
      $q,
      $timeout,
      budgetRecord,
      flags,
      flagNames,
      displayPrefs,
      accountGroups,
    ) {
      this.flags = flags;
      this.accountGroups = angular.copy(accountGroups.groups(budgetRecord));
      this.flagNames = flagNames.get(budgetRecord);
      this.display = displayPrefs.get();
      this.saved = false;

      let hideSaved;

      this.addGroup = () => {
        this.accountGroups.push(accountGroups.newGroup());
      };

      this.moveGroup = (index, delta) => {
        const list = this.accountGroups;
        const [group] = list.splice(index, 1);
        list.splice(index + delta, 0, group);
      };

      this.removeGroup = (index) => {
        this.accountGroups.splice(index, 1);
      };

      this.save = () => {
        displayPrefs.save(this.display);

        // Only writes into the record, flagNames.save() below saves it once.
        accountGroups.applyGroups(budgetRecord, this.accountGroups);

        // The save is a native PouchDB promise: $q.when brings the result
        // back into the digest, otherwise "Gespeichert" never shows up.
        return $q
          .when(flagNames.save(budgetRecord, this.flagNames))
          .then(() => {
            this.flagNames = flagNames.get(budgetRecord);
            this.accountGroups = angular.copy(
              accountGroups.groups(budgetRecord),
            );
            this.saved = true;

            $timeout.cancel(hideSaved);
            hideSaved = $timeout(() => {
              this.saved = false;
            }, 2000);
          });
      };
    },
  );
