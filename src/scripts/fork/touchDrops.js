// Popovers (tether-drop) on touch devices (iPhone), on top of
// popoverViewport.js:
//
// 1. Above the keyboard: when a field inside an open popover has the focus
//    (category note, rename, ...), the popover is moved up so it ends above
//    the on-screen keyboard. iOS does not do this by itself: the keyboard
//    only shrinks the visual viewport, Tether keeps positioning against the
//    full window. The shift is a negative margin-top, Tether keeps setting
//    its own transform. If the popover is taller than the space left, its
//    content scrolls.
//
//    Sideways every open popover is kept on screen the same way.
//
// 2. Scrolling does not close: Drop closes on every touchstart outside the
//    popover, so starting to scroll closed it. Here a touch outside only
//    closes when it is a tap (lifted without moving).

import Drop from "tether-drop";

import { isTouch, visibleArea } from "./visibleArea.js";

const MARGIN = 8;

const openDrops = () => Drop.drops.filter((d) => d.isOpened() && d.drop);

// ---- 1. Above the keyboard -------------------------------------------

function inner(d) {
  return (d.content && d.content.firstElementChild) || null;
}

// Tether pins some popovers with "bottom" instead of "top" (landscape): there
// only margin-bottom moves them.
const getShift = (el) =>
  (parseFloat(el.style.marginTop) || 0) -
  (parseFloat(el.style.marginBottom) || 0);

function setShift(el, shift) {
  const px = Math.round(shift);
  const pinnedBelow = !!el.style.bottom && el.style.bottom !== "auto";
  el.style.marginTop = px && !pinnedBelow ? `${px}px` : "";
  el.style.marginBottom = px && pinnedBelow ? `${-px}px` : "";
}

function keepAboveKeyboard() {
  const vv = window.visualViewport;
  if (!vv) {
    return;
  }

  openDrops().forEach((d) => {
    const el = d.drop;

    // Tether moves the popover on its own (scroll, resize): correct again.
    if (d.tether && !d.__forkKeyboard) {
      d.__forkKeyboard = true;
      d.tether.on("repositioned", schedule);
    }

    // Sideways: keep the whole popover on screen (wide note popovers stuck
    // out on the right on the iPhone).
    const curLeft = parseFloat(el.style.marginLeft) || 0;
    const box = el.getBoundingClientRect();
    const left = box.left - curLeft;
    const visibleLeft = vv.offsetLeft + MARGIN;
    const visibleRight = vv.offsetLeft + vv.width - MARGIN;
    let shiftX = 0;
    if (left + box.width > visibleRight) {
      shiftX = visibleRight - (left + box.width);
    }
    if (left + shiftX < visibleLeft) {
      shiftX = visibleLeft - left;
    }
    if (Math.round(shiftX) !== Math.round(curLeft)) {
      el.style.marginLeft = shiftX ? `${Math.round(shiftX)}px` : "";
    }

    const active = document.activeElement;
    const focusedInside =
      active && active !== document.body && el.contains(active);

    if (!focusedInside) {
      if (getShift(el)) {
        setShift(el, 0);
        d.position();
      }
      return;
    }

    // Visible area in the same coordinates as getBoundingClientRect.
    const area = visibleArea();
    const visibleTop = area.top + MARGIN;
    const visibleBottom = area.bottom - MARGIN;
    const content = inner(d);

    // Fit the height into the visible area first.
    if (content) {
      const chrome = el.offsetHeight - content.offsetHeight;
      const available = visibleBottom - visibleTop - chrome;
      if (content.scrollHeight > available) {
        content.style.maxHeight = `${Math.max(available, 80)}px`;
        content.style.overflowY = "auto";
      }
    }

    const current = getShift(el);
    const rect = el.getBoundingClientRect();
    const top = rect.top - current; // position without our shift

    let shift = 0;
    if (top + rect.height > visibleBottom) {
      shift = visibleBottom - (top + rect.height);
    }
    if (top + shift < visibleTop) {
      shift = visibleTop - top;
    }

    if (Math.round(shift) !== Math.round(current)) {
      setShift(el, shift);
    }
  });
}

let pending = false;
function schedule() {
  if (pending) {
    return;
  }
  pending = true;
  requestAnimationFrame(() => {
    pending = false;
    if (isTouch()) {
      keepAboveKeyboard();
    }
  });
}

if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", schedule);
  window.visualViewport.addEventListener("scroll", schedule);
}
document.addEventListener("focusin", () => {
  schedule();
  // The keyboard animates in; check again once it is up.
  setTimeout(schedule, 350);
  setTimeout(schedule, 700);
});
document.addEventListener("focusout", () => setTimeout(schedule, 50));
// Popovers open on click; check them once they are placed.
document.addEventListener(
  "click",
  () => {
    setTimeout(schedule, 50);
    setTimeout(schedule, 300);
  },
  true,
);
// Tether repositions on scroll; correct after it.
document.addEventListener("scroll", schedule, true);

// ---- 2. Scrolling does not close -------------------------------------

const outside = (d, target) =>
  !d.drop.contains(target) && !(d.target && d.target.contains(target));

let touchStart = null;

// Registered at load time, so it runs before the document listeners every
// Drop adds when it opens, and can keep those from seeing the touchstart.
document.addEventListener("touchstart", (event) => {
  touchStart = null;
  if (!isTouch() || event.touches.length !== 1) {
    return;
  }
  const target = event.target;
  const drops = openDrops().filter((d) => outside(d, target));
  if (!drops.length) {
    return;
  }
  const t = event.touches[0];
  touchStart = { x: t.clientX, y: t.clientY, target, drops };
  event.stopImmediatePropagation();
});

document.addEventListener("touchmove", (event) => {
  if (!touchStart) {
    return;
  }
  const t = event.touches[0];
  if (
    Math.abs(t.clientX - touchStart.x) > 10 ||
    Math.abs(t.clientY - touchStart.y) > 10
  ) {
    touchStart = null; // a scroll, keep the popover
  }
});

document.addEventListener("touchend", () => {
  if (!touchStart) {
    return;
  }
  const { drops } = touchStart;
  touchStart = null;
  drops.forEach((d) => {
    if (d.isOpened()) {
      d.close();
    }
  });
});
