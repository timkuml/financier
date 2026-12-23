// Green window over the page, used by the goals, "Geld verschieben" and the
// question about a changed amount. Layout classes: sheet.scss.
//
//   forkSheet.open({ template, dbCtrl, values }) -> { scope, close, closed }
//
// `values` land on the scope of the template, `close()` too.

import "./sheet.scss";

angular
  .module("financier")
  .factory("forkSheet", ($rootScope, ngDialog) => ({
    open({ template, dbCtrl, values }) {
      const scope = $rootScope.$new(true);
      Object.assign(scope, values, { dbCtrl });

      const dialog = ngDialog.open({
        template,
        scope,
        className: "ngdialog-theme-default modal fork-sheet",
        showClose: false,
        // A click that reaches the document would close the editor below.
        controller: [
          "$element",
          ($element) =>
            $element[0].addEventListener("click", (e) => e.stopPropagation()),
        ],
      });
      scope.close = () => dialog.close();
      const closed = dialog.closePromise.then(() => scope.$destroy());
      return { scope, close: scope.close, closed };
    },
  }))

  // {{amount | forkMoney:dbCtrl}} -> "1.234,50 €", {{… :true}} without symbol
  .filter("forkMoney", ($filter) => {
    const filter = (value, dbCtrl, plain) =>
      $filter("currency")(
        $filter("intCurrency")(value || 0, true, dbCtrl.currencyDigits),
        plain ? "" : dbCtrl.currencySymbol,
        dbCtrl.currencyDigits,
      );
    filter.$stateful = true; // the number format arrives after the start
    return filter;
  })

  // {{day | forkDay}}: "2026-12-31" -> "31.12.26"
  .filter("forkDay", ($filter) => {
    const filter = (day) => {
      const [y, m, d] = String(day).split("-").map(Number);
      return $filter("date")(new Date(y, m - 1, d), "shortDate");
    };
    filter.$stateful = true;
    return filter;
  });
