// Jump from the outflow popover of the budget view to the transaction in its
// account: clicking a row opens the account, scrolls to the transaction and
// selects it, so it can be read at full width.
//
// Two small hooks in upstream templates:
// - src/scripts/directives/outflowTip.html: fork-transaction-link="transaction"
//   on each row of the popover.
// - src/views/account.html: <fork-focus-transaction> in the action row; it
//   picks up the transaction remembered by the click and focuses it.

angular.module("financier").factory("forkTransactionFocus", () => {
  let pendingId = null;

  return {
    set(id) {
      pendingId = id;
    },
    // Returns the remembered id once, then forgets it.
    take() {
      const id = pendingId;
      pendingId = null;
      return id;
    },
  };
});

angular
  .module("financier")
  .directive("forkTransactionLink", ($state, forkTransactionFocus) => ({
    restrict: "A",
    link(scope, element, attrs) {
      element.addClass("fork-transaction-link");

      element.on("click", (event) => {
        const trans = scope.$eval(attrs.forkTransactionLink);

        if (!trans || !trans.account) {
          return;
        }

        // The account view is set up synchronously by $state.go below and
        // clears its selection on any document click, so this click must
        // not bubble up to the document.
        event.stopPropagation();

        // Close the popover. Its content wrapper (parent of .outflow-tip)
        // closes the drop on Escape, see directives/outflowTip.js.
        const tip = element[0].closest(".outflow-tip");
        if (tip && tip.parentNode) {
          angular
            .element(tip.parentNode)
            .triggerHandler({ type: "keydown", which: 27 });
        }

        forkTransactionFocus.set(trans.id);

        scope.$apply(() => {
          $state.go("user.app.manager.view.account", {
            accountId: trans.account,
          });
        });
      });
    },
  }));

angular
  .module("financier")
  .directive(
    "forkFocusTransaction",
    ($timeout, $rootScope, forkTransactionFocus) => ({
      restrict: "E",
      link(scope, element) {
        const id = forkTransactionFocus.take();

        if (!id) {
          return;
        }

        const focus = (list, index) => {
          const ctrl = scope.accountCtrl;
          const trans = list[index];

          ctrl.editingTransaction = null;
          ctrl.selectedTransactionIndexes = [index];
          ctrl.selectedTransactions = [trans];

          // Wait until the view (and its virtual list) has its final size.
          $timeout(() => {
            const account = element[0].closest(".account");
            const listEl = account && account.querySelector(".virtual-list");

            if (!listEl) {
              return;
            }

            // forkTransactionHeight (mobileRows.js) knows the taller
            // iPhone cards; fall back to the original heights.
            const height =
              scope.forkTransactionHeight || scope.dbCtrl.getTransactionHeight;

            let offset = 0;
            for (let i = 0; i < index; i++) {
              offset += height(list[i]);
            }

            const rowHeight = height(trans);

            // Put the row in the middle of the list.
            listEl.scrollTop = Math.max(
              0,
              offset - (listEl.clientHeight - rowHeight) / 2,
            );

            $rootScope.$broadcast("vsRepeatTrigger");
          }, 50);
        };

        const stop = scope.$watchCollection("displayedTransactions", (list) => {
          if (!list) {
            return;
          }

          const index = list.findIndex((t) => t.id === id);

          if (index === -1) {
            return;
          }

          stop();
          focus(list, index);
        });

        // Give up if the transaction never shows up (e.g. deleted meanwhile).
        $timeout(stop, 5000, false);
      },
    }),
  );
