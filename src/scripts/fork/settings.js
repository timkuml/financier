// Settings page, reachable via the gear menu in the sidebar.
// Flag names, account groups and hidden categories are stored in the budget record, so they travel with backups.
// Display options are per device (see displayPrefs.js).

import settingsHtml from "./settings.html?raw";

let lastTab = "view";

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
      hiddenCategories,
      forkVersion,
      $scope,
    ) {
      // Tabs; the last one used is kept while the app is open.
      this.tabs = [
        { id: "view", label: "SETTINGS_TAB_VIEW", icon: "fa-eye" },
        { id: "order", label: "SETTINGS_TAB_ORDER", icon: "fa-list" },
        { id: "sync", label: "SETTINGS_TAB_SYNC", icon: "fa-refresh" },
        { id: "history", label: "SETTINGS_TAB_HISTORY", icon: "fa-history" },
      ];
      this.tab = lastTab;
      $scope.$watch(
        () => this.tab,
        (tab) => {
          lastTab = tab;
        },
      );

      this.version = forkVersion;
      this.flags = flags;
      this.accountGroups = angular.copy(accountGroups.groups(budgetRecord));
      this.flagNames = flagNames.get(budgetRecord);
      this.display = displayPrefs.get();
      this.saved = false;

      // Dark mode shows right away while ticking the box; leaving the page
      // without saving goes back to the saved look.
      $scope.$watch(
        () => this.display.darkMode,
        () => displayPrefs.preview(this.display),
      );
      $scope.$on("$destroy", () => displayPrefs.apply());

      // Hidden categories that still exist, in budget order. "Einblenden"
      // only removes them from this list, "Speichern" applies it.
      const loadHidden = () => {
        const dbCtrl = $scope.dbCtrl;
        const hidden = hiddenCategories.map(budgetRecord);
        const masters = Object.keys(dbCtrl.masterCategories)
          .map((id) => dbCtrl.masterCategories[id])
          .sort((a, b) => a.sort - b.sort);

        return masters.reduce(
          (list, master) =>
            list.concat(
              master.categories
                .filter((c) => hidden[c.id])
                .map((c) => ({ id: c.id, name: c.name, group: master.name })),
            ),
          [],
        );
      };

      this.hiddenCategories = loadHidden();

      this.showCategory = (index) => {
        this.hiddenCategories.splice(index, 1);
      };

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
        hiddenCategories.apply(
          budgetRecord,
          this.hiddenCategories.map((c) => c.id),
        );

        // The save is a native PouchDB promise: $q.when brings the result
        // back into the digest, otherwise "Gespeichert" never shows up.
        return $q
          .when(flagNames.save(budgetRecord, this.flagNames))
          .then(() => {
            this.flagNames = flagNames.get(budgetRecord);
            this.accountGroups = angular.copy(
              accountGroups.groups(budgetRecord),
            );
            this.hiddenCategories = loadHidden();
            this.saved = true;

            $timeout.cancel(hideSaved);
            hideSaved = $timeout(() => {
              this.saved = false;
            }, 2000);
          });
      };
    },
  );
