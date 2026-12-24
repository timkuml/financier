// The green bar on top of a budget, the same on Mac and iPhone:
// menu button, budget name with its menu, undo/redo, months (budget page
// only), sync cloud, settings (iPhone: in the menu of the name).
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
  .directive("forkAppHeader", ($state) => ({
    restrict: "E",
    scope: { dbCtrl: "<", sidebarOpen: "=" },
    template: appHeaderHtml,
    link(scope, element) {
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
  }))

  // Plus next to a section of the sidebar. A new account lands in "Im
  // Budget", so it sits there, else at the first section there is.
  .directive("forkAddAccount", (accountGroups) => ({
    restrict: "E",
    scope: true,
    template: `
      <button
        type="button"
        class="fork-add-account"
        ng-if="isHere()"
        ng-click="add($event)"
        title="{{'FORK_ADD_ACCOUNT_TITLE' | translate}}"
      >
        <i class="fa fa-plus"></i>
        <span ng-if="alone()">{{'FORK_ADD_ACCOUNT_TITLE' | translate}}</span>
      </button>`,
    link(scope, element, attrs) {
      const { dbCtrl } = scope;

      function where() {
        if (dbCtrl.forkOnBudgetAccounts?.length) {
          return "on";
        }
        const [group] = accountGroups.groups(dbCtrl.budgetRecord);
        if (group) {
          return group.id;
        }
        return dbCtrl.forkOffBudgetAccounts?.length ? "off" : "none";
      }

      scope.isHere = () => attrs.place === where();
      scope.alone = () => attrs.place === "none";
      scope.add = (event) => {
        event.stopPropagation(); // the title folds its section
        dbCtrl.createAccount();
      };
    },
  }));
