// Planned bookings on top of an account: those of the current month and the
// overdue ones, gray, with the balance after them in the heading.
//
// Upstream hook: <fork-planned-account> in src/views/account.html, between
// the editor of a new transaction and the list.

import plannedAccountHtml from "./plannedAccount.html?raw";
import { monthEnd, today } from "./recurrence.js";

const FOLDED = "forkPlannedFolded";

angular
  .module("financier")
  .directive(
    "forkPlannedAccount",
    ($state, forkDocs, forkPlanned, forkPlannedEditor) => ({
      restrict: "E",
      scope: true,
      template: plannedAccountHtml,
      link(scope) {
        const { accountCtrl, dbCtrl } = scope;
        const accountId = accountCtrl.accountId || null;

        const planned = (scope.planned = {
          entries: [],
          folded: localStorage.getItem(FOLDED) === "true",
          toggle() {
            planned.folded = !planned.folded;
            localStorage.setItem(FOLDED, planned.folded);
          },
          after: () =>
            accountCtrl.account.cache.balance +
            planned.entries.reduce((sum, e) => sum + e.effect, 0),
          open: (entry) =>
            forkPlannedEditor.open(accountCtrl, dbCtrl, entry.plan),
          book: (entry) => forkPlanned.book(entry.plan),
          // the other side of a transfer, seen from this account
          transfer: ({ plan }) =>
            plan.transferAccount && accountId === plan.transferAccount
              ? plan.account
              : plan.transferAccount,
        });

        scope.$watch(
          () => `${forkDocs.state.version} ${today()}`,
          () => {
            planned.entries = forkPlanned.entries(monthEnd(today()), accountId);
          },
        );

        // Coming from the page "Geplant": open the plan, go back afterwards.
        const { plan, origin } = forkPlannedEditor.take();
        if (plan) {
          forkPlannedEditor.open(accountCtrl, dbCtrl, plan);
          const stop = scope.$watch(
            () => !!accountCtrl.newTransaction,
            (editing, before) => {
              if (before && !editing) {
                stop();
                $state.go(origin);
              }
            },
          );
        }
      },
    }),
  );
