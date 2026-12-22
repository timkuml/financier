// iPhone: as soon as a transaction card is marked, this bar takes the place
// of the action row:
//
//   1 markiert · Weitere markieren · Bestätigen · Löschen · Abwählen
//
// "Weitere markieren" (or a long press on a card, swipeRow.js) starts
// selecting several: every tap then adds a card or takes it out again.
// Until then a second tap opens the transaction as before.
//
// Upstream hook: <fork-selection-bar> in the action row of
// src/views/account.html.

import "./rows.scss";
import { isPhone } from "../mobileRows.js";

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
    ($rootScope, forkSelection, forkRowActions) => ({
      restrict: "E",
      scope: true,
      template: `
        <div class="fork-selection" ng-if="accountCtrl.selectedTransactions.length">
          <span
            class="fork-selection__count"
            ng-if="selection.multiple || !bar.canConfirm()"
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
            class="fork-selection__delete"
            ng-click="bar.remove($event)"
          >{{'FORK_DELETE' | translate}}</button>
          <button
            type="button"
            ng-click="bar.clear()"
          >{{'FORK_DESELECT' | translate}}</button>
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
