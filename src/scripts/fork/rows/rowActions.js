// What can be done with transactions from the iPhone rows (swipeRow.js), the
// selection bar (selectionBar.js) and the edit popup (deleteTransaction.js).

import "./duplicate.js";
import flagDialogHtml from "./flagDialog.html?raw";

angular
  .module("financier")
  .factory(
    "forkRowActions",
    (
      $controller,
      $rootScope,
      forkDuplicate,
      forkImport,
      forkFlags,
      flagNames,
      ngDialog,
    ) => ({
      canConfirm: (list) => list.some(forkImport.isUnconfirmed),

      // The flags of a transaction (up to two, twoFlags.js).
      flagsOf: (transaction) => forkFlags.list(transaction),

      // False when every flag is hidden in the settings.
      canFlag: (budgetRecord) => flagNames.visible(budgetRecord).length > 0,

      confirm(list) {
        forkImport.confirm(list);
        $rootScope.$broadcast("account:deselectTransactions");
      },

      unflag(list) {
        list.forEach((transaction) => forkFlags.clear(transaction));
      },

      // Marks the copy: the next tap opens it.
      duplicate(list, accountCtrl, manager) {
        accountCtrl.selectedTransactions = forkDuplicate(list, manager);
        $rootScope.$broadcast("vsRepeatTrigger");
      },

      // Asks which one; a tap next to the popup changes nothing. A tap on a
      // flag sets it, or takes it away when the (first) transaction has it.
      // With two flags already set, the others are greyed out.
      flag(list, budgetRecord) {
        const scope = $rootScope.$new(true);
        const first = list[0];
        scope.flags = flagNames.visible(budgetRecord, forkFlags.list(first));
        scope.budgetRecord = budgetRecord;
        scope.current = forkFlags.list(first);
        scope.has = (color) => forkFlags.has(first, color);
        scope.full = (color) => forkFlags.full(first) && !scope.has(color);
        ngDialog
          .openConfirm({
            template: flagDialogHtml,
            scope,
            className: "ngdialog-theme-default modal fork-flag-dialog",
            closeByDocument: true,
          })
          .then(
            (color) => {
              const remove = forkFlags.has(first, color);
              list.forEach((transaction) => {
                if (forkFlags.has(transaction, color) === remove) {
                  forkFlags.toggle(transaction, color);
                }
              });
            },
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
