# Import Stundenplan, Kompetenzen und Aufträge aus der Excel

Skript: `scripts/import-plan.mjs` (Teile in `scripts/import-plan/`). Erstes Paket: Modul I (Rest, Wochen 4–5) und Modul II. Entscheidungen vom 13.10.2026; SR-05, SR-71, SR-78.

## Kurz

1. Die Excel von Content & Learning und die Trainer-Dateien lokal unter `~/Projects/import-daten/` ablegen, **nicht ins Repo**: Sie enthalten Trainer-Namen und E-Mail-Adressen.
2. Analyse ohne Datenbank: `--nur-analyse`.
3. Probelauf gegen Staging. Das ist der Standard, am Ende wird alles zurückgerollt.
4. Echter Lauf mit `--ausfuehren`, nur mit Freigabe.

```sh
DIR="$HOME/Projects/import-daten"
DATEI="$DIR/Modul_II___Kompetenzen_Import.xlsx"

# Analyse (keine Datenbank)
node scripts/import-plan.mjs --datei "$DATEI" --nur-analyse

# Probelauf Staging (ROLLBACK), beide Kohorten, DEMO Rim um zwei Wochen verschoben (seit 15.10. +14, belegt auf Staging)
node scripts/import-plan.mjs --datei "$DATEI" --ziel staging \
  --trainer-datei "$DIR/trainer-staging.csv" \
  --kohorte "<Kohorte>" --kohorte "DEMO Rim@+14"

# Echter Lauf Staging: gleicher Aufruf mit --ausfuehren

# Production: nur mit --production-freigabe, mit Praxis Modul II (Entscheidung Geschäftsführung 18.10.);
# der echte Lauf fragt zusätzlich die Projekt-Ref ab
node scripts/import-plan.mjs --datei "$DATEI" --ziel production --production-freigabe \
  --trainer-datei "$DIR/trainer-production.csv" --kohorte "<Kohorte>" [--ausfuehren]
```

## Voraussetzungen

