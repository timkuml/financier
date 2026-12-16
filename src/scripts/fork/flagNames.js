// Custom names for the flag colors.
// Stored in the budget record as `flagNames: { "#ff0000": "Steuer", ... }`,
// so they are part of the backup (export/import) and of any later sync.
// A color without a custom name falls back to the translated default ("Rot").

angular
  .module("financier")
  .factory("flagNames", ($translate, flags) => {
    function stored(budgetRecord) {
      return (budgetRecord && budgetRecord.data.flagNames) || {};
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

      save(budgetRecord, names) {
        const cleaned = {};

        flags.forEach((flag) => {
          const name = ((names && names[flag.color]) || "").trim();
          if (name) {
            cleaned[flag.color] = name;
          }
        });

        budgetRecord.data.flagNames = cleaned;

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

  // Adds a tooltip with the flag name to every flag in the transaction list.
  // Same name as upstream's `flag` directive: Angular runs both, so the
  // upstream templates need no change for this.
  .directive("flag", (flagNames) => ({
    restrict: "A",
    require: "ngModel",
    link(scope, element, attrs, ngModelCtrl) {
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
