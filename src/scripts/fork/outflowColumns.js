// Columns of the outflow popover in the budget view (the list of
// transactions behind an outflow amount).
//
// Hides the payee and the memo column when no transaction in the list has
// one, so the remaining text columns get the room. The widths themselves
// live in fork.scss (date, account and amount narrow, the rest wide; full
// screen width on the iPhone).
//
// Hook in the upstream template src/scripts/directives/outflowTip.html:
// fork-outflow-columns on the .outflow-tip element. Its scope has
// `transactions` (the list) and `dbCtrl`.

angular.module("financier").directive("forkOutflowColumns", () => ({
  restrict: "A",
  link(scope, element) {
    const payeeText = (trans) =>
      (trans.transfer && scope.dbCtrl.getAccountName(trans.transfer.account)) ||
      scope.dbCtrl.getSplitPayeeName(trans);

    const update = () => {
      const list = scope.transactions || [];

      element.toggleClass(
        "fork-outflow--no-payee",
        !list.some((t) => payeeText(t)),
      );
      element.toggleClass(
        "fork-outflow--no-memo",
        !list.some((t) => t.memo && String(t.memo).trim()),
      );
    };

    scope.$watch(update);
  },
}));
