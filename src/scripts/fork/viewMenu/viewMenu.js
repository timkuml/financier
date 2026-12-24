// Button "Ansicht" above the categories of the budget. Its panel holds
// everything that changes what the table shows:
// - group by categories or accounts (budgetByAccount.js)
// - the column that stays when many months are shown (header/months.js)
// - show the categories that are done (done/doneCategories.js)
// - add a master category
//
// Used once in src/views/budget.html: <fork-view-menu>

import "./viewMenu.scss";
import "./viewMenuTranslations.js";
import { attachPanel } from "../header/panel.js";
import viewMenuHtml from "./viewMenu.html?raw";

const COLUMN_LABELS = {
  budget: "BUDGETED",
  outflow: "OUTFLOWS",
  balance: "FORK_AVAILABLE",
};

angular
  .module("financier")
  .directive("forkViewMenu", (forkMonths, forkDone, $timeout) => ({
    restrict: "E",
    scope: true,
    template: viewMenuHtml,
    link(scope, element) {
      const { dbCtrl, budgetCtrl } = scope;

      scope.panel = attachPanel(scope, element[0]);
      scope.months = forkMonths;
      scope.columnLabels = COLUMN_LABELS;
      scope.done = forkDone.state;
      scope.doneCount = () =>
        forkDone.count(dbCtrl, dbCtrl.months.slice(0, budgetCtrl.showMonths));

      // The name of a new master category, null while nobody adds one.
      scope.adding = { name: null };
      scope.startAdding = () => {
        scope.adding.name = "";
        $timeout(() => element[0].querySelector("input")?.focus());
      };
      scope.add = () => {
        budgetCtrl.addMasterCategory(scope.adding.name);
        scope.panel.close();
      };
      scope.$watch("panel.open", () => {
        scope.adding.name = null;
      });
    },
  }));
