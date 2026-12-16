// Translation keys added by the fork. angular-translate merges these into
// the existing tables, so the upstream JSON files stay untouched.

const en = {
  SETTINGS: "Settings",
  SETTINGS_SAVED: "Saved.",
};

const de = {
  SETTINGS: "Einstellungen",
  SETTINGS_SAVED: "Gespeichert.",
};

angular.module("financier").config(($translateProvider) => {
  ["en", "es", "ru", "ca", "no", "fr", "sv"].forEach((lang) => {
    $translateProvider.translations(lang, en);
  });

  $translateProvider.translations("de", de);
});
