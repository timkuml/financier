// Shows or hides the rows of the budget by their goal ring. The four buttons
// are in the menu "Ansicht" (../viewMenu/), each one switches its rows on or
// off. Only the display changes, all sums keep counting everything.
//
// Every category belongs to exactly one kind:
//   none: no ring | red: overdrawn | part: on the way, also empty | full
//
// Past months have no rings, so nothing is hidden while only those are shown.
//
// Upstream hooks in src/views/budget.html: fork-ring-filter on the table,
// fork-ring-category on each row, <fork-ring-empty> above the rows. Groups
// with nothing left to show: fork-hidden-group in ../hiddenCategories.js.

const STORAGE_KEY = "forkRings.hidden";
const KINDS = ["none", "red", "part", "full"];

angular
  .module("financier")
  .factory("forkRingFilter", (forkGoals) => {
    // Per device.
    const hidden = new Set(
      (localStorage.getItem(STORAGE_KEY) || "")
        .split(",")
        .filter((kind) => KINDS.includes(kind)),
    );
    const store = () => localStorage.setItem(STORAGE_KEY, [...hidden].join());

    function kind(dbCtrl, count, id) {
      const ring = forkGoals.ring(dbCtrl, count, id);
      if (!ring) {
        return "none";
      }
      if (ring.color === "red") {
        return "red";
      }
      return ring.percent < 100 ? "part" : "full";
    }

    const possible = (dbCtrl, count) => forkGoals.hasRings(dbCtrl, count);
    const active = (dbCtrl, count) => !!hidden.size && possible(dbCtrl, count);

    return {
      KINDS,
      possible,
      active,
      isOn: (name) => !hidden.has(name),
      toggle(name) {
        if (!hidden.delete(name)) {
          hidden.add(name);
        }
        store();
      },
      show(name) {
        hidden.delete(name);
        store();
      },
      showAll() {
        hidden.clear();
        store();
      },
      isGone: (dbCtrl, count, id) =>
        active(dbCtrl, count) && hidden.has(kind(dbCtrl, count, id)),
      // A group without categories goes with the ones without a ring.
      isEmptyGroupGone: (dbCtrl, count) =>
        active(dbCtrl, count) && hidden.has("none"),
    };
  })

  // A new category has no goal yet. It has to be seen, see add-category in
  // budget.html.
  .directive("forkRingFilter", (forkRingFilter) => ({
    restrict: "A",
    link: {
      pre(scope) {
        scope.forkRingFilter = forkRingFilter;
      },
    },
  }))

  .directive("forkRingCategory", (forkRingFilter) => ({
    restrict: "A",
    link(scope, element, attrs) {
      scope.$watch(
        () =>
          forkRingFilter.isGone(
            scope.dbCtrl,
            scope.budgetCtrl.showMonths,
            scope.$eval(attrs.forkRingCategory),
          ),
        (gone) => element.toggleClass("fork-category--gone-ring", gone),
      );
    },
  }))

  .directive("forkRingEmpty", (forkRingFilter, forkDone, hiddenCategories) => ({
    restrict: "E",
    scope: true,
    template: `
      <div class="fork-ring-empty" ng-if="isEmpty()">
        <p>{{'FORK_RING_EMPTY' | translate}}</p>
        <button type="button" ng-click="showAll()">
          {{'FORK_RING_ALL' | translate}}
        </button>
      </div>`,
    link(scope) {
      const { dbCtrl, budgetCtrl } = scope;

      scope.showAll = forkRingFilter.showAll;
      scope.isEmpty = () => {
        const count = budgetCtrl.showMonths;
        const months = dbCtrl.months.slice(0, count);
        return (
          forkRingFilter.active(dbCtrl, count) &&
          Object.keys(dbCtrl.categories).every(
            (id) =>
              forkRingFilter.isGone(dbCtrl, count, id) ||
              forkDone.isGone(dbCtrl, id) ||
              !hiddenCategories.visible(dbCtrl.budgetRecord, id, months),
          )
        );
      };
    },
  }));
