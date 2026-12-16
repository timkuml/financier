// Translation keys added by the fork. angular-translate merges these into
// the existing tables, so the upstream JSON files stay untouched.

const en = {
  SETTINGS: "Settings",
  SETTINGS_SAVED: "Saved.",
  FLAG_NAMES: "Flag names",
  FLAG_NAMES_HINT:
    "Give each flag color its own meaning. Empty fields keep the color name.",
  NO_FLAG: "None",
  CLEAR_ALL_TRANSACTIONS: "Mark all as cleared",
  UNCLEAR_ALL_TRANSACTIONS: "Unmark all as cleared",
  FORK_CHANGELOG: "Changelog",
  FORK_VERSION: "Version",
  FORK_BASED_ON: "based on",
  FORK_BUILD_TIME: "Built",
  FORK_UPDATE_HINT:
    "If a newer deploy is online but an older version shows here, close the app completely and open it again.",
};

const de = {
  SETTINGS: "Einstellungen",
  SETTINGS_SAVED: "Gespeichert.",
  FLAG_NAMES: "Namen der Markierungen",
  FLAG_NAMES_HINT:
    "Gib jeder Markierungsfarbe eine eigene Bedeutung. Leere Felder behalten den Farbnamen.",
  NO_FLAG: "Keine",
  CLEAR_ALL_TRANSACTIONS: "Alle als abgeglichen markieren",
  UNCLEAR_ALL_TRANSACTIONS: "Abgleich-Markierungen entfernen",
  FORK_CHANGELOG: "Änderungsprotokoll",
  FORK_VERSION: "Version",
  FORK_BASED_ON: "basiert auf",
  FORK_BUILD_TIME: "Gebaut",
  FORK_UPDATE_HINT:
    "Ist ein neueres Deploy online, hier aber noch die alte Version zu sehen, die App ganz schließen und neu öffnen.",
};

angular.module("financier").config(($translateProvider) => {
  ["en", "es", "ru", "ca", "no", "fr", "sv"].forEach((lang) => {
    $translateProvider.translations(lang, en);
  });

  $translateProvider.translations("de", de);
});
