// Translation keys added by the fork. angular-translate merges these into
// the existing tables, so the upstream JSON files stay untouched.

const en = {
  SETTINGS: "Settings",
  SETTINGS_SAVED: "Saved.",
  DISPLAY_OPTIONS: "Display",
  DISPLAY_OPTIONS_HINT: "Applies to this device and browser.",
  HIDE_CLOUD_HINTS: "Hide financier.io cloud hints",
  HIDE_CLOUD_HINTS_HINT:
    "Upgrade and login links, offline warning, billing section on the start page.",
  HIDE_FOOTER: "Hide footer",
  HIDE_FOOTER_HINT:
    "Link to financier.io and version at the bottom of the start page.",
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
};

const de = {
  SETTINGS: "Einstellungen",
  SETTINGS_SAVED: "Gespeichert.",
  DISPLAY_OPTIONS: "Anzeige",
  DISPLAY_OPTIONS_HINT: "Gilt für dieses Gerät und diesen Browser.",
  HIDE_CLOUD_HINTS: "Financier-Cloud-Hinweise ausblenden",
  HIDE_CLOUD_HINTS_HINT:
    "Upgrade- und Anmelde-Links, Offline-Warnung, Abschnitt „Abrechnung“ auf der Startseite.",
  HIDE_FOOTER: "Footer ausblenden",
  HIDE_FOOTER_HINT:
    "Link zu financier.io und Version unten auf der Startseite.",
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
};

angular.module("financier").config(($translateProvider) => {
  ["en", "es", "ru", "ca", "no", "fr", "sv"].forEach((lang) => {
    $translateProvider.translations(lang, en);
  });

  $translateProvider.translations("de", de);
});
