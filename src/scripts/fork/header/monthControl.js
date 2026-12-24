// Header, budget page only: <fork-month-control db-ctrl="...">.
// Previous/next month, the shown range (opens a year to pick from) and the
// number of months. In the year, a click starts the view at that month and
// keeps the number; drawing over several months shows exactly those.

import { isPhone } from "../mobileRows.js";
import { monthRange } from "./monthLayout.js";
import { attachPanel } from "./panel.js";
import monthControlHtml from "./monthControl.html?raw";

const addMonths = (date, n) =>
  new Date(date.getFullYear(), date.getMonth() + n, 1);

angular
  .module("financier")
  .directive("forkMonthControl", (forkMonths, $filter) => ({
    restrict: "E",
    scope: { dbCtrl: "<" },
    template: monthControlHtml,
    link(scope, element) {
      const format = (date, pattern) => $filter("date")(date, pattern);
      const short = (date) => format(date, "MMM").replace(/\./g, "");
      const year = (date) => format(date, "yy");

      const first = () => addMonths(new Date(scope.dbCtrl.currentMonth), 0);
      const last = () => addMonths(first(), forkMonths.state.count - 1);
      const show = (date) => {
        scope.dbCtrl.currentMonth = date;
      };

      scope.months = forkMonths.state;
      scope.options = forkMonths.options;
      scope.isPhone = isPhone;
      scope.choose = forkMonths.choose;
      scope.toggleFixed = forkMonths.toggleFixed;
      scope.isChosen = (count) =>
        forkMonths.state.choice
          ? forkMonths.state.choice === count
          : isPhone() && count === 1;

      scope.label = () => {
        const from = first();
        const to = last();
        if (forkMonths.state.count === 1) {
          return format(from, "MMMM yyyy");
        }
        return from.getFullYear() === to.getFullYear()
          ? `${short(from)} – ${short(to)} ${year(to)}`
          : `${short(from)} ${year(from)} – ${short(to)} ${year(to)}`;
      };

      scope.step = (n) => show(addMonths(first(), n));

      // ------------------------------------------------------ the year

      scope.panel = attachPanel(scope, element[0]);
      let drawn = null; // { from, to } while drawing

      function fill() {
        scope.cells = Array.from({ length: 12 }, (_, i) => {
          const date = new Date(scope.year, i, 1);
          return { date, name: short(date), id: `${scope.year}-${i}` };
        });
      }

      scope.toggle = () => {
        scope.year = first().getFullYear();
        fill();
        scope.panel.toggle();
      };
      scope.turn = (n) => {
        scope.year += n;
        fill();
      };
      scope.today = () => {
        show(addMonths(new Date(), 0));
        scope.panel.close();
      };

      const shown = () => {
        const range = drawn
          ? monthRange(drawn.from, drawn.to)
          : { start: first(), count: forkMonths.state.count };
        const single = drawn && range.count === 1;
        return {
          start: +range.start,
          end: +addMonths(
            range.start,
            Math.min(
              single ? forkMonths.state.count : range.count,
              forkMonths.state.max,
            ) - 1,
          ),
        };
      };
      scope.look = ({ date }) => {
        const { start, end } = shown();
        const now = addMonths(new Date(), 0);
        return {
          "fork-year__month--in": +date >= start && +date <= end,
          "fork-year__month--first": +date === start,
          "fork-year__month--last": +date === end,
          "fork-year__month--today": +date === +now,
        };
      };

      function finish(from, to) {
        const { start, count } = monthRange(from, to);
        if (count > 1) {
          forkMonths.choose(Math.min(count, forkMonths.state.max));
        }
        show(start);
        scope.panel.close();
      }

      const cellAt = (event) => {
        const hit = document.elementFromPoint(event.clientX, event.clientY);
        const button = hit && hit.closest(".fork-year__month");
        return button && element[0].contains(button)
          ? scope.cells[Number(button.dataset.index)]
          : null;
      };

      element.on("pointerdown", (event) => {
        const cell = event.button === 0 && cellAt(event);
        if (cell) {
          event.preventDefault(); // no text selection while drawing
          scope.$apply(() => {
            drawn = { from: cell.date, to: cell.date };
          });
        }
      });

      const onMove = (event) => {
        const cell = drawn && cellAt(event);
        if (cell && +cell.date !== +drawn.to) {
          scope.$apply(() => {
            drawn.to = cell.date;
          });
        }
      };
      const onUp = () => {
        if (!drawn) {
          return;
        }
        const { from, to } = drawn;
        scope.$apply(() => {
          drawn = null;
          // A single month is left to the click that follows. Closing here
          // would let that click land on the table below.
          if (+from !== +to) {
            finish(from, to);
          }
        });
      };
      const onCancel = () => {
        if (drawn) {
          scope.$apply(() => {
            drawn = null;
          });
        }
      };

      scope.pick = ({ date }) => finish(date, date);

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onCancel);
      scope.$on("$destroy", () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onCancel);
      });
    },
  }))

  // 1 2 3 4 6 Auto and the switch between filling the window and a fixed
  // width, in the header and (narrow windows) in the year panel.
  .directive("forkMonthCount", () => ({
    restrict: "E",
    template: `
      <span class="fork-count__label">{{'FORK_MONTHS' | translate}}</span>
      <button
        type="button"
        class="fork-count__button"
        ng-repeat="count in options() track by count"
        ng-class="{'fork-count__button--on': isChosen(count)}"
        ng-disabled="count > months.max"
        ng-click="choose(count)"
      >{{count}}</button>
      <button
        type="button"
        class="fork-count__button"
        ng-if="!isPhone()"
        ng-class="{'fork-count__button--on': !months.choice}"
        ng-click="choose(null)"
        title="{{'FORK_MONTHS_AUTO_HINT' | translate}}"
      >{{'FORK_MONTHS_AUTO' | translate}}</button>
      <button
        type="button"
        class="fork-count__button fork-count__fill"
        ng-if="!isPhone()"
        ng-class="{'fork-count__button--on': months.canFix && !months.fixed}"
        ng-disabled="!months.canFix"
        ng-click="toggleFixed()"
        aria-pressed="{{!months.canFix || !months.fixed}}"
        title="{{'FORK_MONTHS_FILL' | translate}}"
      ><i class="fa fa-arrows-h"></i></button>`,
  }));
