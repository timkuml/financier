// iPhone/iPad: a long press on an account in the sidebar opens the same
// menu as a right click on the Mac (rename, edit, close, ...). iOS fires no
// "contextmenu" event, so this sends one after holding for LONG_PRESS ms.
// The tap that ends the long press does not open the account.

const LONG_PRESS = 500; // ms
const MOVE_LIMIT = 10; // px; more is scrolling, not pressing

let timer = null;
let startX = 0;
let startY = 0;
let fired = false;

const cancel = () => {
  clearTimeout(timer);
  timer = null;
};

document.addEventListener(
  "touchstart",
  (event) => {
    const target =
      event.target.closest && event.target.closest("[edit-account]");
    fired = false;
    cancel();
    if (!target || event.touches.length !== 1) {
      return;
    }
    startX = event.touches[0].clientX;
    startY = event.touches[0].clientY;
    timer = setTimeout(() => {
      timer = null;
      fired = true;
      const rect = target.getBoundingClientRect();
      target.dispatchEvent(
        new MouseEvent("contextmenu", {
          bubbles: true,
          cancelable: true,
          clientX: rect.left + rect.width / 2,
          clientY: rect.top + rect.height / 2,
        }),
      );
    }, LONG_PRESS);
  },
  { passive: true },
);

document.addEventListener(
  "touchmove",
  (event) => {
    const t = event.touches[0];
    if (
      timer &&
      (Math.abs(t.clientX - startX) > MOVE_LIMIT ||
        Math.abs(t.clientY - startY) > MOVE_LIMIT)
    ) {
      cancel();
    }
  },
  { passive: true },
);

document.addEventListener("touchend", (event) => {
  cancel();
  if (fired) {
    // keep the menu open: no click on the account afterwards
    event.preventDefault();
    fired = false;
  }
});

document.addEventListener("touchcancel", cancel);
