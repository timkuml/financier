// Up to two flags per transaction, e.g. "teilen" and "prüfen".
//
// Stored next to upstream's `flag`: the first one stays in `flag`, the
// second goes to `flag2` (missing when there is none). Older versions and
// existing transactions keep working: they only know `flag`.
//
// A transaction with two flags shows one flag split horizontally: the upper
// half in the first color, the lower half in the second (fork.scss).

import "./twoFlags.scss";

const MAX = 2;

angular
  .module("financier")

  // `flag2` on every Transaction, like upstream's `flag`.
  .config(($provide) => {
    $provide.decorator("transaction", ($delegate) => (budgetId) => {
      const Transaction = $delegate(budgetId);
      if (
        !Object.prototype.hasOwnProperty.call(Transaction.prototype, "flag2")
      ) {
        Object.defineProperty(Transaction.prototype, "flag2", {
          configurable: true,
          get() {
            return this._data.flag2 || null;
          },
          set(x) {
            if (x) {
              this._data.flag2 = x;
            } else {
              delete this._data.flag2;
            }
            this._emitChange();
          },
        });
      }
      return Transaction;
    });
  })

  .factory("forkFlags", () => {
    // Works on Transactions and on plain objects with `flag` and `flag2`
    // (the row editor keeps its own copy until it is saved).
    function list(t) {
      const out = [];
      if (t) {
        [t.flag, t.flag2].forEach((color) => {
          if (color && out.indexOf(color) === -1) {
            out.push(color);
          }
        });
      }
      return out;
    }

    // Sets both at once and saves once: two saves right after each other
    // would conflict.
    function apply(t, colors) {
      const [first = null, second = null] = colors;
      if (typeof t._emitChange !== "function") {
        t.flag = first;
        t.flag2 = second;
        return;
      }
      const fn = t.fn;
      t.fn = null;
      t.flag = first;
      t.flag2 = second;
      t.fn = fn;
      t._emitChange();
    }

    return {
      MAX,
      list,
      apply,
      has: (t, color) => list(t).indexOf(color) !== -1,
      full: (t) => list(t).length >= MAX,

      // Tap on a flag: set it, or take it away if it is set. A third one is
      // ignored (the popup shows the others greyed out then).
      toggle(t, color) {
        const colors = list(t);
        const i = colors.indexOf(color);
        if (i !== -1) {
          colors.splice(i, 1);
        } else if (colors.length < MAX) {
          colors.push(color);
        } else {
          return false;
        }
        apply(t, colors);
        return true;
      },

      clear(t) {
        if (list(t).length) {
          apply(t, []);
        }
      },
    };
  })

  // Third directive called `flag` (upstream's and flagNames.js run as well):
  // the flag popup of a row sets several flags, and the row shows two.
  // The second model is the first one plus "2": transaction.flag ->
  // transaction.flag2, transactionCtrl.flag -> transactionCtrl.flag2.
  .directive("flag", ($parse, forkFlags) => ({
    restrict: "A",
    require: "ngModel",
    link(scope, element, attrs) {
      const owner = $parse(attrs.ngModel.replace(/\.flag$/, ""));
      const target = () => owner(scope);

      scope.forkCurrentFlags = () => forkFlags.list(target());
      scope.forkHasFlag = (color) => forkFlags.has(target(), color);
      scope.forkFlagsFull = () => forkFlags.full(target());
      // A flag keeps the popup open, so a second one can follow: upstream
      // closes it on every click inside (dbCtrl.stopPropagation). "Keine"
      // takes both away and closes it as before.
      scope.forkToggleFlag = (color, event) => {
        if (color) {
          event.stopPropagation();
          forkFlags.toggle(target(), color);
        } else {
          forkFlags.clear(target());
        }
      };

      scope.$watch(
        () => forkFlags.list(target()).join(","),
        (colors) => {
          const second = colors.split(",")[1];
          const el = element[0];
          el.classList.toggle("account__flag--two", !!second);
          if (second) {
            el.style.setProperty("--fork-flag2", second);
          } else {
            el.style.removeProperty("--fork-flag2");
          }
        },
      );
    },
  }));
