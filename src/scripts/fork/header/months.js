// Number of months in the budget view.
//
// - forkMonths: the choice of this device (localStorage) and what the current
//   width makes of it
// - fork-month-columns: on the budget table, replaces upstream's flex-months.
//   Measures the width and hides columns when the months get narrow. The
//   months fill the window, or keep a fixed width if the device chose that
//   (not with "Auto", not on the iPhone). Also tells the header where the
//   months begin
// - forkMonthName: the month above its columns
//
// The controls are in the header (monthControl.js), the choice of the column
// that stays is in the menu "Ansicht" (../viewMenu/).

import { isPhone } from "../mobileRows.js";
import {
  COLUMNS,
  countOptions,
  monthLayout,
  visibleColumns,
  widestTable,
} from "./monthLayout.js";

const COUNT_KEY = "forkMonths.count";
const COLUMN_KEY = "forkMonths.column";
const FIXED_KEY = "forkMonths.fixedWidth";

// Two columns: the budget and one of these.
const BESIDE_BUDGET = ["balance", "outflow"];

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
      fixed: localStorage.getItem(FIXED_KEY) === "true",
      canFix: false, // the fixed width would leave something free
      widest: null,
    };
    let size = null;

    function update() {
      if (size) {
        Object.assign(
          state,
          monthLayout(size.width, size.labelWidth, state.choice),
        );
        const widest = widestTable(state.count, size.labelWidth);
        state.canFix = !isPhone() && !!state.choice && widest < size.width;
        state.widest = state.canFix && state.fixed ? widest : null;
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
      toggleFixed() {
        state.fixed = !state.fixed;
        localStorage.setItem(FIXED_KEY, state.fixed);
        update();
      },
      columnChoices: () => (state.columns === 2 ? BESIDE_BUDGET : COLUMNS),
      shownColumn: () =>
        state.columns === 2 && state.column === "budget"
          ? "balance"
          : state.column,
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
      const app = table.closest(".app-view");
      const page = app.querySelector(".app-view__body");
      const measure = () => {
        forkMonths.measured(table.offsetWidth, label.offsetWidth);
        app.style.setProperty(
          "--fork-months-left",
          `${page.offsetLeft + label.offsetWidth}px`,
        );
      };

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
  }));
