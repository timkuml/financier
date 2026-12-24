// Number of months in the budget view.
//
// - forkMonths: the choice of this device (localStorage) and what the current
//   width makes of it
// - fork-month-columns: on the budget table, replaces upstream's flex-months.
//   Measures the width, hides columns when the months get narrow and keeps
//   a few months from filling the whole window (not on the iPhone)
// - forkMonthName: the month above its columns
// - <fork-column-switch>: picks the column that stays
//
// The controls are in the header: monthControl.js.

import { isPhone } from "../mobileRows.js";
import { attachPanel } from "./panel.js";
import {
  COLUMNS,
  countOptions,
  monthLayout,
  visibleColumns,
  widestTable,
} from "./monthLayout.js";

const COUNT_KEY = "forkMonths.count";
const COLUMN_KEY = "forkMonths.column";

const COLUMN_LABELS = {
  budget: "BUDGETED",
  outflow: "OUTFLOWS",
  balance: "FORK_AVAILABLE",
};

angular
  .module("financier")
  .factory("forkMonths", ($rootScope) => {
    const storedColumn = localStorage.getItem(COLUMN_KEY);
    const state = {
      choice: Number(localStorage.getItem(COUNT_KEY)) || null,
      column: COLUMNS.includes(storedColumn) ? storedColumn : "balance",
      count: 1,
      max: 1,
      columns: 3,
      widest: null,
    };
    let size = null;

    function update() {
      if (size) {
        Object.assign(
          state,
          monthLayout(size.width, size.labelWidth, state.choice),
        );
        state.widest = isPhone()
          ? null
          : widestTable(state.count, size.labelWidth);
        $rootScope.$emit("budget:columns", state.count);
      }
    }

    return {
      state,
      options: () => countOptions(isPhone(), state.choice),
      choose(count) {
        state.choice = count;
        if (count) {
          localStorage.setItem(COUNT_KEY, count);
        } else {
          localStorage.removeItem(COUNT_KEY);
        }
        update();
      },
      showColumn(column) {
        state.column = column;
        localStorage.setItem(COLUMN_KEY, column);
      },
      measured(width, labelWidth) {
        size = { width, labelWidth };
        update();
      },
    };
  })

  // "Dezember 2026", or "Dez 26" when the months are narrow.
  .filter("forkMonthName", ($filter, forkMonths) => {
    const name = (id) =>
      forkMonths.state.columns === 1
        ? $filter("date")(id, "MMM yy").replace(/\./g, "")
        : $filter("date")(id, "MMMM yyyy");
    name.$stateful = true;
    return name;
  })

  .directive("forkMonthColumns", (forkMonths) => ({
    restrict: "A",
    link(scope, element) {
      const table = element[0];
      const label = table.querySelector(".budget__category-label");
      const measure = () =>
        forkMonths.measured(table.offsetWidth, label.offsetWidth);

      measure();

      // Also notices a hidden or resized sidebar and a wider category column.
      const observer = new ResizeObserver(() => {
        // Leaving the page: no width, nothing to lay out.
        if (table.offsetWidth) {
          scope.$applyAsync(measure);
        }
      });
      observer.observe(table);
      observer.observe(label);
      scope.$on("$destroy", () => observer.disconnect());

      scope.$watch(
        () => forkMonths.state.widest,
        (widest) => {
          table.style.setProperty(
            "--fork-widest",
            widest ? `${widest}px` : "none",
          );
        },
      );

      scope.$watch(
        () => `${forkMonths.state.columns} ${forkMonths.state.column}`,
        () => {
          const { columns, column } = forkMonths.state;
          const shown = visibleColumns(columns, column);
          element.toggleClass("fork-months--two", columns === 2);
          element.toggleClass("fork-months--one", columns === 1);
          COLUMNS.forEach((name) =>
            element.toggleClass(
              `fork-months--no-${name}`,
              !shown.includes(name),
            ),
          );
        },
      );
    },
  }))

  .directive("forkColumnSwitch", (forkMonths, $translate) => ({
    restrict: "E",
    scope: {},
    template: `
      <div class="fork-column-switch" ng-if="months.columns < 3">
        <button
          type="button"
          class="fork-column-switch__button"
          ng-click="panel.toggle()"
          aria-expanded="{{panel.open}}"
          title="{{'FORK_MONTHS_COLUMN' | translate}}"
        >
          {{label(current())}} <i class="fa fa-angle-down"></i>
        </button>
        <div class="fork-panel fork-panel--menu" ng-if="panel.open">
          <button
            type="button"
            class="fork-panel__item"
            ng-repeat="column in choices() track by column"
            ng-click="pick(column)"
          >
            <i class="fa fa-fw" ng-class="{'fa-check': column === current()}"></i>
            {{label(column, true)}}
          </button>
        </div>
      </div>`,
    link(scope, element) {
      scope.months = forkMonths.state;
      scope.panel = attachPanel(scope, element[0]);

      const both = () => forkMonths.state.columns === 2;
      const BOTH = ["balance", "outflow"];

      scope.choices = () => (both() ? BOTH : COLUMNS);
      scope.current = () =>
        both() && forkMonths.state.column === "budget"
          ? "balance"
          : forkMonths.state.column;
      scope.label = (column, long) => {
        const name = $translate.instant(COLUMN_LABELS[column]);
        return both() && long
          ? `${$translate.instant(COLUMN_LABELS.budget)} + ${name}`
          : name;
      };
      scope.pick = (column) => {
        forkMonths.showColumn(column);
        scope.panel.close();
      };
    },
  }));