- `npm ci` im Repo (das Skript nutzt `fflate` aus den App-Abhängigkeiten).
- `psql` 17 oder neuer, z. B. aus Homebrew oder Postgres.app (https://postgresapp.com). Gesucht wird in `PSQL`, dann `/opt/homebrew/opt/postgresql@17/bin/psql`, dann `/Applications/Postgres.app/Contents/Versions/latest/bin/psql`, dann `psql`.
- Passwort der Datenbank: entweder `PGPASSWORD` in der eigenen Shell oder ein macOS-Schlüsselbund-Eintrag (`cja-db-irl` für Staging, `cja-db-fra` für Production). Das Skript gibt das Passwort nie aus. Verbunden wird über den Session-Pooler als `postgres`, ohne Service-Role-Key.
- Die Datenbank muss mindestens auf Migration 0030 stehen, sonst bricht das Skript ab. **Production steht am 13.10. auf 0024**: Zuerst müssen 0025–0030 im Release angewendet werden.

## Vor dem Production-Lauf

- Migrationen 0025–0030 (und 0031 für die Kann-Sätze) sind auf Production angewendet.
- **Die Teilschritte ohne jede Zuordnung sind in der Excel korrigiert** (Liste mit `--nur-analyse`). Solange es welche gibt, bricht das Skript gegen Production ab. Abschalten nur bewusst mit `--ohne-zuordnung-erlauben`.
- Die Tagesplanung des Praxisblocks Modul II steht in der Excel (seit 16.10.). Production läuft deshalb **mit** Praxis Modul II. Stehen an einem Praxistermin mehrere Aufträge, liegen alle an diesem Tag (siehe „Mehrere Aufträge, Labortag, zweite Trainer:in“).
- Die Kohorte und ihr Betrieb gibt es schon (nur lesend geprüft am 18.10.): die Pilot-Kohorte mit 20 Stundenplan-Einträgen, alle am Betrieb des Partners. Der Import legt keine Kohorte an. Er nimmt den Betrieb aus den vorhandenen Stundenplan-Einträgen, sonst aus den Einschreibungen; ist er nicht eindeutig, bricht er ab. Lernende müssen für den ersten Import also noch nicht angelegt sein.
- Trainer-Konten sind im Dashboard angelegt, `trainer-production.csv` ist gepflegt.

## Trainer-Konten

Das Skript legt **keine Auth-Konten** an und schreibt nie in `auth.users`.

1. Konto im Supabase-Dashboard anlegen (Authentication → Users → Add user, echte E-Mail, ohne Einladung).
2. Zuordnungsdatei als reine CSV (nicht RTF, in TextEdit „Format → In reinen Text umwandeln“) mit Kopf `Kennung,E-Mail`, optional `,Anzeigename`, z. B. `TR-02,name@example.org,Beispielname`. Jede Kennung nur einmal, sonst bricht das Skript ab. Die Kennung zählt so, wie sie im Tab Trainer steht (seit 14.10.: TR-03 = Trainer:in B). Für Staging `trainer-staging.csv` **nur mit Test-Adressen**, weil Staging echte Mails über Brevo verschickt. Für Production `trainer-production.csv`.
3. Das Skript bricht ab, wenn bei `--ziel staging` eine Datei ohne „staging“ im Namen übergeben wird, oder bei `--ziel production` eine mit „staging“.
4. **Nur die Konten verknüpfen** (ohne Import, z. B. direkt nach dem Anlegen im Dashboard): `--nur-trainer` verknüpft alle Trainer:innen aus dem Tab Trainer (auch die zweite bei „Trainer:in A, Trainer:in C“), sonst nichts. Probelauf als Standard, speichern mit `--ausfuehren`:
   `node scripts/import-plan.mjs --datei "$DATEI" --ziel staging --trainer-datei "$DIR/trainer-staging.csv" --nur-trainer`
5. Gefundenes Konto: Das Skript legt die `person` (Name = Anzeigename aus der Trainer-Datei, sonst aus der Excel; Benutzername `trainer-tr-xx`) mit Rolle `trainer` (AfCJ) an. Ein Team-Name wie „Trainer:in A & Trainer:in C“ wird nicht als Person angelegt: Es gilt eine Trainer:in je Termin, für TR-02 Trainer:in A (Entscheidung 14.10.); die betroffenen Termine stehen in der Ausgabe unter `trainer-team`. Ist der Benutzername schon vergeben, meldet das Skript es und verknüpft nicht. Name, Rufname und Foto lassen sich danach händisch ändern, das Skript überschreibt sie nicht. Fehlt ein Konto oder eine Zeile in der Datei, werden die Termine ohne Trainer:in angelegt und gemeldet. Ein späterer Lauf trägt die Trainer:in nach, solange am Termin keine steht. Gehört das Konto einer lernenden Person, verknüpft das Skript es nicht.
6. **Freigaben im Skript.** Ohne `--ausfuehren` läuft immer ein Probelauf, der am Ende zurückgerollt wird. Mit `--ausfuehren` speichert das Skript auf Staging ohne weitere Abfrage. Gegen Production verlangt es `--production-freigabe` schon für den Probelauf; mit `--ausfuehren` fragt es zusätzlich nach der Projekt-Referenz und bricht ab, wenn die Eingabe nicht stimmt (`scripts/import-plan.mjs`, Abschnitt „Ziel und Freigaben“). Eine Abfrage „Tippe ja“ gibt es in diesem Skript nicht, sie gehört zu `lernende-anlegen.mjs`.
7. **Login prüfen.** Nach dem echten Lauf meldet sich die Trainer:in per Magic Link an. Der Link führt über `/home` (`src/app/auth/callback/route.ts`), und eine Person mit Rolle `trainer` ohne aktive Einschreibung landet dort auf `/trainer` (`src/lib/queries/session.ts`). Die Tagesansicht zeigt die Live-Termine und Praxistage der eigenen Kohorten für den gewählten Tag (`src/app/(trainer)/trainer/page.tsx`). Fehlen die Termine, liegt es vermutlich an der Zuordnung in der Trainer-Datei oder daran, dass der Plan-Import noch nicht gelaufen ist.

## Parameter

| Parameter | Bedeutung |
|---|---|
| `--datei <pfad>` | Excel-Datei (Pflicht) |
| `--ziel staging\|production` | Datenbank (Pflicht, außer bei `--nur-analyse`) |
| `--kohorte "Name"` | Kohorte, die die Termine bekommt; mehrfach möglich. `"Name@+7"` verschiebt alle Termine um 7 Tage. Ohne `--kohorte` werden nur Inhalte und Kompetenzen importiert. |
| `--trainer-datei <pfad.csv>` | Zuordnung Kennung → E-Mail der Trainer-Konten (siehe oben) |
| `--module I,II` | Module im Umfang (Standard `I,II`) |
| `--zuweisung IV` | Module, in denen die Trainer:innen die Praxisaufträge zuweisen (SR-120, SR-121; braucht Migration 0107). An Praxisterminen dieser Module entsteht nur der Praxistag mit Trainer:innen, Auftragsnummern werden mit Meldung `zuweisung` ignoriert; Labortage behalten ihre festen Aufträge. Der Lauf schaltet das Modul auf Zuweisung (`modul.praxis_zuweisung`), nie zurück. |
| `--ohne-praxis II` | Praxistermine dieser Module weglassen (Aufträge und Zuordnungen werden trotzdem angelegt) |
| `--ohne-zuordnung-erlauben` | Production trotz Teilschritten ohne Zuordnung |
| `--ausfuehren` | speichert (COMMIT); ohne läuft nur der Probelauf (ROLLBACK) |
| `--production-freigabe` | Pflicht für jedes `--ziel production`, auch für den Probelauf |
| `--nur-analyse` | nur die Excel prüfen und die Listen ausgeben |
| `--nur-trainer` | nur Trainer-Konten verknüpfen (braucht `--trainer-datei`), kein Import |
| `--fachsprache` | zusätzlich Fachsprache-Einheiten importieren (siehe unten; braucht Migration 0051 im Ziel) |
| `--nur-fachsprache` | nur Fachsprache-Einheiten; liest aus der Plan-Excel nur den Stundenplan (Termin-Kennungen), importiert sonst nichts |
| `--fachsprache-datei <pfad.xlsx>` | zweite Excel mit den Tabs Einheit, Wörter, Fragen, Sätze; stehen die Tabs in der Plan-Excel, gelten sie von dort |
| `--pruefungen` / `--nur-pruefungen` | zusätzlich bzw. nur Prüfungsfragen importieren (siehe unten; braucht Migrationen 0077, 0080, 0081 und 0082 im Ziel) |
| `--pruefung-datei <pfad.xlsx>` | zweite Excel mit den Tabs Fragen und (optional) Durchgang, Übungen und Stationen; stehen die Tabs in der Plan-Excel, gelten sie von dort |
| `--uebungen` / `--nur-uebungen` | zusätzlich bzw. nur Übungen importieren (siehe unten; braucht Migrationen 0082 und 0083 im Ziel) |
| `--bilder-spaeter` | fehlende Bilder im Bucket beim echten Lauf nur melden statt abzubrechen |
| `--migration-vorab <datei.sql>` | nur Probelauf auf Staging: spielt die Migration (z. B. 0051) vorab in die Probe-Transaktion ein und rollt sie mit zurück. Nicht mit `--ausfuehren`, nicht auf Production. |

## Was der Lauf ausgibt

- **Excel:** Anzahlen sowie die Zuordnungen, die die Typ-Regel SR-71 ausschließt (theoretische Teilschritte an Aufträgen, praktische an Theorietagen), außerdem Teilschritte ohne jede Zuordnung und Zeilen, die übersprungen werden (kein Datum, keine Uhrzeit, außerhalb des Umfangs).
- **Datenbank:** je Tabelle, was neu, geändert, gelöscht oder unverändert wäre bzw. ist, dazu Meldungen (Typänderungen, zusätzliche Zuordnungen, die bestehen bleiben).
- **Zweiter Durchgang:** Der Import läuft in derselben Transaktion ein zweites Mal. Ändert er dabei etwas, bricht das Skript ab, und es wird nichts gespeichert.

## Wie die Excel abgebildet wird

| Excel | Datenbank |
|---|---|
| Module | `modul` über die Reihenfolge (I = 1 … Abschluss = 6), der Titel wird aktualisiert |
| Woche im Modul | `module` (Woche) mit `modul_id`, `wochentyp`, `lage`. Name „Woche n – Typ (Lage)“ ohne Datum |
| Theorietag (Kurstitel, Thema) | je Termin ein `course` „Kurstitel (Thema)“ mit Live-Lektion (veröffentlicht) und Selbstlern-Lektion (SCORM folgt, bis dahin unveröffentlicht, `live_lektion_id` gesetzt), wie in den Wochen 1–2. Gleicher Kurs zweimal im Modul ergibt „– Teil 1/2“ |
| Termin Theorie | `live_session` an der Live-Lektion und `schedule_entry` (live und asynchron) je Kohorte |
| Deutsch/Fachdeutsch, Softskills Coaching | Kurs am Programm, Termin als `live_session` am Kurs: erscheint im Stundenplan als Live-Block mit dem Kursnamen, ohne Kompetenzen |
| Termin Praxis | `field_job` und `schedule_entry` (feld) **je aktiver Einschreibung**, `instructor_id` = Trainer:in. Nach dem Anlegen neuer Lernender das Skript erneut laufen lassen, dann bekommen sie ihre Praxistage; alles andere bleibt unverändert |
| Kompetenzen | `competency` (Name = Kurztitel, Kann-Satz in `kann_satz`, sobald Migration 0031 angewendet ist), `competency_programme`, `modul_competency` mit Kürzel = Kennung (M02-K03). Ein bisheriges Kürzel (M2.03) wird umgestellt, ohne Dublette |
| Teilschritte | `competency_step` mit fester `kennung` aus der Spalte Kennung (ab Migration 0082; gefunden zuerst über die Kennung, sonst über den Namen) und `competency_competency_step` (Reihenfolge). Theoretisch: `content_competency_mapping` zu den Live-Lektionen der genannten Theorietage. Praktisch: `field_job_type_competency_mapping` zu den Aufträgen |
| Aufträge | `field_job_type` mit `kategorie` = Auftragsnummer, Woche des ersten Termins |
| Trainer | `person` mit Rolle `trainer` (AfCJ) am vorhandenen Auth-Konto (siehe „Trainer-Konten“). Zuständig ist je Termin die erste, bei „Trainer:in A, Trainer:in C“ Trainer:in A; an Praxis- und Labortagen wird die zweite nur angezeigt (`field_job.zweit_trainer_id`, SR-78) |

Nicht importiert werden: die Spalte „Offen“, SCORM, PDFs, Zoom-Links und Ort bei Live-Terminen (`live_session` hat kein Ortsfeld). Gelöscht wird nichts, außer Lektion-Zuordnungen eines Teilschritts, dessen Typ laut Excel auf „praktisch“ wechselt (und umgekehrt). Sonst würden sie gegen SR-71 verstoßen. Die Excel ist führend (Entscheidung 13.10.): In Modul I betrifft das 8 Lektion-Zuordnungen. Jede Löschung steht in den Meldungen.

### Wiedererkennen beim zweiten Lauf

Es gibt keine eigene Spalte für die Kennungen aus Spalte A (keine Migration). Wiedererkannt wird über diese Schlüssel:

- Kompetenz: `modul_competency.kuerzel`
- Teilschritt: Kompetenz und Name (normalisiert, Klammern ignoriert)
- Auftrag: `field_job_type.kategorie`
- Woche: Nummer im Modul
- Kurs: Woche und Name
- Live-Termin: Kohorte, Lektion bzw. Kurs und Datum
- Praxistag: Lernende:r, Auftrag und Datum
- Trainer:in: Auth-Konto über die E-Mail

Folge: Ändert sich in der Excel der **Titel eines Teilschritts** oder **Kurstitel/Thema eines Theorietags**, entsteht ein neuer Datensatz. Der alte bleibt und wird als „zusätzlich“ gemeldet. Titel deshalb vorher in der Datenbank anpassen oder den alten Datensatz händisch entfernen.

### Modul I: Theorietage M01-T01–T11

Die Theorietage sind die Foliensätze der Wochen 1–2. Sie werden über `lesson.thema` den bestehenden Live-Lektionen zugeordnet (Tabelle `FOLIENSAETZE_MODUL_I` in `scripts/import-plan/plan.mjs`): T01 Grundeinheiten, T02 und T03 Schaltungen/Bauteile, T04 Widerstand, T05 Kondensator, T06 Spule, T07 und T08 Transistor/Dioden, T09 Baugruppen, T10 Löttechnik, T11 Multimeter Teil 1 und 2. Seit 14.10. prüft das Skript die Zuordnung gegen den Tab „Theorietage M1“ (Datum je Foliensatz, T11 mit zwei Daten): Die Lektionen laut Thema müssen an diesen Tagen einen Live-Termin in einer Kohorte ohne Versatz haben, sonst Meldung `theorietag`. Ein Teilschritt mit zwei Lektionen und zwei Teilschritte an einer Lektion sind erlaubt.

### Ort

Praxistage bekommen den Ort aus der Spalte „Ort“ in `field_job.standort` (seit 14.10. für Modul I Woche 4–5 und Modul II: der Praxisort des Partners). Live-Termine haben kein Ortsfeld; der Ort der Coaching-Termine steht deshalb in der Liste „nicht importiert“.

### Ausgabe „nicht importiert“ und „offen“

Die Ausgabe listet, was bewusst nicht in die Datenbank geht, mit Grund (u. a. Modulabschluss aus dem Tab Module, Coaching-Ort, Spalte „Offen“, SCORM/PDF/Zoom). Termine, deren Spalte „Offen“ ein „prüfen“ enthält (z. B. M02-S002 mit drei Theorietagen), werden wie in der Datei importiert und unter `offen` gemeldet.

### Mehrere Aufträge, Labortag, zweite Trainer:in (seit 10.11.2026)

- **Mehrere Aufträge an einem Praxistermin** (SR-13, SR-64): Alle Aufträge der Spalte Auftragsnummer liegen an diesem Tag, im Zeitslot des Termins (von, bis), in der Reihenfolge der Spalte (`schedule_entry.reihenfolge`). Der Stundenplan zeigt dafür einen Block „Praxistag“. Die frühere Verteilung auf Blocktage („VORLÄUFIG“) entfällt. Ein neuer Lauf setzt die Reihenfolge schon angelegter Einträge nach. Praxistage, die ein früherer Lauf an anderen Tagen angelegt hat, entfernt das Skript nicht.
- **Labortag** (SR-94): Spalte Theorie/Praxis = „Labor“. Sonst wie ein Praxistermin, mit Auftragsnummer aus dem Tab Aufträge. Diese Aufträge werden Labortage (`field_job_type.ablauf = labor`, kein Praxisflow). Ein Auftrag steht entweder an Praxis- oder an Labor-Terminen, sonst bricht das Skript ab. Die Unterlagen kommen über `scripts/praxis-hilfen.mjs` (`praxis-hilfen-einspielen.md`).
- **Zweite Trainer:in** (SR-78): Bei „Trainer:in A, Trainer:in C“ an einem Praxis- oder Labortermin sind A und C gleichrangig (seit 0104); A steht in `instructor_id`, C in `zweit_trainer_id`.

### Praxistag (SR-120, seit 18.12.2026, Migration 0107)

- Jeder Praxis- und Labortermin legt je Kohorte und Datum einen Praxistag an (`praxistag`) oder gleicht Uhrzeit, Ort, Modul und Labor-Kennzeichen eines bestehenden ab. Feste Aufträge werden mit ihm verknüpft (`field_job.praxistag_id`).
- Die Trainer:innen des Termins kommen in `praxistag_trainer`. Der Import fügt nur hinzu und entfernt nie; entfernen kann nur AfCJ admin. Die Trainer:innen des Praxistags stehen per Trigger an allen Aufträgen dieses Tags (`field_job_trainer`), nie umgekehrt.
- Module mit `--zuweisung`: kein fester Auftrag an Praxistagen; zugewiesene Aufträge (SR-121) fasst der Import nie an. Steht ein Modul in der Datenbank auf Zuweisung, der Lauf aber ohne `--zuweisung`, meldet er das (`zuweisung`).
- Ohne Migration 0107 bricht ein Lauf mit Praxisterminen ab.

### Prüfung, Feiertag, Puffertag, Veranstaltung (SR-116, seit 08.12.2026, Migration 0087)

- Spalte Theorie/Praxis = „Prüfung“, „Feiertag“, „Puffertag“ oder „Veranstaltung“. Der Lauf legt je Kohorte einen Sondertermin an (`sondertermin`, Schlüssel Kohorte + Kennung). Titel ist der Kurstitel (Pflicht, sonst gemeldet und übersprungen), dazu Thema, Ort (Spalte Ort, sonst online/Präsenz) und Uhrzeit.
- **Uhrzeit optional:** Mit „von“ und „bis“ zeigt der Stundenplan die Uhrzeit, ohne gilt der Termin ganztägig. Steht nur eins von beiden da, wird gemeldet und ganztägig importiert.
- **Feiertage sind regional** und kommen nur aus der Excel, es gibt keinen eingebauten Kalender. Beispiel: „Heilige Drei Könige (regionaler Feiertag)“ am 06.01. Feiertage werden bei Kohorten mit Versatz nicht verschoben, alle anderen Sondertermine schon.
- Sondertermine zählen nicht für Fortschritt oder Anwesenheit und bestimmen weder Wochentyp noch Lage der Woche. Ist 0087 im Ziel nicht angewendet, überspringt der Lauf sie mit einer Meldung.
- Voraussetzung: Migrationen `0070` und `0071` im Ziel, sonst bricht der Lauf ab.

## Fachsprache-Einheiten

Importiert Einheiten (Wörter, Quiz, Sätze) in `fachsprache_einheit` (Migration 0051, Stufe 2, SR-84). Die Vorlage heißt `fachsprache-import-vorlage.xlsx` und liegt wie die anderen Dateien unter `~/Projects/import-daten/`, nicht im Repo.

```sh
DIR="$HOME/Projects/import-daten"
# Probelauf (Standard, ROLLBACK) -- solange 0051 nicht auf Staging liegt, mit --migration-vorab
node scripts/import-plan.mjs --datei "$DIR/Modul_II___Kompetenzen_Import.xlsx" \
  --fachsprache-datei "$DIR/fachsprache-import-vorlage.xlsx" --ziel staging --nur-fachsprache \
  --migration-vorab supabase/migrations/0051_fachsprache_einheit.sql
# Echter Lauf (erst nach Freigabe und nach db push 0051): ohne --migration-vorab, mit --ausfuehren
```

### Hinweise für Designer

1. **Eine Einheit je Kurs.** Jede Kennung steht für den Kurs ihres Termins; die Einheit hängt an dessen erster Live-Lektion. Zwei Kennungen desselben Kurses sind nur erlaubt, wenn sie genau denselben Inhalt haben (sonst Fehler mit beiden Kennungen).
2. **Kennung = Kennung des Termins im Tab Stundenplan** der Plan-Excel (z. B. `M02-S002`), nicht die Kennung eines Theorietags oder Foliensatzes. Sie muss in allen vier Tabs gleich geschrieben sein. Nur Theorie-Termine mit Kurs sind möglich (nicht Begleitkurse, nicht Praxis).
3. **Bilder zuerst hochladen, dann importieren.** Bilder liegen im privaten Bucket `fachsprache-bilder` unter `<lesson_id>/<dateiname>`. Der Probelauf nennt den Ordner je Einheit (Meldung `bilder`). Erlaubt: PNG, JPG, WebP, höchstens 2 MB, kein SVG; in der Excel nur der Dateiname, mit Bildbeschreibung (Pflicht). **Ein neues Bild bekommt einen neuen Dateinamen.**
4. **Der Status steht nicht in der Excel.** Der Import legt Einheiten immer als Entwurf an. Veröffentlicht wird später durch einen Admin (`status = 'veroeffentlicht'`); Prüfungen gibt es in der Datenbank nicht, Prüfen ist ein Teamprozess (Migration 0053).
5. **Mindestens 1 Wort und 1 Frage** je Einheit; Richtmaß 6 Wörter, 3 Fragen, 3 Sätze. Fragen haben 2 bis 4 verschiedene Antworten (A, B, dann C, dann D) und genau eine richtige (Buchstabe in „Richtig“).

### Tabs und Spalten

Pflicht ist **P**; unbekannte Spalten (z. B. Quellen, Hinweise) und unbekannte Tabs (z. B. Anleitung) werden ignoriert, leere Zeilen übersprungen (die Vorlage ist für 300 Zeilen formatiert). Fehler nennen Tab und Excel-Zeile.

| Tab | Spalten |
|---|---|
| Einheit | `Kennung` P (eindeutig), `Titel` P, `Dauer` (ganze Minuten 1–60) |
| Wörter | `Kennung` P, `Nr` P, `Wort` P, `Erklärung` P, `Beispiel` P, `Bild`, `Bildbeschreibung` (Pflicht, wenn `Bild`), `Formen` (weitere Schreibweisen für den Vokabelklick, kommagetrennt, z. B. Plural; SR-24) |
| Fragen | `Kennung` P, `Nr` P, `Frage` P, `Antwort A` P, `Antwort B` P, `Antwort C`, `Antwort D`, `Richtig` P (A–D), `Erklärung` P, `Bild`, `Bildbeschreibung` |
| Sätze | `Kennung` P, `Nr` P, `Satz` P |

`Nr` zählt je Kennung und Tab lückenlos ab 1; sie bestimmt die Reihenfolge, nicht die Zeile in der Excel. Dieselben Regeln prüft die Datenbank (`fn_fachsprache_inhalt_gueltig`) noch einmal.

### Was der Import tut

- **Auflösung:** Kennung → Termin → Kurs → erste Live-Lektion (Woche und Kursname wie beim Plan-Import). Fehlt der Kurs in der Datenbank, bricht der Lauf ab: erst den Plan importieren (nicht nur `--nur-fachsprache`).
- **Upsert über `lesson_id`:** neu, geändert oder unverändert; der zweite Durchgang muss leer sein.
- **Nie veröffentlicht:** der Import schreibt `status` nicht. Ändert sich Inhalt oder Titel einer veröffentlichten Einheit, meldet er vorher `status`: „Status fällt auf entwurf“; der Trigger aus 0051 setzt dann den Status auf `entwurf`, und der Import prüft nach dem Update, dass das geschehen ist. Ändert sich nur die Dauer, bleibt der Status (Meldung `fachsprache`).
- **Bilder im Bucket:** der Import lädt nichts hoch, er prüft nur. Fehlt eine Datei, gibt der Probelauf die Meldung `bild fehlt`; der echte Lauf bricht ab, außer mit `--bilder-spaeter`. Dateien im Ordner, die in keiner Zeile stehen, meldet er als `bild ungenutzt`.
- **Gleicher Name, anderes Bild:** der Import vergleicht den Inhalt einer Datei nicht. Wer ein Bild unter gleichem Namen ersetzt und die Einheit neu ansehen lassen will, setzt sie selbst auf `entwurf`.
- **Schreibt nie in `auth.users`, lädt nichts hoch, kein Zugriff auf Production ohne `--production-freigabe`** (der echte Lauf fragt wie sonst die Projekt-Ref ab).

## Vokabelquelle und Warm-ups

Importiert Fachwörter in die Vokabelquelle (`vokabel`) und ordnet sie Warm-ups des Tages zu (`warmup`, `warmup_vokabel`; Migration 0076, SR-104, SR-84). Die Vorlage heißt `vokabel-import-vorlage.xlsx` und liegt unter `~/Projects/import-daten/`, nicht im Repo. Die Tabs `Vokabeln` und `Warm-up` dürfen auch direkt in der Plan-Excel stehen; dann entfällt `--vokabel-datei`.

```sh
DIR="$HOME/Projects/import-daten"
# Probelauf (Standard, ROLLBACK) -- ist 0076 in der Zieldatenbank nicht angewendet, mit --migration-vorab
node scripts/import-plan.mjs --datei "$DIR/<plan.xlsx>" --module IV \
  --vokabel-datei "$DIR/vokabel-import-vorlage.xlsx" --ziel staging --nur-vokabeln \
  --migration-vorab supabase/migrations/0076_vokabelquelle_warmup.sql
# Echter Lauf (nach Freigabe, 0076 in der Zieldatenbank angewendet): ohne --migration-vorab, mit --ausfuehren
```

`--module` muss das Modul der Termine enthalten (Standard ist `I,II`), sonst findet der Import die Termin-Kennungen nicht. `--vokabeln` (ohne `nur-`) importiert zusätzlich zum Plan; `--nur-vokabeln` und `--nur-fachsprache` lassen sich kombinieren, aber nicht mit `--vokabeln` bzw. `--fachsprache` mischen.

### Tabs und Spalten

| Tab | Spalten |
|---|---|
| Vokabeln | `Kennung` P (eindeutig in der Datei; Buchstaben ohne Umlaute, Ziffern, `.`, `_`, `-`, höchstens 80 Zeichen), `Wort` P, `Erklärung` P, `Beispiel` P, `Formen` (kommagetrennt, für den Vokabelklick), `Bild`, `Bildbeschreibung` (Pflicht, wenn `Bild`), `Bildquelle` (optional, nur mit `Bild`, höchstens 300 Zeichen, z. B. „Foto: Name, CC BY-SA 4.0, Link“; steht klein unter dem Bild; ab Migration 0079) |
| Warm-up | `Termin` P (Kennung aus dem Tab Stundenplan), `Nr` P (lückenlos ab 1 je Termin), `Vokabel` P (Kennung aus dem Tab Vokabeln) |

Unbekannte Spalten und Tabs werden ignoriert, leere Zeilen übersprungen. Fehler nennen Tab und Excel-Zeile; alle Fehler kommen auf einmal.

### Hinweise für Designer

1. **Die Kennung einer Vokabel nie ändern.** Gleiche Kennung = dasselbe Wort; ein erneuter Import ändert das Wort, statt es zu verdoppeln. Eine neue Kennung legt ein neues Wort an.
2. **Ein Wort darf in mehreren Warm-ups stehen**, aber nicht zweimal im selben. Wie viele Karten ein Warm-up hat, legt das Learning Design fest; technisch gibt es keine Grenze.
3. **Ein Warm-up je Kurs.** Der Termin steht für den Kurs; das Warm-up hängt an dessen erster Live-Lektion. Zwei Termine desselben Kurses sind nur mit genau gleicher Kartenliste erlaubt. Nur Theorie-Termine mit Kurs sind möglich.
4. **Bilder zuerst hochladen, dann importieren.** Bucket `fachsprache-bilder`, Ordner `vokabeln/<programme_id>/` (der Probelauf nennt ihn, Meldung `bilder`); hochladen im Dashboard unter diesem Pfad. PNG, JPG oder WebP, höchstens 2 MB. Ein neues Bild bekommt einen neuen Dateinamen.
5. **Der Status steht nicht in der Excel.** Neue Warm-ups starten als Entwurf. Ändert sich die Kartenliste oder eines ihrer Wörter, fällt ein veröffentlichtes Warm-up auf Entwurf (Trigger aus 0076; Meldung `status` im Probelauf).

### Was der Import tut

- **Vokabeln:** Upsert über (Programm, Kennung); neu, geändert oder unverändert. Löscht nie eine Vokabel; Wörter, die nur noch in der Datenbank stehen, meldet er (`vokabel nicht in datei`). Wörter in keinem Warm-up der Datei meldet schon die Analyse (`vokabel ungenutzt`).
- **Warm-ups:** Termin → Kurs → erste Live-Lektion wie bei der Fachsprache. Weicht die Kartenliste ab, wird sie als Ganzes ersetzt; der Import prüft danach, dass der Status auf `entwurf` steht. Hat die Lektion noch eine alte Fachsprache-Einheit, meldet er `alte einheit` (nach SR-84 soll dann nur das Warm-up erscheinen).
- **Bilder:** wie bei der Fachsprache nur geprüft, nie hochgeladen; fehlt eine Datei, bricht der echte Lauf ab, außer mit `--bilder-spaeter`.
- Der zweite Durchgang muss leer sein (Idempotenz).

### Offene Punkte

- Die Tests für `scripts/import-plan/` laufen in `npm test` und damit in der CI (auch einzeln: `node --test scripts/import-plan/*.test.mjs`).
- Der Admin-Weg zum Hochladen der Bilder (Skript) und zum Eintragen der Prüfungen fehlt noch; bis dahin Upload im Dashboard unter dem Pfad `<lesson_id>/<dateiname>`.

## Prüfungsfragen

Importiert je Kurs einen Fragenpool an dessen Selbstlern-Lektion (`pruefung`, `pruefungsfrage`; Migrationen 0077, 0080, 0081 und 0082, SR-105). Jede Frage hängt an einem theoretischen Teilschritt (Kennung aus dem Tab Teilschritte der Plan-Excel); Lernziele gibt es seit 07.12.2026 nicht mehr. Die Vorlage heißt `pruefung-import-vorlage.xlsx` und liegt unter `~/Projects/import-daten/`, nicht im Repo. Die Tabs dürfen auch direkt in der Plan-Excel stehen; dann entfällt `--pruefung-datei`.

**Reihenfolge je Umgebung:** Migrationen 0077, 0080, 0081 und 0082, Plan-Import (setzt die Teilschritt-Kennungen), dann die App mit der Prüfungsansicht, erst dann der echte Import. Der Import veröffentlicht die Selbstlern-Lektion; ohne die Prüfungsansicht sähen Lernende eine Lektion, die sie nicht abschließen können.

```sh
DIR="$HOME/Projects/import-daten"
# Probelauf (Standard, ROLLBACK)
node scripts/import-plan.mjs --datei "$DIR/<plan.xlsx>" --module IV \
  --pruefung-datei "$DIR/<pruefungen.xlsx>" --ziel staging --nur-pruefungen
# Echter Lauf (nach Freigabe, 0077 bis 0082 angewendet, Teilschritt-Kennungen importiert, App mit Prüfungsansicht ausgeliefert): ohne --migration-vorab, mit --ausfuehren
```

`--module` muss das Modul der Termine enthalten. Die Selbstlern-Lektion legt der Plan-Import an; fehlt sie, bricht der Lauf ab. `--nur-pruefungen` lässt sich mit `--nur-vokabeln` und `--nur-fachsprache` kombinieren.

### Tabs und Spalten

| Tab | Spalten |
|---|---|
| Fragen | `Fragen-ID` P (eindeutig), `Termin` P, `Teilschritt` P (Kennung eines theoretischen Teilschritts, z. B. `M04-K02-T03`, für die Auswertung je Teilschritt), `Fragetyp` P (Wissen und Begriffe, Rechnen, Verständnis und Ablauf, Anwendung), `Frage` P, `Option A`–`Option C` P (Text oder Bild), `Option D`, `Option E` (nur mit D), `Richtig` P (Buchstabe einer gefüllten Option), `Erklärung A`–`Erklärung E` (Pflicht je gefüllter Option), `Lösungsweg`, `Quelle`, `Bild` (nur Dateiname PNG/JPG/WebP, dann `Bildbeschreibung` P), `Bildbeschreibung`, `Bildquelle` (nur mit Bild, höchstens 300 Zeichen); je Option `Bild A`–`Bild E`, `Bildbeschreibung A`–`E` (P mit Bild), `Bildquelle A`–`E` (optional); eine Option hat Text, Bild oder beides |
| Durchgang (optional) | `Termin` P, `Fragen je Durchgang` P (1–100; ohne Zeile 10; ein Wert je Kurs) |

`Termin` ist die Kennung aus dem Tab Stundenplan der Plan-Excel (nur Theorie-Termine mit Kurs). Mehrere Termine desselben Kurses füllen einen gemeinsamen Pool. Unbekannte Spalten und Tabs werden ignoriert, leere Zeilen übersprungen; alle Fehler kommen auf einmal, mit Tab und Excel-Zeile.

### Hinweise für Designer

1. **Fragen-ID nie ändern.** Gleiche ID = dieselbe Frage; ein erneuter Import ändert sie, statt sie zu verdoppeln.
2. **Beantwortete Fragen sind inhaltlich fest.** Frage, Optionen, `Richtig` und die Bilder (Frage und Optionen) lassen sich nach der ersten Antwort nicht mehr ändern (der Lauf bricht mit einer Liste der betroffenen IDs ab); Erklärungen, Lösungsweg, Quelle, Bildbeschreibungen und Bildquellen schon. Für eine neue Fassung eine neue Fragen-ID vergeben und die alte Zeile löschen.
3. **Entfernte Fragen werden inaktiv**, nicht gelöscht: Sie werden nicht mehr gezogen, bleiben aber für die Auswertung.
4. Die Reihenfolge der Optionen mischt die Plattform je Durchgang; „alle oben genannten“ und Ähnliches vermeiden.
5. **Bilder** gibt es zur Frage (über dem Fragetext) und zu jeder Option (in der Option, eigener Knopf zum Vergrößern). Die Bildbeschreibung beschreibt, was man sehen muss, um die Frage zu beantworten (für Screenreader); bei einer Option ohne Text ist sie der Name der Option. Die Bildquelle steht klein unter dem Bild. Zwei Optionen mit derselben Bilddatei sind ein Fehler.

### Was der Import tut

- **Termin → Kurs → Selbstlern-Lektion** (erste Lektion mit `content_type` scorm oder repository, wie beim Plan-Import).
- **Teilschritte** müssen als theoretische Teilschritte des Programms in der Datenbank stehen (Plan-Import ab 0082), sonst Abbruch mit Liste.
- **Fragen**: Upsert über (Programm, ID); neu, geändert oder unverändert.
- **Pool:** einer je Selbstlern-Lektion, mit der Fragenzahl je Durchgang. Fragen des Pools, die in keinem Pool der Datei mehr stehen, werden inaktiv (`frage inaktiv`); eine Frage mit anderem Termin wechselt den Pool (`frage verschoben`). Weniger aktive Fragen als die Fragenzahl meldet er (`pool klein`), einen Pool ganz ohne aktive Frage ebenso (`pool leer`).
- **Bilder** lädt der Import nicht hoch. Er prüft, ob jede genannte Datei (Frage- und Optionsbilder) im Bucket `fachsprache-bilder` unter `pruefungen/<programme_id>/` liegt (Hochladen: AfCJ admin im Supabase-Dashboard). Fehlt eine, meldet der Probelauf `bild fehlt` und der echte Lauf bricht ab, außer mit `--bilder-spaeter`. Ohne Migrationen 0080 und 0081 bricht der Lauf ab.
- **Veröffentlicht** die Selbstlern-Lektion jedes Pools (`veröffentlicht`).
- Der zweite Durchgang muss leer sein (Idempotenz).

## Übungen

Importiert interaktive Übungen mit ihren Stationen als Abschnitte der Selbstlern-Lektion (`uebung`, `uebung_station`; Migration 0083, SR-114, SR-115). Die Tabs „Übungen“ und „Stationen“ stehen in derselben Datei wie die Prüfungsfragen (`--pruefung-datei`) oder direkt in der Plan-Excel. Die Vorlage `uebung-import-vorlage.xlsx` (Tabs Anleitung, Übungen, Stationen mit einer Beispielübung je Format) liegt unter `~/Projects/import-daten/`, nicht im Repo; die Tabs lassen sich in die Prüfungs-Datei kopieren.

**Reihenfolge je Umgebung:** Migrationen 0082, 0083 und 0084, Plan-Import (setzt die Teilschritt-Kennungen), Bilder hochladen, dann der Import. Importierte Übungen erscheinen im Abschnitt „Übungen“ der Selbstlern-Lektion, zwischen Videos und Prüfungsfragen, sobald die Lektion veröffentlicht ist. Der Import veröffentlicht keine Lektion.

```sh
DIR="$HOME/Projects/import-daten"
# Probelauf mit Prüfungsfragen aus derselben Datei -- ist 0083 nicht angewendet (0082 schon), mit --migration-vorab
node scripts/import-plan.mjs --datei "$DIR/<plan.xlsx>" --module IV \
  --pruefung-datei "$DIR/<pruefungen.xlsx>" --ziel staging --nur-pruefungen --nur-uebungen \
  --migration-vorab supabase/migrations/0083_uebung.sql
# Echter Lauf (nach Freigabe, 0082 und 0083 angewendet, Bilder hochgeladen): ohne --migration-vorab, mit --ausfuehren
```

### Tabs und Spalten

| Tab | Spalten |
|---|---|
| Übungen | `Übungs-ID` P (eindeutig, Buchstaben, Ziffern, `.` `_` `-`), `Termin` P, `Format` P (Beschriften im Bild, Fehler im Bild, Reihenfolge, Zuordnen, Lückentext, Schaltplan ergänzen), `Titel` P, `Position` (Abschnitt in der Lektion ab 1, Lücken für Video und Material erlaubt; leer = kleinste freie Nummer in Zeilenreihenfolge), `Anleitung`, `Bild` (Dateiname; Pflicht bei Beschriften, Fehler im Bild, Schaltplan), `Bildbeschreibung` (Pflicht mit Bild), `Bildquelle`, `Text` (nur Lückentext, Lücken als `{Stations-ID}`), `Ablenker` (weitere falsche Auswahl, mit `;` getrennt; beim Schaltplan `Name \| datei.png`) |
| Stationen | `Stations-ID` P (eindeutig), `Übungs-ID` P, `Teilschritt` P (Kennung eines theoretischen Teilschritts), `Erklärung` (erscheint nach jeder Antwort; leer = Standardtext „Richtig!“ bzw. „Noch nicht richtig. Versuch es nochmal oder lass dir die Lösung zeigen.“), `Nr` (Reihenfolge in der Übung; beim Lückentext zählt die Reihenfolge der Lücken im Text), dazu je Format die Spalten unten |

| Format | Spalten der Station |
|---|---|
| Beschriften im Bild | `X (%)`, `Y (%)` P (markierte Stelle), `Lösung` P (Begriff) |
| Fehler im Bild | `Aufgabe` P, `X (%)`, `Y (%)` P (Mitte der Fehlerstelle), `Radius (%)` (leer = 8) |
| Reihenfolge | `Lösung` P (Schritte in richtiger Reihenfolge, je Schritt eine Zeile mit Alt+Enter, mindestens 2), `Aufgabe` |
| Zuordnen | `Aufgabe` oder `Bild` (+ `Bildbeschreibung`) P, `Lösung` P (passender Begriff) |
| Lückentext | `Lösung` P (Wort für die Lücke `{Stations-ID}`) |
| Schaltplan ergänzen | `X (%)`, `Y (%)` P (leeres Feld), `Lösung` P (Dateiname des Symbols), `Symbolname` P |

Koordinaten in Prozent der Bildbreite bzw. -höhe, von links oben, Komma oder Punkt. Die Auswahl (Beschriften, Schaltplan, Zuordnen, Lückentext) bilden alle Lösungen der Übung plus Ablenker, alphabetisch. Die Schritte einer Reihenfolge mischt der Import fest. Alle Fehler kommen auf einmal, mit Tab und Excel-Zeile.

### Hinweise für Designer

1. **Übungs-ID und Stations-ID nie ändern.** Gleiche ID = dieselbe Übung bzw. Station; ein erneuter Import ändert sie.
2. **Stationen mit Versuchen sind inhaltlich fest.** Aufgabe, Lösung und Koordinaten lassen sich nach dem ersten Versuch nicht mehr ändern (der Lauf bricht mit einer Liste ab); Erklärung, Teilschritt und Nr schon. Für eine neue Fassung eine neue Stations-ID vergeben.
3. **Entfernte Übungen und Stationen werden inaktiv**, nicht gelöscht; die Versuche bleiben für die Auswertung.
4. **Teilschritt-Kennungen kommen aus dem Tab Teilschritte der Plan-Excel**; nur theoretische Teilschritte. Eine neue Kennung (z. B. nach Wechsel der Kompetenz) ergibt einen neuen Teilschritt; Fragen und Stationen mit der alten Kennung bleiben am alten, bis sie in der Datei umgestellt sind. Ein Teilschritt mit Fragen oder Stationen kann nicht praktisch werden (der Plan-Import bricht ab).
5. **Stations-IDs neutral halten** (z. B. `M04-U01-1`): Lernende sehen die Kennung, sie darf die Lösung nicht verraten.

### Bilder

Bucket `uebung-bilder` (privat, höchstens 2 MB, PNG/JPG/WebP), Ordner `<lesson_id>/` der Selbstlern-Lektion; der Probelauf nennt den Ordner je Kurs (`bilder`). Fehlende Bilder: Meldung im Probelauf, Abbruch im echten Lauf (außer `--bilder-spaeter`). Dateien im Ordner, die keine Zeile nutzt, meldet er (`bild ungenutzt`).

### Was der Import tut

- **Termin → Kurs → Selbstlern-Lektion** wie bei den Prüfungsfragen.
- **Teilschritte** müssen als theoretische Teilschritte des Programms in der Datenbank stehen (Plan-Import ab 0082), sonst Abbruch mit Liste.
- **Übungen** und **Stationen**: Upsert über (Programm, ID). Übungen einer betroffenen Lektion und Stationen einer Übung, die nicht mehr in der Datei stehen, werden inaktiv (`übung inaktiv`, `station inaktiv`).
- Meldet doppelte Positionen in einer Lektion (`position doppelt`) und nicht veröffentlichte Lektionen (`nicht veröffentlicht`).
- Der zweite Durchgang muss leer sein (Idempotenz).
