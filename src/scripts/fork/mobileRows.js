// iPhone (narrow screens): transaction rows of the account view as
// two-line cards instead of a wide table. The layout itself is pure CSS
// (mobileRows.scss); this file only tells the virtual list that the rows
// are taller there.
//
// Used in src/views/account.html as <fork-mobile-rows></fork-mobile-rows>
// in the action row. No own scope: it puts forkTransactionHeight() on the
// account view's scope, which the virtual list (vs-size) and
// forkFocusTransaction use.

import "./mobileRows.scss";

// Keep in sync with $fork-phone-width and the card height in mobileRows.scss.
const PHONE_QUERY = "(max-width: 600px)";
const CARD_HEIGHT = 52;

angular.module("financier").directive("forkMobileRows", ($rootScope) => ({
  restrict: "E",
  scope: false,
  link(scope) {
    const media = window.matchMedia(PHONE_QUERY);

    scope.forkTransactionHeight = (trans) => {
      const dbCtrl = scope.dbCtrl;

      // Desktop and the open editor keep the original heights.
      if (!media.matches || trans === dbCtrl.editingTransaction) {
        return dbCtrl.getTransactionHeight(trans);
      }

      const rows = trans.splitOpen ? trans.splits.length + 1 : 1;
      return CARD_HEIGHT * rows;
    };

    // Crossing the breakpoint (e.g. a narrow window on the Mac) changes
    // every row height, so the virtual list has to measure again.
    const onChange = () => {
      scope.$evalAsync(() => $rootScope.$broadcast("vsRepeatTrigger"));
    };
    media.addEventListener("change", onChange);
    scope.$on("$destroy", () => media.removeEventListener("change", onChange));
  },
}));
