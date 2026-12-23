// "Alle Ziele auffüllen" and "Ausgaben des letzten Monats" in the menu of
// the bolt in the month header (directives/quickBudget.html).
//
// Every category gets exactly what is missing this month, the earliest due
// date first, and never more than the money that is still free. The preview
// allows to change the amounts; everything together is one undo step.

import fillGoalsHtml from "./fillGoals.html?raw";
import { distribute } from "./need.js";

angular
  .module("financier")
  .factory("forkFillGoals", (forkSheet, forkGoals, hiddenCategories) => {
    const budgetOf = (month, id) => (month.categories[id] || {}).budget || 0;

    return {
      open(dbCtrl, month) {
        const missing = Object.values(dbCtrl.masterCategories)
          .sort((a, b) => a.sort - b.sort)
          .flatMap((master) => master.categories)
          .filter((c) =>
            hiddenCategories.visible(dbCtrl.budgetRecord, c.id, [month]),
          )
          .map(({ id, name }) => {
            const info = forkGoals.info(dbCtrl, month, id);
            return info && { id, name, ...info };
          })
          // 0 was entered: not this month
          .filter((entry) => entry && entry.missing > 0 && !entry.zero);

        const free = month.cache.totalAvailable;
        const list = distribute(missing, free);
        const sum = () => list.reduce((s, e) => s + (e.amount || 0), 0);

        const fill = {
          free,
          list,
          missing: missing.reduce((s, e) => s + e.missing, 0),
          sum,
          rest: () => free - sum(),
          ready: () => sum() > 0 && sum() <= free,
          submit() {
            if (!fill.ready()) {
              return;
            }
            list.forEach(({ id, amount }) => {
              if (amount) {
                month.setBudget(id, budgetOf(month, id) + amount);
              }
            });
            sheet.close();
          },
        };
        const sheet = forkSheet.open({
          template: fillGoalsHtml,
          dbCtrl,
          values: { fill },
        });
      },

      // Like the other entries of the menu: only where nothing is budgeted.
      lastSpending(dbCtrl, month) {
        const { months } = dbCtrl.manager;
        const last = months[months.indexOf(month) - 1];
        if (!last) {
          return;
        }
        Object.keys(dbCtrl.categories).forEach((id) => {
          const { outflow = 0 } = last.categoryCache[id] || {};
          const isZero = (month.categories[id] || {}).forkZero;
          if (outflow < 0 && !budgetOf(month, id) && !isZero) {
            month.setBudget(id, -outflow);
          }
        });
      },
    };
  })

  // <li fork-fill="goals|spending">, the menu closes by itself.
  .directive("forkFill", (forkFillGoals) => ({
    restrict: "A",
    link(scope, element, attrs) {
      element.on("click", () => {
        const { dbCtrl, month } = scope;
        scope.$apply(() => {
          if (attrs.forkFill === "goals") {
            forkFillGoals.open(dbCtrl, month);
          } else {
            forkFillGoals.lastSpending(dbCtrl, month);
          }
        });
      });
    },
  }));
