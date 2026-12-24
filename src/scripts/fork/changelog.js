// Changelog of the fork, shown when clicking the version label.
//
// For every new feature: add an entry at the TOP with the next version
// (raise the number after the dot: "1.22" -> "1.23"), date and time of the
// commit ("YYYY-MM-DD HH:mm", local time) and a short
// German description. The first entry is the current fork version.
// Tim decides when the major number goes up (then "2.0", "2.1", ...).

export default [
  {
    version: "1.123",
    date: "2026-12-25 00:55",
    changes: [
      "Budget: Unter „Ansicht“ steht der Schalter für die erledigten Kategorien jetzt links vor dem Text.",
    ],
  },
  {
    version: "1.122",
    date: "2026-12-25 00:49",
    changes: [
      "Budget: Das Fenster von „Ansicht“ wächst jetzt weich aus dem Knopf heraus und schrumpft beim Schließen wieder hinein. Die harte Kante beim Ausfahren ist weg, der Schatten blendet mit ein und aus.",
    ],
  },
  {
    version: "1.121",
    date: "2026-12-25 00:35",
    changes: [
      "Budget: Das Fenster von „Ansicht“ fährt jetzt rechts aus dem Knopf heraus und wieder hinein, oben auf einer Linie mit ihm. Das gilt auch am iPhone, dort ist es etwas schmaler. Der Pfeil im Knopf zeigt nach rechts.",
    ],
  },
  {
    version: "1.120",
    date: "2026-12-25 00:21",
    changes: [
      "Budget am Mac: Die feste Monatsbreite (Knopf mit dem Doppelpfeil) ist breiter: 300 statt 260 Pixel.",
    ],
  },
  {
    version: "1.119",
    date: "2026-12-25 00:10",
    changes: [
      "Budget: Unter „Ansicht“ blendest du Kategorien nach ihrem Kreis ein und aus: ohne Kreis, rot, noch offen und voll. Alle Summen zählen weiter alles mit. Ist etwas ausgeblendet, wird der Knopf „Ansicht“ grün. Jedes Gerät merkt sich die Auswahl.",
      "Budget: Der Kreis einer überzogenen Kategorie ist jetzt ganz rot. Vorher sah er oft leer aus.",
    ],
  },
  {
    version: "1.118",
    date: "2026-12-24 20:27",
    changes: [
      "Budget am Mac: Die Monate füllen wieder die ganze Breite, bei „Auto“ immer. Der neue Knopf mit dem Doppelpfeil neben „Auto“ schaltet bei einer gewählten Monatszahl auf eine feste Monatsbreite um, dann bleibt rechts frei. Jedes Gerät merkt sich das.",
    ],
  },
  {
    version: "1.117",
    date: "2026-12-24 19:59",
    changes: [
      "Seitenleiste: „Konto hinzufügen“ ist klein, dünn und blass und hält sich unter den Konten zurück.",
    ],
  },
  {
    version: "1.116",
    date: "2026-12-24 19:55",
    changes: [
      "Einstellungen am Mac: „Jetzt laden“ steht direkt neben „Neue Version verfügbar“ statt ganz rechts.",
    ],
  },
  {
    version: "1.115",
    date: "2026-12-24 19:40",
    changes: [
      "Neue Version: Ein blauer Punkt zeigt sie jetzt auch im Budget an, am Mac am Zahnrad, am iPhone am Budgetnamen. In den Einstellungen steht dann ganz oben „Jetzt laden“, am iPhone zusätzlich „Neue Version laden“ als erster Eintrag im Menü des Budgetnamens. Geladen wird weiterhin nur, wenn du es antippst.",
      "Startseite: Oben steht nur noch die Versionsnummer, ohne Datum und Uhrzeit. Der Punkt für eine neue Version ist jetzt blau.",
      "Kopf am Mac: Die Wolke sitzt wieder mittig.",
    ],
  },
  {
    version: "1.114",
    date: "2026-12-24 18:25",
    changes: [
      "Sicherheit: Suchmaschinen sollen die App nicht mehr aufnehmen, die Dateiliste des automatischen Uploads ist von außen nicht mehr abrufbar, und der Sync-Server verrät ohne Anmeldung nicht mehr, ob er eingerichtet ist.",
    ],
  },
  {
    version: "1.113",
    date: "2026-12-24 17:12",
    changes: [
      "Budget: Über den Kategorien sitzt nur noch ein Knopf „Ansicht“. Darin wählst du die Gruppierung nach Kategorien oder Konten, bei vielen Monaten die Spalte, blendest Erledigte ein und legst eine neue Hauptkategorie an.",
      "Seitenleiste: „Konto hinzufügen“ steht unter allen Kontengruppen.",
      "Kopf am Mac: Rückgängig und Wiederholen liegen rechts bei Wolke und Einstellungen, die Monatsauswahl beginnt über dem ersten Monat.",
      "iPhone: Der Budgetname steht mittig zwischen Menü und Rückgängig.",
    ],
  },
  {
    version: "1.112",
    date: "2026-12-24 16:52",
    changes: [
      "Budget am Mac: Ein Monat wird nicht mehr breiter als bei drei Monaten nebeneinander. Bei weniger Monaten bleibt rechts frei. Die Zeilen über dem grünen Betrag bleiben immer im Kasten.",
      "iPhone: Der Budgetname steht mittig im Kopf.",
      "„Geplant“ gleitet beim Seitenwechsel herein wie die anderen Seiten.",
    ],
  },
  {
    version: "1.111",
    date: "2026-12-24 15:33",
    changes: [
      "Neuer Kopf: Eine grüne Leiste geht über die ganze Breite, am Mac und am iPhone gleich aufgebaut. Rückgängig, Sync-Wolke und Einstellungen liegen oben. Ein Klick auf den Budgetnamen öffnet ein Menü mit „Alle Budgets“, Export und Sicherung, am iPhone auch mit den Einstellungen. Das F und die Knöpfe unten in der Seitenleiste entfallen.",
      "Der Knopf ganz links blendet am Mac die Seitenleiste aus und wieder ein. Das Gerät merkt sich das.",
      "Budget: Oben wählst du, wie viele Monate zu sehen sind: 1, 2, 3, 4, 6 oder „Auto“ (so viele, wie passen). Am iPhone 1 bis 3. Jedes Gerät merkt sich seine Wahl.",
      "Budget: Ein Klick auf den Zeitraum öffnet das Jahr. Ein Klick auf einen Monat beginnt dort, Ziehen über mehrere zeigt genau diese. „Heute“ springt zurück.",
      "Wird es eng, zeigt jeder Monat weniger Spalten. Links über den Kategorien wählst du, welche bleibt: Budget, Ausgaben oder Verfügbar.",
      "Die Sync-Wolke ist jetzt auf jeder Seite des Budgets zu sehen. Ein Klick gleicht ab und zeigt, wann es zuletzt geklappt hat. Bei einem Problem wird sie gelb.",
      "Neues Konto: Das Plus sitzt in der Seitenleiste neben „Im Budget“.",
    ],
  },
  {
    version: "1.110",
    date: "2026-12-24 14:52",
    changes: [
      "Sperre am Mac: Läuft die Zeit ab, während du in einer anderen App bist, sperrt das Budget still. Touch ID meldet sich erst, wenn du zurückkommst. Ist die App vorne und du bist nicht da, wartet sie auf einen Klick oder eine Taste.",
      "Sperre am Mac: Brichst du Touch ID ab, fragt es nicht von selbst noch einmal. Der Knopf heißt jetzt „Mit Touch ID entsperren“.",
      "Seitenleiste: „Geplant“ steht jetzt über „Konten“.",
    ],
  },
  {
    version: "1.109",
    date: "2026-12-24 14:47",
    changes: [
      "Flaggen: Eine Buchung kann jetzt zwei Flaggen haben, zum Beispiel „teilen“ und „prüfen“. Im Flaggen-Menü tippst du sie nacheinander an, ein Häkchen zeigt, was gesetzt ist. Nochmal antippen nimmt nur diese eine weg. Sind zwei gesetzt, sind die übrigen ausgegraut. „Keine“ nimmt beide weg.",
      "Zwei Flaggen erscheinen als eine, waagerecht geteilt: oben die erste Farbe, unten die zweite. Am iPhone ist der Streifen links an der Karte genauso geteilt.",
      "iPhone: Wischst du bei zwei Flaggen nach rechts, steht dort „Flaggen“ und das Menü öffnet sich. Ein Tipp auf eine Flagge nimmt nur diese weg. Bei einer Flagge bleibt es bei „Flagge entfernen“.",
      "Filter: Eine Buchung mit zwei Flaggen erscheint unter beiden. Der Import nimmt beim Bestätigen nur seine rote Flagge weg, deine andere bleibt. Im CSV-Export stehen beide Namen.",
    ],
  },
  {
    version: "1.108",
    date: "2026-12-24 10:08",
    changes: [
      "Import: Vorgemerkte Umsätze kommen jetzt mit. Sie bekommen den Tag des Imports als Datum, tragen den Hinweis „vorgemerkt“ und zählen sofort im Budget.",
      "Beim nächsten Import findet die App sie wieder, sobald die Bank sie gebucht hat, und übernimmt das Datum der Bank. Kategorie und Notiz bleiben. Passt es nur halb, zum Beispiel weil sich beim Tanken der Betrag geändert hat, kommt die gebuchte Zeile mit roter Flagge dazu, und du löschst die überflüssige.",
      "Monatswechsel: Bucht die Bank einen vorgemerkten Kauf erst im nächsten Monat, bleibt er im Monat des Kaufs. Nach dem Import steht dazu eine Zeile, und unter „Ansehen“ verschiebst du einzelne Käufe mit einem Tipp in den anderen Monat, auch Kartenzahlungen vom 1. bis 5.",
    ],
  },
  {
    version: "1.107",
    date: "2026-12-23 18:32",
    changes: [
      "Sperre: Öffnest du ein Budget mit Code oder Passwort, fragt ein kleiner Hinweis, ob du es nächstes Mal mit Face ID oder Touch ID entsperren willst. „Einschalten“ erledigt es sofort, „Nicht mehr fragen“ merkt sich das Gerät für dieses Budget. Er erscheint nur, wenn das Gerät es kann und es noch aus ist.",
    ],
  },
  {
    version: "1.106",
    date: "2026-12-23 18:30",
    changes: [
      "Neue Versionen kommen schneller an: Die App prüft beim Öffnen und bei jeder Rückkehr, ob es etwas Neues gibt, und lädt es im Hintergrund herunter. Ist es da, bekommt die Versionsnummer auf der Startseite einen gelben Punkt. Ein Tipp auf die Versionsnummer öffnet diese Übersicht, und ganz oben lädt ein Knopf die neue Version. Mehrfaches Neustarten entfällt.",
    ],
  },
  {
    version: "1.105",
    date: "2026-12-23 18:15",
    changes: [
      "Tägliche Buchungen: Sobald ein Tag gebucht ist, lässt sich der Betrag nicht mehr ändern, weil das rückwirkend für alle Tage gelten würde. Ein Hinweis erklärt, wie du einen neuen Preis einträgst: die alte Buchung mit „Bis“ beenden und eine neue anlegen.",
      "Tägliche Buchungen: Nach einer Änderung, zum Beispiel an der Notiz, zeigte die Zeile im Konto noch den alten Stand. Behoben.",
    ],
  },
  {
    version: "1.104",
    date: "2026-12-23 17:51",
    changes: [
      "Geplante Buchungen: Eine tägliche Buchung läuft jetzt von selbst, ohne „Jetzt buchen“. Jeder Tag bis heute zählt sofort zum Kontostand und zur Kategorie, auch wenn die App tagelang zu war.",
      "Bei „Täglich“ wählst du, wie es im Konto aussieht: eine Zeile pro Monat, die jeden Tag wächst, oder jeden Tag einzeln. Tippst du auf so eine Zeile, öffnet sich die tägliche Buchung selbst.",
      "Löschen fragt bei einer laufenden täglichen Buchung nach: heute beenden und das Gebuchte behalten, oder alles löschen.",
    ],
  },
  {
    version: "1.103",
    date: "2026-12-23 16:40",
    changes: [
      "Geplante Buchungen: neue Wiederholung „Alle 2 Monate“.",
      "Geplante Buchungen: neue Wiederholung „Täglich“, zum Beispiel für einen Vertrag mit 0,99 € am Tag. Du trägst den Betrag für einen Tag ein, und die App zählt die Tage des Monats. Überall steht nur eine Zeile pro Monat, fällig am letzten Tag, und „Jetzt buchen“ macht daraus eine einzige Buchung über die Summe.",
      "Ziele: Ist eine Buchung in diesem Monat fällig, zählt der Ring nicht schon den nächsten Termin mit.",
    ],
  },
  {
    version: "1.102",
    date: "2026-12-23 14:42",
    changes: [
      "Ziel-Fenster: neues Feld „Eigene Rate pro Monat“, zum Beispiel 15 € statt 15,94 €. Ein Knopf rundet den Vorschlag auf ganze Euro ab. Was dadurch fehlt, kommt im Monat der Fälligkeit dazu, und das Fenster sagt vorher, wie viel das ist. Ohne eigene Rate bleibt alles wie bisher.",
    ],
  },
  {
    version: "1.101",
    date: "2026-12-23 14:42",
    changes: [
      "Ziele: Kommt in einer Kategorie Geld herein, zum Beispiel der Anteil einer anderen Person an einem Abo, senkt das den Bedarf. Das gilt für gebuchte und für geplante Gutschriften.",
    ],
  },
  {
    version: "1.100",
    date: "2026-12-23 14:18",
    changes: [
      "Ziele: Die Folgemonate zeigen jetzt eine gleichmäßige Rate bis zum Ziel. Ein leerer Monat zählt so, als würdest du den Vorschlag noch eintragen. Steht ein Betrag drin, gilt der, und die Monate danach teilen sich den Rest.",
      "Budgetfeld: Eine eingetippte 0 bleibt jetzt als „0,00“ stehen und heißt: diesen Monat bewusst nichts. Bei Zielen übernehmen dann die Monate danach.",
      "Budget: Nach dem Neuladen standen Beträge kurz mit Punkt statt Komma da („800.00“) und blieben so. Behoben, denn ein Klick in so ein Feld hätte 80.000 daraus gemacht.",
      "Der Ring neben der Kategorie zeigt, wie weit das ganze Ziel ist, nicht nur der Monat. Was im Monat fehlt, steht weiter im Budgetfeld.",
      "Ziel-Fenster: Oben steht, wie viel schon da ist und wie viel insgesamt noch fehlt, mit Balken. Bei einem Ziel bis zu einem Datum kommt der Weg dorthin Monat für Monat dazu.",
    ],
  },
  {
    version: "1.99",
    date: "2026-12-23 08:58",
    changes: [
      "Budget, Blitz-Menü: „Alle Ziele auffüllen“ verteilt das freie Geld auf alles, was diesen Monat noch fehlt. Zuerst kommt, was am frühesten fällig ist, und nie mehr, als frei ist. Vorher siehst du die Liste und kannst jeden Betrag ändern. Ein Schritt zurück macht alles rückgängig.",
      "Budget, Blitz-Menü: neu „Benutze die Ausgaben des letzten Monats“. Wo schon ein Budget steht, bleibt es.",
    ],
  },
  {
    version: "1.98",
    date: "2026-12-23 08:57",
    changes: [
      "Ziele: Ein Ring neben der Kategorie zeigt, wie viel vom Bedarf dieses Monats schon im Budget steht. Was fehlt, steht klein im Budgetfeld, zum Beispiel „+30“, und „Verfügbar“ ist so lange gelb.",
      "Kategorien mit geplanten Buchungen haben von selbst ein Ziel: Der Betrag wird auf die Monate bis zur Fälligkeit verteilt. Ein Klick auf den Ring öffnet das Ziel. Dazu oder stattdessen geht ein eigenes: jeden Monat, auffüllen auf oder bis zu einem Datum.",
      "Kategorien ohne Ring: auf den Namen klicken, dann „Ziel …“.",
    ],
  },
  {
    version: "1.97",
    date: "2026-12-23 08:56",
    changes: [
      "Screenshot-Import erkennt geplante Buchungen: Die echte Buchung ersetzt die geplante, und der nächste Termin rückt vor. Den Suchtext und wie weit Betrag und Tag abweichen dürfen, stellst du unter Einstellungen → Ordnung ein. Ohne Suchtext wird nichts erkannt.",
    ],
  },
  {
    version: "1.96",
    date: "2026-12-23 08:55",
    changes: [
      "Geplante Buchungen: Jede Buchung mit einem Datum in der Zukunft ist geplant und zählt noch nicht zum Kontostand. Neu ist das Feld „Wiederholung“ (monatlich, quartalsweise, jährlich, mit freiwilligem Ende), auch für Transfers.",
      "Im Konto stehen die geplanten dieses Monats grau oben, mit dem „Stand danach“. Was nicht rechtzeitig gebucht wurde, bleibt gelb als „überfällig“ stehen. Von selbst wird nie gebucht. Weicht der Betrag ab, fragt die App, ob er ab jetzt gilt.",
      "Neuer Punkt „Geplant“ unter „Konten“: alle geplanten Buchungen der nächsten zwölf Monate, nach Monaten oder nach Kategorien.",
    ],
  },
  {
    version: "1.95",
    date: "2026-12-23 08:54",
    changes: [
      "Budget: „Differenz“ heißt jetzt „Verfügbar“ und hat Farben: grün ist Geld da, rot ist überzogen, grau ist null.",
      "Ein Klick auf den Betrag verschiebt Geld in eine andere Kategorie. Bei einem Minus gleichst du es dort aus, mit freiem Geld oder aus einer anderen Kategorie.",
    ],
  },
  {
    version: "1.94",
    date: "2026-12-23 08:53",
    changes: [
      "Eine als „erledigt“ markierte Kategorie geht von selbst wieder auf, wenn im aktuellen Monat etwas auf sie gebucht wird und danach nicht genau 0 € übrig sind.",
    ],
  },
  {
    version: "1.93",
    date: "2026-12-22 21:14",
    changes: [
      "Ausgaben-Popup im Budget: Spaltentitel stehen genau über ihren Spalten, „Datum“ ist ausgeschrieben. Die Zeilen füllen immer die ganze Breite, der Betrag steht rechts am Rand. Freien Platz bekommt die Notiz, ohne Notiz der Zahlungsempfänger, ohne beides der Kontoname.",
    ],
  },
  {
    version: "1.92",
    date: "2026-12-22 21:07",
    changes: [
      "Ausgaben-Popup im Budget: Leere Spalten (Zahlungsempfänger oder Notiz) werden ausgeblendet. Datum, Konto und Betrag sind schmal, die Notiz bekommt den restlichen Platz.",
      "iPhone: Das Ausgaben-Popup nutzt die volle Bildschirmbreite.",
    ],
  },
  {
    version: "1.91",
    date: "2026-12-22 21:05",
    changes: [
      "Budget, Fenster beim Klick auf einen Kategorie- oder Gruppennamen: „Speichern“ geht über die ganze Breite, darunter „Löschen“ links und neu „Schließen“ rechts. Schließen verwirft den geänderten Namen und das geänderte Konto.",
    ],
  },
  {
    version: "1.90",
    date: "2026-12-22 20:54",
    changes: [
      "iPhone: Das Feld, in das du tippst, rückt überall von selbst über die Tastatur und die Rechenleiste, auch in den letzten Zeilen des Budgets, in Dialogen und in den Einstellungen.",
      "iPhone: Lag beim Wechsel ins Betragsfeld die Rechenleiste darüber, konnte sich das Buchungsfenster schließen. Behoben.",
    ],
  },
  {
    version: "1.89",
    date: "2026-12-22 20:50",
    changes: [
      "iPhone: Nach rechts wischen zeigt jetzt zwei Knöpfe, neben Flagge oder „Bestätigen“ auch „Duplizieren“. Schon ein kurzes Wischen öffnet sie, ganz durchziehen nimmt wie bisher den ersten.",
      "Mac: „Duplizieren“ steht im Menü „Bearbeiten“, auch für mehrere markierte Buchungen.",
      "Die Kopie behält alle Angaben samt Datum und Flagge, ist nicht abgeglichen und danach markiert. Transfers und aufgeteilte Buchungen werden vollständig kopiert.",
    ],
  },
  {
    version: "1.88",
    date: "2026-12-22 20:50",
    changes: [
      "Kopfzeile: „Zurück“ und „Vor“ stehen jetzt nebeneinander rechts vom Namen des Budgets, mit Abstand zum „F“.",
      "Budget: Im Knopf „8 sind erledigt“ sitzt der Pfeil jetzt links und der Haken rechts.",
    ],
  },
  {
    version: "1.87",
    date: "2026-12-22 20:15",
    changes: [
      "Budget: Die erledigten Kategorien blendet jetzt ein umrandeter Knopf „8 sind erledigt“ mit Pfeil ein und aus. Er sitzt unter „Kategorien / Konten“, die Wolke ist dafür nach oben gerückt, die leere Zeile über der Liste ist weg.",
    ],
  },
  {
    version: "1.86",
    date: "2026-12-22 19:40",
    changes: [
      "Budget: Kategorien lassen sich für den laufenden Monat als erledigt ausblenden, am iPhone mit Wischen nach rechts, überall über den Kategorienamen. Oben blendet „6 erledigte einblenden“ sie grau mit Haken wieder ein. Im Minus kommen sie von selbst zurück, im neuen Monat sind alle wieder da. Summen bleiben gleich.",
      "„Jeden Monat automatisch erledigt“ pro Kategorie (Kategoriename oder Einstellungen › Ordnung): erledigt, sobald im Monat etwas gebucht ist und genau 0 übrig sind.",
    ],
  },
  {
    version: "1.85",
    date: "2026-12-22",
    changes: [
      "Filter der Kontoansicht: Ausgeblendete Markierungen fehlen auch dort, außer das offene Konto (bzw. „Alle Konten“) hat eine Buchung mit ihr. Eine schon gewählte Markierung bleibt sichtbar, damit man sie abwählen kann.",
    ],
  },
  {
    version: "1.84",
    date: "2026-12-22 18:50",
    changes: [
      "iPhone: Die Reiter in den Einstellungen nutzen die ganze Breite und stehen in zwei statt drei Zeilen.",
    ],
  },
  {
    version: "1.83",
    date: "2026-12-22 18:48",
    changes: [
      "iPhone: In der Leiste für markierte Buchungen sitzt das ✕ jetzt rechts beim Daumen und lässt sich bis zum Rand der Leiste treffen. „Löschen“ steht links.",
    ],
  },
  {
    version: "1.82",
    date: "2026-12-22",
    changes: [
      "Einstellungen › Ordnung: Neben jeder Markierung ein Auge. Ausgeblendete Markierungen sind dort ausgegraut und werden beim Setzen nicht mehr angeboten (Markierungs-Popup und „Flagge hinzufügen“ beim Wischen am iPhone). Buchungen, die sie schon haben, zeigen sie weiter, und im Filter bleiben alle wählbar. Gespeichert im Budget, reist also mit Sync und Backup.",
    ],
  },
  {
    version: "1.81",
    date: "2026-12-22 18:25",
    changes: [
      "Import-Regeln: nach Kategorie gruppiert und alphabetisch, der ganze Suchtext ist lesbar. Antippen klappt eine Regel zum Bearbeiten oder Löschen auf, „Fertig“ und „Löschen“ speichern sofort. Ab 10 Regeln gibt es ein Suchfeld.",
      "„Speichern + Regel“ zeigt den Suchtext vor dem Speichern, damit du ihn kürzen kannst. Ein Wort reicht.",
    ],
  },
  {
    version: "1.80",
    date: "2026-12-22 17:59",
    changes: [
      "Fehler behoben: Am iPhone war der Strich einer neuen Flagge erst nach dem Scrollen oder Neuladen zu sehen. Er erscheint und verschwindet jetzt sofort, auch bei „Rückgängig“.",
    ],
  },
  {
    version: "1.79",
    date: "2026-12-22 17:40",
    changes: [
      "iPhone: Hat eine bestätigte Buchung keine Flagge, zeigt Wischen nach rechts „Flagge hinzufügen“ und öffnet ein Popup mit deinen Flaggen. Weit wischen öffnet es direkt.",
      "iPhone: „Flagge entfernen“ hat jetzt die Farbe der Flagge.",
    ],
  },
  {
    version: "1.78",
    date: "2026-12-22 17:20",
    changes: [
      "iPhone: Hat eine Buchung eine Flagge, entfernt Wischen nach rechts sie: kurz wischen zeigt den Knopf, weit wischen entfernt sie sofort, mit „Rückgängig“. Bei unbestätigten Importen wird zuerst bestätigt, beim nächsten Wischen geht die Flagge weg.",
    ],
  },
  {
    version: "1.77",
    date: "2026-12-22 15:53",
    changes: [
      "iPhone, Alle Konten: Bei Transfers standen Konto und Notiz übereinander, jetzt stehen sie nebeneinander. Zwischen Konto, Empfänger und Notiz steht überall ein Punkt.",
      "iPhone: Die Auswahlleiste sitzt höher über dem unteren Rand, ✕ und „Löschen“ haben mehr Abstand zur Seite. Im Dark Mode ist sie jetzt gut zu sehen.",
      "iPhone: Dünne grüne Linie unter der Leiste mit Transaktion, Import und Filter.",
    ],
  },
  {
    version: "1.76",
    date: "2026-12-22 15:29",
    changes: [
      "iPhone: Die Leiste für markierte Buchungen schiebt sich jetzt unten ins Bild: ✕, Anzahl, Weitere, Bestätigen, Löschen. Die Leiste oben bleibt stehen, ein Tipp auf Import, Filter usw. hebt die Auswahl auf.",
      "Mac: Der Knopf heißt jetzt „Bearbeiten“ statt „Bearbeite“.",
    ],
  },
  {
    version: "1.75",
    date: "2026-12-22 15:20",
    changes: [
      "iPhone: Beim Bearbeiten einer Buchung ist der Mülleimer nur noch ein weißes Symbol. Flagge, Schloss (oder C) und Mülleimer sind gleich hoch, das Schloss sitzt genau in der Mitte.",
      "iPhone: Transaktion, Import, Filter und „Alle abgleichen“ sind wieder gleichmäßig über die ganze Breite verteilt.",
    ],
  },
  {
    version: "1.74",
    date: "2026-12-22 14:40",
    changes: [
      "Neuer Reiter „Sperre“ in den Einstellungen eines Budgets: Zahlencode oder Passwort, gefragt bei jedem Öffnen und nach einstellbarer Zeit ohne Nutzung. Gilt auf allen Geräten.",
      "Exportieren, Löschen und Ändern der Sperre gehen nur mit Code oder Passwort.",
      "Face ID / Touch ID lässt sich pro Gerät einschalten.",
      "Vergessen? Das Passwort für die Verschlüsselung hebt die Sperre auf.",
    ],
  },
  {
    version: "1.73",
    date: "2026-12-22 14:39",
    changes: [
      "JSON-Export und heruntergeladene Sicherungen sind verschlüsselt, automatisch mit deinem Passwort für die Verschlüsselung. Ohne verschlüsselten Sync fragt die App nach einem Passwort für die Datei. Alte, unverschlüsselte Dateien lassen sich weiter einlesen.",
      "Meldet der Server plötzlich „unverschlüsselt“, sendet die App nichts mehr und fragt nach.",
      "Beim Einschalten der Verschlüsselung verschwinden unverschlüsselte Sicherungen vom Server. Für ältere gibt es unter „Backup“ einen Knopf.",
      "Backup-Seite am iPhone: eine Karte pro Sicherung, kein seitliches Scrollen. Neuer Hinweis, wo man eine Datei wieder einliest.",
      "Fehler behoben: Die Einstellungen reagierten nicht richtig, sobald auf dem Gerät einmal exportiert worden war.",
    ],
  },
  {
    version: "1.72",
    date: "2026-12-22 14:27",
    changes: [
      "iPhone-Bearbeiten-Popup: Mülleimer rechts oben neben dem C bzw. Schloss, mit Nachfrage. „Speichern“ über die ganze Breite, darunter „Speichern + Regel“ und „Abbrechen“.",
    ],
  },
  {
    version: "1.71",
    date: "2026-12-22 14:27",
    changes: [
      "iPhone: Buchung nach links wischen zeigt „Löschen“, weit durchgezogen löscht sofort. Bei unbestätigten Importen genauso nach rechts mit „Bestätigen“.",
      "iPhone: Sobald eine Buchung markiert ist, ersetzt eine Auswahlleiste die Aktionsleiste: Weitere markieren, Bestätigen, Löschen, Abwählen. Langes Drücken startet das Markieren mehrerer direkt.",
    ],
  },
  {
    version: "1.70",
    date: "2026-12-22 14:27",
    changes: [
      "Rückgängig und Wiederholen: zwei Pfeile links und rechts vom Budgetnamen, am Mac auch ⌘Z und ⇧⌘Z. Gilt für Buchungen, Budgetbeträge, Kategorien, Konten, Flaggen, Regeln und Einstellungen, die letzten 50 Schritte pro Gerät, bis du das Budget verlässt. Ein Import oder „Alle bestätigen“ zählt als ein Schritt.",
      "Nach dem Löschen erscheint unten kurz „Gelöscht · Rückgängig“.",
      "Hat ein anderes Gerät denselben Eintrag inzwischen geändert, wird er nicht überschrieben, sondern du bekommst einen Hinweis.",
    ],
  },
  {
    version: "1.69",
    date: "2026-12-22 08:45",
    changes: [
      "Neuer Knopf „Import“ in der Kontoansicht: Screenshots der Bank-App auswählen, die gebuchten Umsätze landen mit Datum, Betrag und Text (als Notiz) im Konto. Kontostand, vorgemerkte Umsätze und abgeschnittene Zeilen werden ignoriert. Die Texterkennung läuft komplett auf dem Gerät.",
      "Importierte Buchungen sind hellblau, bis sie bestätigt sind: öffnen und speichern, markieren und „Bearbeiten → Bestätigen“ oder „Alle bestätigen“ in der Import-Leiste. Dort gibt es auch „Alle löschen“ (mit Nachfrage). Der Knopf zeigt die Anzahl der unbestätigten.",
      "Schon vorhandene Buchungen werden nicht doppelt importiert. Unsicher gelesene und solche, die es mit gleichem Betrag bis zu 5 Tage früher von Hand gibt, bekommen eine rote Flagge; beim Bestätigen geht sie weg.",
      "Import-Regeln: Suchtext → Kategorie, in Einstellungen → Ordnung oder direkt mit „Speichern + Regel“ beim Bearbeiten einer Buchung.",
    ],
  },
  {
    version: "1.68",
    date: "2026-12-22 08:40",
    changes: [
      "Filter: öffnet sich als Leiste über die ganze Breite unter der Aktionsleiste und schiebt die Buchungen nach unten, statt sie zu verdecken. Noch ein Klick auf „Filter“ schließt sie. Ein kleines Dreieck zeigt, welche Leiste offen ist. Am iPhone zweispaltig.",
    ],
  },
  {
    version: "1.67",
    date: "2026-12-22 08:35",
    changes: [
      "Grüne Scrollleisten: Grün ist jetzt der Hintergrund der Leiste, der verschiebbare Balken bleibt grau.",
    ],
  },
  {
    version: "1.66",
    date: "2026-12-17 17:12",
    changes: [
      "iPhone-Karten: Bei Transfers steht Symbol und Konto fett in Zeile 1 (statt der Kategorie), die Notiz darunter. Karten ohne zweite Zeile sind jetzt wirklich vertikal zentriert.",
      "iPhone-Bearbeiten-Popup: Flagge, C und Schloss so hoch wie das Datumsfeld, leere Flagge und C-Knopf weiß (abgehakt: dunkelgrün mit weißem C). Gleichmäßige Abstände zwischen den Feldern und zu den Knöpfen, oben so viel Rand wie an den Seiten. „Speichern“ dunkelgrün, „Abbrechen“ grün mit weißem Rahmen.",
    ],
  },
  {
    version: "1.65",
    date: "2026-12-17 12:32",
    changes: [
      "Einstellungen → Ansicht: neuer Schalter „Grüne Scrollleisten“ (aus, pro Gerät). Die Scrollleisten sind dann grün statt grau, im Dark Mode im dunklen Grün der Leisten. Wirkt sofort beim Anklicken, bleibt nach „Speichern“.",
    ],
  },
  {
    version: "1.64",
    date: "2026-12-17 12:40",
    changes: [
      "Neue Berichte: Monatsvergleich (ausgewählte Kategorien über 3 bis 24 Monate mit Durchschnittslinie), Budget vs. Ist, Ausgaben nach Kategorie (mit Veränderung zum Vormonat), Einnahmen / Ausgaben (mit Sparquote) und eine Jahrestabelle (Kategorien × Monate, Summe, Ø). Die Heat Map steht jetzt am Ende. Am iPhone lässt sich die Berichtsleiste seitlich wischen.",
    ],
  },
  {
    version: "1.63",
    date: "2026-12-17 12:25",
    changes: [
      "Neuer Reiter „Backup“ in den Einstellungen: Liste der Server-Sicherungen mit Datum und Anzahl der Einträge, „Jetzt sichern“, „Herunterladen“ (JSON pro Budget, wie ein normales Backup importierbar) und „Wiederherstellen“ (setzt alle Geräte auf diesen Stand zurück, vorher wird der aktuelle Stand gesichert). Anzahl der aufbewahrten Sicherungen einstellbar.",
      "Eigener JSON-Export: Zeitpunkt des letzten Exports und optionale Erinnerung nach 30 Tagen (Hinweis neben der Wolke auf der Startseite).",
      "Im Reiter Sync steht zusätzlich „Letzte Server-Sicherung“.",
    ],
  },
  {
    version: "1.62",
    date: "2026-12-17 12:35",
    changes: [
      "Neue Berichte: Monatsvergleich (ausgewählte Kategorien über 3 bis 24 Monate mit Durchschnittslinie), Budget vs. Ist, Ausgaben nach Kategorie (mit Veränderung zum Vormonat), Einnahmen / Ausgaben (mit Sparquote) und eine Jahrestabelle (Kategorien × Monate, Summe, Ø). Die Heat Map steht jetzt am Ende. Am iPhone lässt sich die Berichtsleiste seitlich wischen.",
    ],
  },
  {
    version: "1.61",
    date: "2026-12-17 12:10",
    changes: [
      "Budget-Seitenleiste unten: Symbole statt „+ Konto“: + (Konto anlegen), Haus (zur Startseite), Export (CSV-Export und Backup) und Zahnrad, das direkt zu den Einstellungen führt.",
      "Ein Klick auf den Budgetnamen führt nicht mehr zur Startseite, das geht nur noch über das „F“ oder das Haus.",
      "Startseite: „Deine Budgets“ samt Kacheln steht zentriert in der Seitenmitte, am iPhone mit etwas Abstand zum Rand.",
      "Startseite: Fährt man mit der Maus über die Sync-Wolke, erscheinen Datum und Uhrzeit des letzten Syncs.",
    ],
  },
  {
    version: "1.60",
    date: "2026-12-17 12:03",
    changes: [
      "iPhone-Karten: Datum, Betrag und Schloss stehen immer mittig. Kategorie oben, darunter Empfänger/Transfer-Konto und Notiz in der Kategorie-Spalte (auch bei Transfers). Ohne zweite Zeile steht alles in einer mittigen Zeile.",
      "iPhone: Der zweite Tipp auf eine Buchung öffnet das Bearbeiten-Popup, ohne schon in ein Feld zu springen. Im Popup sitzen Flagge und C auf Höhe des Datumsfelds, die Flagge mittig dazwischen; Aus- und Einzahlung sind so breit wie die Knöpfe. Im Dark Mode hat das Popup das Grün des aktiven Kontos.",
      "Kontokopf: Button heißt „✓ Abgleich“, „derzeitiger Stand“ und Betrag sind als ein Block mittig.",
      "Aktionsleiste: Transfer-Button entfernt (eine Transaktion wird zum Transfer, wenn du ein Konto als Empfänger wählst). „Alle abgleichen“ ist immer da und ausgegraut, wenn es nichts abzugleichen gibt; am iPhone ganz rechts. Am Mac steht das „+“ über den Kästchen der Zeilen.",
      "Die Buchungsliste im Popup der Budgetansicht ist am iPhone wieder richtig. Flaggen-Menü: mehr Abstand zwischen Flagge und Name. iPhone: langes Drücken auf ein Konto in der Seitenleiste öffnet das Bearbeiten-Menü (wie Rechtsklick am Mac). Budgetansicht am iPhone mit etwas Abstand zum rechten Rand.",
    ],
  },
  {
    version: "1.59",
    date: "2026-12-17 10:00",
    changes: [
      "Dark Mode: Alle grünen Leisten haben jetzt dasselbe dunkle Grün wie die gestreiften Tabellenzeilen (#1b2219). Aktive Einträge, gewählter Monat und das „F“ sind nur leicht heller, statt deutlich dunkler.",
    ],
  },
  {
    version: "1.58",
    date: "2026-12-17 09:55",
    changes: [
      "Startseite: Im Header steht beim Sync nur noch das Wolken-Symbol, ohne den Text „Sync“ (der erscheint als Tooltip).",
    ],
  },
  {
    version: "1.57",
    date: "2026-12-17 09:53",
    changes: [
      "Startseite: Reihenfolge im Header ist jetzt Sync, Einstellungen (Zahnrad), Version.",
    ],
  },
  {
    version: "1.56",
    date: "2026-12-17 09:52",
    changes: [
      "Dark Mode: Die grünen Leisten sind jetzt sehr dunkel (#131e0d), aktive Einträge, gewählter Monat und das „F“ noch dunkler. Gilt auch für das Bearbeiten-Popup am iPhone und die Fensterzeile.",
    ],
  },
  {
    version: "1.55",
    date: "2026-12-17 09:35",
    changes: [
      "Kontokopf in einer Zeile: Kontoname links, „✓ Abgleichen“ rechts, die Stände mittig dazwischen. Reicht der Platz nicht (iPhone hochkant), steht nur „derzeitiger Stand ▾“ da; ein Tipp klappt alle drei Stände darunter auf. Wird es noch enger, zeigt der Button nur den Haken, zuletzt wird der Kontoname mit „…“ gekürzt.",
    ],
  },
  {
    version: "1.54",
    date: "2026-12-17 09:30",
    changes: [
      "Startseite: Oben im Header gibt es jetzt ein Zahnrad zu den Einstellungen. Ansicht (inkl. Dark Mode), Sync und Versionshistorie sind dort voll nutzbar.",
      "„Ordnung“ (Flaggennamen, Kontogruppen, ausgeblendete Kategorien) gehört zum jeweiligen Budget: Von der Startseite aus ist der Tab ausgegraut mit kurzem Hinweis, bearbeiten geht nur über die Einstellungen im Budget.",
      "iPhone: Damit Sync, Version und Zahnrad in eine Zeile passen, steht im Startseiten-Header nur die Versionsnummer (ohne Build-Zeit).",
    ],
  },
  {
    version: "1.53",
    date: "2026-12-17 09:27",
    changes: [
      "Dark Mode: Das Grün der Leisten ist nochmal dunkler (so dunkel wie vorher der aktive Eintrag), Aktives, gewählter Monat und „F“ entsprechend noch dunkler. Das Bearbeiten-Popup am iPhone nimmt im Dark Mode dasselbe dunkle Grün.",
      "Dark Mode: Der kleine Pfeil an Popups (z. B. Flaggen-Auswahl am iPhone) ist jetzt in jeder Lage dunkel statt weiß.",
    ],
  },
  {
    version: "1.52",
    date: "2026-12-17 09:23",
    changes: [
      "Kontoansicht: Die Spaltenköpfe (Datum, Zahlungsempfänger, Kategorie, …) haben denselben zusätzlichen Abstand oben und unten wie die Aktionsleiste.",
      "iPhone: Bei normalen Buchungen beginnt die zweite Zeile (Empfänger, Notiz) unter der Kategorie, so bilden die Daten eine durchgehende Spalte. Transfers beginnen weiter unter dem Datum.",
      "iPhone: Das Popup zum Anlegen und Bearbeiten ist grün statt blau, „Speichern“ ist ein weißer Knopf.",
    ],
  },
  {
    version: "1.51",
    date: "2026-12-17 09:10",
    changes: [
      "iPhone: Notizen erscheinen in den Karten jetzt immer in der zweiten Zeile, auch bei Buchungen ohne Zahlungsempfänger (bisher fehlten sie dort).",
    ],
  },
  {
    version: "1.50",
    date: "2026-12-17 09:04",
    changes: [
      "Kontoansicht: Die Aktionsleiste (Transaktion, Transfer, Filter, Alle abgleichen) hat oben und unten etwas mehr Abstand und wirkt weniger gequetscht. Die Schrift bleibt gleich groß.",
    ],
  },
  {
    version: "1.49",
    date: "2026-12-17 09:08",
    changes: [
      "Dark Mode: Alle grünen Leisten sind jetzt deutlich dunkler (Seitenleiste, Budgetname oben, Tabellenkopf im Konto, Monatsleiste im Budget, Startseite, Fensterzeile/Statusleiste). Aktive Einträge, der gewählte Monat und das „F“ sind noch dunkler, damit man sie erkennt.",
    ],
  },
  {
    version: "1.48",
    date: "2026-12-17 08:58",
    changes: [
      "iPhone: Tippen auf eine Buchung markiert jetzt die ganze Karte blau statt einzelner Felder.",
      "iPhone: Bearbeiten und neue Transaktionen öffnen sich als Popup über der Liste. Alle Felder stehen beschriftet untereinander (Datum, Flagge, Abgleich, Zahlungsempfänger, Kategorie, Notiz, Aus-/Einzahlung), darunter große Knöpfe zum Speichern und Abbrechen.",
    ],
  },
  {
    version: "1.47",
    date: "2026-12-17 08:47",
    changes: [
      "Budget: Die Monatskästen oben lassen sich einklappen. Ein Pfeil vor dem Monatsnamen (oder ein Klick auf den grünen Betrag) blendet die vier Detailzeilen und die Zeile „Für Budget verfügbar“ aus, dann stehen nur Monat und Betrag da. Das gilt für alle sichtbaren Monate gemeinsam und bleibt pro Gerät gespeichert.",
    ],
  },
  {
    version: "1.46",
    date: "2026-12-17 08:46",
    changes: [
      "iPhone quer: Die Kontenspalte links ist jetzt auch im Querformat ausgeblendet und fährt wie im Hochformat über den Menü-Button links oben herein. So nutzt das Budget die ganze Breite (zwei Monate nebeneinander). Tippen daneben schließt sie wieder.",
    ],
  },
  {
    version: "1.45",
    date: "2026-12-17 08:42",
    changes: [
      "iPhone: Popups mit Eingabefeld (z. B. die Notiz einer Kategorie) rücken über die Tastatur, statt von ihr verdeckt zu werden. Ist zu wenig Platz, scrollt der Inhalt des Popups.",
      "iPhone: Popups ragen nicht mehr rechts aus dem Bildschirm, und Scrollen schließt ein offenes Popup nicht mehr. Nur ein kurzes Tippen daneben schließt es.",
    ],
  },
  {
    version: "1.44",
    date: "2026-12-17 08:39",
    changes: [
      "Dark Mode: unter Einstellungen → Ansicht lässt sich ein dunkles Design einschalten (gilt pro Gerät). Dunkler Hintergrund, helle Schrift, die grünen Leisten bleiben. Angepasst sind Konto- und Budgetansicht, die Kartenzeilen am iPhone, Popups, Dialoge, Filter und Einstellungen; Symbole wie das Schloss werden automatisch hell. Die Vorschau wirkt sofort beim Anklicken, gespeichert wird mit „Speichern“.",
    ],
  },
  {
    version: "1.43",
    date: "2026-12-17 08:37",
    changes: [
      "Startseite: Die Versionsanzeige hat jetzt einen Bindestrich zwischen Datum und Uhrzeit (17.12.26 - 08:45). Neben „Sync“ steht statt des drehenden Symbols dieselbe Wolke wie über dem Kategorien/Konten-Umschalter (mit Punkten, Haken, Zahl oder Stopp-Zeichen).",
      "Ein Klick auf das „F“ links neben dem Budgetnamen führt wie der Name zurück zur Budget-Übersicht.",
      "Seitenleiste: „+ Ein Konto hinzufügen“ heißt jetzt kurz „+ Konto“.",
    ],
  },
  {
    version: "1.42",
    date: "2026-12-17 08:32",
    changes: [
      "iPhone: Die Kontoansicht zeigt Buchungen als zweizeilige Karten statt als breite Tabelle. Oben fett Datum, Kategorie und Betrag (Ausgaben rot mit „−“, Einnahmen grün mit „+“) plus Schloss bzw. „C“, darunter klein Empfänger oder Transfer-Konto (mit Transfer-Symbol davor) und die Notiz. Die Flagge ist ein farbiger Streifen am linken Rand. Spaltenköpfe und Auswahl-Kästchen sind am iPhone ausgeblendet.",
      "Kürzere Beschriftungen in der Aktionsleiste (auch am Mac): „Transaktion“, „Transfer“, „Filter“, „Alle abgleichen“ / „Abgleich aufheben“.",
    ],
  },
  {
    version: "1.41",
    date: "2026-12-17 07:54",
    changes: [
      "Budget „nach Konten“: Kategorien lassen sich per Drag & Drop sortieren, mit eigener Reihenfolge nur für diese Ansicht (die Reihenfolge nach Kategorien bleibt unverändert). Ziehst du eine Kategorie zu einem anderen Konto, wird sie diesem Konto zugewiesen; nach „Ohne Konto“ gezogen, verliert sie die Zuweisung.",
    ],
  },
  {
    version: "1.40",
    date: "2026-12-17 07:47",
    changes: [
      "Sync-Wolke: Haken, Zahl und Stopp-Zeichen sitzen jetzt mit ihrer eigenen Mitte genau auf der Mitte der Wolke (etwas tiefer als vorher). Die drei Punkte bleiben unverändert.",
    ],
  },
  {
    version: "1.39",
    date: "2026-12-17 07:47",
    changes: [
      "iPhone: „Einstellungen“ im Zahnrad-Menü der Seitenleiste lässt sich wieder antippen (der Tipp schloss bisher nur die Seitenleiste). Wechselst du über die Seitenleiste auf eine andere Seite (Konto, Budget, Einstellungen), schließt sie sich von selbst.",
    ],
  },
  {
    version: "1.38",
    date: "2026-12-16 23:29",
    changes: [
      "Sync-Wolke: Haken, Zahl und Stopp-Zeichen sitzen jetzt in der Mitte der Wolke, zwischen der Höhe von 1.36 (zu tief) und 1.37 (zu hoch). Die drei Punkte bleiben unverändert tiefer.",
    ],
  },
  {
    version: "1.37",
    date: "2026-12-16 23:24",
    changes: [
      "Sync-Wolke: Haken, Zahl und Stopp-Zeichen jetzt deutlich höher, mittig in der Wolke. Die Wolke sitzt tiefer und näher an den zwei Zeilen darunter.",
    ],
  },
  {
    version: "1.36",
    date: "2026-12-16 23:21",
    changes: [
      "Sync-Wolke: Haken, Zahl der wartenden Änderungen und Stopp-Zeichen sitzen höher und optisch mittig in der Wolke. Die drei Punkte beim Abgleich bleiben, wo sie waren.",
    ],
  },
  {
    version: "1.35",
    date: "2026-12-16 23:16",
    changes: [
      "Sync-Anzeige ist jetzt eine Wolke statt eines Kreises. Beim Abgleich erscheinen darin von links drei Punkte (bei 25, 50 und 75 %), am Ende der Haken. Offline ist die Wolke gestrichelt mit der Zahl wartender Änderungen, bei einem Fehler steht ein Stopp-Zeichen darin.",
    ],
  },
  {
    version: "1.34",
    date: "2026-12-16 23:15",
    changes: [
      "Mehr Platz unter langen Listen: Budget, Kontobuchungen, Heatmap-Bericht, Einstellungen und die Kontenliste im Menü lassen sich jetzt rund 100 px über das Ende hinaus scrollen (auf dem iPhone plus Abstand zum Bildschirmrand). So liegt die letzte Zeile nicht mehr an der runden Displayecke.",
    ],
  },
  {
    version: "1.33",
    date: "2026-12-16 23:15",
    changes: [
      "Änderungsprotokoll passt immer ins Fenster: nur die Liste scrollt, keine Scrollleiste mehr rechts, Schließen bleibt sichtbar. Datum und Uhrzeit mit Strich getrennt (16.12.26 - 22:55).",
    ],
  },
  {
    version: "1.32",
    date: "2026-12-16 22:55",
    changes: [
      "Sync-Kreis heller und dezenter. Beim Abgleich wird der Kreis im Uhrzeigersinn gezeichnet, ist er voll, erscheint der Haken. Darunter zwei Zeilen: „Zuletzt abgeglichen“ und darunter Datum und Uhrzeit. Der Kreis bleibt dabei immer an derselben Stelle, auch wenn sich der Text darunter ändert.",
    ],
  },
  {
    version: "1.31",
    date: "2026-12-16 22:56",
    changes: [
      "Versionshistorie zeigt bei jedem Eintrag auch die Uhrzeit (z. B. 16.12.26 22:44).",
    ],
  },
  {
    version: "1.30",
    date: "2026-12-16 22:49",
    changes: [
      "iPhone-App vom Home-Bildschirm, zweiter Anlauf gegen den weißen Schleier: iOS 26 lässt ihn weg, wenn ganz oben ein fester Balken in einer Farbe liegt. Ein unsichtbarer grüner Balken sorgt jetzt dafür, die Statusleiste wird grün. Die Einstellung aus 1.29 (durchscheinende Statusleiste) ist wieder raus, sie hielt den Schleier fest. Dafür die App noch einmal löschen und neu hinzufügen.",
    ],
  },
  {
    version: "1.29",
    date: "2026-12-16 22:43",
    changes: [
      "iPhone-App vom Home-Bildschirm: Unter der Statusleiste (Uhrzeit, Akku) ist es jetzt grün wie der Header, mit weißer Schrift, statt des weißen Schleiers, der sich über den Header legte. Dafür die App einmal vom Home-Bildschirm löschen und neu hinzufügen.",
    ],
  },
  {
    version: "1.28",
    date: "2026-12-16 22:41",
    changes: [
      "iPhone: Der Menü-Button (Kontenliste) sitzt jetzt links, wo das Menü hereinfährt, das „F“ rechts.",
      "Ein Tippen außerhalb des offenen Menüs schließt es wieder (bisher nur ein zweites Tippen auf den Button).",
    ],
  },
  {
    version: "1.27",
    date: "2026-12-16 22:40",
    changes: [
      "iPhone: Betragsfelder (Ausgabe/Einnahme inkl. Aufteilungen, Budget-Zellen, Abgleich-Saldo, Anfangssaldo, Filter-Beträge) öffnen die Zahlentastatur mit Komma.",
      "Dazu erscheint über der Tastatur eine schmale Leiste mit + − × ÷ ( ) zum Rechnen und ↵ (wie Enter: nächste Budget-Zelle bzw. Buchung speichern). Nur auf Touch-Geräten, am Mac bleibt alles wie bisher.",
      "Rechnen in Ausgabe/Einnahme: Eine halb getippte Rechnung wie „3*“ leert das Feld nicht mehr.",
    ],
  },
  {
    version: "1.26",
    date: "2026-12-16 22:26",
    changes: [
      "Einstellungen mit Tabs und voller Breite: „Ansicht“ (Cloud-Hinweise, Footer), „Ordnung“ (Markierungen, Kontogruppen, ausgeblendete Kategorien nebeneinander), „Sync“ (Verbindung links, Verschlüsselung rechts) und „Versionshistorie“ (dieses Änderungsprotokoll). Der zuletzt offene Tab bleibt gemerkt.",
    ],
  },
  {
    version: "1.25",
    date: "2026-12-16 22:00",
    changes: [
      "Eigener Sync über das Webhosting: Alle Budgets werden pro Datensatz mit sync.php (MySQL) abgeglichen, Löschungen inklusive. Beim Öffnen, kurz nach jeder Änderung, jede Minute und wieder online. Offline-Änderungen warten und gehen später raus.",
      "Einstellungen → Sync (und „Sync“ auf der Budget-Übersicht für ein neues Gerät): Server-Adresse, Sync-Passwort, „Jetzt abgleichen“, Zeitpunkt des letzten Abgleichs.",
      "Optional „Synchronisation verschlüsseln“ mit eigenem Passwort (AES-GCM im Browser). Ein Gerät ohne richtiges Passwort lädt nichts hoch.",
      "Grauer Status-Kreis über dem Kategorien/Konten-Umschalter: Haken = abgeglichen, füllender Kreis = läuft, Wolke mit Zahl = offline, Stopp-Zeichen = Fehler. Klick gleicht sofort ab, darunter „Zuletzt abgeglichen …“.",
    ],
  },
  {
    version: "1.24",
    date: "2026-12-16 21:59",
    changes: [
      "Popups bleiben im Fenster: Alle Bearbeitungs-Popups (Konto, Kategorie, Notiz, Markierung, Ausgaben, Budget-Schnellwahl usw.) werden verschoben, wenn sie unten oder oben aus dem Fenster ragen würden. Ist ein Popup höher als das Fenster, lässt sich sein Inhalt scrollen, „Speichern“ bleibt erreichbar. Das Filter-Fenster der Kontoansicht scrollt ebenso.",
    ],
  },
  {
    version: "1.23",
    date: "2026-12-16 21:55",
    changes: [
      "Versionsnummern im Format 1.x (bisher v1 bis v22, jetzt 1.1 bis 1.22).",
    ],
  },
  {
    version: "1.22",
    date: "2026-12-16 20:03",
    changes: [
      "Ausgaben-Popup im Budget: Spalte „Betrag“ ist jetzt übersetzt (stand vorher als „Amount“ da).",
    ],
  },
  {
    version: "1.21",
    date: "2026-12-16 20:04",
    changes: [
      "Kontoansicht: Button „Filtern“ in der Mitte der Aktionsleiste. Er öffnet ein Fenster mit Suche (Empfänger, Notiz, Kategorie, Betrag), Zeitraum mit Schnellwahl, Kategorien, Betrag von/bis (auch nur Aus- oder Einzahlungen), Markierung und Status. Die Liste filtert sofort; unten stehen Anzahl, Summe und „Zurücksetzen“. Aktive Filter zeigt der Button als Zahl an.",
    ],
  },
  {
    version: "1.20",
    date: "2026-12-16 19:57",
    changes: [
      "Kontogruppen auch in den Konto-Auswahllisten: „Zu/Von Account übertragen“ im Zahlungsempfänger-Feld und Konto-Feld einer Buchung (Ansicht „Alle Konten“) zeigen die Konten nach Gruppen. Beim Anlegen eines Kontos lässt sich direkt die Gruppe wählen.",
    ],
  },
  {
    version: "1.19",
    date: "2026-12-16 19:54",
    changes: [
      "Budget: Umschalter Kategorien/Konten sitzt vertikal mittig im gelben Kopfstreifen, etwas größer und weiter links.",
    ],
  },
  {
    version: "1.18",
    date: "2026-12-16 19:56",
    changes: [
      "Budget: Kategorien lassen sich ausblenden statt löschen (Klick auf den Kategorienamen › „Kategorie ausblenden“). Die Berechnung bleibt unverändert. Im Budget erscheint die Kategorie ausgegraut nur noch in Monaten mit Budget, Ausgaben oder Restbetrag, bei neuen Buchungen wird sie nicht mehr angeboten. Hat sie noch einen Restbetrag, fragt die App, ob er diesen Monat zurück ins „Verfügbar“ soll. Wieder einblenden über das Popup oder die Einstellungen. Gespeichert im Budget, wandert mit Export/Import.",
    ],
  },
  {
    version: "1.17",
    date: "2026-12-16 19:28",
    changes: [
      "Einstellungen: Nach „Speichern“ erscheint jetzt wieder der Hinweis „Gespeichert“ (wurde bisher nie angezeigt, gespeichert wurde trotzdem).",
    ],
  },
  {
    version: "1.16",
    date: "2026-12-16 18:55",
    changes: [
      "Budget: Jede Kategorie kann einem Konto zugewiesen werden (Klick auf den Kategorienamen › „Konto“). Der Umschalter (Symbole Etikett / Karte) über der Kategorieliste gruppiert die Budgetzeilen wahlweise nach Konten, mit Monatssummen je Konto. Kategorien ohne Konto stehen unter „Ohne Konto“. Gespeichert im Budget, wandert mit Export/Import.",
    ],
  },
  {
    version: "1.15",
    date: "2026-12-16 18:51",
    changes: [
      "Eigene Kontogruppen (z. B. Konten, Sparkonten, Bar): anlegen, benennen und sortieren unter Einstellungen › Kontogruppen, Konto per Rechtsklick › „Gruppe“ zuweisen. Die Gruppen erscheinen in der Seitenleiste statt „Im Budget“ / „Nicht im Budget“, jeweils mit Summe. Gespeichert im Budget, wandert mit Export/Import.",
    ],
  },
  {
    version: "1.14",
    date: "2026-12-16 18:36",
    changes: [
      "Einstellungen › Anzeige: „Financier-Cloud-Hinweise ausblenden“ und „Footer ausblenden“ als Checkboxen (standardmäßig an, pro Gerät gespeichert).",
    ],
  },
  {
    version: "1.13",
    date: "2026-12-16 18:35",
    changes: [
      "Zahnrad in der Seitenleiste sitzt rechtsbündig, „+ Ein Konto hinzufügen“ bleibt links.",
    ],
  },
  {
    version: "1.12",
    date: "2026-12-16 18:34",
    changes: [
      "Versionsanzeige nur noch auf der Startseite, im geöffneten Budget bleibt der Platz für den Budgetnamen.",
    ],
  },
  {
    version: "1.11",
    date: "2026-12-16 18:24",
    changes: [
      "Änderungsprotokoll deutlich breiter, Hinweis zum Neustart der App entfernt, Datumsangaben mit Jahr (16.12.26).",
    ],
  },
  {
    version: "1.10",
    date: "2026-12-16 18:20",
    changes: [
      "Einstellungsseite gleitet wie die anderen Seiten: kommt immer von unten herein und verlässt den Bildschirm nach unten.",
    ],
  },
  {
    version: "1.9",
    date: "2026-12-16 18:17",
    changes: [
      "Hover im Ausgaben-Popup des Budgets in demselben Blau wie markierte Buchungen im Konto.",
    ],
  },
  {
    version: "1.8",
    date: "2026-12-16 18:17",
    changes: [
      "Versionsanzeige oben rechts mit diesem Änderungsprotokoll, inklusive Build-Zeit und Commit.",
    ],
  },
  {
    version: "1.7",
    date: "2026-12-16 18:09",
    changes: [
      "Buchungen im Ausgaben-Popup des Budgets sind anklickbar und springen zur Buchung im Konto.",
    ],
  },
  {
    version: "1.6",
    date: "2026-12-16 18:03",
    changes: [
      "Rechnen in Ausgabe/Einnahme einer Buchung, z. B. 12,50+3,20 oder 100/3.",
    ],
  },
  {
    version: "1.5",
    date: "2026-12-16 17:57",
    changes: [
      "Schalter „Alle als abgeglichen markieren“ in der Kontoansicht (wirkt auf die gefilterten Buchungen).",
    ],
  },
  {
    version: "1.4",
    date: "2026-12-16 17:31",
    changes: ["Automatisches Deployment auf den Webspace per GitHub Action."],
  },
  {
    version: "1.3",
    date: "2026-12-16 17:27",
    changes: [
      "Anmelden, Upgraden und Offline-Hinweis in der Seitenleiste ausgeblendet.",
      "Upgraden/Anmelden, Abrechnung und Fußzeile in der Budget-Übersicht ausgeblendet.",
    ],
  },
  {
    version: "1.2",
    date: "2026-12-16 17:22",
    changes: [
      "Einstellungsseite im Zahnrad-Menü.",
      "Eigene Namen für die Markierungsfarben, gespeichert im Budget.",
    ],
  },
  {
    version: "1.1",
    date: "2026-12-16 16:49",
    changes: ["Statisches Hosting auf Apache ohne Node-Server."],
  },
];
