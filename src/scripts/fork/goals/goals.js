// Goals: what a category needs this month, shown as a ring in the category
// column and as "+30" in the budget cell. The calculation is in need.js.
//
// A category with planned spending has a goal by itself ("Geplante"). An own
// one is stored in a document per category (docs.js):
//   { mode: "planned" | "own" | "both" | "off", type, amount, date }
//   type: "month" (every month) | "fill" (fill up to) | "date" (by a day)
//
// Upstream hooks in src/views/budget.html: <fork-goal-ring> next to the
// note icon, <fork-goal-missing> in the budget cell, fork-goal-pill on the
// amount in "Verfügbar"; <fork-category-goal> in directives/rename.html.

import { isOpen, needWithGoal } from "./need.js";
import {
  monthEnd,
  monthNumber,
  monthStart,
  today,
} from "../planned/recurrence.js";

const KIND = "forkgoal";
const HORIZON_END = 11; // months after the first one

angular
  .module("financier")
  .factory("forkGoals", ($rootScope, forkDocs, forkPlanned) => {
    const NONE = { mode: "planned", type: "month", amount: 0, date: null };

    const get = (id) => ({ ...NONE, ...forkDocs.get(KIND, id) });

    // Booked planned spending: month -> category -> amount. Counted once per
    // digest, the transactions tell nobody about their changes.
    let booked = null;
    function bookedIn(dbCtrl, month, category) {
      if (!booked) {
        booked = new Map();
        $rootScope.$$postDigest(() => {
          booked = null;
        });
        Object.values(dbCtrl.manager.transactions).forEach((trans) => {
          const parent = trans.transaction || trans; // split -> transaction
          if (!parent.data.forkPlan || !trans.category || trans.value >= 0) {
            return;
          }
          const { month: date } = trans;
          const key = `${date.getFullYear() * 12 + date.getMonth()} ${trans.category}`;
          booked.set(key, (booked.get(key) || 0) - trans.value);
        });
      }
      return booked.get(`${monthNumber(month)} ${category}`) || 0;
    }

    /**
     * @param {object} dbCtrl
     * @param {Month} month
     * @param {string} id - of the category
     * @param {object} [goal] - instead of the stored one (window)
     * @returns {?object} null without a goal and for past months
     */
    function info(dbCtrl, month, id, goal = get(id)) {
      const now = monthStart(monthNumber(today()));
      if (month.date < now || goal.mode === "off") {
        return null;
      }
      const withPlanned = goal.mode !== "own";
      const own = goal.mode !== "planned" && goal.amount > 0 ? goal : null;

      const first = monthNumber(month.date);
      const all =
        forkPlanned
          .spending(monthEnd(monthStart(first + HORIZON_END)))
          .get(id) || [];
      const isEarlier = ({ date }) =>
        month.date > now && monthNumber(date) < first;
      const paid = withPlanned ? bookedIn(dbCtrl, month.date, id) : 0;
      const items = withPlanned ? all.filter((i) => !isEarlier(i)) : [];
      const ownOpen = own && isOpen(own, month.date);

      if (!items.length && !paid && !ownOpen) {
        return null;
      }

      // Later months: what is planned until then will be gone.
      const { rolling = 0, balance = 0 } = month.categoryCache[id] || {};
      const before = withPlanned
        ? all.filter(isEarlier).reduce((sum, i) => sum + i.amount, 0)
        : 0;
      const carry = before ? Math.max(rolling - before, 0) : rolling;

      const {
        need,
        planned,
        own: ownNeed,
      } = needWithGoal({
        month: month.date,
        items: paid ? [...items, { date: month.date, amount: paid }] : items,
        carry,
        goal: ownOpen ? own : null,
      });
      const budget = (month.categories[id] || {}).budget || 0;
      const missing = Math.max(0, need - budget);

      const due = items.reduce(
        (first, i) => (!first || i.date < first ? i.date : first),
        ownOpen && own.type === "date" ? own.date : null,
      );
      return {
        need,
        planned,
        own: ownNeed,
        carry,
        missing,
        balance,
        due,
        type: ownOpen ? own.type : null,
        part: need ? Math.min(1, Math.max(0, budget / need)) : 1,
        color: balance < 0 ? "red" : missing ? "yellow" : "green",
      };
    }

    // The ring belongs to the current month, or to the first one shown when
    // looking further ahead.
    function monthOf(dbCtrl, count) {
      const months = dbCtrl.months.slice(0, count || 1);
      const now = monthStart(monthNumber(today()));
      return months.find((m) => m.date === now) || months[0];
    }

    return {
      get,
      info,
      monthOf,
      hasOwn: (id) => !!forkDocs.get(KIND, id),
      save(id, { mode, type, amount, date }) {
        const known = forkDocs.get(KIND, id);
        if (mode === "planned") {
          return known && forkDocs.remove(known);
        }
        return forkDocs.save(KIND, { mode, type, amount, date }, id);
      },
    };
  })

  .directive("forkGoalRing", ($rootScope, forkGoals, forkGoalWindow) => ({
    restrict: "E",
    scope: true,
    template: `
      <button
        type="button"
        class="fork-ring fork-ring--{{goal.color}}"
        ng-if="goal"
        title="{{'FORK_GOAL' | translate}}"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <circle class="fork-ring__back" cx="8" cy="8" r="5.5" />
          <circle
            class="fork-ring__part"
            cx="8" cy="8" r="5.5"
            pathLength="100"
            ng-attr-stroke-dasharray="{{goal.dash}} 200"
          />
        </svg>
      </button>`,
    link(scope, element) {
      const month = () =>
        forkGoals.monthOf(scope.dbCtrl, scope.budgetCtrl.showMonths);

      scope.$watch(
        () => {
          const info = forkGoals.info(scope.dbCtrl, month(), scope.category.id);
          return info
            ? `${info.color} ${info.color === "yellow" ? Math.round(info.part * 100) : 100}`
            : "";
        },
        (text) => {
          const [color, dash] = text.split(" ");
          scope.goal = text ? { color, dash } : null;
        },
      );
      element.on("click", (event) => {
        event.stopPropagation();
        $rootScope.$broadcast("drop:close");
        scope.$apply(() =>
          forkGoalWindow(scope.dbCtrl, month(), scope.category),
        );
      });
    },
  }))

  // "+30" in the budget cell; short, because the cell is narrow.
  .directive("forkGoalMissing", ($filter, forkGoals) => ({
    restrict: "E",
    link(scope, element) {
      scope.$watch(
        () => {
          const info = forkGoals.info(
            scope.dbCtrl,
            scope.month,
            scope.category.id,
          );
          return info ? info.missing : 0;
        },
        (missing) => {
          const unit = Math.pow(10, scope.dbCtrl.currencyDigits);
          element.text(
            missing
              ? `+${$filter("number")(
                  missing / unit,
                  missing % unit ? scope.dbCtrl.currencyDigits : 0,
                )}`
              : "",
          );
        },
      );
    },
  }))

  // Yellow while something is missing.
  .directive("forkGoalPill", (forkGoals) => ({
    restrict: "A",
    link(scope, element) {
      scope.$watch(
        () => {
          const info = forkGoals.info(
            scope.dbCtrl,
            scope.month,
            scope.category.id,
          );
          return !!info && info.color === "yellow";
        },
        (yellow) =>
          element.toggleClass("fork-available__pill--missing", yellow),
      );
    },
  }))

  // In the popup of the category name: the way to a first goal.
  .directive("forkCategoryGoal", ($rootScope, forkGoals, forkGoalWindow) => ({
    restrict: "E",
    scope: true,
    template: `
      <button
        type="button"
        class="button button--link fork-category-hide"
        ng-click="openGoal()"
      >
        <i class="fa fa-bullseye"></i> {{'FORK_GOAL_SET' | translate}}
      </button>`,
    link(scope) {
      const { id, dbCtrl } = scope.forkCategory;
      scope.openGoal = () => {
        $rootScope.$broadcast("drop:close");
        const now = monthStart(monthNumber(today()));
        const month =
          dbCtrl.months[0].date > now
            ? dbCtrl.months[0]
            : dbCtrl.manager.getMonth(new Date());
        forkGoalWindow(dbCtrl, month, dbCtrl.categories[id]);
      };
    },
  }));
