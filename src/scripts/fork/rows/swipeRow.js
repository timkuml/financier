// iPhone: swipe a transaction card like in Mail.
//
// - left: a short swipe shows the red "Löschen" to tap on, a long one
//   acts at once
// - right, the same with
//   - unconfirmed imports: "Bestätigen"
//   - others with a flag: "Flagge entfernen", in the color of the flag
//   - others without: "Flagge hinzufügen", opens a popup with the flags
//     (nothing at all when every flag is hidden in the settings)
// - long press: starts selecting several (selectionBar.js)
//
// Upstream hook: fork-swipe-row on the repeated element around each row in
// src/views/account.html.

import { isPhone } from "../mobileRows.js";

export const START = 10; // px until a move counts as a swipe
export const EDGE = 16; // px; left edge of the screen belongs to the "back" gesture
export const BUTTON = 104; // px, width of the opened button (swipeRow.scss)
export const FULL = 0.6; // of the row width: act at once
const LONG_PRESS = 500; // ms
export const SLIDE = 180; // ms, see swipeRow.scss

// What the button does: CSS class -> label
const LABELS = {
  delete: "FORK_DELETE",
  confirm: "FORK_CONFIRM",
  unflag: "FORK_UNFLAG",
  flag: "FORK_FLAG_ADD",
};

// Dark text on light flags (yellow, orange), white on the others.
const LIGHT = 165; // of 255
function isLight(color) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > LIGHT;
}

// The row that shows its button; any other touch closes it.
let opened = null;

document.addEventListener(
  "touchstart",
  (event) => {
    if (opened && !opened.contains(event.target)) {
      opened.forkClose();
    }
  },
  { capture: true, passive: true },
);

