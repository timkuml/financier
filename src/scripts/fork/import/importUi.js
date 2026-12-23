// UI of the screenshot import in the account view.
//
// Upstream hooks:
// - src/views/account.html: <fork-import-button> in the action row,
//   <fork-import-panel> below it, `fork-unconfirmed` class on the rows.
// - bulkEditTransactions.html: fork-confirm-imports ("Bestätigen").
// - transactionEditor.html: fork-save-rule ("Speichern + Regel").
// - transactionEditor.js, submit(): saving confirms an imported transaction.

import "./import.scss";
import importUiHtml from "./importUi.html?raw";
import ruleDialogHtml from "./ruleDialog.html?raw";

// How long a result without open points stays visible.
const RESULT_MS = 12000;

angular
  .module("financier")
  .directive("forkImportButton", () => ({
    restrict: "E",
    template: `
      <button type="button" class="account__add-button" fork-panel-button="import">
        <i class="fa" ng-class="importUi.busy ? 'fa-spinner fa-spin' : 'fa-picture-o'"></i>
        {{'FORK_IMPORT' | translate}}
        <span ng-if="importUi.busy">{{importUi.current}}/{{importUi.files.length}}</span>
        <span ng-if="!importUi.busy && importUi.pending().length">({{importUi.pending().length}})</span>
      </button>
    `,
  }))

  .directive(
    "forkImportPanel",
    ($timeout, $translate, forkImport, forkPanels) => ({
      restrict: "E",
      // No own scope: the button in the action row uses `importUi` too.
      template: `
        <fork-panel name="import">${importUiHtml}</fork-panel>
        <div class="fork-import-result" ng-if="importUi.result" ng-click="dbCtrl.stopPropagation($event)">
          <i class="fa" ng-class="importUi.result.open ? 'fa-exclamation-triangle' : 'fa-check'"></i>
          <span>{{importUi.result.text}}</span>
          <button type="button" ng-click="importUi.result = null"><i class="fa fa-times"></i></button>
        </div>
      `,
      link(scope, element) {
        const { accountCtrl, dbCtrl } = scope;
        const input = element[0].querySelector('input[type="file"]');
        let hideResult;

        const ui = (scope.importUi = {
          accountId: accountCtrl.accountId || null,
          files: [],
          busy: false,
          asking: false,
          result: null,

          accounts: () =>
            (openAccounts = sameList(
              openAccounts,
              dbCtrl.onBudgetAccounts.concat(dbCtrl.offBudgetAccounts),
            )),

          // Unconfirmed transactions of this account (or of all accounts).
          pending: () => scope.transactions.filter(forkImport.isUnconfirmed),

          start() {
            const account = accountCtrl.manager.getAccount(ui.accountId);
            forkPanels.close();
            ui.busy = true;
            ui.current = 1;
            showResult(null);

            forkImport
              .run({
                files: ui.files,
                account,
                dbCtrl,
                myBudget: accountCtrl.myBudget,
                onProgress: (n) => scope.$applyAsync(() => (ui.current = n)),
              })
              .then(
                (r) => showResult(describe(r)),
                (error) => {
                  console.error("Screenshot import failed", error);
                  showResult({
                    open: true,
                    text: $translate.instant("FORK_IMPORT_FAILED"),
                  });
                },
              )
              .finally(() => {
                ui.busy = false;
                ui.files = [];
                input.value = "";
              });
          },

          confirmAll() {
            forkImport.confirm(ui.pending());
            forkPanels.close();
          },

          removeAll() {
            forkImport.remove(ui.pending(), accountCtrl.manager);
            forkPanels.close();
          },
        });

        let openAccounts = [];

        // ng-options needs the same array as long as nothing changes.
        function sameList(old, list) {
          return old.length === list.length &&
            old.every((a, i) => a === list[i])
            ? old
            : list;
        }

        function describe(r) {
          const t = (key, count) => $translate.instant(key, { count });
          if (!r.found && !r.undated && !r.unreadable) {
            return { open: true, text: t("FORK_IMPORT_NOTHING") };
          }
          const parts = [t("FORK_IMPORT_ADDED", r.added)];
          [
            [r.planned, "FORK_IMPORT_PLANNED"],
            [r.known, "FORK_IMPORT_KNOWN"],
            [r.uncertain, "FORK_IMPORT_UNCERTAIN"],
            [r.maybeKnown, "FORK_IMPORT_MAYBE_KNOWN"],
            [r.undated, "FORK_IMPORT_UNDATED"],
            [r.unreadable, "FORK_IMPORT_UNREADABLE"],
          ].forEach(([count, key]) => count && parts.push(t(key, count)));

          return {
            open: !!(r.uncertain || r.maybeKnown || r.undated || r.unreadable),
            text: parts.join(" · "),
          };
        }

        function showResult(result) {
          ui.result = result;
          $timeout.cancel(hideResult);
          if (result && !result.open) {
            hideResult = $timeout(() => (ui.result = null), RESULT_MS);
          }
        }

        input.addEventListener("change", () => {
          scope.$apply(() => (ui.files = Array.from(input.files)));
        });

        scope.$watch(
          () => forkPanels.open,
          () => (ui.asking = false),
        );

        // For ng-class on the rows.
        scope.forkIsUnconfirmed = forkImport.isUnconfirmed;

        scope.$on("$destroy", () => $timeout.cancel(hideResult));
      },
    }),
  )

  // "Bestätigen" in the menu for the selected transactions.
  .directive("forkConfirmImports", ($rootScope, forkImport) => ({
    restrict: "A",
    link(scope, element, attrs) {
      const selected = () => scope.$eval(attrs.forkConfirmImports) || [];

      scope.$watch(
        () => selected().some(forkImport.isUnconfirmed),
        (any) => element.toggleClass("ng-hide", !any),
      );

      element.on("click", (event) => {
        event.stopPropagation();
        scope.$apply(() => {
          forkImport.confirm(selected());
          scope.close();
          $rootScope.$broadcast("account:deselectTransactions");
        });
      });
    },
  }))

  // "Speichern + Regel": shows the search text, then saves the transaction and
  // remembers the text with its category for the next imports.
  .directive("forkSaveRule", (ngDialog, forkImport, forkImportRules) => ({
    restrict: "A",
    template: "{{'FORK_SAVE_RULE' | translate}}",
    link(scope, element) {
      const editor = scope.transactionCtrl;

      // The text of the screenshot, even if the memo is a different one now.
      const text = () =>
        forkImportRules.suggestText(
          forkImport.text(editor.transaction) || editor.memo,
        );

      const usable = () =>
        !!(text() && editor.category && editor.category !== "split");

      scope.$watch(usable, (ok) =>
        element.toggleClass("fork-save-rule--disabled", !ok),
      );

      element.on("click", () => {
        if (!usable()) {
          return;
        }
        scope.$apply(openDialog);
      });

      function openDialog() {
        const { dbCtrl, accountCtrl } = scope;
        const { category } = editor;
        const dialogScope = scope.$new();

        const ruleDialog = (dialogScope.ruleDialog = {
          text: text(),
          category: dbCtrl.getCategoryName(category, editor.date),
          ready: () => forkImportRules.isUsable(ruleDialog.text),
          submit() {
            if (!ruleDialog.ready()) {
              return;
            }
            dialog.close();
            editor.submit(); // throws if something is missing
            accountCtrl.stopEditing();
            forkImportRules.add(dbCtrl.budgetRecord, ruleDialog.text, category);
          },
        });

        const dialog = ngDialog.open({
          template: ruleDialogHtml,
          scope: dialogScope,
          className: "ngdialog-theme-default modal fork-rule-dialog",
          // A click that reaches the document would close the editor. Not
          // with $element.on(): ngDialog unbinds that before it closes.
          controller: [
            "$element",
            function ($element) {
              $element[0].addEventListener("click", (e) => e.stopPropagation());
            },
          ],
        });
        dialog.closePromise.then(() => dialogScope.$destroy());
      }
    },
  }));
