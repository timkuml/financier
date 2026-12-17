// Custom account groups ("Konten", "Sparkonten", "Bar", ...) for the sidebar,
// plus the category → account assignment used by the budget view
// (see budgetByAccount.js). Everything is stored in the budget record, so it
// travels with backups (export/import):
//
//   accountGroups:   [{ id, name }]            order = display order
//   accountGroupOf:  { <accountId>: <groupId> }
//   categoryAccount: { <categoryId>: <accountId> }
//
// Ids are the short ids (uuid part) of accounts and categories, which stay
// the same when a backup is imported.
//
// Grouped accounts are shown in their group instead of "Im Budget" /
// "Außerhalb". Whether an account is on budget does not change. Closed
// accounts always stay in "Geschlossen".

import accountGroupsHtml from "./accountGroups.html?raw";

const bySort = (a, b) => a.sort - b.sort;

angular
  .module("financier")
  .factory("accountGroups", (uuid) => {
    function data(budgetRecord) {
      return (budgetRecord && budgetRecord.data) || {};
    }

    function groups(budgetRecord) {
      return data(budgetRecord).accountGroups || [];
    }

    // The group id of an account, or null if the account has no (existing)
    // group.
    function groupOf(budgetRecord, accountId) {
      const groupId = (data(budgetRecord).accountGroupOf || {})[accountId];

      return groups(budgetRecord).some((g) => g.id === groupId)
        ? groupId
        : null;
    }

    return {
      groups,
      groupOf,

      newGroup(name = "") {
        return { id: uuid(), name };
      },

      // Writes the list of groups into the record WITHOUT saving it (the
      // settings page saves the record once for all its sections, two saves
      // in a row would conflict). Empty names remove a group, accounts of
      // removed groups become ungrouped.
      applyGroups(budgetRecord, list) {
        const cleaned = (list || [])
          .map((g) => ({ id: g.id, name: (g.name || "").trim() }))
          .filter((g) => g.name);

        const ids = cleaned.map((g) => g.id);
        const groupOfMap = {};
        const old = data(budgetRecord).accountGroupOf || {};

        Object.keys(old).forEach((accountId) => {
          if (ids.indexOf(old[accountId]) !== -1) {
            groupOfMap[accountId] = old[accountId];
          }
        });

        budgetRecord.data.accountGroups = cleaned;
        budgetRecord.data.accountGroupOf = groupOfMap;
      },

      setGroup(budgetRecord, accountId, groupId) {
        if (groupOf(budgetRecord, accountId) === (groupId || null)) {
          return;
        }

        const map = angular.copy(data(budgetRecord).accountGroupOf || {});

        if (groupId) {
          map[accountId] = groupId;
        } else {
          delete map[accountId];
        }

        budgetRecord.data.accountGroupOf = map;

        return budgetRecord.emitChange();
      },

      // Open accounts in sidebar order: custom groups first (in their
      // order), then ungrouped on budget, then ungrouped off budget.
      // Returns [{ id, name, accounts }].
      sections(budgetRecord, accounts, translate) {
        const open = accounts.filter((a) => !a.closed).sort(bySort);

        const result = groups(budgetRecord).map((g) => ({
          id: g.id,
          name: g.name,
          accounts: open.filter((a) => groupOf(budgetRecord, a.id) === g.id),
        }));

        const ungrouped = open.filter((a) => !groupOf(budgetRecord, a.id));

        result.push({
          id: "on-budget",
          name: translate("ON_BUDGET"),
          accounts: ungrouped.filter((a) => a.onBudget),
        });
        result.push({
          id: "off-budget",
          name: translate("OFF_BUDGET"),
          accounts: ungrouped.filter((a) => !a.onBudget),
        });

        return result;
      },

      // Sections for account pickers (transfer list in the payee dropdown,
      // account dropdown of a transaction): with custom groups, the sidebar
      // sections plus closed accounts at the end. Without custom groups one
      // section without a name, in the upstream order (on budget, off
      // budget, closed), so the pickers look like before.
      pickerSections(budgetRecord, accounts, translate) {
        const closed = accounts.filter((a) => a.closed).sort(bySort);
        const open = this.sections(budgetRecord, accounts, translate);

        if (!groups(budgetRecord).length) {
          return [
            {
              id: "all",
              name: null,
              accounts: open
                .reduce((list, s) => list.concat(s.accounts), [])
                .concat(closed),
            },
          ];
        }

        return open
          .concat([
            {
              id: "closed",
              name: translate("CLOSED_ACCOUNTS"),
              accounts: closed,
            },
          ])
          .filter((s) => s.accounts.length);
      },

      // Order of the categories in the budget view "nach Konten".
      accountViewSort(budgetRecord) {
        return data(budgetRecord).accountViewSort || [];
      },

      // Saves order and account assignment of the budget view "nach Konten"
      // in one write: [{ accountId (null = "Ohne Konto"), categoryIds }].
      saveAccountView(budgetRecord, groups) {
        const map = angular.copy(data(budgetRecord).categoryAccount || {});
        const order = [];

        groups.forEach(({ accountId, categoryIds }) => {
          categoryIds.forEach((categoryId) => {
            order.push(categoryId);

            if (accountId) {
              map[categoryId] = accountId;
            } else {
              delete map[categoryId];
            }
          });
        });

        budgetRecord.data.categoryAccount = map;
        budgetRecord.data.accountViewSort = order;

        return budgetRecord.emitChange();
      },

      categoryAccount(budgetRecord, categoryId) {
        return (data(budgetRecord).categoryAccount || {})[categoryId] || null;
      },

      setCategoryAccount(budgetRecord, categoryId, accountId) {
        const map = angular.copy(data(budgetRecord).categoryAccount || {});

        if ((map[categoryId] || null) === (accountId || null)) {
          return;
        }

        if (accountId) {
          map[categoryId] = accountId;
        } else {
          delete map[categoryId];
        }

        budgetRecord.data.categoryAccount = map;

        return budgetRecord.emitChange();
      },
    };
  })

  // Sidebar: one section per custom group, placed above "Im Budget".
  // Also narrows the upstream "Im Budget" / "Außerhalb" lists to the
  // ungrouped accounts (dbCtrl.forkOnBudgetAccounts / forkOffBudgetAccounts).
  // dbCtrl.onBudgetAccounts itself stays complete, the transaction editor
  // uses it for its account list.
  .directive("forkAccountGroups", (accountGroups) => ({
    restrict: "E",
    template: accountGroupsHtml,
    scope: true,
    link(scope, element) {
      const dbCtrl = scope.dbCtrl;
      const originalFilter = dbCtrl.filterAccounts;

      const update = () => {
        const br = dbCtrl.budgetRecord;
        const grouped = (a) => accountGroups.groupOf(br, a.id);

        dbCtrl.forkOnBudgetAccounts = dbCtrl.onBudgetAccounts.filter(
          (a) => !grouped(a),
        );
        dbCtrl.forkOffBudgetAccounts = dbCtrl.offBudgetAccounts.filter(
          (a) => !grouped(a),
        );

        const open = dbCtrl.accounts.filter((a) => !a.closed).sort(bySort);

        scope.groups = accountGroups.groups(br).map((g) => ({
          id: g.id,
          name: g.name,
          accounts: open.filter((a) => grouped(a) === g.id),
        }));

        element.toggleClass(
          "fork-account-groups--active",
          !!scope.groups.length,
        );
      };

      dbCtrl.filterAccounts = () => {
        originalFilter();
        update();
      };

      scope.$watch(
        () => {
          const data = dbCtrl.budgetRecord.data;
          return [data.accountGroups, data.accountGroupOf];
        },
        update,
        true,
      );

      update();

      const key = (group) => `forkAccountGroupCollapsed.${group.id}`;

      scope.isCollapsed = (group) =>
        localStorage.getItem(key(group)) === "true";
      scope.toggle = (group) => {
        localStorage.setItem(key(group), !scope.isCollapsed(group));
      };

      scope.$on("$destroy", () => {
        dbCtrl.filterAccounts = originalFilter;
      });
    },
  }))

  // "Gruppe" select in the account's edit popover and in the "Neues Konto"
  // dialog (attribute `new`). Applied together with the form's submit.
  .directive("forkAccountGroupSelect", (accountGroups, $translate) => ({
    restrict: "E",
    scope: true,
    template: `
      <label ng-if="groups.length">
        {{'ACCOUNT_GROUP' | translate}}<br />
        <select
          class="form__textarea form__textarea--block"
          ng-model="sel.groupId"
          ng-options="g.id as g.name for g in groups"
        >
          <option value="">{{noneLabel}}</option>
        </select>
        <br />
      </label>`,
    link(scope, element, attrs) {
      const account = scope.$eval(attrs.account);
      const br = scope.$eval("dbCtrl.budgetRecord");

      scope.groups = accountGroups.groups(br);
      scope.sel = { groupId: accountGroups.groupOf(br, account.id) };
      // A new account has no type yet, so no "(Im Budget)" hint there.
      scope.noneLabel = $translate.instant(
        "new" in attrs
          ? "ACCOUNT_GROUP_NONE"
          : account.onBudget
            ? "ACCOUNT_GROUP_NONE_ON"
            : "ACCOUNT_GROUP_NONE_OFF",
      );

      const form = element[0].closest("form");
      const onSubmit = () => {
        scope.$applyAsync(() => {
          accountGroups.setGroup(br, account.id, scope.sel.groupId);
        });
      };

      form.addEventListener("submit", onSubmit);
      scope.$on("$destroy", () => form.removeEventListener("submit", onSubmit));
    },
  }));
