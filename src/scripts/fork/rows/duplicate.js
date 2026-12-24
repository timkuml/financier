// "Duplizieren": second button when swiping a card to the right (swipeRow.js),
// on the Mac in the menu "Bearbeiten".
//
// Upstream hook: fork-duplicate in
// src/scripts/directives/account/bulkEditTransactions.html.

angular
  .module("financier")
  .factory("forkDuplicate", (uuid, forkImport) => {
    // Everything stays, also date and flag. Not taken over: cleared and
    // reconciled (the bank does not know the copy) and the import data,
    // otherwise the copy would count as a booking from a screenshot.
    function copyOf(trans, changes) {
      const data = angular.copy(trans.toJSON());
      delete data._id;
      delete data._rev;
      data.splits.forEach((split) => {
        split.id = uuid();
        split.transfer = null;
      });
      const copy = new trans.constructor({
        ...data,
        cleared: false,
        reconciled: false,
        transfer: null,
        ...changes,
      });
      forkImport.markConfirmed(copy); // removes the red flag of the import
      delete copy.data.forkImport;
      delete copy.data.forkPlan;
      return copy;
    }

    // Both sides of a transfer point to each other; one can be a split.
    function connect(a, b) {
      a.transfer = b;
      a.data.transfer = b.id;
      b.transfer = a;
      b.data.transfer = a.id;
    }

    /**
     * @param {Array<Transaction>} list
     * @param {MonthManager} manager
     * @returns {Array<Transaction>} the copies, without the other sides of
     * transfers that were not in the list
     */
    return (list, manager) => {
      const copies = new Map(); // original -> copy
      const created = [];
      const create = (trans) => {
        const copy = copyOf(trans);
        copies.set(trans, copy);
        created.push(copy);
        return copy;
      };

      // Transactions with splits first: they bring along their other sides.
      const sorted = [...list].sort(
        (a, b) => b.splits.length - a.splits.length,
      );
      sorted.forEach((trans) => {
        if (copies.has(trans)) {
          return;
        }
        const copy = create(trans);
        trans.splits.forEach((split, i) => {
          if (split.transfer) {
            connect(copy.splits[i], create(split.transfer));
          }
        });

        const other = trans.transfer;
        if (other && other.constructorName === "SplitTransaction") {
          // Only this part of the split: becomes a plain transfer.
          const { category, memo, value } = other;
          const plain = copyOf(trans, {
            account: other.account,
            category,
            memo,
            value,
            flag: null,
            flag2: null,
            checkNumber: null,
          });
          created.push(plain);
          connect(copy, plain);
        } else if (other) {
          connect(copy, create(other));
        }
      });

      created.forEach((copy) => {
        manager.addTransaction(copy);
        copy.splits.forEach((split) => manager.addTransaction(split));
      });
      created.forEach((copy) => manager.saveFn(copy));

      return list.map((trans) => copies.get(trans));
    };
  })

  .directive("forkDuplicate", ($rootScope, forkDuplicate) => ({
    restrict: "A",
    link(scope, element) {
      element.on("click", (event) => {
        event.stopPropagation();
        scope.$apply(() => {
          // bound to the selection: marks the copies
          scope.bulkEditTransactions = forkDuplicate(
            scope.bulkEditTransactions,
            scope.manager,
          );
          scope.close();
          $rootScope.$broadcast("vsRepeatTrigger");
        });
      });
    },
  }));
