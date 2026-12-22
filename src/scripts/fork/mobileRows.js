// iPhone (narrow screens): transaction rows of the account view as
// two-line cards instead of a wide table, and the transaction editor as a
// popup with the fields below each other. The layout itself is pure CSS
// (mobileRows.scss); this file
// - tells the virtual list that the rows are taller there, and
// - puts the translated field labels of the popup into CSS variables
//   (--fork-label-date, ...), which the CSS shows above each field.
//
// Used in src/views/account.html as <fork-mobile-rows></fork-mobile-rows>
// in the action row. No own scope: it puts forkTransactionHeight() on the
// account view's scope, which the virtual list (vs-size) and
// forkFocusTransaction use.

import "./mobileRows.scss";

// Keep in sync with $fork-phone-width and the card height in mobileRows.scss.
const PHONE_QUERY = "(max-width: 600px)";
const CARD_HEIGHT = 52;

export const isPhone = () => window.matchMedia(PHONE_QUERY).matches;

// CSS variable name -> translation key
const LABELS = {
  account: "ACCOUNT",
  date: "DATE",
  check: "CHECK",
  payee: "PAYEE",
  category: "CATEGORY",
  memo: "MEMO",
  outflow: "OUTFLOW",
  inflow: "INFLOW",
};

angular
  .module("financier")
  .run(($rootScope, $translate) => {
    const setLabels = () => {
      const style = document.documentElement.style;
      Object.keys(LABELS).forEach((name) => {
        style.setProperty(
          `--fork-label-${name}`,
          JSON.stringify($translate.instant(LABELS[name])),
        );
      });
    };

    setLabels();
    $rootScope.$on("$translateChangeSuccess", setLabels);
    $rootScope.$on("$translateLoadingSuccess", setLabels);
  })
  .directive("forkMobileRows", ($rootScope) => ({
    restrict: "E",
    scope: false,
    link(scope) {
      const media = window.matchMedia(PHONE_QUERY);

      scope.forkTransactionHeight = (trans) => {
        // Desktop keeps the original heights.
        if (!media.matches) {
          return scope.dbCtrl.getTransactionHeight(trans);
        }

        // The editor floats above the list as a popup, so the edited
        // transaction keeps its card height in the list.
        const rows =
          trans.splitOpen && trans !== scope.accountCtrl.editingTransaction
            ? trans.splits.length + 1
            : 1;
        return CARD_HEIGHT * rows;
      };

      // Crossing the breakpoint (e.g. a narrow window on the Mac) changes
      // every row height, so the virtual list has to measure again.
      const onChange = () => {
        scope.$evalAsync(() => $rootScope.$broadcast("vsRepeatTrigger"));
      };
      media.addEventListener("change", onChange);
      scope.$on("$destroy", () =>
        media.removeEventListener("change", onChange),
      );
    },
  }));
