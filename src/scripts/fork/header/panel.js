// Open state of a small panel (menu, month picker, sync status) below its
// button. Closes on a click or tap elsewhere, on Escape and when the page
// changes. `root` holds the button and the panel.

export function attachPanel(scope, root) {
  const panel = {
    open: false,
    toggle() {
      panel.open = !panel.open;
    },
    close() {
      panel.open = false;
    },
  };

  const closeSoon = () => {
    if (panel.open) {
      scope.$applyAsync(panel.close);
    }
  };
  const onPointer = (event) => {
    if (!root.contains(event.target)) {
      closeSoon();
    }
  };
  const onKey = (event) => {
    if (event.key === "Escape") {
      closeSoon();
    }
  };

  document.addEventListener("pointerdown", onPointer, true);
  document.addEventListener("keydown", onKey, true);
  scope.$on("$stateChangeStart", panel.close);
  scope.$on("$destroy", () => {
    document.removeEventListener("pointerdown", onPointer, true);
    document.removeEventListener("keydown", onKey, true);
  });

  return panel;
}
