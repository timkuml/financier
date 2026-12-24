// "Filter" button in the action row of the account view: slides open a panel
// below the row (inlinePanels.js) with a search field and filters (date
// range, categories, amount, flag, cleared status). The transaction list
// filters live, the panel stays open meanwhile.
//
// Upstream hooks in src/views/account.html: <fork-transaction-filter> (action
// row, before <fork-clear-all>) and <fork-filter-panel> (below the action
// row). The button hangs into smart-table (st-table on the
// account view root): it swaps the table's filter function for
// `forkTransactionFilter` and puts the criteria into the table state's
// predicateObject, so sorting and `displayedTransactions` keep working and
// "Alle als abgeglichen markieren" acts on the filtered list.
//
// The criteria live in a service, so they survive switching accounts while
// the app is open; a reload resets them.

import transactionFilterHtml from "./transactionFilter.html?raw";
import transactionFilterPanelHtml from "./transactionFilterPanel.html?raw";

function emptyCriteria() {
  return {
    text: "",
    from: null,
    to: null,
    categories: {},
    min: "",
    max: "",
    direction: "all", // all | out | in
    flags: {},
    status: "all", // all | open | cleared
  };
}

// "1.234,56" / "1234.56" / "12" -> integer in the smallest currency unit.
function parseAmount(str, digits) {
  if (str === null || str === undefined) {
    return null;
  }
  let s = String(str).trim().replace(/\s|€/g, "");
  if (!s) {
    return null;
  }
  if (s.indexOf(",") !== -1) {
    s = s.replace(/\./g, "").replace(",", ".");
  }
  const n = parseFloat(s);
  if (isNaN(n)) {
    return null;
  }
  return Math.round(Math.abs(n) * Math.pow(10, digits));
}

function dayKey(date) {
  if (!date) {
    return null;
  }
  const d = new Date(date);
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
}

function selected(map) {
  return Object.keys(map || {}).filter((k) => map[k]);
}

