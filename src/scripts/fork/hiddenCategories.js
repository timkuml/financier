// "Kategorie ausblenden": categories that are no longer used, without
// deleting them (deleting removes all their budget amounts in every month
// and changes past months and today's "Verfügbar").
//
// Hiding changes NO calculation. It only affects the display:
// - Budget view: the row of a hidden category is shown (greyed, eye-slash
//   icon) only while one of the displayed months has activity for it
//   (budget, outflow or balance not 0). Otherwise it is not shown. A group
//   whose categories are all hidden and inactive is not shown either.
// - Category pickers (transaction editor): hidden categories are not
//   offered, except the one a transaction already has.
// - Settings page: list of hidden categories to show them again.
//
// Stored in the budget record as `hiddenCategories: { <categoryId>: true }`
// (short category ids, unchanged by backup import), so it travels with
// backups.
//
// When hiding a category with a positive balance in the current month, the
// user is asked whether to book the rest back to "Verfügbar" (= lower this
// month's budget by the rest, exactly what one would do by hand). Otherwise
// the rest would roll over every month and keep the row visible.

import hideCategoryHtml from "./hideCategory.html?raw";

angular
  .module("financier")
  .factory("hiddenCategories", ($q, $rootScope, ngDialog) => {
    function map(budgetRecord) {
      return (
        (budgetRecord &&
          budgetRecord.data &&
          budgetRecord.data.hiddenCategories) ||
        {}
      );
    }

    function isHidden(budgetRecord, categoryId) {
      return !!map(budgetRecord)[categoryId];
    }

    // Writes the new map into the record WITHOUT saving it.
    function apply(budgetRecord, ids) {
      const cleaned = {};

      ids.forEach((id) => {
        cleaned[id] = true;
      });

      budgetRecord.data.hiddenCategories = cleaned;
    }

    function set(budgetRecord, categoryId, hidden) {
      if (isHidden(budgetRecord, categoryId) === !!hidden) {
        return $q.when();
      }

      const ids = Object.keys(map(budgetRecord)).filter(
        (id) => id !== categoryId,
      );

      if (hidden) {
        ids.push(categoryId);
      }

      apply(budgetRecord, ids);

      return $q.when(budgetRecord.emitChange());
    }

    // Does the category have anything in this month?
    function activeIn(month, categoryId) {
      const monthCat = month.categories[categoryId];
      const cache = month.categoryCache[categoryId];

      return !!(
        (monthCat && monthCat.budget) ||
        (cache && (cache.balance || cache.outflow || cache.outflowCount))
      );
    }

    // Should the budget row be shown in the displayed months?
    function visible(budgetRecord, categoryId, months) {
      return (
        !isHidden(budgetRecord, categoryId) ||
        (months || []).some((m) => activeIn(m, categoryId))
      );
    }

    // Hide from the budget view / rename popover, with the question about
    // a positive rest in the current month.
    function hide(dbCtrl, category) {
      const month = dbCtrl.manager.getMonth(new Date());
      const cache = month.categoryCache[category.id];
      const balance = (cache && cache.balance) || 0;

      let ask = $q.when("hide");

      if (balance > 0) {
        const scope = $rootScope.$new(true);

        scope.category = category.name;
        scope.balance = balance;
        scope.currencySymbol = dbCtrl.currencySymbol;
        scope.currencyDigits = dbCtrl.currencyDigits;

        ask = ngDialog
          .openConfirm({
            template: hideCategoryHtml,
            plain: true,
            scope,
            className: "ngdialog-theme-default modal",
          })
          .finally(() => scope.$destroy());
      }

      return ask.then((choice) => {
        if (choice === "book") {
          const monthCat = month.categories[category.id];
          const budget = (monthCat && monthCat.budget) || 0;

          month.setBudget(category.id, budget - balance);
        }

        return set(dbCtrl.budgetRecord, category.id, true);
      });
    }

    return { isHidden, set, apply, activeIn, visible, hide, map };
  })

  // On a category row in budget.html: `fork-hidden-category="category.id"`.
  .directive("forkHiddenCategory", (hiddenCategories) => ({
    restrict: "A",
    link(scope, element, attrs) {
      scope.$watch(
        () => {
          const id = scope.$eval(attrs.forkHiddenCategory);
          const dbCtrl = scope.dbCtrl;
          const br = dbCtrl.budgetRecord;

          if (!hiddenCategories.isHidden(br, id)) {
            return "shown";
          }

          const months = dbCtrl.months.slice(0, scope.budgetCtrl.showMonths);

          return hiddenCategories.visible(br, id, months) ? "hidden" : "gone";
        },
        (state) => {
          element.toggleClass("fork-category--hidden", state === "hidden");
          element.toggleClass("fork-category--gone", state === "gone");
        },
      );
    },
  }))

  // On a group in budget.html: `fork-hidden-group="masterCategory"`.
  // Not shown if it has categories and all of them are hidden and inactive,
  // done for this month (done/doneCategories.js) or filtered by their goal
  // ring (goals/ringFilter.js).
  .directive(
    "forkHiddenGroup",
    (hiddenCategories, forkDone, forkRingFilter) => ({
      restrict: "A",
      link(scope, element, attrs) {
        scope.$watch(
          () => {
            const group = scope.$eval(attrs.forkHiddenGroup);
            const dbCtrl = scope.dbCtrl;
            const br = dbCtrl.budgetRecord;

            const count = scope.budgetCtrl.showMonths;

            if (!group || !group.categories || !group.categories.length) {
              return forkRingFilter.isEmptyGroupGone(dbCtrl, count);
            }

            const months = dbCtrl.months.slice(0, count);

            return group.categories.every(
              (c) =>
                !hiddenCategories.visible(br, c.id, months) ||
                forkDone.isGone(dbCtrl, c.id) ||
                forkRingFilter.isGone(dbCtrl, count, c.id),
            );
          },
          (gone) => {
            element.toggleClass("fork-category--gone", gone);
          },
        );
      },
    }),
  )

  // Button in the category's rename popover (next to "Kategorie löschen").
  .directive("forkCategoryHide", (hiddenCategories, $rootScope) => ({
    restrict: "E",
    scope: true,
    template: `
      <button
        type="button"
        class="button button--link fork-category-hide"
        ng-click="toggle()"
      >
        <i class="fa" ng-class="hidden() ? 'fa-eye' : 'fa-eye-slash'"></i>
        {{(hidden() ? 'SHOW_CATEGORY' : 'HIDE_CATEGORY') | translate}}
      </button>`,
    link(scope) {
      const { id, dbCtrl } = scope.forkCategory;

      scope.hidden = () => hiddenCategories.isHidden(dbCtrl.budgetRecord, id);

      scope.toggle = () => {
        const category = dbCtrl.categories[id];
        const wasHidden = scope.hidden();

        $rootScope.$broadcast("drop:close");

        if (wasHidden) {
          hiddenCategories.set(dbCtrl.budgetRecord, id, false);
        } else if (category) {
          hiddenCategories.hide(dbCtrl, category);
        }
      };
    },
  }))

  // Category pickers: drop hidden categories from the list, but keep the
  // one the transaction already has. Wraps upstream's pre-link function.
  .config(($provide) => {
    $provide.decorator(
      "categorySuggestDirective",
      ($delegate, hiddenCategories) => {
        const directive = $delegate[0];
        const compile = directive.compile;

        directive.compile = function () {
          const linkFns = compile.apply(this, arguments);
          const pre = linkFns.pre;

          linkFns.pre = function (scope) {
            const result = pre.apply(this, arguments);
            const br = scope.$parent.$eval("dbCtrl.budgetRecord");
            const keep = (c) =>
              !hiddenCategories.isHidden(br, c.id) || c.id === scope.ngModel;

            scope.items = scope.items.filter(keep);

            // The dropdown template lists masterCategory.categories, so it
            // gets filtered copies of the groups.
            scope.masterCategoriesArr = scope.masterCategoriesArr
              .map((master) => {
                const copy = Object.create(master);

                copy.categories = master.categories.filter(keep);

                return copy;
              })
              .filter((master) => master.categories.length);

            return result;
          };

          return linkFns;
        };

        return $delegate;
      },
    );
  });
