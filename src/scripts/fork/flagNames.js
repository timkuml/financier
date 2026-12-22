// Custom names for the flag colors.
// Stored in the budget record as `flagNames: { "#ff0000": "Steuer", ... }`,
// so they are part of the backup (export/import) and of any later sync.
// A color without a custom name falls back to the translated default ("Rot").
//
// Flags can also be hidden: `hiddenFlags: ["#b852a9", ...]` in the budget
// record. Hidden flags are left out wherever a flag is set (flag popup, swipe
// popup). Transactions that already have one keep showing it, and the filter
// still offers it.

angular
  .module("financier")
  .factory("flagNames", ($translate, flags) => {
    function stored(budgetRecord) {
      return (budgetRecord && budgetRecord.data.flagNames) || {};
    }

    function hiddenList(budgetRecord) {
      return (budgetRecord && budgetRecord.data.hiddenFlags) || [];
    }

    return {
      get(budgetRecord) {
        return angular.copy(stored(budgetRecord));
      },

      label(color, budgetRecord) {
        if (!color) {
          return undefined;
        }

        const custom = stored(budgetRecord)[color];
        if (custom) {
          return custom;
        }

        const flag = flags.find((f) => f.color === color);
        return flag ? $translate.instant(flag.label) : undefined;
      },

      // { "#b852a9": true } for the settings page.
      hidden(budgetRecord) {
        const map = {};
        hiddenList(budgetRecord).forEach((color) => {
          map[color] = true;
        });
        return map;
      },

      // The flags to offer when setting one. `keep` (the current flag of the
      // transaction) stays in the list even if it is hidden.
      visible(budgetRecord, keep) {
        const hidden = hiddenList(budgetRecord);
        return flags.filter(
          (f) => f.color === keep || hidden.indexOf(f.color) === -1,
        );
      },

      save(budgetRecord, names, hidden) {
        const cleaned = {};

        flags.forEach((flag) => {
          const name = ((names && names[flag.color]) || "").trim();
          if (name) {
            cleaned[flag.color] = name;
          }
        });

        budgetRecord.data.flagNames = cleaned;

        if (hidden) {
          budgetRecord.data.hiddenFlags = flags
            .map((f) => f.color)
            .filter((color) => hidden[color]);
        }

        return budgetRecord.emitChange();
      },
    };
  })

  // {{ color | flagName:dbCtrl.budgetRecord }}
  // Stateful, because the names can change while the color stays the same.
  .filter("flagName", (flagNames) => {
    const filter = (color, budgetRecord) =>
      flagNames.label(color, budgetRecord);
    filter.$stateful = true;
    return filter;
  })

  // ng-repeat="flag in flagCtrl.flags | visibleFlags:dbCtrl.budgetRecord:forkCurrentFlag()"
  // Stateful, because hiding a flag changes the result for the same input.
  .filter("visibleFlags", (flagNames) => {
    const filter = (list, budgetRecord, keep) => {
      const visible = flagNames.visible(budgetRecord, keep);
      return (list || []).filter((f) => visible.indexOf(f) !== -1);
    };
    filter.$stateful = true;
    return filter;
  })

  // Adds a tooltip with the flag name to every flag in the transaction list.
  // Same name as upstream's `flag` directive: Angular runs both, so the
  // upstream templates need no change for this.
  .directive("flag", (flagNames) => ({
    restrict: "A",
    require: "ngModel",
    link(scope, element, attrs, ngModelCtrl) {
      // The current flag of this transaction, for the visibleFlags filter in
      // the flag popup: a hidden flag that is already set stays selectable.
      scope.forkCurrentFlag = () => ngModelCtrl.$modelValue;

      scope.$watch(
        () =>
          flagNames.label(
            ngModelCtrl.$viewValue,
            scope.$eval("dbCtrl.budgetRecord"),
          ),
        (label) => {
          element.attr("title", label || "");
        },
      );
    },
  }));
