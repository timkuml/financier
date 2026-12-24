// Daily bookings (a contract that takes 0,99 € every day) book themselves.
//
// Their transactions are never saved: they follow from the plan and the date
// alone, one row per month that grows every day, or one row per day. So no
// two devices can book the same day twice, however long they were offline,
// and nothing is missing after days without opening the app. They are in the
// accounts like all others, so balances, budget and reports count them.
//
// They can't be changed one by one: a tap opens the plan.
//
// Upstream hooks: `forkDaily` in accountCtrl.js (tap, selection) and
// account.html (class of the row).

import { bookedGroups, isDaily, today } from "./recurrence.js";
import { times } from "./planned.js";

// What the upstream code sets for whole lists of transactions, e.g. when
// an account is reconciled.
const FIXED = ["cleared", "reconciled", "flag", "flag2"];

angular
  .module("financier")
  .factory(
    "forkDailyBookings",
    ($rootScope, $timeout, $filter, $locale, forkPlanned) => {
      function add(manager, dbCtrl, plan, { date, count }) {
        const sum = times(plan, count);
        const days =
          plan.single || count === 1
            ? null
            : `${count} × ${$filter("forkMoney")(Math.abs(plan.value), dbCtrl)}`;
        const created = forkPlanned.build(
          {
            ...sum,
            memo: [plan.memo, days].filter(Boolean).join(" · ") || null,
          },
          { value: sum.value, date },
        );
        created.forEach((trans) => {
          trans.data.cleared = true; // the bank has it already
          trans.forkDaily = plan;
          FIXED.forEach((name) => {
            const value = trans[name];
            Object.defineProperty(trans, name, { get: () => value, set() {} });
          });
          [trans, ...trans.splits].forEach((t) => {
            manager.addTransaction(t);
            t.subscribe(null); // never saved
          });
        });
        return created[0];
      }

      return {
        /** Brings the transactions in line with the plans and the date. */
        update(dbCtrl) {
          const { manager } = dbCtrl;
          const before = (manager.forkDaily = manager.forkDaily || new Map());
          const wanted = new Map();
          forkPlanned
            .all()
            .filter(isDaily)
            .forEach((plan) =>
              bookedGroups(plan).forEach((group) =>
                wanted.set(JSON.stringify([plan, group, $locale.id]), {
                  plan,
                  group,
                }),
              ),
            );

          // Old ones first, new ones with the next digest: the table only
          // notices a new number of rows.
          const old = [...before.keys()].filter((key) => !wanted.has(key));
          if (old.length) {
            old.forEach((key) => {
              manager.removeTransaction(before.get(key));
              before.delete(key);
            });
            $timeout(() => this.update(dbCtrl));
          } else {
            wanted.forEach(({ plan, group }, key) => {
              if (!before.has(key)) {
                before.set(key, add(manager, dbCtrl, plan, group));
              }
            });
          }
          $rootScope.$broadcast("vsRepeatTrigger");
        },
      };
    },
  )
  .run(($rootScope, $locale, forkDocs, forkPlanned, forkDailyBookings) => {
    // The plans, the date, and accounts that a sync brings after their plan
    $rootScope.$watch(
      () => {
        const dbCtrl = forkPlanned.budget();
        return dbCtrl
          ? [
              dbCtrl.budgetRecord.id,
              forkDocs.state.version,
              today(),
              $locale.id, // loaded a moment later, for the amount in the memo
              dbCtrl.manager.accounts.length,
              !!dbCtrl.manager.forkDaily, // the budget was loaded again
            ].join(" ")
          : "";
      },
      (key) => {
        if (key) {
          forkDailyBookings.update(forkPlanned.budget());
        }
      },
    );

    // The app was in the background over midnight.
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        $rootScope.$applyAsync();
      }
    });
  });
