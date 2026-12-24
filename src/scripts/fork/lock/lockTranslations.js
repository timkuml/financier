const en = {
  FORK_LOCK: "Lock",
  FORK_LOCK_HINT:
    "Asks for a code or password whenever this budget is opened, on all devices. Exporting, deleting and changing the lock need it too. It keeps others out of the app, the data on the device is not encrypted by it.",
  FORK_LOCK_IN_BUDGET:
    "Every budget has its own lock. Set it in the settings inside the budget.",
  FORK_LOCK_ON_CODE: "This budget is locked with a code.",
  FORK_LOCK_ON_PASSWORD: "This budget is locked with a password.",
  FORK_LOCK_NEW_CODE: "New code (at least 4 digits)",
  FORK_LOCK_NEW_PASSWORD: "New password (at least 6 characters)",
  FORK_LOCK_CAN_RESET:
    "Forgotten? The encryption password of the sync removes the lock.",
  FORK_LOCK_CANNOT_RESET:
    "Careful: without encrypted sync a forgotten lock cannot be reset. Turn on encryption in the Sync tab first.",
  FORK_LOCK_SET: "Turn on lock",
  FORK_LOCK_SET_DONE: "The lock is on.",
  FORK_LOCK_CHANGE: "Change code or password",
  FORK_LOCK_CHANGE_DONE:
    "Changed. Face ID / Touch ID has to be turned on again on each device.",
  FORK_LOCK_REMOVE: "Remove lock",
  FORK_LOCK_REMOVE_DONE: "The lock is off.",
  FORK_LOCK_AFTER: "Lock again after",
  FORK_LOCK_MINUTES: "{{minutes}} min without use",
  FORK_LOCK_NEVER: "Only when opening",
  FORK_LOCK_BIOMETRICS: "Open with {{name}} on this device",
  FORK_LOCK_BIOMETRICS_HINT:
    "Everyone whose face or finger is stored on this device can then open the budget. The code or password keeps working.",
  FORK_LOCK_BIOMETRICS_DONE: "Turned on for this device.",
  FORK_LOCK_BIOMETRICS_FAILED: "{{name}} was cancelled. Please try again.",
  FORK_LOCK_OFFER: "Unlock with {{name}} next time?",
  FORK_LOCK_OFFER_WHO:
    "Works for everyone whose face or finger is stored on this device.",
  FORK_LOCK_OFFER_ON: "Turn on",
  FORK_LOCK_OFFER_NEVER: "Don't ask again",
  FORK_LOCK_USE: "Unlock with {{name}}",
  FORK_LOCK_OPEN: "Open",
  FORK_LOCK_FORGOTTEN: "Forgotten?",
  FORK_LOCK_RESET_HINT:
    "Enter the encryption password of the sync. It removes the lock of this budget.",
  FORK_LOCK_NO_RESET:
    "This lock was set without encrypted sync and can only be opened with its code or password.",
  FORK_LOCK_RESET: "Remove lock",
  FORK_LOCK_RESET_DONE:
    "Lock removed. You can set a new one under Settings → Lock.",
  FORK_LOCK_WAIT: "Too many wrong tries. Try again in {{time}} min.",
  FORK_LOCK_CONFIRM: "Enter the code or password of the lock",
  FORK_LOCK_CONFIRM_NAME: "Lock of “{{name}}”",
};

