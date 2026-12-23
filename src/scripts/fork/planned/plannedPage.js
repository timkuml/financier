// Page "Geplant" (sidebar, below "Konten"): all planned bookings of the next
// twelve months, foldable, by month or by category.
//
// Upstream hook: the link in src/views/appView.html (<li> with
// fork-planned-late for the number of overdue ones).

import plannedPageHtml from "./plannedPage.html?raw";
import {
  monthEnd,
  monthNumber,
  monthStart,
  toDate,
  today,
} from "./recurrence.js";

const VIEW = "forkPlannedView";
const MONTHS = 12;

angular
  .module("financier")
  .config(($stateProvider) => {
    $stateProvider.state("user.app.manager.view.planned", {
      url: "/planned",
      template: plannedPageHtml,
      controller: "forkPlannedCtrl as plannedCtrl",
    });
  })
  .controller(
    "forkPlannedCtrl",
    function (
      $scope,
      $state,
      $filter,
      $locale,
      $translate,
      forkDocs,
      forkPlanned,
      forkPlannedEditor,
    ) {
      const { dbCtrl } = $scope;
      const now = monthNumber(today());
      // Kept while the page is open: which groups are (not) folded.
      const open = {};
      const complete = {};

      this.byCategory = localStorage.getItem(VIEW) === "category";
      this.setByCategory = (value) => {
        this.byCategory = value;
        localStorage.setItem(VIEW, value ? "category" : "month");
        build();
      };

      const sum = (list, field = "value") =>
        list.reduce((total, e) => total + e[field], 0);

      const months = () =>
        Array.from({ length: MONTHS }, (_, i) => now + i)
          .map((number) => {
            const start = monthStart(number);
            const list = forkPlanned
              .entries(monthEnd(start))
              // overdue ones belong to the current month
              .filter((e) => number === now || e.date >= start);
            const monthly = list.filter((e) => e.plan.repeat === "month");
            // What comes every month would hide the special ones.
            const short =
              number !== now &&
              monthly.length > 0 &&
              monthly.length < list.length;
            return {
              id: start,
              name: $filter("date")(toDate(start), "MMMM yyyy"),
              entries: list,
              sum: sum(list, "effect"), // transfers cost nothing
              special: short
                ? list.filter((e) => e.plan.repeat !== "month")
                : null,
              hidden: monthly.length,
              openAtFirst: number === now,
            };
          })
          .filter((group) => group.entries.length);

      // Each series once, with its next day.
      const categories = () => {
        const order = Object.values(dbCtrl.masterCategories)
          .sort((a, b) => a.sort - b.sort)
          .flatMap((master) => master.categories)
          .map((c) => c.id);
        const rank = (id) => {
          const index = order.indexOf(id);
          return index === -1 ? order.length : index;
        };
        const groups = new Map();
        forkPlanned.next().forEach((entry) => {
          const { category, transferAccount } = entry.plan;
          const id = category || (transferAccount ? "transfer" : "none");
          if (!groups.has(id)) {
            groups.set(id, {
              id,
              name:
                id === "transfer"
                  ? $translate.instant("FORK_PLAN_TRANSFERS")
                  : id === "income"
                    ? $translate.instant("FORK_FILTER_INCOME")
                    : this.title(entry),
              entries: [],
              openAtFirst: true,
            });
          }
          groups.get(id).entries.push(entry);
        });
        return [...groups.values()]
          .map((group) => ({ ...group, sum: sum(group.entries) }))
          .sort((a, b) => rank(a.id) - rank(b.id));
      };

      const build = () => {
        this.groups = this.byCategory ? categories() : months();
      };

      this.isOpen = (group) =>
        group.id in open ? open[group.id] : !!group.openAtFirst;
      this.toggle = (group) => {
        open[group.id] = !this.isOpen(group);
      };
      this.visible = (group) =>
        group.special && !complete[group.id] ? group.special : group.entries;
      this.isShort = (group) => !!group.special && !complete[group.id];
      this.showAll = (group) => {
        complete[group.id] = true;
      };

      this.title = ({ plan, date }) =>
        plan.transferAccount && !plan.category
          ? dbCtrl.getAccountName(plan.transferAccount)
          : dbCtrl.getCategoryName(plan.category, toDate(date)) ||
            $translate.instant("FORK_PLAN_NO_CATEGORY");

      this.book = (entry) => forkPlanned.book(entry.plan);

      // The editor lives in the account view.
      this.edit = ({ plan }) => {
        forkPlannedEditor.remember(plan, $state.current.name);
        $state.go("user.app.manager.view.account", {
          accountId: plan.account,
        });
      };

      $scope.$watch(
        // the names of the months are loaded a moment after the page
        () =>
          `${forkDocs.state.version} ${today()} ${$translate.use()} ${$locale.id}`,
        build,
      );
    },
  )

  // Number of overdue bookings next to "Geplant" in the sidebar
  .directive("forkPlannedLate", (forkPlanned) => ({
    restrict: "E",
    template: `<aside class="fork-planned-late" ng-if="forkLate()" title="{{'FORK_PLAN_LATE' | translate}}">{{forkLate()}}</aside>`,
    link(scope) {
      scope.forkLate = forkPlanned.late;
    },
  }));
