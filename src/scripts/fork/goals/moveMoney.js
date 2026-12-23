// "Verfügbar": the amount left in a category as a colored pill. Tapping it
// opens the window to move money:
// - money there: from this category to another one or back to the free money
// - nothing or a minus: into this category, amount already filled in; for a
//   minus also the question of the app what happens to it next month
//
// Moving only changes the budgeted amounts of this month (one undo step).
//
// Upstream hook in src/views/budget.html: fork-move-money="category" on the
// cell (instead of overspending-select), `month` from its scope.

import moveMoneyHtml from "./moveMoney.html?raw";

const FREE = "free";

angular
  .module("financier")
  .factory("forkMoveMoney", (forkSheet, $filter) => {
    const balanceOf = (month, id) =>
      (month.categoryCache[id] || {}).balance || 0;
    const budgetOf = (month, id) => (month.categories[id] || {}).budget || 0;

    function open(dbCtrl, month, category) {
      const balance = balanceOf(month, category.id);
      const giving = balance > 0;
      const cache = month.categoryCache[category.id] || {};

      const others = Object.values(dbCtrl.masterCategories)
        .sort((a, b) => a.sort - b.sort)
        .flatMap((master) => master.categories)
        .filter((c) => c.id !== category.id)
        .map(({ id, name }) => ({ id, name, balance: balanceOf(month, id) }));
      const free = {
        id: FREE,
        free: true,
        balance: month.cache.totalAvailable,
      };

      const list = giving
        ? [
            free,
            // what is missing somewhere comes first
            ...others.filter((c) => c.balance < 0),
            ...others.filter((c) => c.balance >= 0),
          ]
        : [free, ...others].filter((c) => c.balance > 0);

      const move = {
        category,
        balance,
        giving,
        list,
        chosen: null,
        amount: giving ? balance : -balance || undefined,
        nextMonth: $filter("date")(
          new Date(+month.date.slice(0, 4), +month.date.slice(5, 7), 1),
          "MMMM",
        ),
        overspending: cache.overspending ? "allow" : "deny",

        choose(entry) {
          move.chosen = entry;
          if (giving) {
            // fills the other one up, as far as the money goes
            move.amount =
              entry.balance < 0 ? Math.min(balance, -entry.balance) : balance;
          } else {
            move.amount = Math.min(-balance || entry.balance, entry.balance);
          }
        },

        // Balance of the chosen entry afterwards
        after: () =>
          move.chosen.balance + (giving ? 1 : -1) * (move.amount || 0),

        ready: () => !!move.chosen && move.amount > 0,

        submit() {
          if (!move.ready()) {
            return;
          }
          const change = giving ? -move.amount : move.amount;
          month.setBudget(category.id, budgetOf(month, category.id) + change);
          if (!move.chosen.free) {
            const { id } = move.chosen;
            month.setBudget(id, budgetOf(month, id) - change);
          }
          sheet.close();
        },

        setOverspending() {
          month.createCategoryIfEmpty(category.id);
          month.categories[category.id].overspending =
            move.overspending === "allow";
        },
      };

      const sheet = forkSheet.open({
        template: moveMoneyHtml,
        dbCtrl,
        values: { move },
      });
    }

    return { open };
  })

  .directive("forkMoveMoney", ($rootScope, forkMoveMoney) => ({
    restrict: "A",
    link(scope, element, attrs) {
      element.addClass("fork-available");
      element.on("click", () => {
        $rootScope.$broadcast("drop:close");
        scope.$apply(() =>
          forkMoveMoney.open(
            scope.dbCtrl,
            scope.month,
            scope.$eval(attrs.forkMoveMoney),
          ),
        );
      });
    },
  }));
