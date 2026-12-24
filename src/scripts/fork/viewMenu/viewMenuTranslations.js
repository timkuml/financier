const en = {
  FORK_VIEW: "View",
  FORK_VIEW_GROUP: "Group by",
  FORK_VIEW_COLUMN: "Column",
  FORK_VIEW_COLUMN_BESIDE: "Column next to the budget",
  FORK_VIEW_DONE_ONE: "Show 1 done",
  FORK_VIEW_DONE: "Show {{count}} done",
  FORK_VIEW_FILTERED: "View: some categories are hidden",
  FORK_VIEW_RINGS: "Show",
  FORK_VIEW_RING_NONE: "None",
  FORK_VIEW_RING_NONE_HINT: "Categories without a ring",
  FORK_VIEW_RING_RED: "Red",
  FORK_VIEW_RING_RED_HINT: "Red ring: overdrawn",
  FORK_VIEW_RING_PART: "Open",
  FORK_VIEW_RING_PART_HINT: "Ring not full yet",
  FORK_VIEW_RING_FULL: "Full",
  FORK_VIEW_RING_FULL_HINT: "Full ring: goal reached",
  FORK_RING_EMPTY: "No category matches the selected rings.",
  FORK_RING_ALL: "Show all",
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
  FORK_VIEW_FILTERED: "Ansicht: Ein Teil der Kategorien ist ausgeblendet",
  FORK_VIEW_RINGS: "Zeigen",
  FORK_VIEW_RING_NONE: "Ohne",
  FORK_VIEW_RING_NONE_HINT: "Kategorien ohne Kreis",
  FORK_VIEW_RING_RED: "Rot",
  FORK_VIEW_RING_RED_HINT: "Roter Kreis: überzogen",
  FORK_VIEW_RING_PART: "Offen",
  FORK_VIEW_RING_PART_HINT: "Kreis noch nicht voll",
  FORK_VIEW_RING_FULL: "Voll",
  FORK_VIEW_RING_FULL_HINT: "Voller Kreis: Ziel erreicht",
  FORK_RING_EMPTY: "Keine Kategorie passt zu den gewählten Kreisen.",
  FORK_RING_ALL: "Alle zeigen",
  FORK_VIEW_ADD: "Neue Hauptkategorie",
  FORK_VIEW_ADD_NAME: "Name der Hauptkategorie",
};

angular.module("financier").config(($translateProvider) => {
  ["en", "es", "ru", "ca", "no", "fr", "sv"].forEach((lang) =>
    $translateProvider.translations(lang, en),
  );
  $translateProvider.translations("de", de);
});
