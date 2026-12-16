<?php
// Financier-Sync – Konfiguration
//
// 1. Diese Datei kopieren und die Kopie "config.php" nennen.
// 2. Die Werte unten eintragen.
// 3. config.php per FTP in den Ordner "sync" auf dem Webspace laden
//    (neben sync.php). Sie ist absichtlich nicht im Git-Repository,
//    das automatische Deployment fasst sie nie an.
//
// Die Datei ist von außen nicht abrufbar (.htaccess sperrt sie, und als
// PHP-Datei gibt sie ohnehin nichts aus).

return [
    // MySQL-Zugang aus der konsoleH (Datenbanken → MySQL)
    'db_host' => 'localhost',
    'db_name' => 'DATENBANKNAME',
    'db_user' => 'BENUTZERNAME',
    'db_pass' => 'DATENBANK-PASSWORT',

    // Dein Sync-Passwort. Das trägst du in der App unter
    // Einstellungen → Sync auf jedem Gerät ein.
    // Lang und zufällig wählen, z. B. 5 zufällige Wörter oder 24+ Zeichen.
    'sync_password' => 'HIER-EIN-LANGES-SYNC-PASSWORT',

    // Optional, statt der beiden MySQL-Zeilen oben: eigene PDO-Verbindung
    // (nur für lokale Tests, z. B. 'sqlite:/pfad/zur/datei.sqlite')
    // 'dsn' => '',

    // Optional: Anzahl der täglichen Sicherungen auf dem Server
    // 'snapshots' => 30,
];
