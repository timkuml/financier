const en = {
  FORK_AVAILABLE: "Available",
  FORK_FREE_MONEY: "Not budgeted yet",
  FORK_MOVE_TITLE: "{{name}}: {{amount}} available",
  FORK_MOVE_MINUS: "{{name}} is overspent by {{amount}}",
  FORK_MOVE_TO: "Move money to",
  FORK_MOVE_FROM: "Get money from",
  FORK_MOVE_COVER: "Cover it now with money from",
  FORK_MOVE_NOTHING: "There is no money left anywhere this month.",
  FORK_MOVE_SUBMIT: "Move {{amount}}",
  FORK_MOVE_LEAVE: "Or leave the minus and subtract it in {{month}}",
  FORK_MOVE_LEAVE_FREE: "from the money that is still free",
  FORK_MOVE_LEAVE_CATEGORY: "from {{name}} itself",
};

const de = {
  FORK_AVAILABLE: "Verfügbar",
  FORK_FREE_MONEY: "Noch nicht verteilt",
  FORK_MOVE_TITLE: "{{name}}: {{amount}} verfügbar",
  FORK_MOVE_MINUS: "{{name}} ist {{amount}} im Minus",
  FORK_MOVE_TO: "Geld verschieben nach",
  FORK_MOVE_FROM: "Geld holen von",
  FORK_MOVE_COVER: "Jetzt ausgleichen mit Geld von",
  FORK_MOVE_NOTHING: "In diesem Monat ist nirgends mehr Geld übrig.",
  FORK_MOVE_SUBMIT: "{{amount}} verschieben",
  FORK_MOVE_LEAVE: "Oder das Minus stehen lassen, im {{month}} abziehen",
  FORK_MOVE_LEAVE_FREE: "vom Geld, das noch frei ist",
  FORK_MOVE_LEAVE_CATEGORY: "von {{name}} selbst",
};

angular.module("financier").config(($translateProvider) => {
  ["en", "es", "ru", "ca", "no", "fr", "sv"].forEach((lang) =>
    $translateProvider.translations(lang, en),
  );
  $translateProvider.translations("de", de);
});
