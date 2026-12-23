// "Nächstes Mal mit Touch ID entsperren?": small card at the bottom after a
// budget has been opened with its code or password, on devices that can do
// it and where it is not switched on yet. Without an answer it goes away by
// itself and comes back the next time.

import toast from "../toast.js";
import biometrics from "./biometrics.js";

const STORAGE_KEY = "forkLockNoHint"; // { budgetId: true }, per device
const SHOW_MS = 20000;

const unwanted = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
};

angular.module("financier").factory("forkBiometricsHint", ($translate) => {
  const name = biometrics.label();
  const t = (key) => $translate.instant(key, { name });

  let element = null;
  let timer = null;
  let request = 0; // the latest offer; older ones are out of date

  function hide() {
    request++;
    clearTimeout(timer);
    if (element) {
      element.remove();
      element = null;
    }
  }

  function add(tag, text, onClick) {
    const child = document.createElement(tag);
    child.textContent = text;
    if (onClick) {
      child.type = "button";
      child.addEventListener("click", onClick);
    }
    element.appendChild(child);
  }

  /**
   * @param {string} budgetId
   * @param {object} lock - the lock that has just been opened
   * @param {string} budgetName - shown by the system next to the passkey
   */
  async function offer(budgetId, lock, budgetName) {
    hide();
    const mine = request;
    if (
      biometrics.enabled(budgetId, lock) ||
      unwanted()[budgetId] ||
      !(await biometrics.available()) ||
      mine !== request
    ) {
      return;
    }

    const turnOn = () => {
      clearTimeout(timer); // the system is asking now
      biometrics.enable(budgetId, lock, budgetName).then(
        () => {
          hide();
          toast.show(t("FORK_LOCK_BIOMETRICS_DONE"));
        },
        () => {
          if (mine === request) {
            timer = setTimeout(hide, SHOW_MS);
            toast.show(t("FORK_LOCK_BIOMETRICS_FAILED"));
          }
        },
      );
    };
    const never = () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...unwanted(), [budgetId]: true }),
      );
      hide();
    };

    element = document.createElement("div");
    element.className = "fork-lock-hint";
    element.setAttribute("role", "status");
    // The document's click handler would clear the row selection.
    element.addEventListener("click", (event) => event.stopPropagation());
    add("strong", t("FORK_LOCK_OFFER"));
    add("p", t("FORK_LOCK_OFFER_WHO"));
    add("button", t("FORK_LOCK_OFFER_ON"), turnOn);
    add("button", t("FORK_LOCK_OFFER_NEVER"), never);
    document.body.appendChild(element);
    timer = setTimeout(hide, SHOW_MS);
  }

  return { offer, hide };
});
