const en = {
  FORK_DONE: "Done",
  FORK_DONE_REOPEN: "Bring back",
  FORK_DONE_SHOW: "Show",
  FORK_DONE_HIDE: "Hide",
  FORK_DONE_ONE: "1 is done",
  FORK_DONE_COUNT: "{{count}} are done",
  FORK_DONE_OPEN_AGAIN: "{{name}} is open again",
  FORK_DONE_OPEN_MANY: "{{count}} categories are open again",
  FORK_DONE_MONTH: "Done for this month",
  FORK_DONE_REOPEN_MONTH: "Bring back for this month",
  FORK_DONE_AUTO_MONTHLY: "Done automatically every month",
  FORK_DONE_AUTO: "Done automatically",
  FORK_DONE_AUTO_HINT:
    "Done as soon as the month has a transaction and exactly 0 is left.",
  FORK_DONE_AUTO_SETTINGS_HINT:
    "These categories disappear from the budget of the current month as soon as it has a transaction and exactly 0 is left. Brought back by hand, they stay for the rest of the month.",
  FORK_DONE_AUTO_ADD: "Add category …",
  FORK_DONE_AUTO_REMOVE: "Remove",
  FORK_UNDO_DONE_DONE: "done",
  FORK_UNDO_DONE_REOPENED: "brought back",
  FORK_UNDO_DONE_AUTO_ON: "done automatically",
  FORK_UNDO_DONE_AUTO_OFF: "no longer done automatically",
};

const de = {
  FORK_DONE: "Erledigt",
  FORK_DONE_REOPEN: "Zurückholen",
  FORK_DONE_SHOW: "Einblenden",
  FORK_DONE_HIDE: "Ausblenden",
  FORK_DONE_ONE: "1 ist erledigt",
  FORK_DONE_COUNT: "{{count}} sind erledigt",
  FORK_DONE_OPEN_AGAIN: "{{name}} ist wieder offen",
  FORK_DONE_OPEN_MANY: "{{count}} Kategorien sind wieder offen",
  FORK_DONE_MONTH: "Erledigt für diesen Monat",
  FORK_DONE_REOPEN_MONTH: "Für diesen Monat zurückholen",
  FORK_DONE_AUTO_MONTHLY: "Jeden Monat automatisch erledigt",
  FORK_DONE_AUTO: "Automatisch erledigt",
  FORK_DONE_AUTO_HINT:
    "Erledigt, sobald im Monat etwas gebucht ist und genau 0 übrig sind.",
  FORK_DONE_AUTO_SETTINGS_HINT:
    "Diese Kategorien verschwinden im aktuellen Monat aus dem Budget, sobald etwas gebucht ist und genau 0 übrig sind. Von Hand zurückgeholt bleiben sie für den Rest des Monats da.",
  FORK_DONE_AUTO_ADD: "Kategorie hinzufügen …",
  FORK_DONE_AUTO_REMOVE: "Entfernen",
  FORK_UNDO_DONE_DONE: "erledigt",
  FORK_UNDO_DONE_REOPENED: "zurückgeholt",
  FORK_UNDO_DONE_AUTO_ON: "automatisch erledigt",
  FORK_UNDO_DONE_AUTO_OFF: "nicht mehr automatisch erledigt",
};

angular.module("financier").config(($translateProvider) => {
  ["en", "es", "ru", "ca", "no", "fr", "sv"].forEach((lang) =>
    $translateProvider.translations(lang, en),
  );
  $translateProvider.translations("de", de);
});
