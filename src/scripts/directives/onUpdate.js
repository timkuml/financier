import { evaluateMath } from "../utils/evaluateMath.js";

angular
  .module("financier")
  .directive("onUpdate", ($filter, $timeout, $locale) => {
    const numberFilter = $filter("number");
    const intCurrencyFilter = $filter("intCurrency");

    function link(scope, element, attrs) {
      let oldValue;

      // fork: with the locale, its separators arrive after the first amounts
      const locale = () => $locale.id;
      scope.$watchGroup(["viewModel", "viewZero", locale], ([val, zero]) => {
        if (document.activeElement !== element[0]) {
          setView(val, zero);
        }
      });

      const parse = () => {
        try {
          const groupSep = $locale.NUMBER_FORMATS.GROUP_SEP;
          const decimalSep = $locale.NUMBER_FORMATS.DECIMAL_SEP;

          let v = element.val();
          if (groupSep) {
            v = v.replaceAll(groupSep, "");
          }
          if (decimalSep && decimalSep !== ".") {
            v = v.replaceAll(decimalSep, ".");
          }

          const val = evaluateMath(v);
          oldValue = val.toFixed(scope.$parent.dbCtrl.currencyDigits);
          // eslint-disable-next-line no-unused-vars
        } catch (e) {
          oldValue = attrs.required ? null : 0;
        }

        if (!isFinite(oldValue) || isNaN(oldValue)) {
          oldValue = attrs.required ? null : 0;
        }

        if (attrs.required && oldValue == null) {
          return null;
        }

        const val = Math.round(
          oldValue * Math.pow(10, scope.$parent.dbCtrl.currencyDigits),
        );

        return val;
      };

      element.on("input", () => {
        validate();
        scope.$apply();
      });

      element.on("keypress blur", (event) => {
        if (event.which === 13 || event.type == "blur") {
          // enter or blur
          const val = parse();
          // fork: "0" is an amount too, an empty field is none
          const zero = val === 0 && /\d/.test(element.val());

          scope.onUpdate({
            model: val, // float $2.50123 ==> int 250
            zero,
          });

          // 20.20 => 20.2 goes to 20.20
          setView(val, zero && "viewZero" in attrs);

          scope.$apply();
        }
      });

      element.on("focus", () => {
        element.one("mouseup", () => {
          element[0].select();

          return false;
        });
      });

      function validate() {
        const isValid = parse() != null;

        scope.onValidate({ isValid });
      }

      function setView(val, zero) {
        oldValue = numberFilter(
          intCurrencyFilter(val, true, scope.$parent.dbCtrl.currencyDigits),
          scope.$parent.dbCtrl.currencyDigits,
        );

        if (attrs.required || val !== 0 || zero) {
          element.val(oldValue);
        } else {
          element.val("");
        }
      }
    }

    return {
      restrict: "A",
      scope: {
        viewModel: "=",
        viewZero: "<?",
        onUpdate: "&",
        onValidate: "&",
      },
      link,
    };
  });
