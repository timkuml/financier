// Account header (dark bar above the transactions): name left, reconcile
// button right, the balances centered in between, all in one line.
// When the line gets too narrow, it steps down (level):
//   0: all three balances
//   1: only "derzeitiger Stand ▾"; a tap shows all three in a row below
//   2: like 1, and the reconcile button ("✓ Abgleichen") shows only the check
// After that the account name is cut off with "…" (CSS).
//
// Used in src/views/account.html as <fork-balance-toggle> inside
// .account__tr--overview (after the account name). Styles in
// accountHeader.scss.

import "./accountHeader.scss";

const MAX_LEVEL = 2;

angular.module("financier").directive("forkBalanceToggle", () => ({
  restrict: "E",
  scope: true,
  template: `
    <button type="button" class="fork-balance-toggle" ng-click="toggle()">
      <span class="fork-balance-toggle__title">
        {{'WORKING_BALANCE' | translate}}
        <i class="fa" ng-class="expanded ? 'fa-caret-up' : 'fa-caret-down'"></i>
      </span>
      <span
        class="fork-balance-toggle__value"
        ng-class="{'account__balance-value--negative': accountCtrl.account.cache.balance < 0}"
      >{{accountCtrl.account.cache.balance | intCurrency : true :
        dbCtrl.currencyDigits | currency : dbCtrl.currencySymbol :
        dbCtrl.currencyDigits}}</span>
    </button>
  `,
  link(scope, element) {
    const row = element[0].closest(".account__tr--overview");
    if (!row) {
      return;
    }
    row.classList.add("fork-header");
    scope.expanded = false;

    const setLevel = (level) => {
      for (let i = 1; i <= MAX_LEVEL; i++) {
        row.classList.toggle(`fork-header--level-${i}`, level >= i);
      }
    };

    // Too narrow: the name is cut off, or the row overflows.
    const tooNarrow = () => {
      const name = row.querySelector(".account__name");
      return (
        row.scrollWidth > row.clientWidth + 1 ||
        (name && name.scrollWidth > name.clientWidth + 1)
      );
    };

    const measure = () => {
      // Measure without the expanded second row.
      row.classList.remove("fork-header--expanded");
      let level = 0;
      setLevel(level);
      while (level < MAX_LEVEL && tooNarrow()) {
        level++;
        setLevel(level);
      }
      row.classList.toggle(
        "fork-header--expanded",
        scope.expanded && level >= 1,
      );
    };

    scope.toggle = () => {
      scope.expanded = !scope.expanded;
      row.classList.toggle("fork-header--expanded", scope.expanded);
    };

    const observer = new ResizeObserver(() => measure());
    observer.observe(row);

    // Name or amounts changed: their widths too.
    scope.$watch(
      () =>
        [
          scope.accountCtrl.account && scope.accountCtrl.account.name,
          scope.accountCtrl.account &&
            scope.accountCtrl.account.cache &&
            scope.accountCtrl.account.cache.balance,
        ].join("|"),
      () => scope.$applyAsync(measure),
    );

    scope.$on("$destroy", () => observer.disconnect());
  },
}));
