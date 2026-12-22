// What can be done with transactions from the iPhone rows (swipeRow.js), the
// selection bar (selectionBar.js) and the edit popup (deleteTransaction.js).

angular
  .module("financier")
  .factory("forkRowActions", ($controller, $rootScope, forkImport) => ({
    canConfirm: (list) => list.some(forkImport.isUnconfirmed),

    confirm(list) {
      forkImport.confirm(list);
      $rootScope.$broadcast("account:deselectTransactions");
    },

    canUnflag: (list) => list.some((transaction) => transaction.flag),

    unflag(list) {
      list.forEach((transaction) => {
        transaction.flag = null;
      });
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
  }));
