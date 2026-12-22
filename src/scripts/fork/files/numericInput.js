// fork-numeric="expression": digit keyboard and digits only, as long as the
// expression is true.

angular.module("financier").directive("forkNumeric", () => ({
  restrict: "A",
  require: "ngModel",
  link(scope, element, attrs, ngModel) {
    let numeric = false;
    scope.$watch(attrs.forkNumeric, (on) => {
      numeric = !!on;
      element.attr("inputmode", numeric ? "numeric" : "text");
      if (numeric) {
        element.attr("pattern", "[0-9]*");
      } else {
        element.removeAttr("pattern");
      }
    });

    ngModel.$parsers.push((value) => {
      if (!numeric || !/[^0-9]/.test(value)) {
        return value;
      }
      const digits = value.replace(/[^0-9]/g, "");
      ngModel.$setViewValue(digits);
      ngModel.$render();
      return digits;
    });
  },
}));
