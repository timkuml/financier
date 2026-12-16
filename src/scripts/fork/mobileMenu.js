// Mobile account sidebar: a tap outside the open sidebar closes it.
//
// Upstream only toggles `sidebarOpen` with the menu button in the header
// (appView.html) and dims the rest with an overlay that does nothing.
// While the sidebar is open, a touch or click anywhere outside the sidebar
// and the button closes it by clicking the button (so Angular's own
// ng-click flips the flag) and is swallowed, so it does not also hit what
// lies under the overlay. The button now sits on the left, see
// mobileMenu.scss.

import "./mobileMenu.scss";

const OPEN_CLASS = "app-view--sidebar-open";

const findToggle = () => {
  const icon = document.querySelector(
    ".app-view__header .app-view__title .fa-bars",
  );
  return icon ? icon.parentElement : null;
};

let swallowClickUntil = 0;

const onDown = (event) => {
  const app = document.querySelector(`.${OPEN_CLASS}`);
  // The sidebar only slides in on narrow screens (appView.scss).
  if (!app || !window.matchMedia("(max-width: 600px)").matches) {
    return;
  }

  const target = event.target;
  const toggle = findToggle();
  if (
    !target ||
    !target.closest ||
    target.closest(".app-view__sidebar") ||
    (toggle && toggle.contains(target)) ||
    // Dialogs (e.g. "Konto hinzufügen") opened from the sidebar.
    target.closest(".ngdialog")
  ) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();
  swallowClickUntil = Date.now() + 700;

  if (toggle) {
    toggle.click();
  }
};

document.addEventListener("touchstart", onDown, {
  capture: true,
  passive: false,
});
document.addEventListener("mousedown", onDown, true);

// A mouse click after the closing mousedown must not reach the page.
document.addEventListener(
  "click",
  (event) => {
    if (Date.now() < swallowClickUntil && event.isTrusted) {
      const toggle = findToggle();
      if (toggle && toggle.contains(event.target)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      swallowClickUntil = 0;
    }
  },
  true,
);
