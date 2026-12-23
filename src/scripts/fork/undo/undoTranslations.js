const en = {
  FORK_UNDO: "Undo",
  FORK_UNDO_TITLE: "Undo (⌘Z)",
  FORK_REDO_TITLE: "Redo (⇧⌘Z)",
  FORK_UNDO_DONE: "Undone: {{text}}",
  FORK_REDO_DONE: "Redone: {{text}}",
  FORK_UNDO_CONFLICT:
    "Not undone: changed on another device in the meantime ({{text}})",
  FORK_UNDO_FAILED: "That did not work.",
  FORK_UNDO_TRANSACTION: "Transaction {{amount}}",
  FORK_UNDO_TRANSACTIONS: "{{count}} transactions",
  FORK_UNDO_CATEGORY: "Category “{{name}}”",
  FORK_UNDO_ACCOUNT: "Account “{{name}}”",
  FORK_UNDO_AMOUNT: "Budget “{{name}}”",
  FORK_UNDO_AMOUNTS: "Budget of {{count}} categories",
  FORK_UNDO_SETTINGS: "Settings",
  FORK_UNDO_CREATED: "added",
  FORK_UNDO_DELETED: "deleted",
  FORK_UNDO_CHANGED: "changed",
  FORK_UNDO_CONFIRMED: "confirmed",
  FORK_UNDO_UNFLAGGED: "without flag",
  FORK_UNDO_FLAGGED: "flagged",
};

const de = {
  FORK_UNDO: "Rückgängig",
  FORK_UNDO_TITLE: "Zurück (⌘Z)",
  FORK_REDO_TITLE: "Vor (⇧⌘Z)",
  FORK_UNDO_DONE: "Rückgängig: {{text}}",
  FORK_REDO_DONE: "Wiederholt: {{text}}",
  FORK_UNDO_CONFLICT:
    "Nicht möglich, inzwischen auf einem anderen Gerät geändert: {{text}}",
  FORK_UNDO_FAILED: "Das hat nicht geklappt.",
  FORK_UNDO_TRANSACTION: "Buchung {{amount}}",
  FORK_UNDO_TRANSACTIONS: "{{count}} Buchungen",
  FORK_UNDO_CATEGORY: "Kategorie „{{name}}“",
  FORK_UNDO_ACCOUNT: "Konto „{{name}}“",
  FORK_UNDO_AMOUNT: "Budget „{{name}}“",
  FORK_UNDO_AMOUNTS: "Budget von {{count}} Kategorien",
  FORK_UNDO_SETTINGS: "Einstellungen",
  FORK_UNDO_CREATED: "angelegt",
  FORK_UNDO_DELETED: "gelöscht",
  FORK_UNDO_CHANGED: "geändert",
  FORK_UNDO_CONFIRMED: "bestätigt",
  FORK_UNDO_UNFLAGGED: "ohne Flagge",
  FORK_UNDO_FLAGGED: "mit Flagge",
};

angular.module("financier").config(($translateProvider) => {
  ["en", "es", "ru", "ca", "no", "fr", "sv"].forEach((lang) =>
    $translateProvider.translations(lang, en),
  );
  $translateProvider.translations("de", de);
});
