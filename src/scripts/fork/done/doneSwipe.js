// iPhone: swipe a budget row to the right to mark it as done or to bring it
// back. Feels like the transactions (rows/swipeRow.js): a short swipe shows a
// button to tap on, a long one acts at once.
//
// The button hangs on the left outside of the row and comes in with it, so
// the rows need no extra element around them.

import { isPhone } from "../mobileRows.js";
import { BUTTON, EDGE, FULL, SLIDE, START } from "../rows/swipeRow.js";

let opened = null; // function that closes the open row

document.addEventListener(
  "touchstart",
  (event) => {
    if (opened && !event.target.closest(".fork-done-swipe")) {
      opened();
    }
  },
  { capture: true, passive: true },
);

export function attachDoneSwipe(row, { enabled, label, act }) {
  let button = null;
  let offset = 0;
  let startX = 0;
  let startY = 0;
  let startOffset = 0;
  let mode = null; // null | "wait" | "swipe"
  let swallowClick = false;

  function reset() {
    if (button) {
      button.remove();
      button = null;
    }
    row.classList.remove("fork-done-swipe", "fork-done-swipe--moving");
    row.style.transform = "";
    offset = 0;
    if (opened === close) {
      opened = null;
    }
  }

  function place(x) {
    offset = x;
    row.style.transform = `translateX(${x}px)`;
    button.style.width = `${x}px`;
    button.classList.toggle(
      "fork-done-swipe__button--full",
      x > row.offsetWidth * FULL,
    );
  }

  function slideTo(x, then) {
    row.classList.remove("fork-done-swipe--moving");
    place(x);
    if (then) {
      setTimeout(then, SLIDE);
    }
  }

  function close() {
    if (opened === close) {
      opened = null;
    }
    if (button) {
      slideTo(0, reset);
    }
  }

  function begin() {
    row.classList.add("fork-done-swipe");
    button = document.createElement("button");
    button.type = "button";
    button.className = "fork-done-swipe__button";
    const text = document.createElement("span");
    text.textContent = label();
    button.appendChild(text);
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      reset();
      act();
    });
    row.appendChild(button);
  }

  row.addEventListener(
    "touchstart",
    (event) => {
      swallowClick = false;
      mode = null;
      if (opened && opened !== close) {
        opened();
      }
      if (
        !isPhone() ||
        event.touches.length !== 1 ||
        event.target === document.activeElement || // moving the text cursor
        !enabled()
      ) {
        return;
      }
      startX = event.touches[0].clientX;
      startY = event.touches[0].clientY;
      startOffset = offset;
      mode = "wait";
    },
    { passive: true },
  );

  row.addEventListener(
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
        if (
          Math.abs(dy) > Math.abs(dx) ||
          (!button && (dx < 0 || startX < EDGE))
        ) {
          mode = null; // scrolling, or the "back" gesture
          return;
        }
        mode = "swipe";
        if (!button) {
          begin();
        }
        row.classList.add("fork-done-swipe--moving");
      }

      event.preventDefault(); // no scrolling while swiping
      place(Math.max(0, startOffset + dx));
    },
    { passive: false },
  );

  const end = (event) => {
    const swiped = mode === "swipe";
    mode = null;

    if (!swiped) {
      // A tap on the opened row (not on its button) closes it.
      if (button && !button.contains(event.target)) {
        swallowClick = true;
        close();
      }
      return;
    }

    swallowClick = true;
    if (event.type === "touchend" && offset > row.offsetWidth * FULL) {
      slideTo(row.offsetWidth, () => {
        reset();
        act();
      });
    } else if (
      event.type === "touchend" &&
      offset > BUTTON / 2 &&
      offset >= startOffset - BUTTON / 4
    ) {
      opened = close;
      slideTo(BUTTON);
    } else {
      close();
    }
  };
  row.addEventListener("touchend", end);
  row.addEventListener("touchcancel", end);

  // No popup or text field after a swipe.
  row.addEventListener(
    "click",
    (event) => {
      if (swallowClick && !event.target.closest(".fork-done-swipe__button")) {
        event.stopPropagation();
        event.preventDefault();
      }
      swallowClick = false;
    },
    true,
  );
}
