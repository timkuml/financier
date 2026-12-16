// Translation keys added by the fork. angular-translate merges these into
// the existing tables, so the upstream JSON files stay untouched.

const en = {
  // Upstream uses AMOUNT (outflow popover) but has no translation for it.
  AMOUNT: "Amount",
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
  ACCOUNT_GROUPS: "Account groups",
  ACCOUNT_GROUPS_HINT:
    'Your own groups for the sidebar (e.g. Accounts, Savings, Cash). They replace "On Budget" / "Off Budget" there. Assign an account by right-clicking it in the sidebar.',
  ACCOUNT_GROUP_NAME: "Group name",
  ADD_ACCOUNT_GROUP: "Add group",
  ACCOUNT_GROUP: "Group",
  ACCOUNT_GROUP_NONE_ON: "No group (On Budget)",
  ACCOUNT_GROUP_NONE_OFF: "No group (Off Budget)",
  MOVE_UP: "Move up",
  MOVE_DOWN: "Move down",
  FORK_DELETE: "Delete",
  FORK_ACCOUNT: "Account",
  NO_ACCOUNT: "No account",
  BUDGET_BY_CATEGORIES: "Group by categories",
  BUDGET_BY_ACCOUNTS: "Group by accounts",
  HIDE_CATEGORY: "Hide category",
  SHOW_CATEGORY: "Show category again",
  HIDE_CATEGORY_REST_MESSAGE:
    '"{{category}}" still has {{amount}} left this month. Move the rest back to "Available to budget" (lowers this month\'s budget by that amount)? Past months stay unchanged.',
  HIDE_CATEGORY_BOOK_REST: "Move rest back",
  HIDE_CATEGORY_KEEP_REST: "Just hide",
  HIDDEN_CATEGORIES: "Hidden categories",
  HIDDEN_CATEGORIES_HINT:
    "Hidden categories are no longer offered for transactions and only appear in the budget in months with activity. Calculations stay unchanged.",
  HIDDEN_CATEGORIES_NONE:
    'No hidden categories. Hide one via its name in the budget › "Hide category".',
  ACCOUNT_GROUP_NONE: "No group",
  FORK_FILTER: "Filter",
  FORK_FILTER_SEARCH: "Search payee, memo, category, amount …",
  FORK_FILTER_DATE: "Date range",
  FORK_FILTER_THIS_MONTH: "This month",
  FORK_FILTER_LAST_MONTH: "Last month",
  FORK_FILTER_THIS_YEAR: "This year",
  FORK_FILTER_CATEGORIES: "Categories",
  FORK_FILTER_INCOME: "Income",
  FORK_FILTER_AMOUNT: "Amount",
  FORK_FILTER_FROM: "from",
  FORK_FILTER_TO: "to",
  FORK_FILTER_BOTH: "Outflow and inflow",
  FORK_FILTER_FLAG: "Flag",
  FORK_FILTER_STATUS: "Status",
  FORK_FILTER_ALL: "All",
  FORK_FILTER_OPEN: "Uncleared",
  FORK_FILTER_RESULT: "{{shown}} of {{total}} transactions",
  FORK_FILTER_RESET: "Reset",
  FORK_FILTER_CLOSE: "Close",
};

const de = {
  AMOUNT: "Betrag",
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
  ACCOUNT_GROUPS: "Kontogruppen",
  ACCOUNT_GROUPS_HINT:
    "Eigene Gruppen für die Seitenleiste (z. B. Konten, Sparkonten, Bar). Sie ersetzen dort „Im Budget“ / „Nicht im Budget“. Ein Konto weist du per Rechtsklick auf das Konto in der Seitenleiste zu.",
  ACCOUNT_GROUP_NAME: "Name der Gruppe",
  ADD_ACCOUNT_GROUP: "Gruppe hinzufügen",
  ACCOUNT_GROUP: "Gruppe",
  ACCOUNT_GROUP_NONE_ON: "Keine Gruppe (Im Budget)",
  ACCOUNT_GROUP_NONE_OFF: "Keine Gruppe (Nicht im Budget)",
  MOVE_UP: "Nach oben",
  MOVE_DOWN: "Nach unten",
  FORK_DELETE: "Löschen",
  FORK_ACCOUNT: "Konto",
  NO_ACCOUNT: "Ohne Konto",
  BUDGET_BY_CATEGORIES: "Nach Kategorien gruppieren",
  BUDGET_BY_ACCOUNTS: "Nach Konten gruppieren",
  HIDE_CATEGORY: "Kategorie ausblenden",
  SHOW_CATEGORY: "Kategorie wieder einblenden",
  HIDE_CATEGORY_REST_MESSAGE:
    "„{{category}}“ hat diesen Monat noch {{amount}} übrig. Den Rest zurück ins „Verfügbar“ buchen (das Budget dieses Monats sinkt um diesen Betrag)? Vergangene Monate bleiben unverändert.",
  HIDE_CATEGORY_BOOK_REST: "Rest zurückbuchen",
  HIDE_CATEGORY_KEEP_REST: "Nur ausblenden",
  HIDDEN_CATEGORIES: "Ausgeblendete Kategorien",
  HIDDEN_CATEGORIES_HINT:
    "Ausgeblendete Kategorien werden bei Buchungen nicht mehr angeboten und erscheinen im Budget nur noch in Monaten mit Aktivität. Die Berechnung bleibt unverändert.",
  HIDDEN_CATEGORIES_NONE:
    "Keine ausgeblendeten Kategorien. Ausblenden über den Kategorienamen im Budget › „Kategorie ausblenden“.",
  ACCOUNT_GROUP_NONE: "Keine Gruppe",
  FORK_FILTER: "Filtern",
  FORK_FILTER_SEARCH: "Suche in Empfänger, Notiz, Kategorie, Betrag …",
  FORK_FILTER_DATE: "Zeitraum",
  FORK_FILTER_THIS_MONTH: "Dieser Monat",
  FORK_FILTER_LAST_MONTH: "Letzter Monat",
  FORK_FILTER_THIS_YEAR: "Dieses Jahr",
  FORK_FILTER_CATEGORIES: "Kategorien",
  FORK_FILTER_INCOME: "Einkommen",
  FORK_FILTER_AMOUNT: "Betrag",
  FORK_FILTER_FROM: "von",
  FORK_FILTER_TO: "bis",
  FORK_FILTER_BOTH: "Aus- und Einzahlungen",
  FORK_FILTER_FLAG: "Markierung",
  FORK_FILTER_STATUS: "Status",
  FORK_FILTER_ALL: "Alle",
  FORK_FILTER_OPEN: "Offen",
  FORK_FILTER_RESULT: "{{shown}} von {{total}} Buchungen",
  FORK_FILTER_RESET: "Zurücksetzen",
  FORK_FILTER_CLOSE: "Schließen",
};

angular.module("financier").config(($translateProvider) => {
  ["en", "es", "ru", "ca", "no", "fr", "sv"].forEach((lang) => {
    $translateProvider.translations(lang, en);
  });

  $translateProvider.translations("de", de);
});
