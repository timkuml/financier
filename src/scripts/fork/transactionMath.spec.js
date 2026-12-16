import { createValueGetterSetter } from "../directives/account/transactionEditor.js";

describe("fork: math in outflow/inflow inputs", () => {
  let $compile;
  let $rootScope;

  beforeEach(angular.mock.module("financier"));

  beforeEach(inject((_$compile_, _$rootScope_) => {
    $compile = _$compile_;
    $rootScope = _$rootScope_;
  }));

  function setup(tag) {
    const scope = $rootScope.$new();
    scope.dbCtrl = { currencyDigits: 2 };
    scope.val = createValueGetterSetter(0);
    const el = $compile(
      `<${tag} ng-model="val.${tag.split("-")[0]}"></${tag}>`,
    )(scope);
    scope.$digest();
    return { scope, input: el.find("input") };
  }

  it("evaluates an expression in the outflow field", () => {
    const { scope, input } = setup("outflow-input");
    input.val("10+5*2").triggerHandler("input");
    scope.$digest();
    expect(scope.val.value).toBe(-2000);

    input.triggerHandler("blur");
    expect(input.val()).toBe("20.00");
  });

  it("evaluates an expression in the inflow field", () => {
    const { scope, input } = setup("inflow-input");
    input.val("(12.5-2.5)/4").triggerHandler("input");
    scope.$digest();
    expect(scope.val.value).toBe(250);
  });

  it("keeps plain numbers and unfinished expressions as before", () => {
    const { scope, input } = setup("inflow-input");
    input.val("12.34").triggerHandler("input");
    scope.$digest();
    expect(scope.val.value).toBe(1234);

    input.val("10+").triggerHandler("input");
    scope.$digest();
    expect(scope.val.value).toBe(0);
  });
});