angular
  .module("financier")
  .factory("forkTransactionFilter", () => {
    const state = { criteria: emptyCriteria() };

    function activeCount(c = state.criteria) {
      let n = 0;
      if (c.text && c.text.trim()) n++;
      if (c.from || c.to) n++;
      if (selected(c.categories).length) n++;
      if (c.min !== "" || c.max !== "" || c.direction !== "all") n++;
      if (selected(c.flags).length) n++;
      if (c.status !== "all") n++;
      return n;
    }

    return {
      state,
      activeCount,
      reset() {
        state.criteria = emptyCriteria();
      },
    };
  })

  // Filter function for smart-table: (array, predicateObject).
  // predicateObject = { fork: { criteria, ctx } }, see the directive below.
  .filter("forkTransactionFilter", () => (list, predicate) => {
    const fork = predicate && predicate.fork;
    if (!fork || !fork.active) {
      return list;
    }

    const { criteria: c, ctx } = fork;
    const digits = ctx.digits();

    const text = (c.text || "").trim().toLowerCase();
    const textAmount = /^[\d.,\s€-]+$/.test(text)
      ? text.replace(/[\s€-]/g, "")
      : null;
    const from = dayKey(c.from);
    const to = dayKey(c.to);
    const cats = selected(c.categories);
    const catSet = {};
    cats.forEach((id) => {
      catSet[id] = true;
    });
    // "income" covers both income categories.
    if (catSet.income) {
      catSet.incomeNextMonth = true;
    }
    const min = parseAmount(c.min, digits);
    const max = parseAmount(c.max, digits);
    const flags = selected(c.flags);
    const flagSet = {};
    flags.forEach((f) => {
      flagSet[f] = true;
    });

    const amountText = (value) => {
      const abs = Math.abs(value || 0) / Math.pow(10, digits);
      return abs.toFixed(digits).replace(".", ",");
    };

    const parts = (t) => [t].concat(t.category === "split" ? t.splits : []);

    const matchesText = (t) => {
      return parts(t).some((p) => {
        const fields = [
          p.memo,
          p.transfer
            ? ctx.accountName(p.transfer.account)
            : ctx.payeeName(p.payee),
          ctx.categoryName(p.category, t.date),
        ];
        if (
          fields.some((f) => f && String(f).toLowerCase().indexOf(text) !== -1)
        ) {
          return true;
        }
        if (textAmount) {
          const a = amountText(p.value);
          const needle = textAmount.replace(/\./g, "");
          return a.indexOf(needle) !== -1 || a.replace(",", ".") === needle;
        }
        return false;
      });
    };

    return list.filter((t) => {
      if (from || to) {
        const d = dayKey(t.date);
        if ((from && d < from) || (to && d > to)) {
          return false;
        }
      }

      if (c.status === "open" && (t.cleared || t.reconciled)) {
        return false;
      }
      if (c.status === "cleared" && !(t.cleared || t.reconciled)) {
        return false;
      }

      // Two flags (twoFlags.js): either one matches.
      if (
        flags.length &&
        !(t.flag || t.flag2
          ? flagSet[t.flag] || flagSet[t.flag2]
          : flagSet.none)
      ) {
        return false;
      }

      if (c.direction === "out" && !(t.value < 0)) {
        return false;
      }
      if (c.direction === "in" && !(t.value > 0)) {
        return false;
      }
      if (min !== null || max !== null) {
        const v = Math.abs(t.value || 0);
        if ((min !== null && v < min) || (max !== null && v > max)) {
          return false;
        }
      }

      if (cats.length && !parts(t).some((p) => catSet[p.category])) {
        return false;
      }

      if (text && !matchesText(t)) {
        return false;
      }

      return true;
    });
  })

  .directive(
    "forkTransactionFilter",
    (
      flags,
      flagNames,
      hiddenCategories,
      forkTransactionFilter,
      forkPanels,
    ) => ({
      restrict: "E",
      require: "^stTable",
      // No own scope: the panel below the action row uses `forkFilter` too.
      template: transactionFilterHtml,
      link(scope, element, attrs, table) {
        const dbCtrl = scope.dbCtrl;
        const service = forkTransactionFilter;

        const ctx = {
          digits: () => dbCtrl.currencyDigits,
          accountName: (id) => dbCtrl.getAccountName(id),
          payeeName: (id) => dbCtrl.getPayeeName(id),
          categoryName: (id, date) => dbCtrl.getCategoryName(id, date),
        };

        const f = (scope.forkFilter = {
          close: () => forkPanels.close(),
          state: service.state,
          flags,
          activeCount: () => service.activeCount(),
          flagLabel: (color) => flagNames.label(color, dbCtrl.budgetRecord),
        });

        scope.$watch(
          () => forkPanels.open === "filter",
          (open) => {
            if (open) {
              f.groups = categoryGroups();
              f.flags = offeredFlags();
            }
          },
        );

        f.reset = () => {
          service.reset();
        };

        // Quick picks for the date range.
        f.range = (which) => {
          const now = new Date();
          const y = now.getFullYear();
          const m = now.getMonth();
          const c = service.state.criteria;
          if (which === "thisMonth") {
            c.from = new Date(y, m, 1);
            c.to = new Date(y, m + 1, 0);
          } else if (which === "lastMonth") {
            c.from = new Date(y, m - 1, 1);
            c.to = new Date(y, m, 0);
          } else if (which === "thisYear") {
            c.from = new Date(y, 0, 1);
            c.to = new Date(y, 11, 31);
          } else {
            c.from = null;
            c.to = null;
          }
        };

        f.clearCategories = () => {
          service.state.criteria.categories = {};
        };

        f.categoryCount = () =>
          selected(service.state.criteria.categories).length;

        // Flags hidden in the settings only if a transaction of this account
        // (all of them, not just the filtered ones) has it, or if it is
        // selected already, so it can be deselected.
        function offeredFlags() {
          const keep = {};
          (scope.transactions || []).forEach((t) => {
            [t.flag, t.flag2].forEach((color) => {
              if (color) {
                keep[color] = true;
              }
            });
          });
          const chosen = service.state.criteria.flags;
          const visible = flagNames.visible(dbCtrl.budgetRecord);

          return flags.filter(
            (flag) =>
              visible.indexOf(flag) !== -1 ||
              keep[flag.color] ||
              chosen[flag.color],
          );
        }

        // Category groups sorted like the budget; hidden categories only if
        // they are selected already.
        function categoryGroups() {
          const chosen = service.state.criteria.categories;
          const masters = Object.keys(dbCtrl.masterCategories || {})
            .map((id) => dbCtrl.masterCategories[id])
            .sort((a, b) => a.sort - b.sort);

          return masters
            .map((mc) => ({
              name: mc.name,
              categories: (mc.categories || []).filter(
                (cat) =>
                  chosen[cat.id] ||
                  !hiddenCategories.isHidden(dbCtrl.budgetRecord, cat.id),
              ),
            }))
            .filter((g) => g.categories.length);
        }

        // Count and sum of the filtered list.
        f.shownCount = () => (scope.displayedTransactions || []).length;
        f.totalCount = () => (scope.transactions || []).length;
        f.sum = () =>
          (scope.displayedTransactions || []).reduce(
            (s, t) => s + (t.value || 0),
            0,
          );

        // Hook into smart-table.
        table.setFilterFunction("forkTransactionFilter");

        const apply = () => {
          const tableState = table.tableState();
          tableState.search.predicateObject = {
            fork: {
              active: service.activeCount() > 0,
              criteria: service.state.criteria,
              ctx,
            },
          };
          table.pipe();
        };

        scope.$watch(() => service.state.criteria, apply, true);
      },
    }),
  )

  .directive("forkFilterPanel", () => ({
    restrict: "E",
    template: transactionFilterPanelHtml,
  }));
