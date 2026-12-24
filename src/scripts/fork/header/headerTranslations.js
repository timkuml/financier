const en = {
  FORK_BAR_SIDEBAR: "Show or hide the sidebar",
  FORK_BAR_ALL_BUDGETS: "All budgets",
  FORK_BAR_EXPORT: "Export (CSV)",
  FORK_BAR_BACKUP: "Download backup",
  FORK_MONTHS: "Months",
  FORK_MONTHS_AUTO: "Auto",
  FORK_MONTHS_AUTO_HINT: "As many months as fit with all columns",
  FORK_MONTHS_FILL: "Months fill the whole width",
  FORK_MONTHS_TODAY: "Today",
  FORK_MONTHS_HINT:
    "Click: start at this month. Drag: show exactly these months.",
  FORK_MONTHS_COLUMN: "Which column to show",
};

const de = {
  FORK_BAR_SIDEBAR: "Seitenleiste ein- und ausblenden",
  FORK_BAR_ALL_BUDGETS: "Alle Budgets",
  FORK_BAR_EXPORT: "Exportieren (CSV)",
  FORK_BAR_BACKUP: "Sicherung herunterladen",
  FORK_MONTHS: "Monate",
  FORK_MONTHS_AUTO: "Auto",
  FORK_MONTHS_AUTO_HINT: "So viele Monate, wie mit allen Spalten passen",
  FORK_MONTHS_FILL: "Monate füllen die ganze Breite",
  FORK_MONTHS_TODAY: "Heute",
  FORK_MONTHS_HINT: "Klick: ab diesem Monat. Ziehen: genau diese Monate.",
  FORK_MONTHS_COLUMN: "Welche Spalte zu sehen ist",
};

angular.module("financier").config(($translateProvider) => {
  ["en", "es", "ru", "ca", "no", "fr", "sv"].forEach((lang) =>
    $translateProvider.translations(lang, en),
  );
  $translateProvider.translations("de", de);
});
