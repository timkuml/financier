// What can be done with transactions from the iPhone rows (swipeRow.js), the
// selection bar (selectionBar.js) and the edit popup (deleteTransaction.js).

import flagDialogHtml from "./flagDialog.html?raw";

angular
  .module("financier")
  .factory(
    "forkRowActions",
    ($controller, $rootScope, forkImport, flags, ngDialog) => ({
      canConfirm: (list) => list.some(forkImport.isUnconfirmed),

      confirm(list) {
        forkImport.confirm(list);
        $rootScope.$broadcast("account:deselectTransactions");
      },

      unflag(list) {
        list.forEach((transaction) => {
          transaction.flag = null;
        });
      },

      // Asks which one; a tap next to the popup changes nothing.
      flag(list, budgetRecord) {
        const scope = $rootScope.$new(true);
        scope.flags = flags;
        scope.budgetRecord = budgetRecord;
        ngDialog
          .openConfirm({
            template: flagDialogHtml,
            scope,
            className: "ngdialog-theme-default modal fork-flag-dialog",
            closeByDocument: true,
          })
          .then(
            (color) =>
              list.forEach((transaction) => {
                transaction.flag = color;
              }),
            () => {},
          )
          .finally(() => scope.$destroy());
      },

      // The upstream code behind "Bearbeiten → Löschen", including its
      // questions about reconciled transactions and split transfers.
      remove(list, dbCtrl, event) {
        const scope = $rootScope.$new(true);
        scope.manager = dbCtrl.manager;
        scope.payees = dbCtrl.payees;
        scope.stopPropagation = (e) => e.stopPropagation();
        scope.close = () => scope.$destroy();
        $controller("bulkEditTransactionsCtrl", { $scope: scope }).removeAll(
          list.slice(),
          event,
        );
      },
    }),
  );
