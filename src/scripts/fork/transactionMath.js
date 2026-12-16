// Math in the outflow/inflow fields of transactions and splits.
//
// Budget cells (onUpdate directive) already accept expressions like "10+5",
// but the transaction fields use the `transactionValue` directive, which only
// does `+value`. This decorator puts a step in front of its parser that
// evaluates the expression with the same safe parser (utils/evaluateMath.js)
// and hands the result on as a plain number in the locale's format, so the
// upstream parser keeps doing the rest (rounding, 0/empty handling).
// While an expression is unfinished ("10+") the part typed so far counts.
// On blur the field shows the computed, formatted amount.

import { evaluateMath } from "../utils/evaluateMath.js";

angular.module("financier").config(($provide) => {
  $provide.decorator("transactionValueDirective", ($delegate, $locale) => {
    const directive = $delegate[0];
    const originalLink = directive.link;

    const normalize = (value) => {
      const groupSep = $locale.NUMBER_FORMATS.GROUP_SEP;
      const decimalSep = $locale.NUMBER_FORMATS.DECIMAL_SEP;

      if (groupSep) {
        value = value.replaceAll(groupSep, "");
      }
      if (decimalSep && decimalSep !== ".") {
        value = value.replaceAll(decimalSep, ".");
      }
      return value;
    };

    // Anything beyond a plain (optionally signed) number.
    const isExpression = (value) =>
      typeof value === "string" && /[+*/()]|.-/.test(normalize(value).trim());

    const link = (scope, element, attrs, ngModelCtrl) => {
      originalLink(scope, element, attrs, ngModelCtrl);

      ngModelCtrl.$parsers.unshift((value) => {
        if (!isExpression(value)) {
          return value;
        }

        const decimalSep = $locale.NUMBER_FORMATS.DECIMAL_SEP || ".";
        const toView = (num) => String(num).replace(".", decimalSep);

        const tryEvaluate = (expr) => {
          try {
            const result = evaluateMath(expr);
            return isFinite(result) ? result : null;
            // eslint-disable-next-line no-unused-vars
          } catch (e) {
            return null;
          }
        };

        const expr = normalize(value);
        let result = tryEvaluate(expr);

        // Unfinished while typing ("10+", "(3*2"): use what is complete so
        // far, so the model keeps its value. Otherwise the transaction's
        // getter/setter turns the field to 0 and Angular clears the input.
        if (result === null) {
          let partial = expr.trim().replace(/[-+*/(\s]+$/, "");
          const open =
            (partial.match(/\(/g) || []).length -
            (partial.match(/\)/g) || []).length;
          partial += ")".repeat(Math.max(open, 0));
          result = partial ? tryEvaluate(partial) : null;
        }

        if (result === null) {
          // Still nothing usable: keep the current amount.
          const digits = scope.$parent.dbCtrl.currencyDigits;
          const current = ngModelCtrl.$modelValue;
          return current ? toView(current / Math.pow(10, digits)) : "";
        }

        return toView(result);
      });

      element.on("blur", () => {
        if (!isExpression(ngModelCtrl.$viewValue)) {
          return;
        }

        const formatted = ngModelCtrl.$formatters.reduceRight(
          (acc, formatter) => formatter(acc),
          ngModelCtrl.$modelValue,
        );
        ngModelCtrl.$viewValue = formatted;
        ngModelCtrl.$render();
      });
    };

    directive.link = link;
    directive.compile = () => link;

    return $delegate;
  });
});
