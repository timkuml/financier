// Columns of the outflow popover in the budget view (the list of
// transactions behind an outflow amount).
//
// Hides the payee and the memo column when no transaction in the list has
// one, so the remaining text columns get the room. Also pads the header by
// the width of the list's scrollbar (if the system shows one), so header and
// rows keep exactly the same column widths. The widths themselves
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

    const alignHeader = () => {
      const head = element[0].querySelector(".account__thead");
      const body = element[0].querySelector(".virtual-list");

      if (head && body) {
        const scrollbar = body.offsetWidth - body.clientWidth;
        head.style.paddingRight = scrollbar > 0 ? `${scrollbar}px` : "";
      }
    };

    // The popover content is compiled against the budget cell's scope for
    // every opening, so no watchers here (they would pile up on that scope).
    // The list is fixed while the popover is open: set it up once, and align
    // the header again when the list has its final height.
    update();
    setTimeout(alignHeader);
    setTimeout(alignHeader, 150);
  },
}));
