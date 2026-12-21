# Praxisflow

Wie ein Praxisauftrag auf der Plattform abläuft, was dabei gespeichert wird und wann er für die Kompetenzen zählt. SRs: SR-64, SR-65, SR-88 bis SR-92, SR-03, SR-94 (Auszug `requirements.md`). Die Entscheidungen dazu stehen in `decisions.md` (Einträge vom 2026-11-06 und 2026-11-09). Belegt sind alle Aussagen in den Migrationen 0058 bis 0073; maßgeblich ist jeweils die letzte Fassung einer Funktion.

## Begriffe

Eine **Praxisaufgabe** (`field_job_type`) ist die Vorlage, z. B. „Ortsveränderliche Geräte prüfen“. Ein **Praxisauftrag** (`field_job`) ist diese Aufgabe für eine lernende Person an einem Tag; der Tag heißt in Texten für Lernende **Praxistag**. Die Seite eines Auftrags ist `/praxistag/<id>`, die Übersicht eines Tages mit mehreren Aufträgen `/praxistag/tag/<datum>`.

## Ablauf

Alle Praxisaufgaben laufen im geführten Ablauf (`0068`; Spalte `field_job_type.ablauf` = `gefuehrt`). Die Phase steht in `field_job.phase`, Einzelheiten im JSON-Feld `field_job.praxisflow`.

| Phase | Was die lernende Person tut | Freigabe |
|---|---|---|
| Informieren | Arbeitsauftrag hochladen (Pflicht) | – |
| Planen | Plan hochladen, Material und Werkzeuge, Arbeitsschritte in Reihenfolge bringen | – |
| Entscheiden | Plan mit der Trainer:in durchgehen | **Codewort „Plan“** (`0062`) |
| Ausführen | Arbeitsschritte; Messen ohne Spannung, dann Zuschalten, Messen unter Spannung, Prüfprotokoll hochladen | **Codewort „Zuschalten“** (`0060`, `0065`) |
| Kontrollieren | je Prüfpunkt eine Deutung (Pflicht) | – |
| Bewerten | Rückblick: je Phase bestätigen, dass sie erledigt ist (Pflicht, setzt `rueckblick_am`, `0073`) | – |
| Reflexion (technisch weiter Phase `bewerten`) | Selbst- und Peer-Einschätzung (freiwillig), Trainer-Einschätzung (Pflicht), „Was machst du beim nächsten Mal anders?“ (Pflicht, 3 bis 2000 Zeichen) | **Codewort „Bewertung“** für die Trainer-Einschätzung (`0061`, `0063`, `0066`) |

## Codewort

Ein Codewort je Kohorte, gespeichert nur als Hash (`praxis_codewort`, `0060`). Die Trainer:in gibt es bei jeder der drei Freigaben neu ein. Fehlversuche werden protokolliert (`praxis_codewort_versuch`); nach 5 Fehlversuchen ist die Freigabe gesperrt, AfCJ admin hebt die Sperre auf. Die Trainer-Einschätzung wird nur zusammen mit dem Codewort im selben Aufruf gespeichert.

## Einschätzungen

Selbst-, Peer- und Trainer-Einschätzung nutzen denselben Bewertungsbogen (`fn_praxis_bewertungsbogen`). Von der Peer-Person wird nur die Rolle gespeichert, nicht ihr Name.

## Abschluss und Anrechnung

`fn_praxis_abschliessen` (`0073`) geht nur aus Bewerten, nach Rückblick, Trainer-Einschätzung und Reflexion.

- **K.-o.-Fall:** Steht ein K.-o.-Kriterium der Trainer-Einschätzung auf 0, springt derselbe Auftrag zurück nach Informieren. Plan, Dateien und Verlauf bleiben; der Durchlauf wird unter `praxisflow.durchlaeufe` festgehalten. Es entsteht keine Anrechnung.
- **Sonst:** Es entsteht eine Abschluss-Selbstauskunft (`field_capture`, Phase `abschluss`); ein Trigger (`0018`) ordnet sie den Teilschritten der Praxisaufgabe zu.
  - Hat der Auftrag eine Trainer:in (`field_job.instructor_id`), entsteht automatisch eine Bestätigung (`verification`, `verified`) im Namen dieser Trainer:in (SR-03). Ergebnis „angerechnet“: Die Teilschritte zählen für die Kompetenzen.
  - Ohne Trainer:in entsteht keine Bestätigung (Ergebnis „ohne_trainer“), und nichts wird angerechnet.

