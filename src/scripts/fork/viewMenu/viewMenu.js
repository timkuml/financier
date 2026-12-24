// Button "Ansicht" above the categories of the budget. Its panel holds
// everything that changes what the table shows:
// - group by categories or accounts (budgetByAccount.js)
// - the column that stays when many months are shown (header/months.js)
// - show or hide categories by their goal ring (goals/ringFilter.js)
// - show the categories that are done (done/doneCategories.js)
// - add a master category
//
// Used once in src/views/budget.html: <fork-view-menu>

import "./viewMenu.scss";
import "./viewMenuTranslations.js";
import { attachPanel } from "../header/panel.js";
import viewMenuHtml from "./viewMenu.html?raw";

// Gap between the button and the panel plus the one to the edge of the window.
const GAPS = 6 + 8;

const COLUMN_LABELS = {
  budget: "BUDGETED",
  outflow: "OUTFLOWS",
  balance: "FORK_AVAILABLE",
};

// Percent and color of the example on each button.
const RINGS = {
  none: { label: "FORK_VIEW_RING_NONE", title: "FORK_VIEW_RING_NONE_HINT" },
  red: {
    label: "FORK_VIEW_RING_RED",
    title: "FORK_VIEW_RING_RED_HINT",
    color: "red",
    percent: 100,
  },
  part: {
    label: "FORK_VIEW_RING_PART",
    title: "FORK_VIEW_RING_PART_HINT",
    color: "green",
    percent: 40,
  },
  full: {
    label: "FORK_VIEW_RING_FULL",
    title: "FORK_VIEW_RING_FULL_HINT",
    color: "green",
    percent: 100,
  },
};

angular
  .module("financier")
  .directive(
    "forkViewMenu",
    (forkMonths, forkDone, forkRingFilter, $animate, $timeout) => ({
      restrict: "E",
      scope: true,
      template: viewMenuHtml,
      link(scope, element) {
        const { dbCtrl, budgetCtrl } = scope;

        scope.panel = attachPanel(scope, element[0]);
        // The row of the table switches animations off, the panel has one.
        const place = element[0].querySelector(".fork-view-menu__place");
        $animate.enabled(angular.element(place), true);

        // Space right of the button, limits the width of the panel. Set
        // directly, because ng-style of Angular 1 can't set variables.
        scope.$watch(
          () =>
            Math.round(
              window.innerWidth -
                element[0].getBoundingClientRect().right -
                GAPS,
            ),
          (room) => place.style.setProperty("--fork-view-room", `${room}px`),
        );
        const onResize = () => scope.$applyAsync();
        window.addEventListener("resize", onResize);
        scope.$on("$destroy", () =>
          window.removeEventListener("resize", onResize),
        );

        scope.months = forkMonths;
        scope.columnLabels = COLUMN_LABELS;
        scope.rings = RINGS;
        scope.ringFilter = forkRingFilter;
        scope.ringsPossible = () =>
          forkRingFilter.possible(dbCtrl, budgetCtrl.showMonths);
        scope.isFiltered = () =>
          forkRingFilter.active(dbCtrl, budgetCtrl.showMonths);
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
          forkRingFilter.show("none"); // else the new one would stay hidden
          scope.panel.close();
        };
        scope.$watch("panel.open", () => {
          scope.adding.name = null;
        });
      },
    }),
  );
