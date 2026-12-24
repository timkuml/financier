// The green bar on top of a budget, the same on Mac and iPhone:
// menu button, budget name with its menu, months (budget page only),
// undo/redo, sync cloud, settings (iPhone: in the menu of the name).
//
// Used once in src/views/appView.html:
//   <fork-app-header db-ctrl="dbCtrl" sidebar-open="sidebarOpen">
//
// The menu button slides the sidebar in on narrow screens (upstream's
// sidebarOpen, see mobileMenu.js). On wide ones it hides the sidebar, which
// is remembered per device.

import "./header.scss";
import "./headerTranslations.js";
import "./months.js";
import "./monthControl.js";
import { isSliding } from "../mobileMenu.js";
import { attachPanel } from "./panel.js";
import appHeaderHtml from "./appHeader.html?raw";

const HIDDEN_KEY = "forkHeader.sidebarHidden";
const HIDDEN_CLASS = "fork-sidebar-hidden";

angular
  .module("financier")
  .directive("forkAppHeader", ($state, forkUpdate) => ({
    restrict: "E",
    scope: { dbCtrl: "<", sidebarOpen: "=" },
    template: appHeaderHtml,
    link(scope, element) {
      scope.update = forkUpdate;

      const app = angular.element(element[0].closest(".app-view"));
      const hide = (hidden) => app.toggleClass(HIDDEN_CLASS, hidden);

      hide(localStorage.getItem(HIDDEN_KEY) === "true");

      scope.toggleSidebar = () => {
        if (isSliding()) {
          scope.sidebarOpen = !scope.sidebarOpen;
          return;
        }
        const hidden = !app.hasClass(HIDDEN_CLASS);
        hide(hidden);
        localStorage.setItem(HIDDEN_KEY, hidden);
        // Lists and charts measure themselves on resize only.
        setTimeout(() => window.dispatchEvent(new Event("resize")));
      };

      scope.menu = attachPanel(
        scope,
        element[0].querySelector(".fork-bar__budget"),
      );
      scope.onBudgetPage = () =>
        $state.includes("user.app.manager.view.budget");
    },
  }));