const de = {
  FORK_LOCK: "Sperre",
  FORK_LOCK_HINT:
    "Fragt bei jedem Öffnen dieses Budgets nach einem Code oder Passwort, auf allen Geräten. Auch Exportieren, Löschen und Ändern der Sperre gehen nur damit. Sie hält andere aus der App heraus, die Daten auf dem Gerät verschlüsselt sie nicht.",
  FORK_LOCK_IN_BUDGET:
    "Jedes Budget hat seine eigene Sperre. Du legst sie in den Einstellungen im Budget fest.",
  FORK_LOCK_ON_CODE: "Dieses Budget ist mit einem Zahlencode gesperrt.",
  FORK_LOCK_ON_PASSWORD: "Dieses Budget ist mit einem Passwort gesperrt.",
  FORK_LOCK_NEW_CODE: "Neuer Zahlencode (mindestens 4 Ziffern)",
  FORK_LOCK_NEW_PASSWORD: "Neues Passwort (mindestens 6 Zeichen)",
  FORK_LOCK_CAN_RESET:
    "Vergessen? Das Passwort für die Verschlüsselung (Reiter Sync) hebt die Sperre auf.",
  FORK_LOCK_CANNOT_RESET:
    "Achtung: Ohne verschlüsselte Synchronisation lässt sich eine vergessene Sperre nicht zurücksetzen. Schalte vorher im Reiter Sync die Verschlüsselung ein.",
  FORK_LOCK_SET: "Sperre einschalten",
  FORK_LOCK_SET_DONE: "Die Sperre ist an.",
  FORK_LOCK_CHANGE: "Code oder Passwort ändern",
  FORK_LOCK_CHANGE_DONE:
    "Geändert. Face ID / Touch ID musst du auf jedem Gerät neu einschalten.",
  FORK_LOCK_REMOVE: "Sperre entfernen",
  FORK_LOCK_REMOVE_DONE: "Die Sperre ist aus.",
  FORK_LOCK_AFTER: "Wieder sperren nach",
  FORK_LOCK_MINUTES: "{{minutes}} Min. ohne Nutzung",
  FORK_LOCK_NEVER: "Nur beim Öffnen fragen",
  FORK_LOCK_BIOMETRICS: "Auf diesem Gerät mit {{name}} öffnen",
  FORK_LOCK_BIOMETRICS_HINT:
    "Dann kann jeder das Budget öffnen, dessen Gesicht oder Finger auf diesem Gerät hinterlegt ist. Code oder Passwort gehen weiterhin.",
  FORK_LOCK_BIOMETRICS_DONE: "Auf diesem Gerät eingeschaltet.",
  FORK_LOCK_BIOMETRICS_FAILED:
    "{{name}} wurde abgebrochen. Bitte noch einmal versuchen.",
  FORK_LOCK_OFFER: "Nächstes Mal mit {{name}} entsperren?",
  FORK_LOCK_OFFER_WHO:
    "Gilt für jeden, dessen Gesicht oder Finger auf diesem Gerät hinterlegt ist.",
  FORK_LOCK_OFFER_ON: "Einschalten",
  FORK_LOCK_OFFER_NEVER: "Nicht mehr fragen",
  FORK_LOCK_USE: "Mit {{name}} entsperren",
  FORK_LOCK_OPEN: "Öffnen",
  FORK_LOCK_FORGOTTEN: "Vergessen?",
  FORK_LOCK_RESET_HINT:
    "Gib das Passwort für die Verschlüsselung der Synchronisation ein. Es hebt die Sperre dieses Budgets auf.",
  FORK_LOCK_NO_RESET:
    "Diese Sperre wurde ohne verschlüsselte Synchronisation eingerichtet und lässt sich nur mit ihrem Code oder Passwort öffnen.",
  FORK_LOCK_RESET: "Sperre aufheben",
  FORK_LOCK_RESET_DONE:
    "Sperre aufgehoben. Neu einrichten kannst du sie unter Einstellungen → Sperre.",
  FORK_LOCK_WAIT: "Zu viele Fehlversuche. In {{time}} Min. geht es wieder.",
  FORK_LOCK_CONFIRM: "Code oder Passwort der Sperre eingeben",
  FORK_LOCK_CONFIRM_NAME: "Sperre von „{{name}}“",
};

angular.module("financier").config(($translateProvider) => {
  ["en", "es", "ru", "ca", "no", "fr", "sv"].forEach((lang) =>
    $translateProvider.translations(lang, en),
  );
  $translateProvider.translations("de", de);
});
