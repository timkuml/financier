// iPhone: trash can at the top right of the edit popup, next to C or lock.
// Asks first; hidden for new transactions.
//
// Upstream hook: fork-delete-transaction in transactionEditor.html.

import confirmHtml from "./confirmDelete.html?raw";

angular
  .module("financier")
  .directive(
    "forkDeleteTransaction",
    (ngDialog, forkRowActions, forkPlanned) => ({
      restrict: "A",
      link(scope, element) {
        element.on("click", (event) => {
          event.stopPropagation();
          const { transaction } = scope.transactionCtrl;
          const { dbCtrl } = scope;
          const remove = () => {
            if (transaction.forkPlan) {
              forkPlanned.remove(transaction.forkPlan);
              scope.accountCtrl.stopEditing();
            } else {
              forkRowActions.remove([transaction], dbCtrl, event);
            }
          };

          scope.$apply(() => {
            // These have their own question (or cannot be deleted here).
            if (
              transaction.reconciled ||
              forkPlanned.asks(transaction.forkPlan) ||
              (transaction.transfer && transaction.transfer.transaction)
            ) {
              remove();
              return;
            }
            ngDialog
              .openConfirm({
                template: confirmHtml,
                className:
                  "ngdialog-theme-default ngdialog-theme-default--danger modal",
                // The popup stays open: no click reaches the document.
                controller: "cancelClickCtrl",
              })
              .then(remove, () => {});
          });
        });
      },
    }),
  );
