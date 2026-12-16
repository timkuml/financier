// Account pickers follow the custom account groups (accountGroups.js):
// - payee dropdown, list "Zu/Von Account übertragen"
// - account dropdown of a transaction (view "Alle Konten")
// Both upstream directives are decorated: after their own pre-link, the
// accounts are re-ordered into sections and a fork copy of the template is
// used. `items` gets the same order, so arrow keys follow the display.
// Without custom groups the pickers look like upstream.

import payeeSuggestHtml from "./payeeSuggest.html?raw";
import accountSuggestHtml from "./accountSuggest.html?raw";

function decoratePre($provide, name, apply) {
  // Explicit annotation: ng-annotate does not see this call (strict DI).
  $provide.decorator(`${name}Directive`, [
    "$delegate",
    "$injector",
    ($delegate, $injector) => {
      const directive = $delegate[0];
      const compile = directive.compile;

      directive.compile = function () {
        const linkFns = compile.apply(this, arguments);

        return {
          pre(scope) {
            linkFns.pre.apply(this, arguments);
            apply(scope, $injector);
          },
          post: linkFns.post,
        };
      };

      return $delegate;
    },
  ]);
}

function sections(scope, $injector, accounts) {
  const accountGroups = $injector.get("accountGroups");
  const $translate = $injector.get("$translate");
  const budgetRecord = scope.$parent.$eval("dbCtrl.budgetRecord");

  return accountGroups.pickerSections(
    budgetRecord,
    accounts,
    $translate.instant,
  );
}

const flatten = (list) =>
  list.reduce((all, section) => all.concat(section.accounts), []);

angular.module("financier").config(($provide) => {
  decoratePre($provide, "payeeSuggest", (scope, $injector) => {
    scope._accountSections = sections(scope, $injector, scope.accounts);
    scope._accounts = flatten(scope._accountSections);
    scope.items = scope._accounts.concat(scope._payees);
    scope.template = payeeSuggestHtml;
  });

  decoratePre($provide, "accountSuggest", (scope, $injector) => {
    const accounts = scope.onBudgetAccounts
      .concat(scope.offBudgetAccounts)
      .concat(scope.closedAccounts);

    scope._accountSections = sections(scope, $injector, accounts);
    scope.items = flatten(scope._accountSections);
    scope.template = accountSuggestHtml;
  });
});
