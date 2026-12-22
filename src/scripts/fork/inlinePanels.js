// Panels that slide open below the action row of the account view and push
// the transaction list down (Import, Filter). Only one is open at a time;
// the button that opened it closes it again.
//
//   <button fork-panel-button="filter">...</button>
//   <fork-panel name="filter">...</fork-panel>
//
// The open button gets a small triangle in the panel color (inlinePanels.scss).

import "./inlinePanels.scss";

// Keep in sync with the transition in inlinePanels.scss.
const SLIDE_MS = 200;

angular
  .module("financier")
  .factory("forkPanels", ($rootScope, $timeout) => {
    const panels = {
      open: null,
      toggle(name) {
        panels.show(panels.open === name ? null : name);
      },
      close() {
        panels.show(null);
      },
      show(name) {
        panels.open = name;
        // The list gets taller or shorter: draw the rows that are missing.
        $timeout(() => $rootScope.$broadcast("vsRepeatTrigger"), SLIDE_MS + 50);
      },
    };
    return panels;
  })

  .directive("forkPanelButton", (forkPanels) => ({
    restrict: "A",
    link(scope, element, attrs) {
      const name = attrs.forkPanelButton;

      element.on("click", (event) => {
        // The document's click handler would clear the row selection.
        event.stopPropagation();
        scope.$apply(() => forkPanels.toggle(name));
      });

      scope.$watch(
        () => forkPanels.open === name,
        (open) => {
          element.toggleClass("fork-panel-button--open", open);
          element.attr("aria-expanded", String(open));
        },
      );
    },
  }))

  .directive("forkPanel", ($document, forkPanels) => ({
    restrict: "E",
    transclude: true,
    template: `<div class="fork-panel__clip"><div class="fork-panel__content" ng-transclude></div></div>`,
    link(scope, element, attrs) {
      // A newly opened account starts with closed panels.
      forkPanels.open = null;

      scope.$watch(
        () => forkPanels.open === attrs.name,
        (open) => element.toggleClass("fork-panel--open", open),
      );

      element.on("click", (event) => event.stopPropagation());

      const onKey = (event) => {
        if (event.which === 27 && forkPanels.open === attrs.name) {
          scope.$apply(() => forkPanels.close());
        }
      };
      $document.on("keydown", onKey);
      scope.$on("$destroy", () => $document.off("keydown", onKey));
    },
  }));