Bestätigungen sind unveränderlich; eine Korrektur ist ein neuer Storno-Eintrag (`0032`).

## Dateien, Prüfprotokolle, Ereignisse

- **Dateien** (Arbeitsauftrag, Plan, Prüfprotokoll) lädt nur die lernende Person zum eigenen Auftrag hoch und sieht nur sie; bis zum Abschluss kann sie sie löschen (`field_job_datei`, `0059`).
- **Kontrollschritte** (SR-123, `0111`): Jede Praxisaufgabe hat Kontrollschritte aus einer Vorlage oder von Hand, mit Herkunft und Status; Lernende sehen nur geprüfte. Welche Liste gilt: festgehaltene Fassung des Auftrags, sonst „Ohne Prüfung“ (leer), sonst die geprüften Schritte der Aufgabe, sonst (Aufgabe noch ohne Kontrollschritte) die importierte Variante des Auftrags (`0067`, `import-pruefprotokolle.md`), sonst die Standardliste. Beim Eintritt in die Messphase (Version 2: Kontrollieren, bisheriger Ablauf: Ausführen) hält der Auftrag seine Fassung fest; spätere Änderungen wirken nur für Aufträge davor. Fällt ein Auftrag davor zurück (K.-o.), wird die Fassung beim nächsten Eintritt neu festgehalten. Ohne Schritt unter Spannung gibt es keine Freigabe zum Zuschalten; bei „Ohne Prüfung“ entfallen Messen, Freigabe, Prüfprotokoll und Deutungen.
  Pflege im Trainer-Bereich: Inhalte › Praxisaufträge › Aufgabe (`/trainer/inhalte/praxisauftraege/<Aufgabe>`): Vorlage wählen, Schritte anlegen, bearbeiten, prüfen, ausblenden und mit Pfeilen umsortieren; die Seite ruft nur die `fn_kontrollschritt_*` auf, Berechtigung und Status entscheidet die Datenbank. Dateien (SR-124, `0112`): Auf derselben Seite laden Trainer:innen das Auftragsblatt (eines, Hochladen ersetzt), Hilfsmittel und je Kontrollschritt Dateien hoch (Ordner `aufgabe/<Aufgabe>/` im Bucket `lesson-resources`, Formate und 50 MB wie dort). Lernende sehen Auftragsblatt und Hilfsmittel in Informieren und die Dateien eines Schritts auf seiner Karte in Kontrollieren, nur bei geprüften Schritten (`fn_praxis_kontrollschritt_dateien`). Mit Auftragsblatt entfällt der eigene Upload „Auftrag“ (SR-88).
- **Hilfen** je Praxisaufgabe sind Unterlagen zum Nachlesen (`0069`, `praxis-hilfen-einspielen.md`).
- **Ereignisse:** Der Ablauf speichert Interaktionen ohne Inhalte (`praxis_ereignis`, `0064`); ausgewertet wird nur zusammengefasst (`scripts/sql/praxis_auswertung.sql`).

## Labortag

Ein Labortag (SR-94, `0070`) ist ein Praxisauftrag einer Praxisaufgabe mit `ablauf = 'labor'`: mit Ort, Uhrzeit und Trainer:in, aber ohne Praxisflow, ohne Codewort und ohne Anrechnung. Die Seite zeigt nur die Unterlagen; die Funktionen des Praxisflows lehnen Labortage ab.

## Sichtbarkeit

Die Links aus Stundenplan, Home, Programm und Kompetenzen hängen am Schalter `PRAXISAUFGABE_LINK` (Stand je Umgebung: `umgebungen.md`). Die Seiten selbst sind immer über ihre Adresse erreichbar. Eine KI- oder Formulierungshilfe gibt es im Praxisflow nicht.

## Testdaten

Auf Staging legt `scripts/sql/praxisflow_testauftrag.sql` einen Testauftrag an.
