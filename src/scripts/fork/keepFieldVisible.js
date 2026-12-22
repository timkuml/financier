// Touch devices (iPhone): the field being edited stays visible above the
// on-screen keyboard, everywhere in the app.
//
// iOS only moves the page for the keyboard itself, does not know the
// operator bar on top of it (numpad.js) and cannot scroll a list any
// further than its end. So whenever a field gets the focus or the keyboard
// changes its size, this scrolls the lists/dialogs around the field until it
// is visible. Is there not enough left to scroll (last rows of the budget),
// the scroll area gets extra room at its end while the keyboard is open.
//
// Fields in popovers: touchDrops.js moves the popover above the keyboard,
// this only scrolls inside of it.

import { isTouch, visibleArea } from "./visibleArea.js";

// Distance to the keyboard, so the next row is visible too.
const GAP_BELOW = 40;
const GAP_ABOVE = 8;

// iOS animates the keyboard and may move the page meanwhile: check again.
const SETTLE_MS = [100, 350, 700];
// Later than the click of a tapped button, so it does not move away before.
const CLEANUP_MS = 400;

const NO_KEYBOARD =
  /^(button|checkbox|color|file|hidden|image|radio|range|reset|submit)$/;

const isField = (el) =>
  !!el &&
  !el.readOnly &&
  !el.disabled &&
  (el.tagName === "TEXTAREA" ||
    el.isContentEditable ||
    (el.tagName === "INPUT" && !NO_KEYBOARD.test(el.type)));

// Scroll areas around the field, innermost first.
function scrollersOf(field) {
  const found = [];
  for (
    let el = field.parentElement;
    el && el !== document.body;
    el = el.parentElement
  ) {
    if (/^(auto|scroll)$/.test(window.getComputedStyle(el).overflowY)) {
      found.push(el);
    }
  }
  return found;
}

// How far the field has to move up (> 0) or down (< 0) to be visible.
function distance(field, scroller) {
  const area = visibleArea();
  const box = scroller.getBoundingClientRect();
  const rect = field.getBoundingClientRect();
  const top = Math.max(area.top, box.top);
  const bottom = Math.min(area.bottom, box.bottom);
  // Little room (landscape): the field itself matters, not the gap.
  const gap = Math.max(
    0,
    Math.min(GAP_BELOW, bottom - top - rect.height - GAP_ABOVE),
  );

  // Top first: a field taller than the visible area shows its beginning.
  if (rect.top < top) {
    return rect.top - top - GAP_ABOVE;
  }
  if (rect.bottom > bottom - gap) {
    return Math.min(rect.bottom - bottom + gap, rect.top - top);
  }
  return 0;
}

// ---- Extra room at the end ---------------------------------------------

const changed = new Map(); // element -> its own inline styles

function clearRoom() {
  changed.forEach((before, el) => Object.assign(el.style, before));
  changed.clear();
}

function addRoom(scroller) {
  if (changed.has(scroller) || scroller.closest(".drop-element")) {
    return;
  }

  const { bottom } = visibleArea();
  const box = scroller.getBoundingClientRect();
  const covered = box.bottom - bottom;
  if (covered <= 0) {
    return;
  }

  const style = window.getComputedStyle(scroller);
  changed.set(scroller, {
    maxHeight: scroller.style.maxHeight,
    paddingBottom: scroller.style.paddingBottom,
  });

  if (style.maxHeight !== "none") {
    // As tall as its content (transaction editor): end above the keyboard.
    scroller.style.maxHeight = `${Math.max(bottom - box.top, 80)}px`;
  } else {
    const padding = parseFloat(style.paddingBottom) || 0;
    scroller.style.paddingBottom = `${Math.ceil(padding + covered)}px`;
  }
}

// ---- Keep visible ------------------------------------------------------

function keepVisible() {
  const field = document.activeElement;
  if (!isTouch() || !isField(field)) {
    return;
  }

  const scrollers = scrollersOf(field);
  const scroll = () =>
    scrollers.forEach((el) => {
      const by = distance(field, el);
      if (by) {
        el.scrollTop += by;
      }
    });

  scroll();

  // Compare with the tolerance of rounded scroll positions.
  if (scrollers.length && distance(field, scrollers[0]) > 1) {
    addRoom(scrollers[0]);
    scroll();
  }
}

let timers = [];

function stop() {
  timers.forEach(clearTimeout);
  timers = [];
}

function settle() {
  stop();
  // After the frame in which touchDrops.js moves its popover.
  requestAnimationFrame(() => requestAnimationFrame(keepVisible));
  timers = SETTLE_MS.map((ms) => setTimeout(keepVisible, ms));
}

let cleanup;

document.addEventListener("focusin", (event) => {
  if (isTouch() && isField(event.target)) {
    clearTimeout(cleanup);
    settle();
  }
});

document.addEventListener("focusout", () => {
  clearTimeout(cleanup);
  cleanup = setTimeout(() => {
    if (!isField(document.activeElement)) {
      stop();
      clearRoom();
    }
  }, CLEANUP_MS);
});

// The user scrolls: do not pull the field back.
document.addEventListener("touchmove", stop, { passive: true });

if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", () => {
    if (isTouch() && isField(document.activeElement)) {
      clearRoom(); // measured for the old keyboard height
      settle();
    }
  });
}
