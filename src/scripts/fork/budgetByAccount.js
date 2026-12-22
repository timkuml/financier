// Budget view "nach Konten": every category can be assigned to an account
// (select in the category's rename popover), and a switch above the category
// list groups the budget rows by account instead of by category group.
//
// The assignment is stored in the budget record as
// `categoryAccount: { <categoryId>: <accountId> }` (see accountGroups.js), so
// it travels with backups. It only changes the display, no calculation.
//
// In account mode the upstream template renders "virtual" groups
// ({ id, name, categories, collapsed }) instead of the category groups, so
// masterCategoryCtrl sums budget, outflow and balance per account exactly
// like it does per category group. Accounts follow the sidebar order
// (custom account groups first), categories keep their usual order.
// Categories without (existing) account end up in "Ohne Konto".
//
// Categories can be dragged in account mode too: the order is kept
// separately as `accountViewSort: [<categoryId>, ...]` in the budget record
// (the category order stays untouched), and dropping a category on another
// account assigns it to that account ("Ohne Konto" removes the assignment).
// Moving, adding and renaming the groups themselves is disabled in account
// mode, their order follows the sidebar.

import "./renamePopup.scss";

const STORAGE_KEY = "forkBudgetView";
const bySort = (a, b) => a.sort - b.sort;

