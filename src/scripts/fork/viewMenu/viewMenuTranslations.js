const en = {
  FORK_VIEW: "View",
  FORK_VIEW_GROUP: "Group by",
  FORK_VIEW_COLUMN: "Column",
  FORK_VIEW_COLUMN_BESIDE: "Column next to the budget",
  FORK_VIEW_DONE_ONE: "Show 1 done",
  FORK_VIEW_DONE: "Show {{count}} done",
  FORK_VIEW_ADD: "Add master category",
  FORK_VIEW_ADD_NAME: "Name of the master category",
};

const de = {
  FORK_VIEW: "Ansicht",
  FORK_VIEW_GROUP: "Gruppieren nach",
  FORK_VIEW_COLUMN: "Spalte",
  FORK_VIEW_COLUMN_BESIDE: "Spalte neben dem Budget",
  FORK_VIEW_DONE_ONE: "1 erledigte zeigen",
  FORK_VIEW_DONE: "{{count}} erledigte zeigen",
  FORK_VIEW_ADD: "Neue Hauptkategorie",
  FORK_VIEW_ADD_NAME: "Name der Hauptkategorie",
};

angular.module("financier").config(($translateProvider) => {
  ["en", "es", "ru", "ca", "no", "fr", "sv"].forEach((lang) =>
    $translateProvider.translations(lang, en),
  );
  $translateProvider.translations("de", de);
});
