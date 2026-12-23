// "Erledigt für diesen Monat": budget rows that need no attention any more
// (rent is paid) disappear until the month is over. Rules and storage:
// doneLogic.js. No calculation changes.
//
// - <fork-done-toggle> below the switch Kategorien/Konten: button "6 sind
//   erledigt" with an arrow, missing when nothing is done
// - fork-done-category="category" on each row in budget.html: hides it, or
//   shows it gray with a check mark; swiping on the iPhone (doneSwipe.js)
// - <fork-category-done> in the popup of the category name (rename.html)
// - <fork-done-settings> in the settings: list "Automatisch erledigt"
//
// Only while the current month is the leftmost one: a row runs through all
// displayed months, and when planning the next one everything is needed.
//
// A new transaction in the current month brings back a category marked by
// hand, see "fork:written" at the bottom.
//
// Groups with nothing left to show disappear too: fork-hidden-group in
// hiddenCategories.js asks isGone().

import "./done.scss";
import "./doneTranslations.js";
import { attachDoneSwipe } from "./doneSwipe.js";
import {
  isAuto,
  isDone,
  mark,
  monthId,
  newlyUsed,
  reopen,
  setAuto,
} from "./doneLogic.js";
import toast from "../toast.js";

angular
  .module("financier")
  .factory("forkDone", ($q, $rootScope, hiddenCategories, forkPlanned) => {
    // Per device, until the app is closed.
    const state = { showing: false };

    // The current month if it is the leftmost one, else null.
    function month(dbCtrl) {
      const first = dbCtrl.months && dbCtrl.months[0];
      return first && first.date === monthId(new Date()) ? first : null;
    }

    function done(dbCtrl, id) {
      const current = month(dbCtrl);
      return (
        !!current &&
        isDone(
          dbCtrl.budgetRecord.data,
          id,
          current.date,
          current.categoryCache[id],
          forkPlanned.isDue(id),
        )
      );
    }

    const save = (budgetRecord) => $q.when(budgetRecord.emitChange());

    return {
      state,
      month,
      isDone: done,
      isGone: (dbCtrl, id) => !state.showing && done(dbCtrl, id),

      // Permanently hidden categories without a row do not count.
      count(dbCtrl, months) {
        return month(dbCtrl)
          ? Object.keys(dbCtrl.categories).filter(
              (id) =>
                done(dbCtrl, id) &&
                hiddenCategories.visible(dbCtrl.budgetRecord, id, months),
            ).length
          : 0;
      },

      toggle(dbCtrl, id) {
        const current = month(dbCtrl);
        if (!current) {
          return $q.when();
        }
        $rootScope.$broadcast("drop:close");
        mark(dbCtrl.budgetRecord.data, id, current.date, !done(dbCtrl, id));
        return save(dbCtrl.budgetRecord);
      },

      isAuto: (budgetRecord, id) =>
        isAuto(budgetRecord && budgetRecord.data, id),

      toggleAuto(budgetRecord, id) {
        const { data } = budgetRecord;
        const ids = Object.keys(data.autoDone || {});
        setAuto(
          data,
          isAuto(data, id) ? ids.filter((i) => i !== id) : [...ids, id],
        );
        return save(budgetRecord);
      },

      // Writes into the record WITHOUT saving it (settings page).
      applyAuto: (budgetRecord, ids) => setAuto(budgetRecord.data, ids),
    };
  })

  // forkUndo reports every document written on this device. Changes from
  // other devices have been handled there.
  .run(($rootScope, $timeout, $translate) => {
    const waiting = new Set();

    $rootScope.$on("fork:written", (e, { type, before, after, dbCtrl }) => {
      if (type !== "transaction") {
        return;
      }
      const month = monthId(new Date());
      const ids = newlyUsed(before, after, month);
      if (!ids.length) {
        return;
      }
      ids.forEach((id) => waiting.add(id));

      // The balances are not final while an editor is still saving.
      $timeout(() => {
        const list = [...waiting];
        waiting.clear();
        const { data } = dbCtrl.budgetRecord;
        const { categoryCache } = dbCtrl.manager.getMonth(new Date());
        const opened = list.filter((id) =>
          reopen(data, id, month, categoryCache[id]),
        );
        if (!opened.length) {
          return;
        }
        dbCtrl.budgetRecord.emitChange();
        toast.show(
          $translate.instant(
            opened.length === 1
              ? "FORK_DONE_OPEN_AGAIN"
              : "FORK_DONE_OPEN_MANY",
            {
              name: (dbCtrl.categories[opened[0]] || {}).name,
              count: opened.length,
            },
          ),
        );
      });
    });
  })

  .directive("forkDoneToggle", (forkDone) => ({
    restrict: "E",
    scope: true,
    template: `
      <button
        type="button"
        class="fork-done-toggle"
        ng-if="count()"
        ng-class="{'fork-done-toggle--open': done.showing}"
        ng-click="done.showing = !done.showing"
        aria-expanded="{{done.showing}}"
        title="{{(done.showing ? 'FORK_DONE_HIDE' : 'FORK_DONE_SHOW') | translate}}"
      >
        <i class="fa fa-angle-right fork-done-toggle__arrow"></i>
        <span class="fork-done-toggle__text">{{(count() === 1 ? 'FORK_DONE_ONE' : 'FORK_DONE_COUNT') | translate : {count: count()} }}</span>
        <i class="fa fa-check"></i>
      </button>`,
    link(scope) {
      scope.done = forkDone.state;
      scope.count = () =>
        forkDone.count(
          scope.dbCtrl,
          scope.dbCtrl.months.slice(0, scope.budgetCtrl.showMonths),
        );
    },
  }))

  .directive("forkDoneCategory", (forkDone, $translate) => ({
    restrict: "A",
    link(scope, element, attrs) {
      const id = () => scope.$eval(attrs.forkDoneCategory).id;

      scope.$watch(
        () =>
          forkDone.isDone(scope.dbCtrl, id()) &&
          (forkDone.state.showing ? "gray" : "gone"),
        (look) => {
          element.toggleClass("fork-category--done", look === "gray");
          element.toggleClass("fork-category--gone-done", look === "gone");
        },
      );

      attachDoneSwipe(element[0], {
        enabled: () => !!forkDone.month(scope.dbCtrl),
        label: () =>
          $translate.instant(
            forkDone.isDone(scope.dbCtrl, id())
              ? "FORK_DONE_REOPEN"
              : "FORK_DONE",
          ),
        act: () => scope.$apply(() => forkDone.toggle(scope.dbCtrl, id())),
      });
    },
  }))

  // In the popup of the category name. Both act at once, like "Kategorie
  // ausblenden" next to it.
  .directive("forkCategoryDone", (forkDone) => ({
    restrict: "E",
    scope: true,
    template: `
      <button
        type="button"
        class="button button--link fork-category-hide"
        ng-if="possible"
        ng-click="toggle()"
      >
        <i class="fa" ng-class="isDone() ? 'fa-undo' : 'fa-check'"></i>
        {{(isDone() ? 'FORK_DONE_REOPEN_MONTH' : 'FORK_DONE_MONTH') | translate}}
      </button>
      <button
        type="button"
        class="button button--link fork-category-hide"
        title="{{'FORK_DONE_AUTO_HINT' | translate}}"
        ng-click="toggleAuto()"
      >
        <i class="fa" ng-class="isAuto() ? 'fa-check-square-o' : 'fa-square-o'"></i>
        {{'FORK_DONE_AUTO_MONTHLY' | translate}}
      </button>`,
    link(scope) {
      const { id, dbCtrl } = scope.forkCategory;

      scope.possible = !!forkDone.month(dbCtrl);
      scope.isDone = () => forkDone.isDone(dbCtrl, id);
      scope.toggle = () => forkDone.toggle(dbCtrl, id);
      scope.isAuto = () => forkDone.isAuto(dbCtrl.budgetRecord, id);
      scope.toggleAuto = () => forkDone.toggleAuto(dbCtrl.budgetRecord, id);
    },
  }))

  // `ids`: the chosen categories; the page saves them with "Speichern".
  .directive("forkDoneSettings", () => ({
    restrict: "E",
    scope: { ids: "=", dbCtrl: "=" },
    template: `
      <div class="settings__group" ng-repeat="category in chosen() track by category.id">
        <span class="settings__hidden-category">
          <i class="fa fa-check"></i> {{category.name}}
          <span class="settings__check-hint">{{category.group}}</span>
        </span>
        <button
          type="button"
          class="button button--link-danger settings__group-button"
          ng-click="remove(category.id)"
          title="{{'FORK_DONE_AUTO_REMOVE' | translate}}"
        >
          <i class="fa fa-minus-circle"></i>
        </button>
      </div>
      <select
        class="form__textarea fork-done-settings__add"
        ng-if="dbCtrl"
        ng-model="add.id"
        ng-change="choose()"
        ng-options="c.id as c.name group by c.group for c in others()"
      >
        <option value="">{{'FORK_DONE_AUTO_ADD' | translate}}</option>
      </select>`,
    link(scope) {
      const bySort = (a, b) => a.sort - b.sort;
      const masters = (scope.dbCtrl && scope.dbCtrl.masterCategories) || {};
      const all = Object.values(masters)
        .sort(bySort)
        .flatMap((master) =>
          master.categories.map((c) => ({
            id: c.id,
            name: c.name,
            group: master.name,
          })),
        );

      scope.add = { id: null };
      scope.chosen = () => all.filter((c) => scope.ids.includes(c.id));
      scope.others = () => all.filter((c) => !scope.ids.includes(c.id));
      scope.remove = (id) => {
        scope.ids = scope.ids.filter((i) => i !== id);
      };
      scope.choose = () => {
        if (scope.add.id) {
          scope.ids = [...scope.ids, scope.add.id];
        }
        scope.add.id = null;
      };
    },
  }));
