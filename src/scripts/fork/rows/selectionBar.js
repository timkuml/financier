// iPhone: as soon as a transaction card is marked, this bar slides in at the
// bottom of the screen:
//
//   Löschen  1 markiert  Weitere  Bestätigen  ✕
//
// The ✕ is on the right, where the thumb is: it is needed most.
//
// "Weitere" (or a long press on a card, swipeRow.js) starts selecting
// several: every tap then adds a card or takes it out again. Until then a
// second tap opens the transaction as before.
// The action row at the top stays; using it ends the selection.
//
// Upstream hook: <fork-selection-bar> in the action row of
// src/views/account.html.

import "./rows.scss";
import { isPhone } from "../mobileRows.js";

// Until then the bar lets taps through (rows.scss): the second tap of a quick
// double tap is meant for the card below it, not for "Löschen".
const APPEAR_MS = 400;
const GAP = 8; // px between a marked card and the bar

angular
  .module("financier")
  .factory("forkSelection", () => {
    const selection = {
      multiple: false,
      startWith(accountCtrl, index, transaction) {
        selection.multiple = true;
        if (accountCtrl.selectedTransactions.indexOf(transaction) === -1) {
          accountCtrl.selectedTransactions = [
            ...accountCtrl.selectedTransactions,
            transaction,
          ];
        }
      },
    };
    return selection;
  })

  .directive(
    "forkSelectionBar",
    ($rootScope, $timeout, forkSelection, forkRowActions) => ({
      restrict: "E",
      scope: true,
      template: `
        <div
          class="fork-selection"
          ng-if="accountCtrl.selectedTransactions.length && !accountCtrl.editingTransaction"
        >
          <button
            type="button"
            ng-click="bar.remove($event)"
          >{{'FORK_DELETE' | translate}}</button>
          <span
            class="fork-selection__count"
            translate="FORK_SELECTED"
            translate-values="{count: accountCtrl.selectedTransactions.length}"
          ></span>
          <button
            type="button"
            ng-if="!selection.multiple"
            ng-click="selection.multiple = true"
          >{{'FORK_SELECT_MORE' | translate}}</button>
          <button
            type="button"
            ng-if="bar.canConfirm()"
            ng-click="bar.confirm()"
          >{{'FORK_CONFIRM' | translate}}</button>
          <button
            type="button"
            class="fork-selection__close"
            ng-click="bar.clear()"
            aria-label="{{'FORK_DESELECT' | translate}}"
          ><i class="fa fa-times"></i></button>
        </div>
      `,
      link(scope, element) {
        const { accountCtrl } = scope;
        const selected = () => accountCtrl.selectedTransactions;
        scope.selection = forkSelection;
        forkSelection.multiple = false;

        scope.bar = {
          canConfirm: () => forkRowActions.canConfirm(selected()),
          confirm: () => forkRowActions.confirm(selected()),
          remove: (event) =>
            forkRowActions.remove(selected(), scope.dbCtrl, event),
          clear: () => $rootScope.$broadcast("account:deselectTransactions"),
        };

        // A tap elsewhere clears the selection, one on the bar does not.
        element.on("click", (event) => event.stopPropagation());

        // Import, Filter etc. end the selection. Capture: these buttons stop
        // their clicks.
        element.parent()[0].addEventListener(
          "click",
          (event) => {
            if (
              isPhone() &&
              selected().length &&
              !element[0].contains(event.target)
            ) {
              scope.$apply(scope.bar.clear);
            }
          },
          true,
        );

        // Scrolls up a marked card that lies behind the bar.
        const uncover = () => {
          const bar = element[0].querySelector(".fork-selection");
          const list = document.querySelector(".account .virtual-list");
          if (!bar || !list || !isPhone()) {
            return;
          }
          const top = bar.getBoundingClientRect().top - GAP;
          const covered = [...list.querySelectorAll(".st-selected")]
            .map((row) => row.getBoundingClientRect())
            .filter((box) => box.bottom > top && box.top < window.innerHeight)
            .map((box) => box.bottom - top);
          if (covered.length) {
            list.scrollBy({ top: Math.max(...covered), behavior: "smooth" });
          }
        };
        let timer;
        scope.$watchCollection("accountCtrl.selectedTransactions", (list) => {
          $timeout.cancel(timer);
          if (list && list.length) {
            timer = $timeout(uncover, APPEAR_MS, false);
          }
        });
        scope.$on("$destroy", () => $timeout.cancel(timer));

        const selectRow = accountCtrl.selectRow;
        accountCtrl.selectRow = (event, index) => {
          if (forkSelection.multiple && isPhone()) {
            accountCtrl.toggle(index, event);
          } else {
            selectRow.call(accountCtrl, event, index);
          }
        };

        scope.$watch("accountCtrl.selectedTransactions.length", (count) => {
          if (!count) {
            forkSelection.multiple = false;
          }
        });
      },
    }),
  );
