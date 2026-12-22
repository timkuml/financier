// The part of the page that is really visible on a touch device: above the
// on-screen keyboard and above the operator bar of numpad.js.
// Same coordinates as getBoundingClientRect().
//
// iOS does not resize the page for the keyboard, it only shrinks the visual
// viewport (and may move it down over the page: offsetTop).

export const isTouch = () =>
  window.matchMedia("(hover: none) and (pointer: coarse)").matches;

export function visibleArea() {
  const vv = window.visualViewport;
  const top = vv ? vv.offsetTop : 0;
  let bottom = vv ? vv.offsetTop + vv.height : window.innerHeight;

  const bar = document.querySelector(".fork-numpad--open");
  if (bar) {
    bottom -= bar.offsetHeight;
  }

  return { top, bottom };
}
