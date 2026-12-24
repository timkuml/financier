# Sync einrichten (eigenes Webhosting)

Einmalig, ca. 10 Minuten. Danach gleichen Mac und iPhone alle Budgets über
`https://financier.example.com/sync/sync.php` ab.

## 1. Datenbank anlegen (konsoleH)

1. In der konsoleH die Domain wählen → **Datenbanken → MySQL** → neue Datenbank anlegen.
2. Notieren: **Datenbankname**, **Benutzer**, **Passwort** und den **Host**
   (steht dort, meist `localhost` oder `sqlXXX.your-server.de`).

Die Tabellen legt `sync.php` beim ersten Abgleich selbst an (alle beginnen mit `fs_`).
Der normale Datenbank-Benutzer reicht. Ein Benutzer mit nur Lese-/Schreibrechten geht auch,
wenn er Tabellen anlegen darf (CREATE, ALTER).

## 2. config.php ausfüllen

1. Im Repo `public/sync/config.sample.php` kopieren und die Kopie **`config.php`** nennen
   (sie ist in `.gitignore`, landet also nie auf GitHub).
2. Die vier MySQL-Werte eintragen.
3. Bei `sync_password` ein langes, zufälliges Passwort eintragen (z. B. aus dem Passwort-Manager,
   24+ Zeichen). Dieses Passwort gibst du später in der App ein.

## 3. Einmal hochladen

Erst pushen (damit `sync/sync.php` und `sync/.htaccess` über die GitHub Action auf dem Server landen),
dann `config.php` per FTP (z. B. Cyberduck/Transmit, FTPS) in den Ordner **`sync`** im
Web-Verzeichnis legen, neben `sync.php`.

Das automatische Deployment lässt `sync/config.php` ausdrücklich in Ruhe: es lädt sie nie hoch,
überschreibt sie nicht und löscht sie nicht.

Kurztest im Browser: `https://financier.example.com/sync/config.php` muss **403 (Forbidden)** zeigen.

## 4. Geräte verbinden

- **Mac (zuerst, der hat die Daten):** Budget öffnen → Zahnrad → **Einstellungen → Sync**.
  Server-Adresse ist vorausgefüllt, Sync-Passwort eintragen → **Verbinden**.
  Der Mac lädt alles hoch, der Kreis über „Kategorien“ zeigt danach einen Haken.
- **iPhone:** Auf der Budget-Übersicht oben auf **Sync** tippen, Sync-Passwort eintragen → **Verbinden**.
  Die Budgets erscheinen nach dem ersten Abgleich.

## 5. Optional: Verschlüsselung

In **Einstellungen → Sync** „Synchronisation verschlüsseln“ anhaken, ein eigenes Passwort zweimal
eingeben → **Verschlüsselung einschalten**. Das Gerät gleicht erst ab und lädt dann alles verschlüsselt
neu hoch. Auf dem anderen Gerät erscheint „Passwort für die Verschlüsselung nötig“: dort einmal das
Passwort eingeben → **Entsperren**.

Wichtig: Dieses Passwort gut aufheben. Ohne es sind die Daten auf dem Server unbrauchbar
(die Daten auf deinen Geräten und deine JSON-Backups bleiben davon unberührt).

## Sicherheit in Kürze

- Nur `sync.php` ist von außen erreichbar, `config.php` ist per `.htaccess` gesperrt und gibt als PHP-Datei
  ohnehin nichts aus.
- Nur HTTPS, Passwortvergleich in konstanter Zeit, nach 5 Fehlversuchen 15 Minuten Sperre pro IP.
- Ohne Anmeldung antwortet `sync.php` immer gleich allgemein: ob der Server eingerichtet ist, verrät es nicht.
- Datenbankzugriff nur über vorbereitete Abfragen (kein SQL-Injection-Risiko).
- Der Server legt täglich eine Sicherung an (Tabelle `fs_snapshots`, die letzten 30 Tage).
- Beim Einschalten der Verschlüsselung werden unverschlüsselte Sicherungen auf dem Server gelöscht. Sind
  noch ältere da, zeigt **Einstellungen → Backup** einen Knopf zum Entfernen.
- Meldet der Server plötzlich „unverschlüsselt“, sendet die App nichts mehr und fragt in den
  Sync-Einstellungen nach.
  Ansehen, herunterladen und wiederherstellen kannst du sie in der App unter Einstellungen → Backup.

## Wenn etwas hakt

| Anzeige unter dem Kreis                               | Bedeutung                                                                                                           |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Sync-Passwort falsch (oder Server nicht eingerichtet) | Passwort in der App passt nicht zu `config.php`, oder `config.php` fehlt im Ordner `sync` (Fehlerprotokoll ansehen) |
| Serverfehler (500)                                    | meist falsche MySQL-Daten in `config.php`                                                                           |
| Offline · n Änderung(en) warten                       | kein Netz, wird automatisch nachgeholt                                                                              |
