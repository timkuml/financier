// Translation keys added by the fork. angular-translate merges these into
// the existing tables, so the upstream JSON files stay untouched.

const en = {
  SETTINGS: "Settings",
  SETTINGS_SAVED: "Saved.",
  FLAG_NAMES: "Flag names",
  FLAG_NAMES_HINT:
    "Give each flag color its own meaning. Empty fields keep the color name.",
  NO_FLAG: "None",
};

const de = {
  SETTINGS: "Einstellungen",
  SETTINGS_SAVED: "Gespeichert.",
  FLAG_NAMES: "Namen der Markierungen",
  FLAG_NAMES_HINT:
    "Gib jeder Markierungsfarbe eine eigene Bedeutung. Leere Felder behalten den Farbnamen.",
  NO_FLAG: "Keine",
};

angular.module("financier").config(($translateProvider) => {
  ["en", "es", "ru", "ca", "no", "fr", "sv"].forEach((lang) => {
    $translateProvider.translations(lang, en);
  });

  $translateProvider.translations("de", de);
});
