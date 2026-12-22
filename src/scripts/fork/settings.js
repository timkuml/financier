// Settings page, reachable via the gear menu in the sidebar of a budget and
// via the gear in the header of the budget overview (start page).
// Flag names, account groups, hidden categories and import rules are stored in the budget record, so they travel with backups.
// Display options are per device (see displayPrefs.js).
// On the start page there is no budget: "Ordnung" is shown grayed out there
// and can only be edited from within a budget.

import settingsHtml from "./settings.html?raw";

// Start page version: header with a way back to the budgets, same tabs.
const globalSettingsHtml = `
<div class="budgets__wrapper fork-global-settings">
  <div class="budgets-header">
    <div class="budgets-header__container">
      <a class="budgets-header__action fork-global-settings__back" ui-sref="user.budget">
        <i class="fa fa-chevron-left"></i>{{'FORK_BUDGETS_BACK' | translate}}
      </a>
      <div class="budgets-header__title">Financier</div>
    </div>
  </div>
  <div class="fork-global-settings__page">${settingsHtml}</div>
</div>
`;

let lastTab = "view";

angular
  .module("financier")
  .config(($stateProvider) => {
    $stateProvider.state("user.app.manager.view.settings", {
      url: "/settings",
      template: settingsHtml,
      controller: "settingsCtrl as settingsCtrl",
    });

    // Two path segments, so it can't be mistaken for "/:budgetId".
    $stateProvider.state("user.settings", {
      url: "/settings/app",
      template: globalSettingsHtml,
      controller: "settingsCtrl as settingsCtrl",
      resolve: {
        budgetRecord: () => null,
      },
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
      forkImportRules,
      $translate,
      forkVersion,
      $scope,
    ) {
      // Tabs; the last one used is kept while the app is open.
      this.tabs = [
        { id: "view", label: "SETTINGS_TAB_VIEW", icon: "fa-eye" },
        { id: "order", label: "SETTINGS_TAB_ORDER", icon: "fa-list" },
        { id: "sync", label: "SETTINGS_TAB_SYNC", icon: "fa-refresh" },
        { id: "backup", label: "SETTINGS_TAB_BACKUP", icon: "fa-archive" },
        { id: "lock", label: "FORK_LOCK", icon: "fa-lock" },
        { id: "history", label: "SETTINGS_TAB_HISTORY", icon: "fa-history" },
      ];
      this.tab = lastTab;
      $scope.$watch(
        () => this.tab,
        (tab) => {
          lastTab = tab;
        },
      );

      // false on the start page: "Ordnung" is read-only there.
      this.hasBudget = !!budgetRecord;
      this.budgetRecord = budgetRecord; // for the tab "Sperre"

      this.version = forkVersion;
      this.flags = flags;
      this.accountGroups = angular.copy(accountGroups.groups(budgetRecord));
      this.flagNames = flagNames.get(budgetRecord);
      this.display = displayPrefs.get();
      this.saved = false;

      // Dark mode and tinted scroll bars show right away while ticking the box; leaving the page
      // without saving goes back to the saved look.
      $scope.$watchGroup(
        [() => this.display.darkMode, () => this.display.tintedScrollbars],
        () => displayPrefs.preview(this.display),
      );
      $scope.$on("$destroy", () => displayPrefs.apply());

      // Hidden categories that still exist, in budget order. "Einblenden"
      // only removes them from this list, "Speichern" applies it.
      const loadHidden = () => {
        const dbCtrl = $scope.dbCtrl;
        if (!budgetRecord || !dbCtrl) {
          return [];
        }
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

      // Import rules (import/importRules.js) and the categories to choose.
      this.importRules = forkImportRules.get(budgetRecord);

      this.addRule = () => {
        this.importRules.push(forkImportRules.newRule());
      };

      const loadRuleCategories = () => {
        const dbCtrl = $scope.dbCtrl;
        if (!budgetRecord || !dbCtrl) {
          return [];
        }
        const income = $translate.instant("FORK_FILTER_INCOME");
        return Object.keys(dbCtrl.masterCategories)
          .map((id) => dbCtrl.masterCategories[id])
          .sort((a, b) => a.sort - b.sort)
          .reduce(
            (list, master) =>
              list.concat(
                master.categories.map((c) => ({
                  id: c.id,
                  name: c.name,
                  group: master.name,
                })),
              ),
            [
              { id: "income", name: income, group: income },
              {
                id: "incomeNextMonth",
                name: $translate.instant("FORK_RULES_NEXT_MONTH"),
                group: income,
              },
            ],
          );
      };

      this.ruleCategories = loadRuleCategories();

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

      const showSaved = () => {
        this.saved = true;

        $timeout.cancel(hideSaved);
        hideSaved = $timeout(() => {
          this.saved = false;
        }, 2000);
      };

      this.save = () => {
        displayPrefs.save(this.display);

        // Start page: only the display options belong to no budget.
        if (!budgetRecord) {
          showSaved();
          return $q.when();
        }

        // Only writes into the record, flagNames.save() below saves it once.
        accountGroups.applyGroups(budgetRecord, this.accountGroups);
        hiddenCategories.apply(
          budgetRecord,
          this.hiddenCategories.map((c) => c.id),
        );
        forkImportRules.apply(budgetRecord, this.importRules);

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
            this.importRules = forkImportRules.get(budgetRecord);
            showSaved();
          });
      };
    },
  );
