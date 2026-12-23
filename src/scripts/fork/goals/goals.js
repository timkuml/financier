// Goals: how far a category is and what it needs, shown as a ring in the category
// column and as "+30" in the budget cell. The ring stands for the whole goal,
// "+30" and the yellow amount for the month. The calculation is in need.js.
//
// A category with planned spending has a goal by itself ("Geplante"). An own
// one is stored in a document per category (docs.js):
//   { mode: "planned" | "own" | "both" | "off", type, amount, date }
//   type: "month" (every month) | "fill" (fill up to) | "date" (by a day)
//
// Upstream hooks in src/views/budget.html: <fork-goal-ring> next to the
// note icon, <fork-goal-missing> in the budget cell, fork-goal-pill on the
// amount in "Verfügbar"; <fork-category-goal> in directives/rename.html.

import { HORIZON, forecast, progress } from "./need.js";
import {
  monthEnd,
  monthNumber,
  monthStart,
  today,
} from "../planned/recurrence.js";

const KIND = "forkgoal";
const PATH_LENGTH = 12; // columns in the window

angular
  .module("financier")
  .factory("forkGoals", ($rootScope, forkDocs, forkPlanned) => {
    const NONE = { mode: "planned", type: "month", amount: 0, date: null };

    const get = (id) => ({ ...NONE, ...forkDocs.get(KIND, id) });

    // Kept until the end of the digest, the budget and the transactions tell
    // nobody here about their changes. Outside of it nothing is kept: there
    // the data may change between two calls.
    let kept = null;
    function keep(key, create) {
      if ($rootScope.$$phase !== "$digest") {
        return create();
      }
      if (!kept) {
        kept = new Map();
        $rootScope.$$postDigest(() => {
          kept = null;
        });
      }
      if (!kept.has(key)) {
        kept.set(key, create());
      }
      return kept.get(key);
    }

    // Booked planned spending: month and category -> amount.
    const booked = (dbCtrl) =>
      keep("booked", () => {
        const sums = new Map();
        Object.values(dbCtrl.manager.transactions).forEach((trans) => {
          const parent = trans.transaction || trans; // split -> transaction
          if (!parent.data.forkPlan || !trans.category || trans.value >= 0) {
            return;
          }
          const { month: date } = trans;
          const key = `${date.getFullYear() * 12 + date.getMonth()} ${trans.category}`;
          sums.set(key, (sums.get(key) || 0) - trans.value);
        });
        return sums;
      });

    // From the current month (or the first one of the budget) to `last`.
    function months(dbCtrl, last, id, goal) {
      const all = dbCtrl.manager.months;
      const first = Math.max(
        monthNumber(today()),
        all.length ? monthNumber(all[0].date) : 0,
      );
      const offset = all.length ? monthNumber(all[0].date) : first;
      const withPlanned = goal.mode !== "own";
      const paid = withPlanned ? booked(dbCtrl) : new Map();

      return forecast({
        first,
        count: last - first + 1,
        goal: goal.mode !== "planned" && goal.amount > 0 ? goal : null,
        items: withPlanned
          ? forkPlanned
              .spending(monthEnd(monthStart(last + HORIZON - 1)))
              .get(id) || []
          : [],
        real(number) {
          const month = all[number - offset];
          if (!month) {
            return null;
          }
          const { rolling = 0, balance = 0 } = month.categoryCache[id] || {};
          return {
            rolling,
            balance,
            budget: (month.categories[id] || {}).budget || 0,
            zero: (month.categories[id] || {}).forkZero,
            paid: paid.get(`${number} ${id}`) || 0,
          };
        },
      });
    }

    /**
     * @param {object} dbCtrl
     * @param {Month} month
     * @param {string} id - of the category
     * @param {object} [draft] - instead of the stored goal (window)
     * @returns {?object} null without a goal and for past months
     */
    function info(dbCtrl, month, id, draft) {
      const goal = draft || get(id);
      if (
        month.date < monthStart(monthNumber(today())) ||
        goal.mode === "off"
      ) {
        return null;
      }
      const create = () =>
        months(dbCtrl, monthNumber(month.date), id, goal).pop();
      const entry = draft ? create() : keep(`${month.date} ${id}`, create);
      if (!entry || !(entry.items.length || entry.paid || entry.goal)) {
        return null;
      }

      const { goal: own, items, balance, missing } = entry;
      return {
        need: entry.need,
        planned: entry.planned,
        own: entry.own,
        carry: entry.carry,
        missing,
        zero: entry.zero,
        balance,
        due: items.reduce(
          (first, i) => (!first || i.date < first ? i.date : first),
          own && own.type === "date" ? own.date : null,
        ),
        type: own ? own.type : null,
        progress: progress(entry),
        color: balance < 0 ? "red" : missing ? "yellow" : "green",
      };
    }

    /**
     * The way to a goal by a day: one entry per month, at most twelve.
     * @returns {?Array<{month: string, real: number, level: number}>} null if
     *   planned bookings take money out on the way, or for one month only
     */
    function path(dbCtrl, id, goal) {
      if (goal.mode === "off" || goal.type !== "date" || !goal.date) {
        return null;
      }
      const list = months(dbCtrl, monthNumber(goal.date), id, goal);
      if (
        list.length < 2 ||
        !list[0].goal ||
        list.some((e) => e.items.length || e.paid)
      ) {
        return null;
      }
      const step = Math.ceil(list.length / PATH_LENGTH);
      return list
        .filter((e, i) => (list.length - 1 - i) % step === 0)
        .map(({ month, balance, level }) => ({
          month,
          level,
          real: Math.max(0, Math.min(balance, level)),
        }));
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
      path,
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
            ? `${info.balance < 0 ? "red" : "green"} ${Math.floor(info.progress.part * 100)}`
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
  .directive("forkGoalMissing", ($filter, $locale, forkGoals) => ({
    restrict: "E",
    link(scope, element) {
      const missingAmount = () => {
        const info = forkGoals.info(
          scope.dbCtrl,
          scope.month,
          scope.category.id,
        );
        return info ? info.missing : 0;
      };
      // The decimal separator of the locale may arrive later.
      scope.$watchGroup([missingAmount, () => $locale.id], ([missing]) => {
        const unit = Math.pow(10, scope.dbCtrl.currencyDigits);
        element.text(
          missing
            ? `+${$filter("number")(
                missing / unit,
                missing % unit ? scope.dbCtrl.currencyDigits : 0,
              )}`
            : "",
        );
      });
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