angular
  .module("financier")

  // On the root element of budget.html, shares the budget view's scope.
  .directive("forkBudgetView", (accountGroups, $translate, $timeout) => ({
    restrict: "A",
    link: {
      pre(scope, element) {
        const state = {
          byAccount: localStorage.getItem(STORAGE_KEY) === "accounts",
          groups: [],
          set(byAccount) {
            state.byAccount = byAccount;
            localStorage.setItem(
              STORAGE_KEY,
              byAccount ? "accounts" : "categories",
            );
          },
        };

        scope.forkBudgetView = state;

        // The (virtual) account groups cannot be dragged, so their sortable
        // is disabled in account mode. ng-sortable watches `disabled`, the
        // touch handlers in the template still work.
        ["masterCategorySortable"].forEach((name) => {
          const options = scope[name];
          let disabled = !!options.disabled;

          Object.defineProperty(options, "disabled", {
            configurable: true,
            enumerable: true,
            get: () => state.byAccount || disabled,
            // ng-sortable writes the value it read back into the options,
            // so a write that only repeats the current value is ignored
            // (otherwise "disabled by account mode" would stick).
            set(value) {
              if (value !== this.disabled) {
                disabled = value;
              }
            },
          });
        });

        // Dragging categories in account mode: own order and account
        // assignment instead of upstream's category group and sort. Sortable
        // fires onSort for both lists when moving between them, so the
        // result is saved once, after the arrays are updated.
        const upstreamOnSort = scope.categorySortable.onSort;
        let pendingSave;

        scope.categorySortable.onSort = (e) => {
          if (!state.byAccount) {
            return upstreamOnSort(e);
          }

          $timeout.cancel(pendingSave);
          pendingSave = $timeout(() => {
            accountGroups.saveAccountView(
              scope.dbCtrl.budgetRecord,
              state.groups.map((group) => ({
                accountId: group.categories.forkAccountId,
                categoryIds: group.categories.map((c) => c.id),
              })),
            );
          });
        };

        const cache = {};

        function virtualGroup(id, accountId, name, categories) {
          if (!cache[id]) {
            const key = `forkBudgetAccountCollapsed.${id}`;

            cache[id] = {
              id,
              get collapsed() {
                return localStorage.getItem(key) === "true";
              },
              set collapsed(value) {
                localStorage.setItem(key, value);
              },
            };
          }

          categories.forkAccountId = accountId;

          cache[id].name = name;
          cache[id].categories = categories;

          return cache[id];
        }

        function build() {
          const dbCtrl = scope.dbCtrl;
          const br = dbCtrl.budgetRecord;
          const byAccountId = {};
          const unassigned = [];
          const viewSort = accountGroups.accountViewSort(br);
          let position = 0;
          const rank = {};

          scope.budgetCtrl.masterCategoriesArray.forEach((master) => {
            master.categories.forEach((category) => {
              // own order first, unsorted categories keep their usual order
              // behind them
              const index = viewSort.indexOf(category.id);
              rank[category.id] =
                index === -1 ? viewSort.length + position : index;
              position++;

              const accountId = accountGroups.categoryAccount(br, category.id);

              if (
                accountId &&
                dbCtrl.accounts.some((acc) => acc.id === accountId)
              ) {
                (byAccountId[accountId] = byAccountId[accountId] || []).push(
                  category,
                );
              } else {
                unassigned.push(category);
              }
            });
          });

          const byRank = (a, b) => rank[a.id] - rank[b.id];
          Object.keys(byAccountId).forEach((id) =>
            byAccountId[id].sort(byRank),
          );
          unassigned.sort(byRank);

          const ordered = accountGroups
            .sections(br, dbCtrl.accounts, $translate.instant)
            .reduce((list, section) => list.concat(section.accounts), [])
            .concat(dbCtrl.accounts.filter((acc) => acc.closed).sort(bySort));

          state.groups = ordered
            .filter((acc) => byAccountId[acc.id])
            .map((acc) =>
              virtualGroup(
                `account-${acc.id}`,
                acc.id,
                acc.name,
                byAccountId[acc.id],
              ),
            );

          if (unassigned.length) {
            state.groups.push(
              virtualGroup(
                "account-none",
                null,
                $translate.instant("NO_ACCOUNT"),
                unassigned,
              ),
            );
          }
        }

        // Cheap fingerprint of everything the grouping depends on.
        function signature() {
          if (!state.byAccount) {
            return "categories";
          }

          const dbCtrl = scope.dbCtrl;
          const data = dbCtrl.budgetRecord.data;
          const parts = [];

          scope.budgetCtrl.masterCategoriesArray.forEach((master) => {
            parts.push(master.id, master.categories.map((c) => c.id).join(","));
          });

          dbCtrl.accounts.forEach((acc) => {
            parts.push(acc.id, acc.name, acc.closed, acc.onBudget, acc.sort);
          });

          parts.push(
            JSON.stringify(data.categoryAccount || {}),
            JSON.stringify(data.accountViewSort || []),
            JSON.stringify(data.accountGroups || []),
            JSON.stringify(data.accountGroupOf || {}),
          );

          return parts.join("|");
        }

        scope.$watch(signature, () => {
          if (state.byAccount) {
            build();
          }
        });

        scope.$watch(
          () => state.byAccount,
          (byAccount) => {
            element.toggleClass("fork-budget--by-account", byAccount);
          },
        );
      },
    },
  }))

  // Switch in the header of the category column: two icons (by category /
  // by account) and the name of the active view.
  .directive("forkBudgetViewSwitch", () => ({
    restrict: "E",
    template: `
      <span class="fork-budget-switch">
        <i
          class="fa fa-tags fork-budget-switch__option"
          ng-class="{'fork-budget-switch__option--active': !forkBudgetView.byAccount}"
          ng-click="forkBudgetView.set(false)"
          title="{{'BUDGET_BY_CATEGORIES' | translate}}"
        ></i>
        <i
          class="fa fa-credit-card fork-budget-switch__option"
          ng-class="{'fork-budget-switch__option--active': forkBudgetView.byAccount}"
          ng-click="forkBudgetView.set(true)"
          title="{{'BUDGET_BY_ACCOUNTS' | translate}}"
        ></i>
        <span class="fork-budget-switch__label">{{
          (forkBudgetView.byAccount ? 'ACCOUNTS' : 'CATEGORIES') | translate
        }}</span>
      </span>`,
  }))

  // `fork-category-account="category.id"` next to `rename` on a category
  // name: hands the category and the budget record to the rename popover
  // (which has an isolate scope), so it can show the account select.
  // Done by wrapping rename's link function, because isolateScope() is not
  // available without Angular's debug info.
  .config(($provide) => {
    $provide.decorator("renameDirective", ($delegate) => {
      const directive = $delegate[0];
      const link = directive.link;

      directive.compile = () =>
        function (scope, element, attrs) {
          if (attrs.forkCategoryAccount) {
            const outer = scope.$parent;

            scope.forkCategory = {
              id: outer.$eval(attrs.forkCategoryAccount),
              budgetRecord: outer.$eval("dbCtrl.budgetRecord"),
              accounts: outer.$eval("dbCtrl.accounts"),
              dbCtrl: outer.$eval("dbCtrl"),
            };
          }

          return link.apply(this, arguments);
        };

      return $delegate;
    });
  })

  // Account select inside the rename popover, applied with its "Speichern".
  .directive("forkCategoryAccountSelect", (accountGroups, $translate) => ({
    restrict: "E",
    scope: true,
    template: `
      <label class="fork-category-account">
        {{'FORK_ACCOUNT' | translate}}<br />
        <select
          class="form__textarea fork-category-account__select"
          ng-model="sel.accountId"
          ng-options="o.id as o.name group by o.group for o in options"
        >
          <option value="">{{'NO_ACCOUNT' | translate}}</option>
        </select>
      </label>`,
    link(scope, element) {
      const { id, budgetRecord, accounts } = scope.forkCategory;

      scope.options = accountGroups
        .sections(budgetRecord, accounts, $translate.instant)
        .reduce(
          (list, section) =>
            list.concat(
              section.accounts.map((acc) => ({
                id: acc.id,
                name: acc.name,
                group: section.name,
              })),
            ),
          [],
        );

      const current = accountGroups.categoryAccount(budgetRecord, id);

      // Keep a closed account selectable if it is the current one.
      if (current && !scope.options.some((o) => o.id === current)) {
        const acc = accounts.find((a) => a.id === current);

        if (acc) {
          scope.options.push({
            id: acc.id,
            name: acc.name,
            group: $translate.instant("CLOSED"),
          });
        }
      }

      scope.sel = {
        accountId: scope.options.some((o) => o.id === current) ? current : null,
      };

      const form = element[0].closest("form");
      const onSubmit = () => {
        scope.$applyAsync(() => {
          accountGroups.setCategoryAccount(
            budgetRecord,
            id,
            scope.sel.accountId,
          );
        });
      };

      form.addEventListener("submit", onSubmit);
      scope.$on("$destroy", () => form.removeEventListener("submit", onSubmit));
    },
  }));
