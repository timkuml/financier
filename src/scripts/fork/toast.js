// Short message at the bottom of the window, with an optional button
// ("Gelöscht · Rückgängig"). One at a time, a new one replaces the old one.

import "./toast.scss";

let element = null;
let timer = null;

function hide() {
  clearTimeout(timer);
  if (element) {
    element.remove();
    element = null;
  }
}

function show(text, { action, onAction, ms = 3500 } = {}) {
  hide();
  element = document.createElement("div");
  element.className = "fork-toast";
  element.setAttribute("role", "status");
  // The document's click handler would clear the row selection.
  element.addEventListener("click", (event) => event.stopPropagation());

  const label = document.createElement("span");
  label.textContent = text;
  element.appendChild(label);

  if (action) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = action;
    button.addEventListener("click", () => {
      hide();
      onAction();
    });
    element.appendChild(button);
  }

  document.body.appendChild(element);
  timer = setTimeout(hide, ms);
}

export default { show, hide };
