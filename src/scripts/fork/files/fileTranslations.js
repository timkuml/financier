const en = {
  FORK_PASSWORD: "Password",
  FORK_CODE: "Code",
  FORK_PASSWORD_REPEAT: "Repeat",
  FORK_PASSWORD_WRONG: "That is not right.",
  FORK_PASSWORD_DIFFERS: "The two entries don't match.",
  FORK_CONTINUE: "Continue",
  FORK_FILE_NEW_PASSWORD: "Password for this file",
  FORK_FILE_NEW_PASSWORD_HINT:
    "The file is encrypted. Without this password (at least 8 characters) it cannot be opened again.",
  FORK_FILE_PASSWORD: "This file is encrypted",
  FORK_FILE_PASSWORD_HINT:
    "Enter the encryption password that applied when the file was saved.",
};

const de = {
  FORK_PASSWORD: "Passwort",
  FORK_CODE: "Zahlencode",
  FORK_PASSWORD_REPEAT: "Wiederholen",
  FORK_PASSWORD_WRONG: "Das stimmt nicht.",
  FORK_PASSWORD_DIFFERS: "Die beiden Eingaben sind verschieden.",
  FORK_CONTINUE: "Weiter",
  FORK_FILE_NEW_PASSWORD: "Passwort für diese Datei",
  FORK_FILE_NEW_PASSWORD_HINT:
    "Die Datei wird verschlüsselt. Ohne dieses Passwort (mindestens 8 Zeichen) lässt sie sich nicht mehr öffnen.",
  FORK_FILE_PASSWORD: "Diese Datei ist verschlüsselt",
  FORK_FILE_PASSWORD_HINT:
    "Gib das Passwort für die Verschlüsselung ein, das beim Speichern der Datei galt.",
};

angular.module("financier").config(($translateProvider) => {
  ["en", "es", "ru", "ca", "no", "fr", "sv"].forEach((lang) =>
    $translateProvider.translations(lang, en),
  );
  $translateProvider.translations("de", de);
});
