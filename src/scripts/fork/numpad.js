// Number keypad for money fields on touch devices (iPhone).
//
// 1. Every money field gets inputmode="decimal", so iOS shows the digit pad
//    (digits, the region's decimal comma, backspace). Desktop keyboards
//    ignore the attribute, so nothing changes there.
//    Fields: transaction outflow/inflow incl. splits (transactionValue),
//    budget cells, reconcile balance and starting balance (onUpdate).
//    The filter amount fields set the attribute in their own template.
//
// 2. The digit pad has no + − × ÷ and no Enter key. Fields that understand
//    math (all of the above) get a slim bar with these keys while focused,
//    only on touch devices. It sits right above the keyboard (follows the
//    visual viewport). The keys never take the focus away from the field:
//    they insert the operator like typing would (an "input" event lets
//    Angular see it). "↵" sends Enter, which the fields already handle
//    (next budget cell / save transaction / start reconciliation).

import "./numpad.scss";

const MATH_ATTR = "data-fork-math";

const isTouch = () =>
  window.matchMedia("(hover: none) and (pointer: coarse)").matches;

const markField = (input) => {
  input.setAttribute("inputmode", "decimal");
  input.setAttribute(MATH_ATTR, "");
  // No autocorrect/caps on the rare full keyboard (e.g. iPad).
  input.setAttribute("autocomplete", "off");
  input.setAttribute("autocorrect", "off");
};

// Wrap a directive's link so that its input element gets marked.
// Explicit array DI: ng-annotate does not see decorators in helpers.
const decorateLink = () => [
  "$delegate",
  ($delegate) => {
    const directive = $delegate[0];
    const originalCompile = directive.compile;

    directive.compile = (...args) => {
      const linked = originalCompile.apply(directive, args);
      const post = typeof linked === "function" ? linked : linked.post;
      const pre = typeof linked === "function" ? undefined : linked.pre;

      const wrappedPost = function (scope, element, ...rest) {
        if (element[0] && element[0].tagName === "INPUT") {
          markField(element[0]);
        }
        if (post) {
          return post.call(this, scope, element, ...rest);
        }
      };

      return pre ? { pre, post: wrappedPost } : wrappedPost;
    };

    return $delegate;
  },
];

angular.module("financier").config([
  "$provide",
  ($provide) => {
    $provide.decorator("transactionValueDirective", decorateLink());
    $provide.decorator("onUpdateDirective", decorateLink());
  },
]);

// ---- Operator bar ------------------------------------------------------

const KEYS = [
  { label: "+", insert: "+" },
  { label: "−", insert: "-" },
  { label: "×", insert: "*" },
  { label: "÷", insert: "/" },
  { label: "(", insert: "(" },
  { label: ")", insert: ")" },
  { label: "↵", enter: true },
];

let bar;
let current;

const insertText = (input, text) => {
  const value = input.value;
  let start = input.selectionStart ?? value.length;
  let end = input.selectionEnd ?? value.length;

  // Like calcInput: a field that is fully selected on focus keeps its value,
  // the operator is appended ("50" selected, "+" → "50+").
  if (end === value.length && text !== "(") {
    start = end = value.length;
  }

  input.setRangeText(text, start, end, "end");
  input.dispatchEvent(new Event("input", { bubbles: true }));
};

const sendEnter = (input) => {
  ["keydown", "keypress"].forEach((type) => {
    const event = new KeyboardEvent(type, {
      key: "Enter",
      code: "Enter",
      bubbles: true,
      cancelable: true,
    });
    // jqLite handlers read the legacy which/keyCode.
    Object.defineProperty(event, "which", { get: () => 13 });
    Object.defineProperty(event, "keyCode", { get: () => 13 });
    input.dispatchEvent(event);
  });
};

const press = (key) => {
  const input = current;
  if (!input || document.activeElement !== input) {
    return;
  }
  if (key.enter) {
    sendEnter(input);
  } else {
    insertText(input, key.insert);
  }
};

const place = () => {
  if (!bar || !current) {
    return;
  }
  const vv = window.visualViewport;
  const bottom = vv ? vv.offsetTop + vv.height : window.innerHeight;
  bar.style.top = `${bottom - bar.offsetHeight}px`;
  if (vv) {
    bar.style.left = `${vv.offsetLeft}px`;
    bar.style.width = `${vv.width}px`;
  }
};

const createBar = () => {
  bar = document.createElement("div");
  bar.className = "fork-numpad";
  bar.setAttribute("aria-hidden", "true");

  KEYS.forEach((key) => {
    const button = document.createElement("button");
    button.type = "button";
    button.tabIndex = -1;
    button.className = "fork-numpad__key";
    if (key.enter) {
      button.classList.add("fork-numpad__key--enter");
    }
    button.textContent = key.label;

    // Act on touch/mouse down and cancel it, so the field keeps the focus
    // (and the keyboard stays open).
    const handler = (event) => {
      event.preventDefault();
      event.stopPropagation();
      press(key);
    };
    button.addEventListener("touchstart", handler, { passive: false });
    button.addEventListener("mousedown", handler);

    bar.appendChild(button);
  });

  // Taps on the bar itself (between keys) must not blur the field either.
  bar.addEventListener("touchstart", (e) => e.preventDefault(), {
    passive: false,
  });
  bar.addEventListener("mousedown", (e) => e.preventDefault());

  document.body.appendChild(bar);
};

const show = (input) => {
  if (!bar) {
    createBar();
  }
  current = input;
  bar.classList.add("fork-numpad--open");
  // The tap that focused the field may still be going on: its click must
  // reach the field, not the bar that just appeared on top of it.
  bar.style.pointerEvents = "none";
  setTimeout(() => (bar.style.pointerEvents = ""), 100);
  place();
  // The keyboard animates in; place again once it settled.
  setTimeout(place, 300);
};

const hide = () => {
  current = null;
  if (bar) {
    bar.classList.remove("fork-numpad--open");
  }
};

document.addEventListener("focusin", (event) => {
  const target = event.target;
  if (target && target.hasAttribute && target.hasAttribute(MATH_ATTR)) {
    if (isTouch()) {
      show(target);
    }
  } else {
    hide();
  }
});

document.addEventListener("focusout", () => {
  // Focus may move straight to the next money field (Enter in the budget).
  setTimeout(() => {
    const active = document.activeElement;
    if (!active || !active.hasAttribute || !active.hasAttribute(MATH_ATTR)) {
      hide();
    }
  }, 0);
});

if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", place);
  window.visualViewport.addEventListener("scroll", place);
}
window.addEventListener("resize", place);
