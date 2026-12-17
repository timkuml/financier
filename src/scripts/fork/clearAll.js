// "Alle abgleichen" toggle in the action row of the account view.
// Marks every visible (search-filtered) transaction as cleared ("C").
// When they already all are, a second click removes the mark again.
// Always shown; grayed out and disabled when there is nothing to clear.
// Reconciled (locked) transactions are skipped; the `cleared` setter of
// Transaction ignores them anyway.
//
// Used in src/views/account.html as <fork-clear-all></fork-clear-all>.
// No isolated scope: it reads `displayedTransactions` (the filtered list
// that st-table fills) and `dbCtrl` from the account view's scope.

angular.module("financier").directive("forkClearAll", () => ({
  restrict: "E",
  scope: true,
  template: `
    <button
      class="account__add-button fork-clear-all"
      ng-disabled="!clearAll.open().length"
      ng-click="dbCtrl.stopPropagation($event); clearAll.toggle()"
    >
      <i class="fa" ng-class="clearAll.allCleared() ? 'fa-square-o' : 'fa-check-square-o'"></i>
      {{ (clearAll.allCleared() ? 'UNCLEAR_ALL_TRANSACTIONS' : 'CLEAR_ALL_TRANSACTIONS') | translate }}
    </button>
  `,
  link(scope) {
    const open = () =>
      (scope.displayedTransactions || []).filter((t) => !t.reconciled);

    const allCleared = () => {
      const list = open();
      return list.length > 0 && list.every((t) => t.cleared);
    };

    scope.clearAll = {
      open,
      allCleared,
      toggle() {
        const cleared = !allCleared();
        open().forEach((t) => {
          t.cleared = cleared;
        });
      },
    };
  },
}));
