// Keeps every popover inside the browser window.
//
// All upstream popovers (account edit, category rename, note, flag, outflow,
// quick budget, reconcile, autocomplete lists, ...) are tether-drop
// instances. Out of the box they only flip to the other side when they do not
// fit, so a tall popover near the window edge still sticks out and its
// buttons ("Speichern") become unreachable.
//
// Instead of touching every upstream directive, this patches the shared
// DropInstance prototype once:
//  1. setupTether: adds a window constraint with `pin: true` after the
//     existing constraints, so Tether first tries the normal flip and then
//     shifts the popover back into the window if it still does not fit.
//  2. open/position: limits the height of the popover content to the window
//     height and lets it scroll, so even a popover taller than the window
//     keeps its buttons reachable.
// The arrow is hidden while a popover is pinned (it would point to the wrong
// spot), see popoverViewport.scss.
//
// The fork's own filter panel in the account view is no tether-drop; it uses
// fitPanelToViewport() below.

import Drop from "tether-drop";

import "./popoverViewport.scss";

// Gap to the window edge in px.
const MARGIN = 8;

const PIN_CONSTRAINT = {
  to: "window",
  attachment: "together",
  pin: true,
};

function contentElement(dropInstance) {
  // Drop wraps the given content in its own ".drop-content" div; the
  // directive's element is its first child.
  const wrapper = dropInstance.content;

  return (wrapper && wrapper.firstElementChild) || null;
}

function fitHeight(dropInstance) {
  const el = dropInstance.drop;
  const inner = contentElement(dropInstance);

  if (!el || !inner) {
    return;
  }

  inner.style.maxHeight = "";
  inner.style.overflowY = "";

  // Everything around the inner element (arrow space, paddings).
  const chrome = el.offsetHeight - inner.offsetHeight;
  const available = window.innerHeight - 2 * MARGIN - chrome;

  if (inner.offsetHeight > available) {
    // max-height counts without padding/border for content-box elements.
    const cs = window.getComputedStyle(inner);
    const extra =
      cs.boxSizing === "border-box"
        ? 0
        : parseFloat(cs.paddingTop) +
          parseFloat(cs.paddingBottom) +
          parseFloat(cs.borderTopWidth) +
          parseFloat(cs.borderBottomWidth);

    inner.style.maxHeight = `${Math.max(available - extra, 80)}px`;
    inner.style.overflowY = "auto";
  }
}

function patchDropPrototype() {
  // The prototype of DropInstance is not exported: take it from a throwaway
  // instance (detached target, never opened).
  const probe = new Drop({
    target: document.createElement("div"),
    content: document.createElement("div"),
    openOn: null,
  });
  const proto = Object.getPrototypeOf(probe);

  probe.destroy();

  if (proto.__forkViewport) {
    return;
  }
  proto.__forkViewport = true;

  const setupTether = proto.setupTether;
  proto.setupTether = function (...args) {
    const result = setupTether.apply(this, args);

    if (this.tether && this.tether.options) {
      const constraints = (this.tether.options.constraints || []).slice();

      constraints.push({ ...PIN_CONSTRAINT });
      this.tether.options.constraints = constraints;
    }

    return result;
  };

  const open = proto.open;
  proto.open = function (...args) {
    const wasOpen = this.isOpened();
    const result = open.apply(this, args);

    if (!wasOpen && this.isOpened()) {
      fitHeight(this);

      if (this.tether) {
        this.tether.position();
      }

      // Content compiled by Angular may still grow in the next digest.
      setTimeout(() => {
        if (this.drop && this.isOpened()) {
          fitHeight(this);
          this.position();
        }
      });
    }

    return result;
  };

  window.addEventListener("resize", () => {
    Drop.drops.forEach((d) => {
      if (d.isOpened()) {
        fitHeight(d);
        d.position();
      }
    });
  });
}

patchDropPrototype();

// For absolutely positioned panels (the fork's filter panel): limit the
// height to the space between the panel top and the window bottom.
export function fitPanelToViewport(panel) {
  if (!panel) {
    return;
  }

  const top = panel.getBoundingClientRect().top;
  const available = window.innerHeight - top - MARGIN;

  panel.style.maxHeight = `${Math.max(available, 120)}px`;
  panel.style.overflowY = "auto";
}