angular
  .module("financier")
  .directive("forkSwipeRow", ($translate, forkRowActions, forkSelection) => ({
    restrict: "A",
    link(scope, element, attrs) {
      const wrap = element[0];
      const list = () => [scope.$eval(attrs.forkSwipeRow)];

      let row = null; // the touched .account__tr
      let button = null;
      let side = 0; // -1: swiped to the left, 1: to the right
      let action = null; // key of LABELS
      let offset = 0;
      let startX = 0;
      let startY = 0;
      let startOffset = 0;
      let mode = null; // null | "wait" | "swipe"
      let pressTimer = null;
      let swallowClick = false;

      // Confirming comes first; the next swipe is then about the flag.
      const actionFor = (direction) => {
        if (direction < 0) {
          return "delete";
        }
        if (forkRowActions.canConfirm(list())) {
          return "confirm";
        }
        if (list()[0].flag) {
          return "unflag";
        }
        return forkRowActions.canFlag(scope.dbCtrl.budgetRecord)
          ? "flag"
          : null;
      };

      const act = (event) =>
        scope.$apply(() => {
          if (action === "delete") {
            forkRowActions.remove(list(), scope.dbCtrl, event);
          } else if (action === "flag") {
            forkRowActions.flag(list(), scope.dbCtrl.budgetRecord);
          } else {
            forkRowActions[action](list());
          }
        });

      function reset() {
        if (row) {
          row.classList.remove("fork-swipe__row", "fork-swipe__row--moving");
          row.style.transform = "";
        }
        if (button) {
          button.remove();
        }
        wrap.classList.remove("fork-swipe");
        row = button = null;
        offset = side = 0;
        action = null;
        if (opened === wrap) {
          opened = null;
        }
      }

      function place(x) {
        offset = x;
        row.style.transform = `translateX(${x}px)`;
        button.style.width = `${Math.abs(x)}px`;
        button.classList.toggle(
          "fork-swipe__button--full",
          Math.abs(x) > row.offsetWidth * FULL,
        );
      }

      function slideTo(x, then) {
        row.classList.remove("fork-swipe__row--moving");
        button.classList.remove("fork-swipe__button--moving");
        place(x);
        if (then) {
          setTimeout(then, SLIDE);
        }
      }

      const close = (wrap.forkClose = () => {
        if (opened === wrap) {
          opened = null;
        }
        if (row && button) {
          slideTo(0, reset);
        }
      });

      function begin(direction) {
        side = direction;
        action = actionFor(direction);
        wrap.classList.add("fork-swipe");
        row.classList.add("fork-swipe__row", "fork-swipe__row--moving");
        button = document.createElement("button");
        button.type = "button";
        button.className = `fork-swipe__button fork-swipe__button--moving fork-swipe__button--${action}`;
        if (action === "unflag") {
          const { flag } = list()[0];
          button.style.background = flag;
          button.classList.toggle("fork-swipe__button--light", isLight(flag));
        }
        const label = document.createElement("span");
        label.textContent = $translate.instant(LABELS[action]);
        button.appendChild(label);
        button.addEventListener("click", (event) => {
          event.stopPropagation();
          act(event);
          close();
        });
        wrap.appendChild(button);
      }

      wrap.addEventListener(
        "touchstart",
        (event) => {
          swallowClick = false;
          const target = event.target.closest(".account__tr");
          if (
            !isPhone() ||
            event.touches.length !== 1 ||
            !target ||
            target.parentElement !== wrap ||
            target.closest("transaction-editor")
          ) {
            mode = null;
            return;
          }
          if (row && row !== target) {
            reset();
          }
          row = target;
          startX = event.touches[0].clientX;
          startY = event.touches[0].clientY;
          startOffset = offset;
          mode = "wait";

          clearTimeout(pressTimer);
          if (!opened) {
            pressTimer = setTimeout(() => {
              mode = null;
              swallowClick = true;
              scope.$apply(() =>
                forkSelection.startWith(
                  scope.accountCtrl,
                  scope.$index + scope.startIndex,
                  list()[0],
                ),
              );
            }, LONG_PRESS);
          }
        },
        { passive: true },
      );

      wrap.addEventListener(
        "touchmove",
        (event) => {
          if (!mode) {
            return;
          }
          const dx = event.touches[0].clientX - startX;
          const dy = event.touches[0].clientY - startY;

          if (mode === "wait") {
            if (Math.abs(dx) < START && Math.abs(dy) < START) {
              return;
            }
            clearTimeout(pressTimer);
            const direction = side || Math.sign(dx);
            if (
              Math.abs(dy) > Math.abs(dx) ||
              (!side && forkSelection.multiple) ||
              (direction > 0 && startX < EDGE) ||
              (!side && !actionFor(direction))
            ) {
              mode = null; // scrolling, or nothing to do on this side
              return;
            }
            mode = "swipe";
            if (!button) {
              begin(direction);
            } else {
              row.classList.add("fork-swipe__row--moving");
              button.classList.add("fork-swipe__button--moving");
            }
          }

          event.preventDefault(); // no scrolling while swiping
          const x = startOffset + dx;
          place(side < 0 ? Math.min(0, x) : Math.max(0, x));
        },
        { passive: false },
      );

      const end = (event) => {
        clearTimeout(pressTimer);
        const swiped = mode === "swipe";
        mode = null;

        if (!swiped) {
          // A tap on the opened row (not on its button) closes it.
          if (button && row && row.contains(event.target)) {
            swallowClick = true;
            close();
          }
          return;
        }

        swallowClick = true;
        const width = row.offsetWidth;
        if (event.type === "touchend" && Math.abs(offset) > width * FULL) {
          slideTo(side * width, () => {
            act(event);
            reset(); // still there if a question was answered with "no"
          });
        } else if (
          event.type === "touchend" &&
          Math.abs(offset) > BUTTON / 2 &&
          Math.abs(offset) >= Math.abs(startOffset) - BUTTON / 4
        ) {
          opened = wrap;
          slideTo(side * BUTTON);
        } else {
          close();
        }
      };
      wrap.addEventListener("touchend", end);
      wrap.addEventListener("touchcancel", end);

      // No selecting after a swipe or a long press.
      wrap.addEventListener(
        "click",
        (event) => {
          if (swallowClick && !event.target.closest(".fork-swipe__button")) {
            event.stopPropagation();
            event.preventDefault();
          }
          swallowClick = false;
        },
        true,
      );

      // The virtual list reuses the elements for other transactions.
      scope.$watch(attrs.forkSwipeRow, (now, before) => {
        if (now !== before) {
          reset();
        }
      });
      scope.$on("$destroy", () => {
        clearTimeout(pressTimer);
        reset();
      });
    },
  }));
