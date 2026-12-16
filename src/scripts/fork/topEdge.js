// iOS 26 home-screen app: no white fade over the header.
//
// iOS 26 lays a "scroll edge" fade under the status bar over the top of a
// web app. WebKit leaves it out when a fixed, full-width box with a solid
// background colour (more than 10px tall) sits at the very top; the status
// bar area then takes that colour. theme-color and the status bar meta tag
// do not help (black-translucent even keeps the fade).
// Background: https://github.com/rexdotsh/ios-pwa-top-blur
//
// This adds such a box in the header green. It paints nothing itself (see
// topEdge.scss) and lets every tap through, it only gives iOS the colour.
// Shown only in the installed app on touch devices, so the Mac app and
// browsers stay as they are.

import "./topEdge.scss";

const edge = document.createElement("div");
edge.className = "fork-top-edge";
edge.setAttribute("aria-hidden", "true");

const add = () => document.body.appendChild(edge);
if (document.body) {
  add();
} else {
  document.addEventListener("DOMContentLoaded", add);
}
