# Entscheidungslog

Chronologisch, älteste Entscheidung zuerst. Hier stehen Entscheidungen, die Code,
Datenmodell, Betrieb oder Datenschutz betreffen, damit der Kontext auch im Repo
liegt und nicht nur in Notion oder Asana.

- **Status:** `gültig` oder `ersetzt` (mit Verweis auf den ersetzenden Eintrag).
- **Belegt:** wo die Entscheidung im Repo nachzulesen ist (Migration, PR, Datei).
  Einträge mit dem Hinweis **aus Projektdoku übernommen** ließen sich im Repo
  nicht prüfen, sie stammen aus Notion, Asana oder Absprachen im Team.
- Die einzelnen Design-Entscheidungen (Farben, Schrift, Flows) stehen
  vollständig in `design-specifications.md`, Abschnitt 5. Hier sind nur die
  mit Folgen über das Design hinaus aufgeführt.

Neue Einträge unten anhängen. Wird eine Entscheidung geändert, bekommt sie
einen neuen Eintrag, und der alte wird auf `ersetzt` gesetzt, nicht gelöscht.

---

### 2026-09-04 – Kompetenzprofil wird ausschließlich aus `competency_evidence` berechnet
- **Entscheidung:** Abgeschlossene Lektionen und bestätigte Verifizierungen erzeugen Nachweise in `competency_evidence`; das Kompetenzprofil wird nur daraus berechnet, nie manuell bearbeitet.
- **Begründung:** Ein Knotenpunkt für theoretische und praktische Nachweise, keine Doppelhaltung, Profil nicht editierbar (SR-01).
- **Status:** ersetzt durch 2026-09-28 (SR-63). Der Grundsatz „nicht manuell bearbeitbar“ gilt weiter.
- **Belegt:** `data-model.md` Group 4; `0006_progress_and_evidence.sql`

### 2026-09-04 – Verifizierung durch AfCJ admin im Prototyp
- **Entscheidung:** Selbstauskünfte verifiziert im Prototyp AfCJ admin; ab MVP VEFK/Fachkraft als Instructor/Team Lead.
- **Begründung:** Der Prototyp soll den Verifizierungsaufwand selbst testen (kleine Kohorte).
- **Status:** ersetzt durch 2026-10-13 „Trainer:innen bestätigen Anwesenheit …“ (Trainer:innen) und 2026-11-06 „Praxisflow im Pilot: Codewort, Einschätzung und automatische Verifizierung“ (automatische Bestätigung beim Abschluss)
- **Belegt:** `data-model.md`, Open decisions

### 2026-09-04 – Weitere Grundsatzentscheidungen zum Datenmodell
- **Entscheidung:** (a) Eine Person kann mehreren Organisationen angehören. (b) Manager sehen bei Praxis-Selbstauskünften nur Status und Ergebnis, keine Medien. (c) Accounts legt ein Admin händisch an, Login per Magic Link, keine Selbstregistrierung. (d) `file_asset` ist die allgemeine Dateiablage, `knowledge_source` ein eigener Verweis darauf.
- **Begründung:** (a) später teuer nachzurüsten; (b) Praxis-Ansicht darf nicht als Überwachung wirken, Zweckbindung DSGVO; (c) Einfachheit im Prototyp; (d) Trennung von Datei und Kurations-Metadaten.
- **Status:** gültig
- **Belegt:** `data-model.md`, Open decisions und Group 5; `src/app/login/actions.ts` (`shouldCreateUser: false`)

### 2026-09-07 – Praxisphase als nachgelagerte Selbstauskunft
- **Entscheidung:** Kein begleitetes Live-Erfassen; Lernende bestätigen nach dem Einsatz.
- **Begründung:** Kein Kamera-Live-Zugriff und keine Offline-Fähigkeit nötig, PWA reicht.
- **Status:** ersetzt durch die Praxisflow-Einträge vom 2026-11-06 und 2026-11-09 (geführter Ablauf während des Auftrags, `praxisflow.md`)
- **Belegt:** `data-model.md`, Open decisions

### 2026-09-09 – Stundenplan kohortenweit, Praxistage je Learner
- **Entscheidung:** `schedule_entry` hängt an der Kohorte (`cohort_id`) oder, für Praxistage, am einzelnen Learner (`enrolment_id`).
- **Begründung:** Live-Sessions und Deadlines sind für alle gleich, Praxiseinsätze nicht.
- **Folgen:** Einträge mit `art = 'live'` tragen immer `cohort_id`, sonst sind sie unsichtbar (Ergänzung 2026-09-15, PR #9).
- **Status:** gültig
- **Belegt:** `data-model.md` Group 3; `0005_delivery.sql`

### 2026-09-09 – Design-Fundament und Admin-Oberfläche zurückgestellt
- **Entscheidung:** shadcn/ui + Tailwind, WCAG 2.1 AA von Anfang an, Status nie nur über Farbe. Keine Admin-Oberfläche im Prototyp; Admin-Arbeit läuft direkt in Supabase.
- **Begründung:** Kein Designer im Team, KI-gestütztes Bauen; Fokus auf die Learner-Flows.
- **Status:** gültig
- **Belegt:** `design-specifications.md` Abschnitte 1, 3 und 5

### 2026-09-11 – Team-Entscheidungen zu den neun offenen Fragen aus dem ersten Build
- **Entscheidung:** u. a. `status` published/unpublished für Programm, Modul, Kurs, Lektion und Praxisaufgabe (Kompetenzen ohne eigenen Status); `lesson_resource` für mehrere Verweise je Repository-Lektion; Praxistag mit Start- und Abschluss-Selbstauskunft (`field_capture.phase`) und Single-Choice-Fragen; `field_job.status` wird „durchgeführt“, sobald die Bestätigung gesetzt ist.
- **Begründung:** Lücken und Widersprüche zwischen `data-model.md` und `access-matrix.md` aus dem ersten Build-Task.
- **Status:** gültig
- **Belegt:** PR #1; Migrationen `0010`–`0012`; `archiv/open-questions.md`; `data-model.md` Group 3/4

### 2026-09-15 – Supabase-Region EU (Irland)
- **Entscheidung:** Das Supabase-Projekt „Prototyp-MVP“ liegt in `eu-west-1` (Irland); CLAUDE.md wurde von Frankfurt auf Irland korrigiert.
- **Begründung:** Korrektur der Dokumentation an den tatsächlichen Projektstand.
- **Status:** ersetzt durch 2026-10-02 (Umzug nach Frankfurt). Das Projekt in Irland bleibt als Staging bestehen.
- **Belegt:** PR #8; `CLAUDE.md`, Abschnitt Stack

### 2026-09-15 – SR-Triage: Admin-Anforderungen ohne eigene Oberfläche, Pilot deutschsprachig
- **Entscheidung:** Admin-Anforderungen, die sich über Supabase Table Editor, Storage oder SQL abbilden lassen (SR-19–23, 48, 55), bekommen im Prototyp keine eigene UI. SR-12 (Übersetzbarkeit) und SR-31 (Sprachlern-Einheit) sind verschoben, der Pilot startet deutschsprachig.
- **Begründung:** Zwei AfCJ-Admins und bis zu ca. 11 Lernende sind ohne UI zu betreuen.
- **Status:** gültig
- **Belegt:** PR #10; `design-specifications.md` Abschnitt 3; `requirements.md`

### 2026-09-16 – Praxisaufgaben hängen an Modul oder Programm (XOR)
- **Entscheidung:** `field_job_type` hat genau eines von `module_id` oder `programme_id`, analog zu `course`, plus `reihenfolge`.
- **Begründung:** Praxis-Anteile im Programm-Überblick und in der Content Library zeigen (SR-58, SR-59).
- **Status:** gültig
- **Belegt:** PR #16; Migrationen `0014`, `0015`

### 2026-09-16 – SCORM-Architektur
- **Entscheidung:** Eigene 1:1-Tabelle `scorm_package` je SCORM-Lektion, Verweis auf die rohe Zip-Datei im privaten Bucket `scorm-packages`; Entpacken clientseitig beim Abspielen. Upload und Zuordnung erfolgen im Pilot manuell (Storage + SQL), ohne Admin-UI.
- **Begründung:** Reicht für die Pilotgröße; späteres serverseitiges Entpacken ohne Schemaänderung möglich.
- **Status:** gültig, ergänzt durch 2026-10-17 – SCORM-Pakete beim Einspielen auspacken (Medien zusätzlich ausgepackt; die Zip bleibt Quelle und Rückfall)
- **Belegt:** PR #17, #18, #19; Migrationen `0016`, `0017`; `requirements.md` SR-50

### 2026-09-18 – Selbstauskunft wird automatisch den Teilschritten zugeordnet
- **Entscheidung:** Neue Tabelle `field_job_type_competency_mapping`; beim Einreichen der Abschluss-Selbstauskunft leitet ein Trigger die Teilschritte aus der Praxisaufgabe ab, statt dass der Admin sie bei jeder Verifizierung auswählt.
- **Begründung:** SR-02 verlangt die Teilschritt-Referenz schon beim Einreichen.
- **Status:** gültig
- **Belegt:** PR #25; Migration `0018`

### 2026-09-18 – Werkstatt-Übung vs. echter Feld-Einsatz zurückgestellt
- **Entscheidung:** Keine eigene Unterscheidung im Datenmodell vor dem Pilot.
- **Begründung:** Erst auf Basis echter Nutzertests entscheiden, nicht spekulativ modellieren.
- **Status:** gültig (als Zurückstellung; Thema liegt im Asana-Eingang)
- **Belegt:** PR #24; `data-model.md` Group 3

### 2026-09-21 – Magic-Link-Redirect über Vercel-System-Variablen
- **Entscheidung:** Die Redirect-URL wird serverseitig aus `VERCEL_ENV` bzw. `VERCEL_BRANCH_URL` ermittelt statt aus einem je Umgebung gepflegten Wert. Einladungen per Skript zeigen immer auf Production.
- **Begründung:** Der manuell gepflegte Wert ist zweimal gebrochen (Production und Preview).
- **Status:** gültig
- **Belegt:** PR #31, #36; `src/app/login/actions.ts`; `scripts/invite-learner.mjs`

### 2026-09-22 – Einladungsmail per Skript statt Admin-UI (SR-49)
- **Entscheidung:** SR-49 wird vorgezogen, aber nur als Skript `scripts/invite-learner.mjs`; die `person`-Zeile legt der Admin weiter händisch an.
- **Begründung:** Kleinstmögliche Umsetzung, ohne die Zurückstellung der Admin-UI aufzuheben.
- **Status:** ersetzt durch 2026-11-30 „Konten im Supabase-Dashboard, keine Einladungsmail“
- **Belegt:** PR #35; `traceability.md` SR-49

### 2026-09-22 – Vercel Function Region Frankfurt (`fra1`)
- **Entscheidung:** Vercel Functions laufen in Frankfurt statt in Washington D.C. (`iad1`).
- **Begründung:** Latenz: rund 80–100 ms je Datenbankaufruf über den Atlantik zur Supabase-Datenbank in Irland. Datenschutz war laut PR nicht der Anlass, ist aber seit 28.09. Teil der Begründung (siehe dort).
- **Status:** gültig, siehe auch 2026-09-28 (Vercel bleibt vorerst)
- **Belegt:** PR #39; `vercel.json`

### 2026-09-23 – Release-Prozess über `dev`
- **Entscheidung:** Feature-PRs gehen nach `dev`, Releases als PR `dev` → `main`. `main` ist geschützt: 1 Freigabe, Pflicht-Check `lint-and-types`, gilt auch für Admins. Merge auf `main` deployt Production.
- **Begründung:** Definition of Done: jeder PR wird von der zweiten Person reviewt (`definition-of-done.md`).
- **Status:** gültig für den Weg `dev` → `main`; die Teilaussage „gilt auch für Admins“ ist ersetzt durch 2026-11-03, die Begründung mit der Zweitfreigabe durch die beiden Einträge vom 2026-11-04 (keine Zweitfreigabe, auch nicht für Releases), die Pflicht-Checks durch 2026-11-04 (`rls-tests` dazu)
- **Belegt:** erster Release-PR #40; Branch-Schutz per GitHub-API geprüft (30.09.); `.github/workflows/ci.yml`

### 2026-09-23 – Teilschritt ↔ Kompetenz ist N:M (SR-69)
- **Entscheidung:** Junction-Tabelle `competency_competency_step`; `competency_step.competency_id` bleibt vorerst stehen und wird nicht mehr gelesen, Drop-Column folgt in einer eigenen Migration. *Nachtrag 2026-11-27: mit Migration `0075` entfernt.*
- **Begründung:** Ein Teilschritt zahlt auf mehrere Kompetenzen ein.
- **Folgen:** Bis zur Drop-Column-Migration keine Kompetenzen löschen.
- **Status:** gültig
- **Belegt:** PR #43; Migration `0019`; `data-model.md` Group 2

### 2026-09-23 – Kompetenz ↔ Programm ist N:M (SR-70)
- **Entscheidung:** Junction-Tabelle `competency_programme`; `competency.quelle` gilt nicht mehr als Programmzuordnung.
- **Begründung:** Kompetenzen gehören zu mehreren Programmen.
- **Folgen:** `competency.quelle` bleibt vorerst als Spalte bestehen und wird nicht mehr als Programmzuordnung gelesen. *Nachtrag 2026-11-27: mit Migration `0075` entfernt.*
- **Status:** gültig
- **Belegt:** PR #45; Migration `0020`

### 2026-09-23 – Typ-Homogenität und AND-Logik auf Kompetenz-Ebene (SR-71, SR-72)
- **Entscheidung:** Lektionen nehmen nur theoretische, Praxisaufgaben nur praktische Teilschritte (Trigger). Eine Kompetenz ist erst erfüllt, wenn alle Teilschritte erfüllt sind (View `competency_fulfilment`).
- **Begründung:** Entscheidung der LD-Runde.
- **Status:** gültig. Bekannte Lücke: Änderung von `competency_step.typ` selbst wird nicht geprüft.
- **Belegt:** PR #46; Migration `0021`

### 2026-09-28 – AND-Logik auch auf Teilschritt-Ebene (SR-63)
- **Entscheidung:** Ein Teilschritt ist erst erfüllt, wenn alle zugeordneten Lektionen bzw. zu allen zugeordneten Praxisaufgaben verifizierte Selbstauskünfte vorliegen. `competency_fulfilment` rechnet dafür direkt aus `unit_progress` und `field_capture`.
- **Begründung:** Produktentscheidung; `competency_evidence` kennt die auslösende Lektion nicht und kann AND nicht abbilden.
- **Status:** gültig; ersetzt 2026-09-04 (Profil nur aus `competency_evidence`)
- **Belegt:** PR #49; Migration `0022`; `data-model.md` Group 4

### 2026-09-28 – Vercel bleibt vorerst als Hosting
- **Entscheidung:** Vercel bleibt für den Pilot, Function Region `fra1`, die Option „Improve models with this project's data“ ist deaktiviert. EU-Hosting wird zum MVP ab Januar 2027 geprüft.
- **Begründung:** Begründung nicht dokumentiert.
- **Status:** gültig
- **Belegt:** `fra1` über PR #39 / `vercel.json`. Die übrigen Punkte **aus Projektdoku übernommen** (Vercel-Einstellungen nicht einsehbar).

### 2026-09-28 – Resend wird durch Brevo ersetzt
- **Entscheidung:** Der E-Mail-Versand (Magic Link, Einladungen) wechselt von Resend zu Brevo.
- **Begründung:** E-Mail-Adressen und Magic-Link-Token sollen nicht in ein Drittland übertragen werden.
- **Folgen:** Der Versand läuft nicht im Code, sondern über die SMTP-Einstellungen von Supabase Auth (Host `smtp-relay.brevo.com`, Port 587); DKIM, DMARC und Brevo-Code stehen in den DNS-Einträgen, die Resend-Einträge sind entfernt.
- **Status:** gültig
- **Belegt:** **aus Projektdoku übernommen**; Umsetzung laut Angabe der Produkt-Lead vom 30.09.2026 (Supabase-Dashboard, DNS und Brevo nicht im Repo einsehbar)

### 2026-09-28 – Off-White als App-Hintergrund
- **Entscheidung:** `--background` wird Off-White `#F5F5F0`.
- **Status:** ersetzt durch 2026-09-29 (wieder Weiß)
- **Belegt:** PR #53; `design-specifications.md` Abschnitt 1

### 2026-09-29 – Redesign 2a ohne Schema-Änderungen
- **Entscheidung:** Das Design-Handoff „Richtung 2a Minimal“ wird ohne Migration umgesetzt; Elemente ohne Datenfeld (Uhrzeit bei Praxistagen, Themen-Label, gesperrtes Modul mit Freischaltdatum) werden weggelassen. Hintergrund wieder Weiß, Off-White nur als Fläche.
- **Begründung:** Vorgabe für die Demo am 30.09.: keine Schema-Änderungen, keine Migrationen.
- **Status:** gültig
- **Belegt:** PR #55, #56; `design-specifications.md` Abschnitt 1

### 2026-09-29 – Zähltext bleibt (K2), neutrale Login-Rückmeldung (K3)
- **Entscheidung:** K2: „x/y“ steht weiter neben den Segmentbalken. K3: Der Login gibt für alle Fälle dieselbe Rückmeldung, ohne Aussage, ob eine Adresse registriert ist.
- **Begründung:** SR-62 verlangt den Zähltext; keine Konto-Aufzählung (Datenschutz).
- **Status:** gültig
- **Belegt:** PR #55, #56; `src/app/login/actions.ts`

### 2026-09-29 – Nav-Reiter „Programm“, Vorbereitungstext nur im Praxis-Flow
- **Entscheidung:** „Lernmaterialien“ heißt „Programm“ (Route bleibt `/content`). Der Vorbereitungstext der Praxisaufgaben erscheint nur noch im Praxis-Flow.
- **Status:** gültig. Bekannte Doppelung mit dem Stundenplan-Tab „Programm“ (TODO im Code).
- **Belegt:** PR #58, #61; `requirements.md` SR-59

### 2026-09-29 – Kalender-Wochenansicht verschoben
- **Entscheidung:** Die Wochenansicht bleibt bei Tageskacheln; das Zeitraster kommt später.
- **Begründung:** Neue Datenabfrage und mobile Lösung nötig, für die Demo zu riskant.
- **Status:** ersetzt: Die Wochenansicht hat inzwischen ein Zeitraster (Stundenplan v2, `design-specifications.md`, Ergänzung 2026-10-10; Code `src/app/(learner)/schedule/`)
- **Belegt:** PR #63

### 2026-09-29 – Demo-SCORM-Zuordnungen (temporär)
- **Entscheidung:** Für die Demo zeigen 9 Selbstlernmodule dasselbe Platzhalter-Paket „DEMO (temporär)“; die Zuordnung wird nach der Demo zurückgenommen.
- **Begründung:** Nur ein echtes SCORM-Paket vorhanden.
- **Status:** ersetzt durch 2026-11-30 „Demo-SCORM-Zuordnungen auf Production entfernt“
- **Belegt:** **aus Projektdoku übernommen** (nur in der Produktionsdatenbank, nicht im Repo)

### 2026-09-30 – Plattform-Pilot mit Modul 2
- **Entscheidung:** Der Plattform-Pilot läuft mit Modul 2 (Start 02.11.2026) statt Modul 1. MS Teams bleibt für Live-Unterricht und Kommunikation.
- **Begründung:** Ergebnis des Treffens mit dem Partner am 30.09.
- **Status:** gültig
- **Belegt:** **aus Projektdoku übernommen**

### 2026-09-30 – Wo Stories, Entscheidungen und Betrieb dokumentiert werden
- **Entscheidung:** Stories, Priorität und Status leben nur in Asana (Projekt „Prototyp → Pilot Modul 2“). Notion beschreibt Scope, Entscheidungen und Betrieb und verlinkt nach Asana. Dieses Log hält die Entscheidungen zusätzlich im Repo fest.
- **Begründung:** Eine Quelle je Informationsart; Code-Kontext und Projektdoku sollen nicht auseinanderlaufen.
- **Status:** gültig
- **Belegt:** **aus Projektdoku übernommen**

### 2026-10-02 – Production zieht von Irland nach Frankfurt
- **Entscheidung:** Production läuft ab 02.10.2026 auf einem neuen Supabase-Projekt in Frankfurt (`eu-central-1`, Ref `vqfnmkcfjsudsujiuoqm`). Das bisherige Projekt in Irland (`keijrwvegmwgpvprpoxa`) wird Staging und bedient die Vercel-Preview-Deployments. Vercel läuft auf dem Pro-Tarif, Function Region weiterhin `fra1`. Gegen den Supabase Team-Plan wurde entschieden. Die Hosting-Aufstellung wird im Review im Januar 2027 (MVP) erneut geprüft.
- **Begründung:** Datenresidenz in Deutschland und Vertrauen; Datenbank und serverseitige Funktionen liegen damit in derselben Region. Gründe gegen den Team-Plan: Begründung nicht dokumentiert.
- **Status:** gültig; ersetzt 2026-09-15 (Supabase-Region EU/Irland)
- **Belegt:** Region `eu-central-1` über den Pooler-Host des Frankfurter Projekts; Auto-RLS am 02.10.2026 lesend gegen Irland abgeglichen (`runbook.md`, Abschnitt 5); `CLAUDE.md`, Abschnitt Stack. Vercel Pro, die Umstellung der Production-Variablen und der Verzicht auf den Team-Plan **aus Projektdoku übernommen** (Vercel- und Supabase-Tarife nicht im Repo einsehbar).

### 2026-10-05 – Consent neu bewertet: im Pilot kein Cookie-Banner

- **Entscheidung:** Im Pilot gibt es kein Cookie-Banner und keine gesonderte Einwilligung. Die Plattform setzt nur technisch notwendige Cookies für die Anmeldung; Tracking- und Analysedienste laufen nicht. Beim Onboarding gibt es eine Datenschutzinformation in einfacher Sprache als Information, nicht als Einwilligung. Banner und Einwilligung kommen erst, wenn Analytics eingeführt wird.
- **Begründung:** Der frühere Beschluss im Playbook (heute Notion-Seite „Wie wir arbeiten“; Banner Pflicht) beruhte auf geplantem Tracking, das es nicht gibt. Das ist eine eigene Einschätzung des Teams und **nicht rechtlich bestätigt**; eine Prüfinstanz gibt es noch nicht.
- **Folgen:** Wer einen Dienst mit Tracking oder Analyse einbaut (auch einen, der Cookies setzt), muss diese Entscheidung vorher neu bewerten; siehe auch die Grundsätze in `design-specifications.md` und die Regel 11 in `CLAUDE.md`.
- **Status:** gültig; ersetzt den früheren Banner-Beschluss im Playbook (Notion). Ergänzt durch 2026-11-27 „YouTube-Videos in Lektionen mit Zwei-Klick“.
- **Belegt:** `src/app/(rechtliches)/datenschutz/page.tsx` (Abschnitt „Cookies und Session-Management“: nur technisch notwendige Cookies); `package.json` enthält keinen Analytics-Dienst; `src/lib/fachsprache-lesend.test.ts` prüft für die Fachsprache auf Tracking. Der Beschluss selbst ist **aus Projektdoku übernommen** (Planungsstand 05.10.).

### 2026-10-05 – Scope für den Piloten: Datei-Upload und Fragen-Thread an Lektionen

- **Entscheidung:** Im Pilot werden zwei Funktionen mit Personenbezug eingesetzt, jeweils an Lektionen gebunden und bewusst schlank: Lernmaterialien, die das Team an Lektionen hängt (Lernende laden nichts hoch), und der Fragen-Thread je Lektion (siehe 2026-10-07). Der Kohorten-Chat kam später dazu (siehe 2026-10-16).
- **Begründung:** Beides wurde im Pilot getestet; schlanke Varianten halten den Aufwand und die neuen Datenkategorien klein. Beides macht eine Ergänzung der Datenschutzerklärung nötig (neue Datenkategorien, Sichtbarkeit, Fristen, Löschweg) und berührt das Backup-Konzept, weil Dateien im Storage nicht in der Datenbanksicherung stehen.
- **Folgen:** Neue Funktionen mit Personendaten oder Dateien brauchen vor dem Livegang eine Ergänzung der Datenschutzerklärung (`archiv/datenschutz-offene-punkte.md`) und eine Prüfung des Löschwegs (`loeschweg.md`). Der Aufwand je Funktion war eine Annahme, nicht gemessen.
- **Status:** gültig
- **Belegt:** `lernmaterialien-upload.md` (nur AfCJ lädt hoch), `fragen-thread.md`, Migrationen `0023`, `0024`, `0050`; `runbook.md` Abschnitt Backup (Storage nicht gesichert). Der Beschluss selbst ist **aus Projektdoku übernommen** (Planungsstand 05.10.).

### 2026-10-07 – Fragen-Thread gehört der Kohorte, Ausnahme von SR-06
- **Entscheidung:** Beiträge im Fragen-Thread lesen alle Lernenden der Kohorte, die Moderierenden und AfCJ admin. Da `cohort` keine `organisation_id` hat, hängt die Sichtbarkeit nicht am Arbeitgeber; das weicht von der Trennung nach Organisation (SR-06) ab. Die `organisation_id` am Beitrag kommt aus der Einschreibung der Autor:in und bleibt zur Nachvollziehbarkeit erhalten. Moderiert wird über `kohorte_moderation`; eingetragen werden können AfCJ admins und Lernende. Admin- und Lernendenkonten bleiben getrennt, weil ein Admin mit Einschreibung die Stundenplan- und Programmsicht anderer Kohorten sähe.
- **Begründung:** Der Austausch gehört zur Kohorte. Die Pilotkohorte besteht nur aus Mitarbeitenden des Partners, im Piloten sehen sich also nur Personen desselben Betriebs. Kohorten werden in der Regel je Betrieb angelegt.
- **Folgen:** Bei einer Kohorte mit mehreren Arbeitgebern gilt die Ausnahme weiter und wird dann neu bewertet. Alternative: Threads je Kohorte und Arbeitgeber trennen (PR #74).
- **Status:** gültig (Entscheidung Produkt-Lead)
- **Belegt:** PR #74; `0024_lektion_beitrag.sql`; `access-matrix.md`, Zeile „Fragen-Thread“; SR-74, SR-75

### 2026-10-12 – Uhrzeit des Praxistags (SR-13)

- **Entscheidung:** Die Uhrzeit eines Praxistags steht als `field_job.start` und `field_job.ende` (`time`, Berliner Ortszeit, Namen wie bei `live_session`). Beide Werte oder keiner, `ende` nach `start`; ohne Werte zeigt die Oberfläche den Praxistag ganztägig ohne Uhrzeit. Der Ort bleibt `standort` (Freitext).
- **Begründung:** `field_job` ist schon pro lernender Person, und ein Praxistag kann auch im eigenen Betrieb mit eigener Zeit stattfinden. Ein Praxistag, der für die ganze Kohorte gleich ist, bekommt in jeder Zeile dieselben Werte, wie schon das Datum. Keine eigene Kohorten-Tabelle und nicht an `field_job_type`, denn der Typ ist die Aufgabe, nicht der Termin.
- **Folgen:** Lernende lesen die neuen Spalten mit der eigenen Zeile und schreiben weiter nur die drei Felder aus dem Eintrag vom 2026-09-11. Die Zeiten setzt AfCJ im Dashboard oder per SQL wie die übrigen Praxistag-Daten.
- **Status:** gültig
- **Belegt:** `0026_field_job_uhrzeit.sql`; `015_field_job_uhrzeit.test.sql`; `data-model.md` (Eintrag 2026-10-12 zu `field_job`); `access-matrix.md` (Zeile „Field job“, Eintrag 2026-10-12); SR-13

### 2026-10-12 – Reihenfolge der Kompetenzschritte und Programmfilter der Kompetenzseite (SR-69, SR-70)

- **Entscheidung:** Die Reihenfolge der Kompetenzschritte steht als `competency_competency_step.reihenfolge`, nicht an `competency_step`. Sie ist Pflichtfeld, größer als 0 und je Kompetenz eindeutig; die Eindeutigkeit wird erst am Ende der Transaktion geprüft (deferrable), damit sich Positionen tauschen lassen. Neue Zuordnungen brauchen deshalb immer eine Position. Die Kompetenzseite zeigt nur Kompetenzen des Programms der aktiven Einschreibung, über `competency_programme`.
- **Begründung:** Derselbe Schritt kann in verschiedenen Kompetenzen an verschiedener Stelle stehen. Die Programmzuordnung ist die N:M-Tabelle aus dem Eintrag vom 2026-09-23.
- **Folgen:** Der Backfill bei der Migration ordnete nach Lehrplan: (Modul, Kurs, Lektion) der frühesten zugeordneten Lektion, Praxisschritte nach den Theorieschritten ihres Moduls und dann nach `field_job_type.reihenfolge`, Schritte ohne Zuordnung ans Ende, dann nach Name. Die Anzeige sortiert danach (`src/lib/queries/competencies.ts`).
- **Status:** gültig
- **Belegt:** `0027_competency_step_reihenfolge.sql`; `016_competency_step_reihenfolge.test.sql`; `data-model.md` (Eintrag 2026-10-12 zu `reihenfolge`); für den Programmfilter `src/app/(learner)/kompetenzen/page.tsx`. Im Repo gibt es für den Programmfilter keine eigene datierte Entscheidung, nur den Code; das Datum gilt für `reihenfolge`.

### 2026-10-13 – Echte Modul-Ebene über den Wochen
- **Entscheidung:** Neue Tabelle `modul` über den Wochen; `module` bleibt vorerst die Woche und bekommt `modul_id`, `wochentyp` und `lage` (Migration 0028, additiv). Die Umbenennung von `module` in `woche` folgt nach dem Pilotstart am 02.11.2026 zusammen mit der Code-Umstellung. Zeiträume der Module kommen aus dem Stundenplan der Kohorte (`fn_modul_zeitraum`), ohne Versatz ab Kohortenstart; Module ohne Termine haben keinen Zeitraum. Kompetenzen je Modul stehen explizit in `modul_competency` mit Kürzel und Reihenfolge. Die Nummer einer Woche im Modul wird abgeleitet, nicht gespeichert. Die Prüfungsvorbereitung ist ein Modul mit der Überzeile „Abschluss“.
- **Begründung:** Das Modul stand bisher nur im Code (`gliederungFuer`, Branch demo) und passte nicht zu verschobenen Kohorten oder Ferien. Modul II (Start 02.11.2026) soll direkt in diese Struktur importiert werden. Zwei Schritte, damit vor dem Pilotstart kein bestehender Code bricht.
- **Folgen:** Wochennamen ohne feste Daten anlegen, die Zeiträume kommen aus dem Stundenplan. Home, Programm, Kompetenz-Reiter und Chat-Kanäle lesen die Module künftig aus der Datenbank statt aus `gliederungFuer`.
- **Status:** gültig (Entscheidung Produkt-Lead)
- **Belegt:** `0028_modul_ebene.sql`; `017_modul_ebene.test.sql`; `data-model.md`, Group 2; SR-05

### 2026-10-13 – Thema, Selbstlernen ↔ Live, „begonnen“ und Rufname als eigene Felder
- **Entscheidung:** `lesson.thema` statt Klammer im Titel; `lesson.live_lektion_id` verknüpft eine Selbstlern-Lektion 1:1 mit ihrer Live-Lektion statt Abgleich über gleichen Titel am selben Tag; „in Bearbeitung“ wird beim ersten Öffnen einer Selbstlern-Lektion gesetzt (nur Code, nie Update); `person.rufname` als Pflichtfeld, das Lernende selbst ändern dürfen (Migration 0029). Migration 0029 ändert `lesson.name` nicht; die Klammer entfernt das Datenskript `scripts/sql/lektion_klammer_entfernen.sql` nach der Demo am 15.10.2026 auf Staging und im Release auf Production.
- **Begründung:** Titelvergleich und Klammer-Zerlegung im Code sind fehleranfällig (Datenlücken Nr. 4, 8, 9, 10). Die demo-Preview läuft gegen Staging und zerlegt den Titel dort noch selbst, darum vor der Demo keine Namensänderung.
- **Folgen:** Der Import schreibt das Thema direkt in `thema`. Mehrdeutige Paare Selbstlernen ↔ Live bleiben beim Backfill leer und werden von Hand zugeordnet.
- **Status:** gültig (Entscheidung Produkt-Lead)
- **Belegt:** `0029_felder_lektion_person.sql`; `018_felder_lektion_person.test.sql`; `data-model.md`, Groups 1 und 2; SR-13, SR-15, SR-48, SR-73

### 2026-10-13 – Trainer:innen als Personen und private Profilfotos
- **Entscheidung:** Neue Rolle `trainer` in `role_assignment`. Trainer:innen bekommen eigene Personen und Auth-Konten ohne Login-Nutzung, getrennt von evtl. vorhandenen Lernenden-Konten derselben Person, und werden über `live_session.trainer_id` und `field_job.instructor_id` zugeordnet. Profilfotos von Lernenden und Trainer:innen liegen im privaten Bucket `profilfotos` (`<person_id>/<uuid>.jpg`, JPEG bis 1 MB, Zuschnitt 512 px im Browser), Abruf über signierte Links. Lernende sehen ihr eigenes Foto und die Fotos ihrer Trainer:innen, nicht die anderer Lernender. Lernende ändern Foto und Rufname im Konto-Menü (Migration 0030).
- **Begründung:** Die Rolle verhindert, dass eine versehentlich als `trainer_id` eingetragene Person (etwa eine lernende) mit Name und Foto sichtbar wird. `fn_meine_trainer()` zeigt nur Name, Rufname und Foto, ohne E-Mail und Geburtsdatum aus `person` freizugeben. Fotos anderer Lernender hängen an der Kohortensicht (Datenlücke Nr. 6), die noch offen ist.
- **Folgen:** Ersetzt die fest eingetragenen Trainer:innen auf demo (`demo-personen.ts`, `public/demo-bilder`); `public/demo-bilder` bleibt nur auf demo. Fotos von Trainer:innen lädt AfCJ admin mit deren Einwilligung hoch. Beim Löschen eines Kontos bleibt eine Fotodatei im Speicher, weil Storage nicht kaskadiert; das gehört in den Löschpfad (Lücke aus dem Audit vom 30.09.2026). Home und Programm zeigen die Trainer:innen später.
- **Status:** gültig (Entscheidung Produkt-Lead)
- **Belegt:** `0030_trainer_profilfotos.sql`; `019_trainer_profilfotos.test.sql`; `access-matrix.md`, Zeilen „Profilfoto“ und „Trainer:in je Termin“; Datenschutzerklärung, Abschnitt „Profilfotos“; SR-77, SR-78, SR-60

### 2026-10-13 – Kann-Satz als eigenes Feld an der Kompetenz
- **Entscheidung:** `competency.kann_satz` (Text, optional) nimmt den ausformulierten Kann-Satz aus der Importvorlage auf; `name` bleibt der Kurztitel. Das Import-Skript (`scripts/import-plan.mjs`) füllt das Feld, sobald die Spalte existiert (Migration 0031).
- **Begründung:** Die Kann-Sätze von Content & Learning hatten kein Feld; im Namen wären sie für Listen und Ringe zu lang.
- **Folgen:** Anzeige in der Kompetenz-Detailansicht folgt in einem eigenen PR. Keine neuen Policies (bestehende Lese- und Schreibregeln für `competency` gelten).
- **Status:** gültig (Entscheidung Produkt-Lead)
- **Belegt:** `0031_kompetenz_kann_satz.sql`; `020_kompetenz_kann_satz.test.sql`; `data-model.md`, Zeile „competency“; SR-80

### 2026-10-13 – Trainer:innen bestätigen Anwesenheit und prüfen Praxisberichte; Storno statt Änderung
- **Entscheidung:** (E1) Trainer:innen melden sich an (Magic Link wie Lernende). (E2) Sie prüfen Praxisberichte (`verification`). (E3) Eine Trainer:in handelt für alle Termine und Praxisberichte einer Kohorte, in der sie mindestens einen Termin hat (`live_session.trainer_id` oder `field_job.instructor_id`). (E4) `attendance` und `verification` sind für alle Rollen unveränderlich; Korrektur per Storno-Eintrag (`korrigiert_id`). Löschen bleibt AfCJ admin vorbehalten, bis der Löschweg (DSGVO-Löschrecht) entschieden ist.
- **Begründung:** Ohne Bestätigung zählen Stundenplan-Häkchen und „Heute frei“ (SR-79) keinen Live-Termin. Je Termin ist nur eine Person gespeichert, Vertretungen kommen vor (E3). SR-07 verlangt unveränderliche Nachweise; Storno hält den Verlauf für AZAV-Prüfungen fest.
- **Folgen:** Überholt den Teil von 0030 „Trainer:innen ohne Login-Nutzung“. Trainer:innen lesen Kohorte, Plan, Einschreibungen, Praxistage und -berichte ihrer Kohorten; Namen der Lernenden nur über `fn_trainer_teilnehmende()`. Datenschutzerklärung ergänzen (Paket G, Übergabe). Oberfläche für Trainer:innen folgt (G2).
- **Status:** gültig (Entscheidung Produkt-Lead), außer E2 „Sie prüfen Praxisberichte“: SR-82 entfällt, eine Oberfläche zum Prüfen gibt es nicht. Die Rechte aus 0032 bleiben (Eintrag 2026-11-30).
- **Belegt:** `0032_trainer_anwesenheit_pruefung.sql`; `021_trainer_anwesenheit_pruefung.test.sql`; `access-matrix.md`; SR-07, SR-81, SR-82

### 2026-10-13 – Eigene Personendaten: nur Rufname und Foto selbst änderbar
- **Entscheidung:** Spalten-Grant auf `person`: Angemeldete ändern nur `rufname` und `foto_pfad` (eigene Zeile über `person_self_update`). Alle anderen Felder pflegt AfCJ admin im Dashboard.
- **Begründung:** `person_self_update` gab die ganze eigene Zeile frei; über die API ließen sich E-Mail, Name und Geburtsdatum ändern, `person.email` konnte von `auth.users.email` abweichen (Paket-G-Analyse).
- **Folgen:** Auch AfCJ admin ändert in der App nur diese beiden Spalten (heute ohne Bedeutung, Pflege im Dashboard). Ob Lernende Vorerfahrung oder Sprache selbst ändern, entscheidet die Profilseite (Übergabe).
- **Status:** gültig (Entscheidung Produkt-Lead)
- **Belegt:** `0033_person_spaltenrechte.sql`; `022_person_spaltenrechte.test.sql`; `access-matrix.md`; SR-77

### 2026-10-13 – Import-Regeln: Typ-Regel SR-71, eine Trainer:in je Termin, Trainer-Konten im Dashboard

- **Entscheidung:** (1) Die Typ-Regel SR-71 gilt auch für den Plan-Import: Die Analyse der Excel meldet Zuordnungen, die sie ausschließt (theoretische Teilschritte an Aufträgen, praktische an Theorietagen). (2) Je Termin gilt genau eine Trainer:in; ein Team-Eintrag mit zwei Trainer:innen wird nicht als Person angelegt, es gilt die erste, und die betroffenen Termine stehen in der Ausgabe unter `trainer-team`. (3) Der Import legt keine Trainer-Konten an: Das Auth-Konto entsteht im Dashboard, das Skript verknüpft nur die `person` mit der Rolle `trainer`.
- **Begründung:** (1) Typ-Homogenität, siehe 2026-09-23. (2) Je Termin ist nur eine Person gespeichert, Vertretungen kommen vor (Eintrag 2026-10-13, E3). (3) Es gibt keine Admin-Oberfläche, Admin-Arbeit läuft in Supabase (Eintrag 2026-09-09), und das Skript schreibt nie in `auth.users`.
- **Folgen:** Fehlt ein Konto oder eine Zeile in der Trainer-Datei, entstehen die Termine ohne Trainer:in und werden gemeldet; ein späterer Lauf trägt sie nach. `import-plan.md` und `archiv/paket-g-plan.md` führen die Regel zu Team-Einträgen mit dem Datum 14.10.
- **Status:** gültig
- **Belegt:** `scripts/import-plan/plan.mjs` (Typ-Regel SR-71, Meldung `trainer-team`); `import-plan.md` (Abschnitt Trainer-Konten, Abschnitt Was der Lauf ausgibt); `archiv/paket-g-plan.md`

### 2026-10-14 – Kohortensicht: Anzeigename und Foto der Kohortenmitglieder

- **Entscheidung:** Lernende sehen die anderen Lernenden ihrer Kohorte mit Anzeigename (Rufname plus Initial des Nachnamens), der Anzahl und, wenn die Person ein Foto hochgeladen hat, mit dem Foto. Der Upload ist die Freigabe; der Upload-Dialog sagt das ausdrücklich („Mit dem Hochladen bist du einverstanden, dass dein Foto für Mitglieder deiner Kohorte sichtbar ist. Du kannst es jederzeit entfernen.“). Nur gleiche Kohorte und gleiche Organisation, nur aktive Einschreibungen. `fn_meine_kohorte()` liefert `person_id`, `anzeigename`, `foto_pfad`; `fn_darf_foto_sehen` bekommt die Kohortenregel. Keine neuen Spalten oder Schalter an `person`.
- **Begründung:** SR-30 verlangt Namen und Profilbild; die Abgrenzung auf Kohorte und Organisation schützt auch dann, wenn Kohorten später organisationsübergreifend gemischt werden. Ein zusätzlicher Schalter wäre ein zweiter Ort für dieselbe Entscheidung: wer kein Foto hochlädt oder es entfernt, zeigt keins.
- **Folgen:** Die Datenschutzerklärung wurde dafür in den Abschnitten „Profilfotos“ und „Kohortenansicht“ geändert (früherer Entwurf in `archiv/datenschutz-kohortenansicht-entwurf.md`). Ein eigenes Verfahren für Personen, die ihr Foto unter dem alten Text („nicht für andere Teilnehmende“) hochgeladen hatten, ist im Repository nicht dokumentiert. Der Name ist ohne Abwahl sichtbar; eine Abwahl gibt es nicht. Keine Trainer-Liste, keine Vorerfahrung, keine Profilseite.
- **Status:** gültig (Entscheidung Produkt-Lead); Wortlaut der Einwilligung ersetzt durch „Kleine Seiten“ (2026-12-23): „Gruppe (Kohorte)“ statt „Kohorte“
- **Belegt:** `0034_kohortensicht.sql`; `023_kohortensicht.test.sql`; `access-matrix.md`; SR-30

### 2026-10-14 – Zeitpunkt des Praxisflow-Baus

- **Entscheidung:** Der Praxisflow wird nach dem Release 2 und vor dem Praxisblock des Piloten gebaut; Struktur (Datenmodell, Ablauf, Rechte) und Inhalte (Unterlagen, Kriterien, Gate-Texte) entstehen gemeinsam, der Zeitplan steht in Asana. Auflage für den Bau: Die Fremdeinschätzung und die Freigaben dürfen für Lernende vor Abschluss des Praxistags nicht lesbar sein, entweder über eigene Spalten mit Spaltenrechten oder über Lesen nur per RPC, mit einem pgTAP-Test als Beleg.
- **Begründung:** Ein Praxisflow-Schnitt hätte in Release 2 nichts sicher hineingebracht, weil die Inhalte fehlten. Ein langlebiger Branch erhöht das Risiko für Production, wenn das Team ihn nicht gemeinsam prüfen kann.
- **Folgen:** Bis zum Bau bleibt der einfache Praxistag aus Migration `0011`; der Link dorthin hängt am Schalter `PRAXISAUFGABE_LINK` (siehe 2026-10-17). Migrationen für den Bau kommen als kleine, additive Pull Requests zuerst nach `dev`.
- **Status:** ersetzt: Der Praxisflow ist gebaut (Migrationen 0058–0073, `praxisflow.md`); der einfache Praxistag entfällt (2026-11-09 „Praxisflow: einfacher Ablauf entfällt“)
- **Belegt:** `archiv/praxisflow-realbau.md` (Abschnitt 4.0 und Rechte-Tabelle); der Beschluss selbst ist **aus Projektdoku übernommen**.

### 2026-10-16 – Kohorten-Chat gehört der Kohorte, Ausnahme von SR-06

- **Entscheidung:** Kohorten-Chat (Variante B1 der Bauanleitung „Fachsprache und Haupt-Chat vor dem 02.11.“) mit zwei Kanälen je Kohorte: „Ankündigungen“ schreiben nur Trainer:innen der Kohorte und das Team, „Treffpunkt“ alle mit aktiver Einschreibung, dazu Trainer:innen und Team. Lesen alle der Kohorte, über Arbeitgeber hinweg. Moderation durch Trainer:innen der Kohorte, `kohorte_moderation` und AfCJ admin, Melden durch Lernende. Neue Nachrichten holt die App alle 30 Sekunden, ein Zähler zeigt Ungelesenes. Die Rolle der Autor:in wird nicht angezeigt. Schalter `cohort.chat_aktiv`, auf Production aus.
- **Begründung:** Der Chat dient dem Austausch der ganzen Kohorte (z. B. Verabredungen), wie der Fragen-Thread (2026-10-07). Eine Trennung nach Betrieb wie bei der Kohortensicht (2026-10-14) würde gemischte Kohorten teilen. Echtzeit wäre aufwendiger und teurer als regelmäßiges Abfragen.
- **Folgen:** Ausnahme von SR-06 wie beim Fragen-Thread. Vor dem Einschalten auf Production: Datenschutzerklärung (Abschnitt Kohorten-Chat), Nutzungsregeln und eine verantwortliche Person für die Moderation. Ankündigungen setzen voraus, dass Trainer:innen einen Termin in der Kohorte haben (Import).
- **Status:** gültig (Entscheidung Geschäftsführung)
- **Belegt:** `0050_kohorten_chat.sql`; `024_kohorten_chat.test.sql`; `access-matrix.md`; SR-83

### 2026-10-16 – Fachsprache-Einheit (Stufe 2): eigene Tabelle, Prüfpflicht, private Bilder

- **Entscheidung:** Eine Einheit je Lektion in `fachsprache_einheit`. Inhalt als JSON mit Datenbankprüfung (genau eine richtige Antwort je Quizfrage über den Index `richtig`). Veröffentlichung nur mit fachlicher und sprachlicher Prüfung (Person + Datum); bei geändertem Inhalt oder Titel fällt der Status auf `entwurf` und beide Prüfungen werden geleert, bei unverändertem Inhalt nicht. Bilder im privaten Bucket `fachsprache-bilder` (2 MB, PNG/JPEG/WebP, kein SVG), nur Dateiname im JSON, Alternativtext Pflicht. Lesen wie Lernmaterialien über `fn_kann_lektion_lesen`, Schreiben nur AfCJ admin.
- **Begründung:** Inhalte für Lernende müssen fachlich und sprachlich geprüft sein; SVG im Bucket wäre ausführbarer Inhalt; keine eigene Lernstand-Tabelle, damit kein Nachweis ohne Regel 6 entsteht.
- **Folgen:** Einstiege (Stundenplan-Chip, Home-Kästchen), Import-Tab und Seite folgen in eigenen Schritten. Offen: ob Prüfende zwei verschiedene Personen sein müssen, Trainer:innen-Lesezugriff, echter Fortschritt. Datenschutz: Vorlesen über die Sprachausgabe des Browsers vor Livegang in der Erklärung nennen.
- **Status:** gültig, außer der Prüfpflicht (ersetzt durch den Eintrag „Fachsprache-Einheit: keine Prüfungen in der Datenbank“ vom 2026-10-16) und außer „keine eigene Lernstand-Tabelle“ (ersetzt durch den Eintrag „Fachsprache als Warm-up, „erledigt“ gespeichert“ vom 2026-11-27)
- **Ergänzung 2026-10-16:** Prüfpflicht, Prüfspalten und Prüf-Constraints sind aufgehoben (Beschluss Produkt-Lead, Migration 0053), siehe den Eintrag „Fachsprache-Einheit: keine Prüfungen in der Datenbank“ unten. Der Text oben gilt insoweit nicht mehr.
- **Belegt:** `0051_fachsprache_einheit.sql`; `025_fachsprache_einheit.test.sql`

### 2026-10-16 – Bestätigte Anwesenheit zählt für Kompetenzschritte, Fortschritt anteilig

- **Entscheidung:** Eine Live-Lektion gilt für den theoretischen Teilschritt als erledigt, sobald die Trainer:in die Anwesenheit bestätigt hat (aktueller Wert, eine Korrektur auf „nicht anwesend“ nimmt es zurück). Die AND-Logik von SR-63 bleibt. Der Kompetenz-Ring zeigt den Fortschritt anteilig (z. B. halber Teilschritt nach einer von zwei Lektionen).
- **Begründung:** Für Live-Lektionen gab es keinen Weg zu „abgeschlossen“; Teilschritte mit Live- und Selbstlern-Lektion waren nie erfüllbar, bestätigte Anwesenheit kam im Fortschritt nicht an. CLAUDE.md Regel 6 nennt bestätigte Anwesenheit ausdrücklich als Quelle für Nachweise.
- **Folgen:** Die Anwesenheit muss von Trainer:innen im Bereich `/trainer` bestätigt werden, sonst bleibt der Teilschritt offen. `competency_evidence` bleibt unverändert.
- **Status:** gültig (Entscheidung Geschäftsführung)
- **Belegt:** `0052_kompetenz_anwesenheit.sql`; `026_kompetenz_anwesenheit.test.sql`; `src/lib/queries/lektionen-erledigt.ts`; SR-63

### 2026-10-16 – Fachsprache-Seite: Schalter, Lektion des Tages, Entwürfe, kein Ergebnis

- **Entscheidung:** Die Oberfläche der Fachsprache-Einheit (Seite `/fachsprache/[einheitId]`, Chip im Stundenplan, Kästchen auf Home) hängt am serverseitigen Schalter `FACHSPRACHE_EINHEIT` (`src/lib/schalter.ts`): an nur mit dem Wert `an`, ohne Variable aus; in Vercel für Preview und Development an, für Production aus. Lektion des Tages ist die Live-Lektion mit Termin an diesem Tag; Tage nur mit Selbstlernen bekommen keinen Einstieg (O2). Home und Stundenplan zeigen nur veröffentlichte Einheiten; AfCJ admin kann einen Entwurf über die direkte URL öffnen, mit dem Banner „Entwurf, für Lernende nicht sichtbar“ (O3). Bilder stehen direkt auf der Karte und lassen sich per Klick vergrößern (O5). Das Quiz ist freiwillig: wählen, „Weiter“ prüft, falsch neu wählen, richtig mit Erklärung, beliebig oft wiederholbar; es speichert nichts, zählt nichts und erzeugt keine competency_evidence (Regel 6), der Abschluss zeigt kein Ergebnis und keinen Ring.
- **Begründung:** Production soll die Funktion erst nach Prüfung der Inhalte und des Datenschutzes zeigen; ein Schalter ohne `NEXT_PUBLIC_`-Präfix kommt nicht ins Browser-Bundle. Die Fachsprache-Einheit hängt laut Import an der ersten Live-Lektion des Kurses. Prüfende brauchen eine Vorschau, Lernende dürfen keine ungeprüften Inhalte sehen.
- **Folgen:** Vorlesen nutzt die Stimmen des Browsers; auf Staging dürfen alle Stimmen vorlesen, ob auf Production nur lokale Stimmen erlaubt sind, wird vor dem Einschalten entschieden (O4, Datenschutz Punkt 6). Keine Bibliothek für Komponententests (O6): Regeln als reine Funktionen mit `node --test`, die Oberfläche über den Klicktest. Abfragen (`src/lib/queries/fachsprache.ts`) und Oberfläche folgen, sobald 0051 auf Staging liegt.
- **Status:** gültig (Entscheidung Produkt-Lead), außer „für Production aus“ (ersetzt durch den Eintrag „Fachsprache auf Production eingeschaltet“ vom 2026-11-27), „es speichert nichts“ und der Platz des Chips in „Flexibel“ (ersetzt durch den Eintrag „Fachsprache als Warm-up, „erledigt“ gespeichert“ vom 2026-11-27); Quizantworten werden weiter nicht gespeichert
- **Belegt:** `src/lib/schalter.ts`, `src/lib/fachsprache.ts`, `src/lib/fachsprache-quiz.ts` mit Tests; SR-84

### 2026-10-16 – Fachsprache-Einheit: keine Prüfungen in der Datenbank

- **Entscheidung:** (Beschluss Produkt-Lead) Eine Fachsprache-Einheit gilt als veröffentlicht, wenn `status = 'veroeffentlicht'` gilt, sonst nichts. Die Prüfpflicht und alle Prüfungen in der Datenbank entfallen: die Spalten `fachlich_geprueft_von/_am` und `sprachlich_geprueft_von/_am`, die Constraints `fachsprache_nur_geprueft_veroeffentlichen` und `fachsprache_pruefung_paarweise` sowie die Prüf-Logik in `fn_fachsprache_inhalt_geaendert` werden entfernt (Migration 0053). Der Trigger `fachsprache_inhalt_geaendert` bleibt: Ändern sich Inhalt oder Titel, fällt der Status auf `entwurf` (und `inhalt_version` zählt hoch). Prüfen bleibt ein Teamprozess außerhalb der Datenbank.
- **Begründung:** Prüfen ist ein Vorgang im Team, nicht in der Datenbank; leere oder gepflegte Prüfspalten würden nur eine Prüfung vortäuschen, die niemand erzwingt oder nachvollziehen kann.
- **Folgen:** **Die Datenbank verhindert das Veröffentlichen ohne Prüfung nicht mehr.** Wer `status` setzen darf (AfCJ admin), kann jede Einheit veröffentlichen; ob geprüft wurde, hält das Team außerhalb fest. Ein Nachweis, wer wann geprüft hat, steht nicht mehr in der Datenbank. Der Import meldet bei geändertem Inhalt einer veröffentlichten Einheit „Status fällt auf entwurf“ (statt „Prüfung wird zurückgesetzt“) und kennt die Meldung „bild nach prüfung“ nicht mehr; er veröffentlicht weiterhin nie. Stand 2026-10-16: 0051 ist nicht auf Production angewendet; auf Staging liegen 7 Einheiten (alle Entwurf), alle Prüfspalten leer, keine Policy, View oder Funktion außer der ersetzten Trigger-Funktion nennt sie. Rückweg: Folge-Migration mit den Spalten und Constraints (Constraint nur, solange keine Einheit ohne Prüfung veröffentlicht ist).
- **Status:** gültig (Entscheidung Produkt-Lead)
- **Belegt:** `0053_fachsprache_ohne_pruefung.sql`; `025_fachsprache_einheit.test.sql`; `scripts/import-plan/fachsprache.sql`; SR-84

### 2026-10-17 – Fragen-Thread an Live-Lektionen standardmäßig an

- **Entscheidung:** (Geschäftsführung) Neue Live-Lektionen bekommen den Fragen-Thread automatisch (`chat_aktiv = true`), Selbstlern- und Repository-Lektionen nicht. Bestehende Live-Lektionen werden einmal eingeschaltet. Ausschalten bleibt je Lektion möglich.
- **Begründung:** Mit dem Import neuer Lektionen (ab 02.11.) fehlte der Thread überall, weil der Standard aus war und ihn niemand einzeln eingeschaltet hatte.
- **Folgen:** Deutsch/Fachdeutsch und Softskills Coaching hängen als Termine am Kurs, nicht an einer Lektion, und bekommen keinen Thread. Auf Staging gilt das auch für die Demo-Lektionen im Oktober, bei denen der Thread bisher aus war.
- **Status:** gültig für die Datenbank (Trigger aus 0054 schaltet den Thread an neuen Live-Lektionen ein); auf Production ersetzt durch 2026-11-26 „Fragen-Thread auf Production aus, per Schalter“
- **Belegt:** `0054_thread_live_standard.sql`; `027_thread_live_standard.test.sql`; `013_lektion_beitrag.test.sql`; SR-74

### 2026-10-17 – Link zur Praxisaufgabe per Schalter

- **Entscheidung:** (Geschäftsführung) Der Link zur Praxisaufgabe (`/praxistag/[fieldJobId]`) hängt am serverseitigen Schalter `PRAXISAUFGABE_LINK` (`src/lib/schalter.ts`): an nur mit dem Wert `an`, ohne Variable aus. Aus heißt: Stundenplan, Home, Programm-Übersicht und Kompetenzen zeigen die Praxisaufgabe als Text ohne Link; „Zur Praxisaufgabe →“ und „Praxisaufgabe öffnen“ entfallen. Die Seite selbst bleibt über die Adresse erreichbar.
- **Begründung:** Der Praxisflow wird erst gebaut (Realbau ab 02.11., `archiv/praxisflow-realbau.md`); bis dahin soll niemand aus der Plattform hineingeführt werden.
- **Folgen:** Ohne gesetzte Variable ist der Link in allen Umgebungen aus. Zum Einschalten in Vercel `PRAXISAUFGABE_LINK=an` je Umgebung setzen und neu deployen.
- **Status:** gültig (Entscheidung Geschäftsführung)
- **Belegt:** `src/lib/schalter.ts`, `src/lib/schalter.test.ts`, `src/lib/programm-inhalte.test.ts`; SR-13

### 2026-10-17 – Selbstlern-Lektionen nativ statt im SCORM-Player

- **Entscheidung:** (Geschäftsführung) Selbstlern-Lektionen (`content_type = 'scorm'`) erscheinen Schritt für Schritt im Plattform-Design: Kapitel, Fragen mit „Prüfen“ und Emoji-Rückmeldung, Fortschritt. Die Oberfläche kennt nur das eigene Kursformat `Lernkurs` (`src/lib/lernkurs.ts`); Elephant-SCORM-Pakete sind eine Quelle, die ein Adapter (`src/lib/elephant-kurs.ts`) in dieses Format übersetzt. Gezeigt wird nur das eigene Paket der Lektion, gelesen stückweise über die mit der Session signierte URL (RLS 0016/0017, kein Service-Role-Key). Kein Elephant-Paket oder Lesefehler → wie bisher der SCORM-Player; Für Lernende gibt es keinen Umschalt-Link (Geschäftsführung 2026-10-17); das Team öffnet den Player zum Vergleich über `?ansicht=scorm`. Die Lektion gilt als abgeschlossen, sobald das letzte Kapitel abgeschlossen ist (`markLessonComplete`, `unit_progress`, einmal je Seitenaufruf). Medien nur über `/content/[lessonId]/medium`: nur was der Kurs nutzt, kein SVG, Range für Audio/Video, Rechte bei jedem Fehlschlag des kurzen Zugriffsspeichers neu geprüft. Schalter `NATIVE_SELBSTLERNEN` (`src/lib/schalter.ts`) bewusst anders als die übrigen: standardmäßig an, aus nur mit dem Wert `aus`.
- **Begründung:** Der SCORM-Player wirkt wie ein Fremdkörper; die Demo hat gezeigt, dass Elephant den Kursinhalt lesbar ins Paket legt. Ein eigenes Format hält die Oberfläche unabhängig vom Autorenwerkzeug. Standardmäßig an, weil die native Ansicht überall gelten soll; der Rückfall auf den Player fängt nicht lesbare Pakete ab.
- **Folgen:** Elephants Paketformat ist nicht offiziell dokumentiert; ändert es sich, greift der Rückfall auf den SCORM-Player. Inhalte werden vollständig so übernommen, wie sie geliefert werden (Geschäftsführung 2026-10-17): keine Kürzungen, und kennt der Übersetzer eine Modulart nicht (Stand 17.10.: Seite, Lernkarten, Quiz, Wahr/Falsch, Hotspot, Video, Bildauswahl, Audio und Sortieren werden umgewandelt), zeigt die ganze Lektion den SCORM-Player. Der Stand innerhalb der Lektion wird nicht gespeichert (Neuladen beginnt vorn). Zwischenspeicher nur je Server-Instanz und klein (Kurs und Verzeichnis höchstens 8 Pakete, Medien höchstens 30 MB). Notbremse: in Vercel `NATIVE_SELBSTLERNEN=aus` setzen und neu deployen, dann zeigt jede Selbstlern-Lektion wieder den SCORM-Player und die Medien-Route antwortet mit 404. Direkt erstellte Kurse im Format `Lernkurs` (z. B. von Claude nach Vorlagen) sind vorgesehen; ihr Speicherort ist eine spätere Entscheidung mit Migration.
- **Status:** gültig (Entscheidung Geschäftsführung)
- **Belegt:** `src/lib/lernkurs.ts`, `src/lib/elephant-kurs.ts` mit Tests, `src/lib/elephant-paket.ts`, `src/lib/schalter.ts` mit Tests, `src/app/(learner)/content/[lessonId]/native-lektion.tsx`, `src/app/(learner)/content/[lessonId]/medium/route.ts`; SR-85; PR #138 (Prüfung im Browser auf Staging)

### 2026-10-17 – SCORM-Pakete beim Einspielen auspacken

- **Entscheidung:** (Geschäftsführung) Das Einspiel-Skript (`scripts/scorm-einspielen.mjs`) legt neben der Zip die Medien eines Elephant-Pakets ausgepackt in den Bucket `scorm-packages`, unter `<file_asset.storage_pfad>.entpackt/<innerer Zip-Pfad>`. Ausgepackt werden nur erlaubte Medien (Bilder, Audio, Video; kein HTML, JS, SVG). Audio, das nicht MP3/M4A ist (z. B. WAV), wandelt das Skript in M4A (AAC) um und legt es mit ersetzter Endung ab; das Original wird nicht ausgepackt. Die Medien-Route der nativen Ansicht signiert die ausgepackte Datei mit der Session der Person (10 Minuten) und leitet mit 307 dorthin um; fehlt sie, liest sie wie bisher aus der Zip. Lesen regelt eine zusätzliche Storage-Policy mit derselben Bedingung wie für die Zip (Lektion veröffentlicht), nur über das Präfix. Bereits vorhandene Pakete auf Staging werden nicht nachträglich ausgepackt. SR-50, SR-85.
- **Begründung:** Antworten einer Vercel-Funktion sind auf 4,5 MB begrenzt; Videos und lange WAV-Audios (bis ca. 155 MB) liegen im Paket teils gepackt und lassen sich nicht stückweise aus der Zip ausliefern. Ausgepackt liefert Storage die Dateien direkt, auch Teilbereiche (Range). M4A statt WAV spart Datenvolumen, wichtig für Lernende mit Mobilfunk.
- **Folgen:** Kein neues Attribut, keine neue Tabelle; ausgepackte Dateien haben keine `file_asset`-Zeile. Der Rückfall auf die Zip bleibt nötig (nicht ausgepackte Pakete, einzelne fehlende Dateien). Je Server-Instanz merkt sich die Route 3 Minuten, ob ein Paket ausgepackt ist; signiert wird trotzdem bei jeder Anfrage mit der Session. Neue Paketversion = neuer Zip-Name, überschrieben wird nie. Das Präfix gehört allein zum Paket: ein `storage_pfad`, der selbst `.entpackt/` enthält, wäre zu vermeiden. Admins können unveröffentlichte Pakete weiterhin nicht über die App signieren (wie bei der Zip, 0017).
- **Status:** gültig (Entscheidung Geschäftsführung)
- **Belegt:** `supabase/migrations/0055_scorm_entpackt.sql`, `supabase/tests/database/028_scorm_entpackt_access.test.sql`, `src/lib/scorm-entpackt.ts` mit Tests, `src/lib/queries/scorm-paket.ts`, `src/app/(learner)/content/[lessonId]/medium/route.ts`; `data-model.md` Abschnitt SCORM; SR-50, SR-85; PR #138 (Prüfung im Browser auf Staging)

### 2026-10-18 – Datenschutzerklärung: Vorlesen, Chat nach Kohortenende, Löschvermerk

- **Entscheidung:** (Geschäftsführung) Das Vorlesen in den Fachsprache-Übungen nutzt alle Stimmen des Browsers, auch Online-Stimmen des Browser-Anbieters (kein Umbau auf nur lokale Stimmen). Lernende lesen den Kohorten-Chat nach dem Ende der Kohorte weiter. Löscht eine Person einen eigenen Beitrag, nennt der Löschvermerk die Person; den Vermerk sieht nur das Admin-Team.
- **Begründung:** Für den Start am 02.11.2026 sollte die Datenschutzerklärung den gebauten Stand beschreiben, ohne die Funktionen umzubauen.
- **Folgen:** Die Datenschutzerklärung nennt alle drei Punkte. Die Entscheidungen zum Löschweg vom selben Tag stehen in `loeschweg.md`.
- **Status:** gültig
- **Belegt:** `src/app/(rechtliches)/datenschutz/page.tsx`; vorher geführt in `archiv/datenschutz-offene-punkte.md`

### 2026-11-03 – Branch-Schutz: was technisch erzwungen wird

- **Entscheidung:** Die Doku beschreibt nur, was GitHub erzwingt, und trennt es von Teamregeln. Erzwungen auf `main`: Pull Request mit einem Approval, Pflicht-Check `lint-and-types`, Force-Push und Löschen gesperrt. Der Schutz gilt nicht für Admins (`enforce_admins` aus), Admins können ohne Approval mergen. `dev` ist nicht geschützt (weder Pull-Request-Pflicht noch Approval noch Check). `rls-tests` läuft in jedem Pull Request, ist aber kein Pflicht-Check. Teamregel, nicht erzwungen: Jeder Pull Request wird von einer zweiten Person freigegeben; ohne Zweitfreigabe nur mit Vermerk (`release.md`).
- **Begründung:** Die Aussage „gilt auch für Admins“ im Eintrag vom 2026-09-23 stimmt mit der Einstellung nicht überein. Zwischen dem 20.10. und dem 01.11.2026 wurden 11 der letzten 30 Pull Requests nach `main` ohne Approval einer zweiten Person gemergt; die Doku soll deshalb nicht zusichern, was technisch nicht erzwungen wird.
- **Status:** gültig; ersetzt die Teilaussage „gilt auch für Admins“ aus 2026-09-23. Die Teamregel zur Zweitfreigabe ist ersetzt durch die Einträge vom 2026-11-04 (`/pr-check` Pflicht; keine Zweitfreigabe, auch nicht für Releases). `rls-tests` ist seit 2026-11-04 Pflicht-Check (Eintrag „Releases ohne Zweitfreigabe“).
- **Belegt:** Branch-Schutz von `main` und `dev` sowie Rulesets des Repositorys per GitHub-API gelesen; die Zahl stammt aus den Reviews der letzten 30 gemergten Pull Requests nach `main`. Rulesets auf Organisationsebene sind nicht lesbar.

### 2026-11-04 – Arbeit in Claude-Code-Sitzungen, gemeinsamer Stand nur im Repository

- **Entscheidung:** (Produkt-Lead) Das Team arbeitet in Claude-Code-Sitzungen, die selbst lesen, planen, bauen und, je nach Einrichtung, auf GitHub, Notion und Asana zugreifen. Die Aufteilung in einen Chat, der Aufträge schreibt, und ein Terminal, das sie ausführt, entfällt als Vorgabe. Was mehrere Personen und Sitzungen gemeinsam als Stand brauchen, steht im Repository; Chat-Projekte sind keine Quelle. Asana-Karten verschiebt, benennt oder schließt eine Sitzung nur nach Freigabe.
- **Begründung:** Mehrere Personen arbeiten parallel mit eigenen Sitzungen; nur das Repository sehen alle. Das Kopieren von Aufträgen und Berichten zwischen Chat und Terminal kostete Zeit und erzeugte Stände außerhalb des Repositorys.
- **Folgen:** `arbeitsweise.md` beschreibt die Arbeit mit einer Sitzung und den Weg einer Änderung; `umgebungen.md` beschreibt die Umgebungen. Die Datenschutzregeln bleiben unverändert; Freigaben und SRs regelt der folgende Eintrag.
- **Status:** gültig
- **Belegt:** `docs/arbeitsweise.md`, `docs/umgebungen.md`

### 2026-11-04 – `/pr-check` Pflicht, keine Zweitfreigabe nach `dev`, SRs mit Freigabe aus der Sitzung

- **Entscheidung:** (Produkt-Lead) (1) Vor jeder Pull Request läuft `/pr-check`; das steht in der Definition of Done. (2) Für Pull Requests nach `dev` ist eine Zweitfreigabe durch eine zweite Person keine Pflicht. Die Person, mit der die Sitzung arbeitet, liest den Diff und prüft das Verhalten auf der Preview. Für Release-Pull-Requests nach `main` gilt weiter `release.md`. (3) Eine Sitzung darf SRs in der Notion-Datenbank anlegen und ändern, aber nur nach ausdrücklicher Freigabe der Person; SRs entstehen und ändern sich nur in Notion, das Repository übernimmt den Stand als Auszug.
- **Begründung:** Im Team arbeitet keine Entwickler:in; eine Zweitfreigabe unter Kolleg:innen war keine inhaltliche Prüfung und kostete nur Zeit. Der Review-Agent prüft die Regeln aus `CLAUDE.md` und `docs/` dagegen bei jeder Pull Request. SRs als Entwurf aus der Sitzung sparen das Abtippen; die Freigabe bleibt beim Menschen.
- **Folgen:** Kommen Entwickler:innen ins Team, wird die Review-Regel neu entschieden. Ersetzt die Teamregel „jeder Pull Request wird von einer zweiten Person freigegeben“ aus 2026-11-03 für Pull Requests nach `dev`; das Approval im Branch-Schutz auf `main` bleibt unverändert (Pflicht-Checks: folgender Eintrag).
- **Status:** gültig; für Release-Pull-Requests ergänzt durch den folgenden Eintrag
- **Belegt:** `CLAUDE.md` (Abschnitt „What we are building“), `docs/arbeitsweise.md`, `docs/definition-of-done.md`, `.claude/agents/code-reviewer.md`

### 2026-11-04 – Releases ohne Zweitfreigabe, Branch-Schutz auf `main` bleibt, `rls-tests` Pflicht-Check

- **Entscheidung:** (Geschäftsführung und Produkt-Lead) (1) Auch Release-Pull-Requests von `dev` nach `main` brauchen vorerst keine Zweitfreigabe durch eine zweite Person; es gilt dasselbe wie nach `dev`: `/pr-check`, grüne CI, die Person liest den Diff und prüft auf Staging. Der Ablauf in `release.md` (Migrationen vor dem Merge, Probelauf, getippte Freigabe, Smoke-Test) bleibt. (2) Der Branch-Schutz auf `main` bleibt, wie er ist: ein Approval ist eingestellt, gilt aber nicht für Admins (`enforce_admins` aus); Admins mergen den Release allein, ein Vermerk im PR ist nicht nötig. Wer kein Admin ist, kann nicht allein nach `main` mergen. (3) `rls-tests` ist neben `lint-and-types` Pflicht-Check auf `main` (Einstellung durch die Produkt-Lead). Auch die Pflicht-Checks können Admins technisch umgehen; Teamregel ist, nie ohne grüne CI zu mergen.
- **Begründung:** Im Team prüft niemand inhaltlich als Entwickler:in; eine Zweitfreigabe wäre formal. Auf Production sind nur die Pilotkohorte und Testkonten des Teams; das Risiko, durch einen Release etwas Größeres zu beschädigen, ist gering und wird durch die automatischen Tests, die Abnahme auf Staging, das tägliche Backup und den Rollback in Vercel weiter begrenzt.
- **Folgen:** Kommen Entwickler:innen ins Team oder deutlich mehr echte Konten auf Production, wird die Freigaberegel für Releases neu entschieden, einschließlich `enforce_admins`. Ersetzt die Regel „Freigabe durch die jeweils andere Person, ohne sie nur mit Vermerk“ aus `release.md` (Entscheidung Geschäftsführung 2026-10-17). Der offene Punkt „Branch-Schutz“ unter „Offene technische Schulden“ entfällt.
- **Status:** gültig
- **Belegt:** Branch-Schutz von `main` per GitHub-API gelesen (ein Approval, `enforce_admins` aus, Pflicht-Checks `lint-and-types` und `rls-tests`); `docs/release.md`, `docs/runbook.md`, `docs/arbeitsweise.md`

### 2026-11-04 – Warnungen des Supabase Security Advisors bewusst akzeptiert

- **Entscheidung:** (Produkt-Lead) Nach Migration `0057` meldet der Security Advisor für Production keine Fehler und 29 Warnungen; sie werden akzeptiert. (1) 28 Warnungen „Signed-In Users Can Execute SECURITY DEFINER Function“: Die Funktionen sind Hilfsfunktionen der Zugriffsregeln oder Aktionen, die die App per `rpc` aufruft (Chat, Fragen-Thread, Kohorte, Trainer-Ansicht). Die Migrationen geben sie ausdrücklich für `authenticated` frei (die Hilfsfunktionen aus `0008` erst mit `0057`); ohne dieses Recht greifen die Zugriffsregeln nicht. Sie leiten ihr Ergebnis aus der angemeldeten Person ab. (2) Eine Warnung „Leaked Password Protection Disabled“: Die Plattform meldet nur per Magic Link an und hat keine Passwörter; die Einstellung im Dashboard ist Sache der Geschäftsführung.
- **Begründung:** Der Advisor erkennt nicht, ob eine Freigabe für Angemeldete gewollt ist. Die Warnungen zu Suchpfaden und zu Funktionen, die Nicht-Angemeldete aufrufen konnten, sind mit `0057` behoben.
- **Folgen:** Die Hilfsfunktionen könnten in ein Schema verschoben werden, das die API nicht anbietet; dann entfallen die Warnungen. Das gehört zu den technischen Schulden nach dem Pilot (Abschnitt unten). Technisch läuft die Prüfung eines Release-PRs mit dem Review-Agenten gegen `origin/main` statt mit `/pr-check` (`release.md`, Abschnitt 2); das ergänzt Punkt (1) des Eintrags „Releases ohne Zweitfreigabe“. Eine vollständige Prüfung jeder Funktion auf den Bezug zur angemeldeten Person gehört zur Nachprüfung durch Entwickler:innen (RLS-Policies und Hilfsfunktionen). Neue `SECURITY DEFINER`-Funktionen prüfen die angemeldete Person selbst oder über eine dieser Hilfsfunktionen.
- **Status:** gültig
- **Belegt:** `supabase db advisors --type security` gegen Production (nur lesend); Freigaben in den Migrationen `0024`, `0028`, `0030`, `0032`, `0034`, `0050` und `0057`; Aufrufe per `rpc` in `src/`

### 2026-11-06 – Praxisflow im Pilot: Uploads nur für die lernende Person

- **Entscheidung:** (Produkt-Lead) Dateien, die Lernende im Praxisflow hochladen (Arbeitsauftrag, Hilfen, Pläne, Prüfprotokoll), sieht in der Plattform nur die lernende Person selbst, weder andere Lernende noch Trainer:innen noch AfCJ admin. Lernende können eigene Dateien bis zum Abschluss des Auftrags löschen, danach nicht mehr. Erlaubt sind die Formate aus demo (`UPLOAD_FORMATE`: Bilder und PDF, CSV/Excel, bei Plänen zusätzlich DWG, DXF, GLB), höchstens 50 MB je Datei. Trainer:innen prüfen Prüfprotokoll und Pläne im Pilot am Gerät der Lernenden oder auf Papier.
- **Begründung:** Die Trainer:innen sind beim Prüfen vor Ort dabei; eine Sicht für weitere Personen bringt im Pilot keinen Nutzen und vergrößert den Datenschutzumfang. Bis zum Abschluss lassen sich falsche Dateien korrigieren, danach bleiben sie Teil der Zusammenfassung (SR-90).
- **Folgen:** Privater Bucket mit Pfad je lernender Person; Storage-Policies nur für die eigene `auth.uid()`; erreichbar sind die Dateien sonst nur über den Supabase-Zugang des Projekts. Die Datenschutzerklärung (Abschnitt „Uploads“) wird vor dem Einsatz ergänzt.
- **Status:** gültig
- **Belegt:** SR-88, `archiv/praxisflow-realbau.md` (Abschnitte 5.2 und 7)

### 2026-11-06 – Praxisflow im Pilot: Codewort, Einschätzung und automatische Verifizierung

- **Entscheidung:** (Produkt-Lead) (1) Trainer:innen geben an zwei festen Stellen mit einem Codewort frei: vor dem Zuschalten der Spannung (Kontrollieren) und vor ihrer Einschätzung (Bewerten). Es gibt ein Codewort je Kohorte für alle Gates; AfCJ admin kann es ändern. (2) Die Peer-Einschätzung wird nur mit der Rolle „Peer“ gespeichert, nicht mit der Person. (3) Im Pilot gibt es keinen eigenen Verifizierungsschritt, weder im Backend noch in der App. Beim Abschluss legt das System die Verifizierung selbst an, mit der Trainer:in des Praxistags (`field_job.instructor_id`) als Prüfer:in. (4) Nur ein K.-o.-Kriterium, das in der Trainer-Einschätzung mit 0 bewertet ist, verhindert die Verifizierung und damit die Anrechnung auf Teilschritte; Selbst- und Peer-Einschätzung blockieren nichts. (5) Ein eigenes Ergebnis „bestanden / nicht bestanden“ (SR-66) gibt es im Pilot nicht.
- **Begründung:** Prüfen und Bewerten finden im Pilot immer mit der Trainer:in vor Ort statt; das ersetzt die nachträgliche Verifizierung. Die Größenordnung (313 geplante Praxistage auf Production am 06.11.2026, gezählt nur lesend) wäre von Hand nicht zu verifizieren. Ein Codewort je Kohorte ist für die Trainer:innen am einfachsten.
- **Folgen:** Regel 6 in `CLAUDE.md` bleibt gültig: Nachweise entstehen weiter über eine Verifizierung, die hier das System anlegt. Ohne zugeordnete Trainer:in am Praxistag entsteht keine Verifizierung; Trainer:innen müssen vor der Praxisphase als Personen mit Rolle `trainer` angelegt und den Praxistagen zugeordnet sein. Was Lernende nach einem durchgefallenen K.-o.-Kriterium tun, regelt der Eintrag vom 2026-11-09. Die Verifizierung nach dem Pilot (automatisiert oder über eine Trainer-Ansicht) ist nicht entschieden.
- **Status:** gültig, außer Punkt (1) zu den Freigaben und der Pflicht zu drei Einschätzungen (ersetzt durch den Eintrag vom 2026-11-09 „Praxisflow nach dem Feedback der Trainer:innen“)
- **Belegt:** SR-03, SR-65, SR-66 (Stage Later), SR-89, `archiv/praxisflow-realbau.md` (Abschnitte 5 und 8)

### 2026-11-06 – Praxisflow: Trainer-Einschätzung nur mit Codewort im selben Schritt

- **Entscheidung:** (Produkt-Lead) Das Codewort der Trainer:in wird immer neu eingegeben; ohne Codewort wird keine Trainer-Einschätzung gespeichert. Technisch: Die Trainer:in gibt ihre Punkte ein und bestätigt am Ende mit dem Codewort, gespeichert wird beides in einem Aufruf (`fn_praxis_trainer_einschaetzen`). Es gibt keine gespeicherte Freigabe, nach der die lernende Person die Trainer-Einschätzung allein abgeben könnte. Das Gate vor dem Zuschalten der Spannung bleibt eine einmalige Freigabe (`fn_praxis_gate`).
- **Begründung:** Aus der Trainer-Einschätzung folgt die automatische Verifizierung (Eintrag oben). Eine gespeicherte Freigabe hätte nach einem Neuladen erlaubt, die Einschätzung ohne Trainer:in abzugeben.
- **Folgen:** Ergänzt den Eintrag „Codewort, Einschätzung und automatische Verifizierung“ vom selben Tag, Punkt (1).
- **Status:** gültig
- **Belegt:** Migrationen `0060`, `0061`; RLS-Tests `033`, `034`

### 2026-11-09 – Praxisflow nach dem Feedback der Trainer:innen

- **Entscheidung:** (Produkt-Lead) (1) Phasen nach Variante B: Informieren, Planen, Entscheiden, Ausführen (mit Messen), Kontrollieren (Messwerte deuten), Bewerten (Einschätzung). (2) Planen in der Reihenfolge Plan, Material und Werkzeuge, Arbeitsschritte; Arbeitsschritte lassen sich umsortieren. (3) Drei Codewort-Freigaben: Plan-Freigabe am Ende von Entscheiden, Zuschalten der Spannung, Trainer-Einschätzung; das Codewort wird jedes Mal neu eingegeben. Wer den Plan nach der Freigabe noch einmal ändert, braucht eine neue Freigabe. (4) Selbst- und Peer-Einschätzung sind optional, die Trainer-Einschätzung ist Pflicht. (5) Nur ein K.-o. in der Trainer-Einschätzung führt denselben Praxisauftrag zurück zu Informieren; Dateien und Verlauf bleiben. (6) Interaktionen im Praxisflow werden als Ereignisse ohne Inhalte gespeichert und täglich nur aggregiert ausgewertet. (7) Ein Praxisauftrag ist die Bearbeitung einer Praxisaufgabe durch eine lernende Person; an einem Praxistag können mehrere liegen.
- **Begründung:** Feedback-Gespräch mit den Trainer:innen am 09.11.2026 (Zusammenfassung in Notion, „Feedback zum Praxisflow“): Der Plan bestimmt das Material; ein Fehler im Plan soll vor dem Aufbau auffallen; Messen und Deuten getrennt prüfen das Verständnis.
- **Folgen:** Ersetzt im Eintrag „Codewort, Einschätzung und automatische Verifizierung“ vom 06.11.2026 die zwei Gates durch drei und die Pflicht zu drei Einschätzungen. Technisch: Plan-Freigabe in Migration `0062`; optionale Selbst- und Peer-Einschätzung und K.-o.-Rücksprung in `0063`; Ereignisprotokoll in `0064` mit Auswertung `scripts/sql/praxis_auswertung.sql`; Phasen nach Variante B in `0065` (Messen und Prüfprotokoll am Ende von Ausführen, Kontrollieren mit einer Deutung je Prüfpunkt als Pflicht, die Trainer:in sieht die Deutungen vor ihrer Einschätzung) (abgelegte Durchläufe unter `praxisflow.durchlaeufe`, kein Abschluss und keine Verifizierung beim K.-o.).
- **Status:** gültig
- **Belegt:** SR-64, SR-65, SR-89, SR-91, SR-92

### 2026-11-09 – Praxisflow: Fortschritt, Farben, Reflexion und nächster Schritt

- **Entscheidung:** (Produkt-Lead) (1) Fortschritt innerhalb einer Phase bleibt klein (Zähler und dünner Balken in Eco Deep Green); das Ende jeder Phase bekommt immer denselben großen Moment („… geschafft“, was als Nächstes kommt, ein Lime-Knopf). Freigaben der Trainer:in sind eine schlichte Bestätigung auf der Karte, kein großer Moment. (2) Farben nach dem visuellen Update vom 11./12.10.2026: Übergaben an andere Personen über Symbol und Bezeichnung; Peer neutral (weiß); Coral im Flow nur noch als kleines Badge „Trainer:in ist dran“ (Coral hell, dunkle Schrift) auf weißer Karte, keine Coral-Flächen mehr (Nachtrag 09.11.2026: Dosis); Nummern und Symbole neutral; K.-o.-Hinweise und gesunkene Punkte neutral; Fehlermeldungen in Rot wie in der Spezifikation (Fehler = Standard-Rot). Ein durchgefallenes K.-o.-Kriterium ist im Ergebnis mit Symbol und „nicht erfüllt“ markiert. (3) „Was machst du beim nächsten Mal anders?“ ist eine eigene Karte nach dem Ergebnis und Pflicht, auch nach einem K.-o. (4) Am Ende führt ein Hauptknopf zum nächsten offenen Praxisauftrag desselben Tages, sonst zurück zum Stundenplan; Drucken/PDF ist Nebenaktion.
- **Begründung:** Durchklicken auf Staging am 09.11.2026: Phasenabschlüsse fühlten sich nicht nach Erfolg an, Zwischenfreigaben dagegen schon; Lila für Peer und Coral für Warnungen wichen von der Bedeutung der Farben auf der übrigen Plattform ab; die optionale Reflexion ging unter; am Ende fehlte ein verbindlicher nächster Schritt.
- **Folgen:** SR-90 (Acceptance Check am 09.11.2026 ergänzt). Technisch: Migration `0066` (Reflexion Pflicht beim Abschluss), Oberfläche des Praxisflows.
- **Status:** gültig
- **Belegt:** SR-90, `design-specifications.md` (Abschnitt 1, Farbregeln im Praxis-Flow)

### 2026-11-09 – Praxisflow: einfacher Ablauf entfällt

- **Entscheidung:** (Produkt-Lead) Alle Praxisaufgaben laufen im geführten Ablauf; der frühere einfache Praxistag-Ablauf wird aus dem Code entfernt. Aufträge, die vorher im einfachen Ablauf bestätigt wurden, laufen ebenfalls im geführten Ablauf (keine Sonderanzeige). In Texten für Lernende heißt der einzelne Auftrag „Praxisauftrag“, der Tag „Praxistag“.
- **Begründung:** Alle Aufgaben haben dieselben sechs Phasen; ein zweiter Ablauf wäre nur Pflegeaufwand. Auf Production war vor dem Start der Praxiswochen ein Auftrag im alten Ablauf bestätigt.
- **Folgen:** Migration `0068` setzt alle Aufgabentypen auf `gefuehrt` (Spalte bleibt technisch); SR-64 am 09.11.2026 in Notion angepasst. Ersetzt den Punkt „Schalter erst am Ende der Woche entfernen“ aus dem Gespräch vom 09.11.2026.
- **Status:** gültig
- **Belegt:** SR-64, Migration `0068`

### 2026-11-09 – Home: eine Lage, ein Fokus, ein Call to Action

- **Entscheidung:** (Produkt-Lead) Home folgt festen Vorrangregeln (läuft jetzt, kommt heute, offen heute, Als Nächstes) und zeigt je Lage genau einen Fokus mit einem Call to Action. Abends heißt nach dem Stundenplan, ab 17 Uhr; Begrüßung „Guten Morgen“ bis 11 Uhr, „Hallo“ bis 17 Uhr, „Guten Abend“ ab 17 Uhr. Am Wochenende sind offene Selbstlern-Lektionen der vorangegangenen Woche der Fokus, sonst eine lockere Wochenend-Ansicht mit „Als Nächstes“. Selbstlern-Lektionen (SCORM) haben Vorrang vor Fachsprache, Fachsprache ist Zusatzangebot und nur Nebeninfo. Kein Hinweis auf verpasste Live-Termine, solange die Plattform die Teilnahme nicht zeitnah kennt. Die Woche (Theorie oder Praxis) ist keine eigene Dimension. „Als Nächstes“ ist immer sichtbar, auch neben der Praxistag-Karte (ersetzt die Regel vom 20.10.2026, die das als doppelt ausblendete).
- **Begründung:** Home reagierte nur in sechs Zuständen; viele reale Lagen fielen zufällig auf einen davon. Grundlage: Zählung der Tagesarten im Pilot (Miro-Board, Frame „Home - Zustände“).
- **Folgen:** SR-93; Umsetzung in `src/lib/home-tag.ts` und `src/app/(learner)/home/`.
- **Status:** gültig
- **Belegt:** SR-93

### 2026-11-10 – Sprache: ein Begriff je Sache

- **Entscheidung:** (Produkt-Lead) Für Texte an Lernende und Trainer:innen gilt die Begriffsliste in `design-specifications.md`, Abschnitt 1.3. Dabei: Lerngruppe heißt „Kohorte“; das Papier-Dokument heißt weiter „Arbeitsauftrag“; Prüfungen durch Akademie oder Trainer:in heißen „bestätigt“ statt „verifiziert“; Absender ist „Academy for Climate Jobs“. Praxisaufgabe = Vorlage, Praxisauftrag = Bearbeitung; Live-Unterricht für alles Live; erledigt, abgeschlossen, geschafft, angerechnet je mit eigener Bedeutung.
- **Begründung:** Inventar aller Oberflächentexte am 10.11.2026: fünf Namen für den Praxisauftrag, drei für Live, mehrere für Selbstlernen und für „fertig“.
- **Folgen:** Texte angeglichen; neue Texte folgen der Liste. Meldungen aus Datenbankfunktionen werden angepasst, wenn die jeweilige Funktion das nächste Mal ersetzt wird.
- **Status:** gültig
- **Belegt:** `design-specifications.md` Abschnitt 1.3

### 2026-11-26 – Unterlagen: direkt unter dem Titel, erkennbar in Stundenplan und Home

- **Entscheidung:** (Produkt-Lead) Der Abschnitt „Unterlagen“ steht bei allen Lektionsarten direkt unter dem Titel, je Datei mit Titel, „Format · Größe“ und eigenem Knopf „Herunterladen“; „Vorschau“ ist Nebenaktion. Das löst die Kacheln ohne Download-Knopf (Entscheidung Geschäftsführung 2026-10-12) ab. Im Stundenplan zeigt die Tagesansicht einen eigenen Knopf „Unterlagen“ im Live-Block und neben der Selbstlern-Leiste, die Wochenansicht ein Hinweis-Symbol, und dort springt ein Termin mit Unterlagen beim Tippen direkt zum Abschnitt (im Live-Fenster weiter in den Live-Raum); Home zeigt den Knopf neben der Hauptaktion der Fokus-Karte. Der Knopf im Block der Tagesansicht ist eine bewusste Ausnahme von „genau eine Aktion je Termin“ (2026-10-11), damit die Unterlagen auch im Live-Fenster erreichbar sind. Downloads werden nicht erfasst; „heruntergeladen“ gilt nur in der Browser-Sitzung. Eine Druckansicht nativer Lektionen ist nicht Teil davon (in Notion nur als Vorschlag geführt).
- **Begründung:** Im Pilot lernen die Lernenden mit Ausdrucken (UN-66) und fanden Unterlagen oft erst, nachdem man sie gezeigt hatte (UN-72); der Stundenplan ist der häufigste Einstieg. Die Kacheln erfüllten zudem den Acceptance Check von SR-68 (Format, Größe, Download-Knopf) nicht.
- **Folgen:** Acceptance Check von SR-68 in Notion ergänzt. Rechte und Lektionsseite zeigen Unterlagen schon heute auch nach Termin und Abschluss (nur lesend auf Production geprüft); ob Unterlagen eines Live-Termins zusätzlich in der zugehörigen Selbstlern-Lektion („Wissen festigen“) erscheinen sollen, klärt das Learning Design (Asana-Karte „Wann gilt ein Live-Termin als erledigt …“). Umsetzung in `materialien-liste.tsx`, `src/lib/queries/schedule.ts`, `src/app/(learner)/schedule/` und `src/app/(learner)/home/`; Beschreibung in `design-specifications.md` §2.2 und §2.4.
- **Status:** gültig
- **Belegt:** SR-68

### 2026-11-26 – Fragen-Thread auf Production aus, per Schalter

- **Entscheidung:** (Produkt-Lead) Der Fragen-Thread in Lektionen (SR-74) ist auf Production aus. Der serverseitige Schalter `FRAGEN_THREAD=aus` blendet ihn unabhängig von `lesson.chat_aktiv` aus und lehnt Schreiben, Antworten und Löschen ab, auch an neu angelegten Live-Lektionen (Trigger aus `0054`). Ohne Variable gilt `chat_aktiv` wie bisher; in Vercel wird der Schalter nur für Production gesetzt, Staging bleibt je Lektion schaltbar. Vorhandene Beiträge bleiben gespeichert. Zusätzlich wurde `chat_aktiv` auf Production an allen Lektionen ausgeschaltet (Probelauf mit ROLLBACK, danach mit Freigabe).
- **Begründung:** Der Thread wurde im Pilot kaum genutzt und soll auf Production nicht mehr erscheinen. Das Ausschalten per Daten allein hält nur bis zum nächsten Import, weil `0054` neue Live-Lektionen einschaltet.
- **Folgen:** Acceptance Check von SR-74 in Notion ergänzt, Stage Later. Der Schalter wirkt in der App; ein direkter Aufruf der Datenbank-API bleibt über `chat_aktiv` und RLS geregelt. Beschreibung in `fragen-thread.md`, `runbook.md` (Variablen) und `release.md` (Schalter-Checkliste).
- **Status:** gültig
- **Belegt:** SR-74

### 2026-11-26 – Dauer der Anmeldung und Abmelden nur auf dem aktuellen Gerät

- **Entscheidung:** (Produkt-Lead) In Production endet eine Anmeldung nach 14 Tagen ohne Nutzung und spätestens 30 Tage nach dem Login (Supabase: Inactivity timeout 336 Stunden, Time-box 720 Stunden); „Single session per user“ bleibt aus, Laptop und Handy dürfen gleichzeitig angemeldet sein. Staging bleibt ohne Begrenzung. „Abmelden“ beendet nur die Sitzung auf dem aktuellen Gerät.
- **Begründung:** Login per Einmallink ist ein Faktor; NIST SP 800-63-4 (AAL1) verlangt dafür eine erneute Anmeldung spätestens nach 30 Tagen, ein Inaktivitäts-Timeout ist dort freiwillig. Strengere Werte (Stunden statt Tage) hätten für Lernende auf dem Handy praktisch ein tägliches Login per Mail bedeutet. Auf der Plattform liegen keine besonderen Kategorien personenbezogener Daten. Bisher meldete „Abmelden“ alle Geräte ab (Supabase-Standard „global“).
- **Folgen:** Werte nur im Dashboard (`runbook.md`, Abschnitt 7), nicht im Code; Datenschutzerklärung und TOM (`verarbeitungsverzeichnis.md`) nennen die Dauer. Eine kürzere Dauer nur für Trainer:innen, die künftig Ergebnisse je Person sehen (SR-100), ginge nur über eigene Logik in der App und ist nicht Teil davon.
- **Status:** gültig
- **Belegt:** SR-99

### 2026-11-27 – Fachsprache als Warm-up, „erledigt“ gespeichert

- **Entscheidung:** (Produkt-Lead) Die Fachsprache-Einheit des Tages steht zu Beginn des Tages: Tagesansicht als erste Zeile „Zum Start: Fachsprache“ über dem Zeitraster, Wochenansicht in der Zeile „Start“, Home vor dem Live-Termin. Wer sie bis zum Ende durcharbeitet, ist in der Datenbank als „erledigt“ gespeichert (einmal je Person und Einheit), damit der Haken auf allen Geräten erscheint. Den Stand sieht nur die Person selbst; Trainer:innen nicht.
- **Begründung:** Sprache ist im Pilot eine Hürde (3 von 8 finden die Wörter zu schwer); als Einstieg in den Unterrichtstag soll die Einheit sichtbar vorne stehen statt in „Flexibel“. Ein Haken nur im Browser hätte auf dem zweiten Gerät gefehlt.
- **Folgen:** Löst „Fachsprache steht mit in Flexibel“ (2026-10-17) und den Satz „speichert keinen Lernstand“ aus SR-84 ab. Migration 0074 mit eigener Tabelle; kein `unit_progress`, keine `competency_evidence` (Regel 6). Datenschutzerklärung und Verarbeitungsverzeichnis nennen den Stand.
- **Status:** gültig
- **Belegt:** SR-84

### 2026-11-27 – Fachsprache auf Production eingeschaltet

- **Entscheidung:** (Produkt-Lead) Der Schalter `FACHSPRACHE_EINHEIT` steht in Vercel in allen Umgebungen auf `an`, auch in Production. Lernende sehen veröffentlichte Fachsprache-Einheiten; Entwürfe bleiben unsichtbar.
- **Begründung:** Die Fachsprache-Einheiten sind auf Production veröffentlicht; Warm-up, Vokabelklick und Glossar bauen auf ihnen auf und sollen mit dem nächsten Release ohne weiteren Schaltvorgang sichtbar sein.
- **Folgen:** Löst „für Production aus“ aus dem Eintrag vom 2026-10-16 ab. Stand des Schalters je Umgebung in `umgebungen.md`. Das Vorlesen nutzt auch auf Production alle Stimmen des Browsers; das hat die Geschäftsführung am 18.10.2026 entschieden (O4, `archiv/datenschutz-offene-punkte.md`), die Datenschutzerklärung nennt es im Abschnitt „Fachsprache-Übungen“.
- **Status:** gültig
- **Belegt:** SR-84

### 2026-11-27 – Vokabelklick aus den Fachsprache-Einheiten des Moduls, Glossar der Woche

- **Entscheidung:** (Produkt-Lead) Fachwörter werden einmal gepflegt, in den Wortkarten der Fachsprache-Einheiten, und dreifach genutzt: Einheit, Vokabelklick (SR-24) und Glossar der Woche (SR-101). Der Vokabelklick markiert in nativen Selbstlern-Lektionen die Wörter aller veröffentlichten Einheiten des Moduls; weitere Schreibweisen kommen aus der neuen optionalen Excel-Spalte „Formen“. Das Glossar druckt die Wörter einer Stundenplan-Woche alphabetisch, ohne Bilder.
- **Begründung:** Lernende wünschen Worterklärungen (3 von 8 finden die Wörter zu schwer, 7 von 8 übersetzen selbst) und lernen auf Papier (UN-66). Keine doppelte Pflege für die Learning Designer.
- **Folgen:** Keine Migration (zusätzliches Feld `formen` im JSON ist erlaubt). Markiert wird nur, was genau so im Lektionstext steht; SCORM-Pakete im Player (auch H5P) bekommen keine Markierung. Kein Tracking von Klicks oder Drucken.
- **Status:** ersetzt durch „2026-12-02 – Vokabelklick nur aus der Vokabelquelle, Sprachtrainer statt Glossar der Woche“
- **Belegt:** SR-24, SR-101

### 2026-11-27 – YouTube-Videos in Lektionen mit Zwei-Klick

- **Entscheidung:** (Produkt-Lead) YouTube-Videos laufen direkt in der Lektion, unter dem Lektionsinhalt im Abschnitt „Video“. Angelegt werden sie wie andere Links (Link-Eintrag an der Lektion, `scripts/sql/lernmaterial_anlegen.sql`); eine YouTube-Adresse wird automatisch als Video gezeigt. Bis zum Klick auf „Video laden“ wird nichts von YouTube geladen; danach läuft das Video über youtube-nocookie.com mit Untertiteln (Deutsch bevorzugt). „Auf YouTube öffnen“ bleibt als Alternative.
- **Begründung:** Learning Design nutzt Erklärvideos; Lernende sollen sie ohne Wechsel der Seite und mit Untertiteln sehen (Sprachhürde). Ohne Klick keine Datenübertragung an Google, damit keine Einwilligung vorab nötig ist.
- **Folgen:** Keine Migration. YouTube-Links stehen nicht mehr in „Unterlagen“ und zählen im Stundenplan und auf Home nicht als Unterlage. Datenschutzerklärung (Abschnitt „Videos von YouTube“) und Verarbeitungsverzeichnis (Tätigkeit 6a) nennen die Einbindung; nicht rechtlich geprüft. Kein Tracking, wer ein Video lädt. Massen-Anlage per Excel-Import ist eine eigene Asana-Karte.
- **Status:** gültig
- **Belegt:** SR-102

### 2026-11-27 – Wartungsseite per Schalter umgesetzt

- **Entscheidung:** (Geschäftsführung 18.10.2026, umgesetzt 27.11.2026) Die App lässt sich im Notfall vom Netz nehmen: Mit `WARTUNG=an` in Vercel Production und neuem Deployment beantwortet die Middleware jede Anfrage mit einer festen Wartungsseite (Status 503). Impressum, Datenschutz und Barrierefreiheit bleiben erreichbar.
- **Begründung:** Bei einem Datenschutzvorfall (Runbook Abschnitt 6) muss die Geschäftsführung die App ohne Entwickler:in abschalten können. Die Wartungsseite ist fertiges HTML ohne Login und ohne Datenbank, damit sie auch steht, wenn der Fehler dort liegt. Die Pflichtseiten laufen wie bisher (SR-60); ihre Umleitung auf /login für geschützte Seiten ist im Wartungsfall bewusst durch die Wartungsseite ersetzt.
- **Folgen:** Schalter in `src/lib/schalter.ts`, Seite in `src/lib/wartungsseite.ts`, Prüfung in `middleware.ts`. Kein Verhalten im Alltag (Production `WARTUNG=aus`). Betriebsthema ohne SR.
- **Status:** gültig
- **Belegt:** keine SR (Betrieb)

### 2026-11-30 – Trainer-Rechte aus Migration 0032 bleiben, Ausbau für die Trainer-Übersicht

- **Entscheidung:** (Produkt-Lead) Die Rechte aus 0032 bleiben bestehen, obwohl SR-82 (Praxisberichte prüfen) entfällt: Trainer:innen lesen für Kohorten mit eigenem Termin Kohorte, Plan, Einschreibungen, Praxisaufträge und Praxisberichte und dürfen Anwesenheit und Bestätigungen anlegen. Sie werden für eine geplante Trainer-Übersicht ausgebaut.
- **Begründung:** Die Trainer-Übersicht braucht diese Rechte; sie zurückzunehmen und kurz danach neu einzuführen wäre doppelte Arbeit.
- **Folgen:** Keine Migration. `access-matrix.md` beschreibt die Trainer-Spalte nach dem Code. Umfang und Termin der Trainer-Übersicht stehen in Asana; neue Rechte (etwa Lernfortschritt lesen) brauchen eine SR und eine Migration mit RLS-Test.
- **Status:** gültig
- **Belegt:** `0032_trainer_anwesenheit_pruefung.sql`; `access-matrix.md`

### 2026-11-30 – Demo-SCORM-Zuordnungen auf Production entfernt

- **Entscheidung:** (Produkt-Lead) Die 9 Zuordnungen des Platzhalter-Pakets „DEMO (temporär)“ zu unveröffentlichten Selbstlern-Lektionen werden auf Production gelöscht (nur die Zeilen in `scorm_package`). Lektionen, Termine und Fortschritt bleiben. Auf Staging bleiben die Zuordnungen als Testdaten.
- **Begründung:** Die Zuordnungen waren nur für die Demo gedacht; ohne sie kann eine dieser Lektionen nicht versehentlich mit dem Platzhalter veröffentlicht werden. Keine andere Tabelle verweist auf `scorm_package`.
- **Folgen:** Die Zip-Datei des Platzhalters bleibt im Speicher, ohne Zuordnung. Echte Pakete für diese Lektionen kommen wie gewohnt über `scorm-einspielen.md`.
- **Status:** gültig
- **Belegt:** **aus Projektdoku übernommen** (Datenänderung auf Production mit Probelauf und Freigabe der Produkt-Lead, nicht im Repo)

### 2026-11-30 – Fragen-Thread aus der Datenschutzerklärung, Beiträge auf Production gelöscht

- **Entscheidung:** (Produkt-Lead) Der Fragen-Thread in Lektionen wird vorerst nicht genutzt. Die 3 auf Production gespeicherten Beiträge werden gelöscht, und der Abschnitt „Fragen und Antworten zu Lektionen“ fällt aus der Datenschutzerklärung.
- **Begründung:** Die Datenschutzerklärung soll nur beschreiben, was die Plattform tatsächlich verarbeitet. Ohne gespeicherte Beiträge und bei ausgeschaltetem Thread gibt es dazu nichts mehr zu erklären.
- **Folgen:** Der Code des Threads bleibt; der Schalter `FRAGEN_THREAD=aus` bleibt auf Production (`umgebungen.md`). Wird der Thread auf Production wieder eingeschaltet, muss vorher die Datenschutzerklärung ergänzt werden. Verarbeitungsverzeichnis Tätigkeit 5 nennt nur noch den Kohorten-Chat.
- **Status:** gültig
- **Belegt:** `src/app/(rechtliches)/datenschutz/page.tsx`; Datenänderung auf Production mit Probelauf und Freigabe der Produkt-Lead (nicht im Repo)

### 2026-11-30 – Konten im Supabase-Dashboard, keine Einladungsmail

- **Entscheidung:** (Produkt-Lead) Konten für Lernende und Trainer:innen werden im Supabase-Dashboard angelegt („Create new user“ mit „Auto Confirm User“). Einladungslinks aus dem Dashboard und `scripts/invite-learner.mjs` werden nicht benutzt. Lernende und Trainer:innen melden sich selbst per Magic Link an.
- **Begründung:** Einladungslinks funktionieren in der App nicht: Der Rückkehrpunkt `src/app/auth/callback` liest nur den Parameter `code`.
- **Folgen:** Ablauf in `lernende-anlegen.md`; Hinweis im Runbook, Abschnitt 7.
- **Status:** gültig
- **Belegt:** `src/app/auth/callback/route.ts`; `lernende-anlegen.md`

### 2026-12-02 – Flashcard-Warm-up: Kartenzahl statt Dauer, Vorrang vor der Einheit alter Form

- **Entscheidung:** (Produkt-Lead) Stundenplan und Home zeigen beim Flashcard-Warm-up die Zahl der Karten („Zum Start: Fachsprache · 8 Karten“) statt Minuten. Hat ein Tag ein veröffentlichtes Warm-up, erscheint dort keine Fachsprache-Einheit alter Form (SR-84, ergänzt 02.12.2026). Das Warm-up nutzt denselben Schalter `FACHSPRACHE_EINHEIT`.
- **Begründung:** Ein Warm-up hat keine eigene Dauer (`warmup` in 0076 hat kein solches Feld); die Kartenzahl ergibt sich aus der Liste und legt das Learning Design fest.
- **Folgen:** Kein neues Feld und kein neuer Schalter. Den Knopf „Glossar der Woche“ ersetzt der Knopf „Sprachtrainer“ (Eintrag „2026-12-02 – Sprachtrainer je Modul“).
- **Status:** gültig; Beschriftung ersetzt durch „2026-12-07 – Home: Wörter von heute in Dein Tag“
- **Belegt:** `src/lib/fachsprache-einstiege.ts` (`einstiegeZusammen`), `src/app/(learner)/schedule/fachsprache-chip.tsx`, `src/components/fachsprache/einstieg-kaestchen.tsx`; `fachsprache.md`

### 2026-12-02 – Vokabelklick nur aus der Vokabelquelle, Sprachtrainer statt Glossar der Woche

- **Entscheidung:** (Produkt-Lead) Der Vokabelklick (SR-24) liest nur die Vokabelquelle (0076), nicht zusätzlich die Fachsprache-Einheiten alter Form. SR-101 wird zum Sprachtrainer je Modul auf der Programmseite umgeschrieben (Flashcards aller veröffentlichten Warm-ups, zufällige Reihenfolge, Filter nach Woche und Tag, Üben ohne Speichern, Druckliste); der Knopf „Glossar der Woche“ entfällt dann.
- **Begründung:** Neue Inhalte entstehen ab Modul IV nur noch in der Vokabelquelle; die Kohorte in Modul II ist durch. Das tägliche Warm-up mit „erledigt“ bleibt im Stundenplan, der Sprachtrainer ist freies Üben.
- **Folgen:** In Modul II gibt es keine Markierung mehr. Das Glossar der Woche ist entfernt; an seiner Stelle steht der Sprachtrainer (Eintrag „2026-12-02 – Sprachtrainer je Modul“).
- **Status:** gültig
- **Belegt:** `src/lib/vokabelklick-quelle.ts`; SR-101 in Notion und `requirements.md`

### 2026-12-02 – Sprachtrainer je Modul: Platz und Einstiege

- **Entscheidung:** (Produkt-Lead) Der Sprachtrainer (SR-101) steht als eigene Karte direkt auf der Programmseite unter der Karte des gewählten Moduls, gut erkennbar beim Öffnen und nicht erst im Seitenpanel. (Platz ersetzt durch „2026-12-02 – Sprachtrainer als Streifen in der Modul-Karte“; die Einstiege gelten weiter.) Weitere Einstiege: ein Knopf am Ende des Warm-ups und ein Knopf „Sprachtrainer“ in der Wochenansicht des Stundenplans statt „Glossar der Woche“, gefiltert auf die Woche. Keine Einstiege auf Home und in der Hauptnavigation.
- **Begründung:** Wer gerade das Warm-up beendet hat, ist im Thema; der Stundenplan-Knopf hält den gewohnten Platz des Glossars und die Druckliste der Woche einen Klick entfernt.
- **Folgen:** Keine Migration. Das Glossar der Woche (Seite, Abfrage, Regeln) ist entfernt; die Druckliste lebt im Sprachtrainer. Berührt eine Woche zwei Module, öffnet der Stundenplan-Knopf das Modul des ersten Warm-up-Tags (mit dem Bauplan vorgelegt und von der Produkt-Lead freigegeben, 02.12.2026).
- **Status:** ersetzt durch „2026-12-07 – Alte Einstiege aufgeräumt“ (außer dem Knopf am Warm-up-Ende)
- **Belegt:** `src/lib/sprachtrainer.ts`, `src/app/(learner)/fachsprache/sprachtrainer/`, `src/app/(learner)/content/sprachtrainer-streifen.tsx`, `src/app/(learner)/schedule/page.tsx`; `fachsprache.md`

### 2026-12-02 – Sprachtrainer als Streifen in der Modul-Karte

- **Entscheidung:** (Produkt-Lead) Der Einstieg in den Sprachtrainer sitzt nicht als eigene Karte unter der Modul-Karte, sondern als farbiger Streifen unten in der Modul-Karte (Kacheln und Links darüber bleiben unverändert). Verworfen: vierte Kachel „Wörter“ (zu unauffällig, mobil zu eng) und eigene Karte zwischen Modulpfad und Modul-Karte.
- **Begründung:** Der Sprachtrainer gehört sichtbar zum gewählten Modul; als eigene Karte weiter unten wirkte er abgesetzt.
- **Folgen:** Keine Migration, kein neues Token. Die Modul-Karte wird um den Streifen länger, nur wenn das Modul Wörter hat.
- **Status:** ersetzt durch „2026-12-07 – Alte Einstiege aufgeräumt“
- **Belegt:** `src/app/(learner)/content/sprachtrainer-streifen.tsx`, `src/app/(learner)/content/tracking-karte.tsx` (mit SR-111 entfernt); `fachsprache.md`

### 2026-12-03 – Prüfungsfragen: Pool an der Selbstlern-Lektion, Lösung nur über Funktionen

- **Entscheidung:** (Produkt-Lead, Vorschläge vom 02.12. auf der Notion-Seite „Prüfungsfragen Modul 4“) Der Fragenpool hängt an der Selbstlern-Lektion des Tages, nicht an der Live-Lektion. Der erste bestandene gewertete Durchgang schließt sie ab (`unit_progress`); gewertet werden höchstens drei Durchgänge, bis einschließlich des ersten bestandenen; ein Durchgang zählt erst vollständig und wird bis dahin mit denselben Fragen fortgesetzt. Technisch (SR-105): Lernende lesen `pruefungsfrage` nicht direkt, Fragen ohne Lösung und die Rückmeldung kommen nur über `fn_pruefung_durchgang_fragen` und `fn_pruefung_antworten`; Ziehung, Bewertung und Abschluss rechnet die Datenbank. Lernende dürfen `unit_progress` einer Lektion mit Prüfung nicht mehr selbst auf `abgeschlossen` setzen.
- **Begründung:** Die Live-Lektion zählt schon über die Anwesenheit; an der Selbstlern-Lektion liegt der asynchrone Teil. Läge die richtige Option in einer lesbaren Tabelle oder entschiede der Browser über das Bestehen, ließe sich die Prüfung über die API umgehen.
- **Folgen:** Migration `0077`, Policies `unit_progress_learner_write/_update` ersetzt. Beantwortete Fragen sind inhaltlich gesperrt (neue Fragen-ID nötig), Erklärungen bleiben korrigierbar. Der Plan-Import legt die Selbstlern-Lektion je Theorietag schon an; der Fragen-Import veröffentlicht sie.
- **Status:** gültig
- **Belegt:** `supabase/migrations/0077_pruefung.sql`, `supabase/tests/database/048_pruefung.test.sql`, `src/lib/pruefung.ts`

### 2026-12-03 – Prüfungsfragen: Auswertung nur aggregiert, Lernziel-ID Pflicht, Trainer-Sicht ohne Ansicht, Löschfrist

- **Entscheidung:** (Produkt-Lead) Das Team wertet Prüfungsfragen nur zusammengefasst aus (je Prüfung, Frage, Lernziel und Tag; ohne Personen und ohne Antworttexte), mit `scripts/sql/pruefung_auswertung.sql`; Teamkonten, Trainer:innen und Admins zählen nicht mit. Im Import ist die Lernziel-ID je Frage Pflicht und muss aus demselben Kurs stammen (Wunsch des Learning Designs, damit die Auswertung je Lernziel vollständig ist). Trainer:innen dürfen Durchgänge der Lernenden ihrer Kohorten technisch lesen (0077); eine Ansicht dafür gehört zur Trainer-Ansicht und ist nicht Teil der Prüfungsfragen. Einzelantworten und Durchgänge werden nach der Auswertung des Pilots gelöscht, spätestens zwölf Monate nach Ende der Qualifizierung; der Lektionsabschluss bleibt als Nachweis.
- **Begründung:** Die Evaluation braucht Häufigkeiten, keine Einzelpersonen. Ohne Lernziel ließe sich eine schwache Frage keinem Lernziel zuordnen. Wer als Trainer:in zugeordnet ist, wird für die Trainer-Ansicht erst geklärt.
- **Folgen:** Keine Migration. Datenschutzerklärung (Abschnitt „Prüfungsfragen“, automatisierte Entscheidungen) und `verarbeitungsverzeichnis.md` Abschnitt 3b beschreiben das; rechtliche Prüfung des Texts: siehe Asana.
- **Status:** teilweise ersetzt durch „2026-12-07 – Teilschritte statt Lernziele“ (Lernziel-ID entfällt, Auswertung je Teilschritt); der Rest gilt
- **Belegt:** `scripts/sql/pruefung_auswertung.sql`, `scripts/import-plan/pruefungen.mjs` (Test `pruefungen.test.mjs`), `src/app/(rechtliches)/datenschutz/page.tsx`, `verarbeitungsverzeichnis.md`

### 2026-12-03 – Flashcard: Hinweis statt Bild

- **Entscheidung:** (Produkt-Lead, SR-84 und SR-101 in Notion ergänzt) Hat ein Wort kein Bild oder lädt das Bild nicht, zeigt die Vorderseite der Flashcard eine weiße Fläche mit Symbol im Kreis und „Zu diesem Wort gibt es kein Bild.“. Verworfen: eine kleine Zeile unter dem Wort.
- **Begründung:** Karten mit und ohne Bild sehen gleich aufgebaut aus; ein kaputtes Bild zeigt kein Browser-Symbol mehr.
- **Folgen:** Keine Migration, kein neues Token. Gilt im Warm-up und im Sprachtrainer; die Fachsprache-Einheit alter Form und der Vokabelklick bleiben unverändert.
- **Status:** gültig
- **Belegt:** `src/components/fachsprache/flashcard.tsx`, `src/components/fachsprache/karten-bild.tsx`; `design-specifications.md`, `fachsprache.md`

### 2026-12-03 – Vokabel-Bilder: Bildquelle als Text unter dem Bild

- **Entscheidung:** (Produkt-Lead, SR-104, SR-84, SR-101, SR-24) Zu einem Vokabel-Bild kann eine Bildquelle als Text gepflegt werden (Spalte „Bildquelle“ im Tab Vokabeln der Import-Vorlage), etwa für Fotos mit Lizenz CC BY-SA. Sie steht klein unter dem Bild in Warm-up, Sprachtrainer und Vokabelklick. Verworfen: Bildquellen nur im Tab „Bildquellen“ der Vorlage (wird nicht importiert, also nicht sichtbar), eine eigene Seite mit Bildnachweisen.
- **Begründung:** Die Learning Designer nutzen für Modul IV Fotos, deren Lizenz eine Quellenangabe verlangt.
- **Folgen:** Migration `0079` (Spalte `vokabel.bild_quelle`, nur mit Bild, höchstens 300 Zeichen); eine geänderte Bildquelle setzt Warm-ups wie jede sichtbare Änderung auf Entwurf. Die Zieldatenbank des Vokabel-Imports braucht 0079.
- **Status:** gültig
- **Belegt:** `supabase/migrations/0079_vokabel_bildquelle.sql`, `supabase/tests/database/050_vokabel_bildquelle.test.sql`, `scripts/import-plan/vokabeln.mjs`, `src/components/fachsprache/karten-bild.tsx`; SR-104, SR-84, SR-101, SR-24 in Notion und `requirements.md`

### 2026-12-03 – Prüfungsfragen: fünf Optionen und Bilder in Frage und Optionen

- **Entscheidung:** (Produkt-Lead, SR-105) Eine Prüfungsfrage hat 3 bis 5 Antwortoptionen. Zur Frage und (am selben Tag ergänzt) zu jeder Antwortoption kann ein Bild oder eine Grafik gehören, mit Pflicht-Bildbeschreibung und optional Bildquelle (wie Vokabel-Bilder). Das Bild der Frage steht über dem Fragetext; eine Option hat Text, Bild oder beides, ohne Text ist die Bildbeschreibung ihr Name. Vergrößern bei Optionen über einen eigenen Knopf, damit Antippen zum Ansehen nicht die Option wählt. Bildquelle je Option in eigener Spalte. Bilder einer beantworteten Frage bleiben fest wie Fragetext und Optionen. Verworfen: Text bei Bild-Optionen als Pflicht (reine Bild-Optionen wären unmöglich), eine gemeinsame Bildquelle für alle Optionen, Bild als Link oder eingebettete Datei in der Excel.
- **Begründung:** Die Learning Designer brauchen für Modul IV Fragen zu Schaltplänen und Grafiken und an einzelnen Stellen fünf Optionen.
- **Folgen:** Migrationen `0080` (Frage) und `0081` (Optionen); Bilder liegen im Bucket `fachsprache-bilder` unter `pruefungen/<programme_id>/` und werden von AfCJ admin hochgeladen, der Import prüft nur, ob sie da sind. Lernende bekommen einen signierten Link (zwei Stunden gültig, weil alle Fragen eines Durchgangs beim Start geladen werden) nur für Bilder aktiver Fragen lesbarer Lektionen. Die Zieldatenbank des Prüfungs-Imports braucht 0080 und 0081.
- **Status:** gültig
- **Belegt:** `supabase/migrations/0080_pruefung_optionen_bild.sql`, `supabase/tests/database/051_pruefung_optionen_bild.test.sql`, `supabase/migrations/0081_pruefung_optionen_bilder.sql`, `supabase/tests/database/052_pruefung_optionen_bilder.test.sql`, `scripts/import-plan/pruefungen.mjs`, `src/app/(learner)/content/[lessonId]/pruefung-abschnitt.tsx`; SR-105 in Notion und `requirements.md`

### 2026-12-03 – Kohorten-Chat: Reaktionen nur als Summe, Antworten, eine angeheftete Nachricht je Kanal

- **Entscheidung:** (Produkt-Lead, SR-106) Drei feste Reaktionen (👍, „Danke“, „Ich auch“) an Nachrichten beider Kanäle; angezeigt wird nur die Anzahl je Reaktion, die eigene hervorgehoben, nicht wer reagiert hat. Reagieren darf, wer im Treffpunkt schreiben darf, auch auf Ankündigungen. Antworten auf eine Nachricht nur im Treffpunkt, eine Ebene. Trainer:innen der Kohorte und das Team heften je Kanal höchstens eine Nachricht an. Home zeigt die angeheftete bzw. neueste Ankündigung und die Zahl neuer Nachrichten im Treffpunkt. In der App stehen immer alle drei Reaktionen unter einer Nachricht (nicht nur gesetzte hinter einem „+“), die Home-Karte steht unter „Dein Tag“, auch am freien Tag. Verworfen: Reaktionen mit Namen, mehrere angeheftete Nachrichten, nur eine Zahl auf Home.
- **Begründung:** Im Pilot Modul II haben 6 von 8 Lernenden nie im Chat geschrieben; Reaktionen sind ein kleiner erster Schritt, angeheftete Impulse geben dem Chat einen Anlass, Home macht ihn sichtbar. Nur Summen halten den Personenbezug klein.
- **Folgen:** Migration `0078` (neue Tabelle `chat_reaktion`, zwei Spalten an `chat_nachricht`, Funktionen). Reaktionen gelöschter Nachrichten und gelöschter Personen werden entfernt (`loeschweg.md`). Die Datenschutzerklärung nennt Reaktionen, bevor sie auf Production sichtbar sind.
- **Status:** gültig; Home-Karte ersetzt durch „2026-12-07 – Alte Einstiege aufgeräumt“
- **Belegt:** `supabase/migrations/0078_chat_reaktion_antwort_anheften.sql`, `supabase/tests/database/049_chat_reaktion_antwort_anheften.test.sql`, `src/components/chat/kohorten-chat.tsx`, `src/app/(learner)/home/chat-karte.tsx`; SR-106 in Notion und `requirements.md`

### 2026-12-07 – Alte Einstiege aufgeräumt (Sprachtrainer und Chat über die Lernhilfen-Leiste)

- **Entscheidung:** (Produkt-Lead, SR-108) Der Sprachtrainer hat keinen eigenen Einstieg mehr im Stundenplan und auf der Programmseite, Home zeigt keine Chat-Karte mehr; beides erreichen Lernende über die Lernhilfen-Leiste (SR-107). Der Knopf am Warm-up-Ende bleibt. Die Kachel „Kompetenzen“ der Modul-Karte bleibt die Kennzahl an der Stelle des Streifens. Nach dem Ende aller Module öffnet „Wörter üben“ das letzte geplante Modul, damit der Einstieg nicht wegfällt.
- **Begründung:** Ein fester Ort für Lernhilfen statt verstreuter Einstiege; Home wird ruhiger (Vorschlag Design, als SR-107 bis SR-110 geschnitten am 04.12.2026).
- **Folgen:** Keine Migration. Home spart die Abfragen der Chat-Karte (vier je Aufruf), die Programmseite die Wortzählung. Alte Adressen des Sprachtrainers funktionieren weiter.
- **Status:** gültig
- **Belegt:** `src/app/(learner)/schedule/page.tsx`, `src/app/(learner)/content/page.tsx`, `src/app/(learner)/home/page.tsx`, `src/lib/programm.ts`, `src/lib/queries/modul.ts`, `src/app/(learner)/layout.tsx`; SR-108 in Notion und `requirements.md`

### 2026-12-07 – Sprachtrainer mit Reitern, Startlogik und Erledigt im Reiter „Heute“

- **Entscheidung:** (Produkt-Lead, SR-110) Statt der Filter-Chips für Wochen und Tage hat der Sprachtrainer drei Reiter: „Heute“, „Diese Woche“, „Modul“, jeweils nur mit Wörtern des geöffneten Moduls. Ohne Reiter in der Adresse wählt die Seite selbst (Heute, wenn nicht erledigt; sonst Woche; sonst Modul). Wer im Reiter „Heute“ bis zur letzten Karte kommt, hat die Warm-ups des Tages erledigt. Die Druckliste ist eine dreispaltige Tabelle. Alte Adressen mit `woche`/`tag` zeigen weiter ihre Auswahl ohne gewählten Reiter. Der Knopf am Warm-up-Ende öffnet fest „Diese Woche“. SR-110 vor SR-109 gebaut, damit Home direkt auf den Reiter „Heute“ verlinken kann (Produkt-Lead, 07.12.2026).
- **Begründung:** Drei feste Reiter sind einfacher als Chips je Woche und Tag; Startlogik führt zu dem, was gerade dran ist. Klassische Vokabellisten sind Tabellen.
- **Folgen:** Keine Migration; die Startlogik liest den Erledigt-Stand der heutigen Warm-ups (eine kleine Leseabfrage je Aufruf der Seite), geschrieben wird über `fn_warmup_erledigt_setzen` (0076). Der Sprachtrainer ist damit nicht mehr ganz ohne Speichern; die Schreibschutz-Prüfung kennt die neue Server Action.
- **Status:** gültig; ersetzt in „2026-12-02 – Sprachtrainer je Modul: Platz und Einstiege“ den Teil „Üben speichert nichts“
- **Belegt:** `src/lib/sprachtrainer.ts`, `src/lib/queries/sprachtrainer.ts`, `src/app/(learner)/fachsprache/sprachtrainer/`; SR-110 in Notion und `requirements.md`

### 2026-12-07 – Home: „Wörter von heute“ in „Dein Tag“, Einladung am freien Tag

- **Entscheidung:** (Produkt-Lead, SR-109) Home: Begrüßung → „Dein Tag“ → Modul-Fortschritt. Das Warm-up heißt „Wörter von heute“ („Warm-up · n Wörter“), steht als erste Karte in „Dein Tag“ in der Optik des Sprachtrainers und öffnet ihn auf dem Reiter „Heute“. Im Stundenplan dasselbe am Tagesanfang, in schmalen Spalten kurz „Wörter“. Am freien Tag lädt Home ein, die Wörter dieser Woche zu wiederholen (Reiter „Diese Woche“, „Liste drucken“), nur wenn die Woche Wörter hat. Warm-ups anderer Tage im Stundenplan öffnen weiter das Warm-up selbst, weil der Reiter „Heute“ dort andere Wörter zeigen würde. Einheiten alter Form behalten ihre Beschriftung.
- **Begründung:** Sprachtraining stärker auf Home, ohne eigenen Kasten über dem Tag (Vorschlag Design, geschnitten am 04.12.2026).
- **Folgen:** Keine Migration. Am freien Tag lädt Home den Stundenplan der ganzen Woche und zählt die Wörter (einige kleine Leseabfragen nur an freien Tagen).
- **Status:** gültig
- **Belegt:** `src/components/fachsprache/einstieg-kaestchen.tsx`, `src/app/(learner)/home/page.tsx`, `src/app/(learner)/home/dein-tag.tsx`, `src/app/(learner)/schedule/fachsprache-chip.tsx`, `src/app/(learner)/schedule/page.tsx`, `src/lib/sprachtrainer.ts`; SR-109 in Notion und `requirements.md`

### 2026-12-07 – Programmseite: „Dein Weg“ senkrecht, ein Modul aufgeklappt

- **Entscheidung:** (Produkt-Lead, SR-111, Entwurf Design) „Dein Weg“ steht als senkrechte Liste mit Markern und Linie; erledigte Module sind zu einer Zeile zusammengefasst. Genau ein Modul ist aufgeklappt (beim Öffnen das aktuelle) und trägt die Kennzahlen und die Knöpfe „Kompetenzen im Modul“ (Hauptknopf) und „Inhalte ansehen“ (Seitenpanel). Die eigene Modul-Karte unter dem Weg, der Chip „Als Nächstes“, „Details“ und der Lime-Hut am Ende entfallen; einziger Chip ist „Hier bist du“. Variante A: Kennzahlen und Inhalte aller Module kommen beim Laden mit, ein anderes Modul klappt ohne Neuladen auf. Abweichung vom Entwurf: die zugeklappten Module haben den Zeilen-Radius (18 px) statt des Karten-Radius, weil 26 px auf einer 60 px hohen Box wie eine Pille wirken. Der Abschluss trägt immer das Abschluss-Icon, die Farbe des Markers folgt dem Status. Nach Programmende ist das letzte Modul aufgeklappt (wie beim Sprachtrainer, SR-108).
- **Begründung:** Die Seite wird ruhiger und klarer; das Modul-Tracking steht dort, wo man das Modul wählt.
- **Folgen:** Keine Migration. Die Seite lädt den Stundenplan einmal über alle geplanten Module statt über ein Modul (eine größere Leseabfrage je Aufruf) und schickt die Inhalte aller Module an den Browser. Kohorte und Ansprechpersonen folgen mit SR-112/113 (Eintrag „Mit wem du lernst“).
- **Status:** gültig, außer der Sammelzeile für erledigte Module und „Kompetenzen im Modul“ als Hauptknopf (ersetzt durch den Eintrag „Programmseite ruhiger“ vom 2026-12-11)
- **Belegt:** `src/app/(learner)/content/weg-liste.tsx`, `src/app/(learner)/content/page.tsx`, `src/app/(learner)/content/inhalte-panel.tsx`, `src/lib/programm.ts`; SR-111 in Notion und `requirements.md`

### 2026-12-07 – Programmseite: „Mit wem du lernst“ mit Einstiegen in den Chat

- **Entscheidung:** (Produkt-Lead, SR-112, SR-113, Entwurf Design) Die Karten „Deine Kohorte“ und „Deine Ansprechpersonen“ werden zu einer Karte „Mit wem du lernst“: Gruppe (Avatare, „n Lernende · Kohorte“, „Alle Namen anzeigen“) und Trainer:innen nur mit Vorname. Ist der Kohorten-Chat an, zeigt die Gruppe genau einen Einstieg: die neueste ungelesene Nachricht im Treffpunkt von jemand anderem, höchstens 24 Stunden alt (Antworten zählen mit), mit „Antworten“; sonst das Feld „Schreib deiner Gruppe …“. Bei den Trainer:innen steht eine ungelesene Ankündigung (höchstens 7 Tage alt) mit „Lesen“. Keine Kanalnamen und keine Zahlen auf der Karte. Abweichungen vom Entwurf: Die Einstiege sind Knöpfe statt Links, weil sie das Chat-Fenster öffnen und keine Seite; Lernende stehen mit Vorname und Initial (wie SR-30), damit gleiche Vornamen unterscheidbar bleiben.
- **Begründung:** Kohorte und Trainer:innen waren prominent, ohne dass man etwas damit tun konnte; der Chat soll häufiger genutzt werden.
- **Folgen:** Keine Migration. Fünf kleine Abfragen je Aufruf der Programmseite (Lese- und Schreibrecht, Lesestand, je Kanal eine Nachricht). Ohne Schreibrecht im Treffpunkt keine Einstiege zum Schreiben. Die Karte wird beim Laden der Seite berechnet; wer im Chat liest, sieht die Karte erst beim nächsten Aufruf ohne den Hinweis. Das Chat-Fenster nimmt beim Öffnen einen Wunsch an (Kanal, Nachricht, Antwort-Bezug, Schreibfeld).
- **Status:** gültig
- **Belegt:** `src/app/(learner)/content/mit-wem-du-lernst.tsx`, `src/app/(learner)/content/chat-oeffnen-knopf.tsx`, `src/lib/queries/kohorten-chat.ts`, `src/lib/kohorten-chat.ts`, `src/components/chat/kohorten-chat.tsx`; SR-112 und SR-113 in Notion und `requirements.md`

### 2026-12-07 – Seitenpanel „Inhalte ansehen“ im Stil der neuen Programmseite

- **Entscheidung:** (Produkt-Lead) Das Seitenpanel bekommt den lila Kopf des aufgeklappten Moduls (Modulnummer, Zeitraum, Titel, „Hier bist du“, „Erledigt“ oder „Kommt noch“) und darunter einen Fortschrittsbalken „x von y Lektionen erledigt“. Die Woche von heute hat einen lila Rand, jede Woche einen kleinen Balken in Eco Deep Green. Offene Lektionen stehen in der hellen Fläche ihrer Art wie im Stundenplan (Live Lila, Selbstlernen Mint, Praxis Coral, Material neutral), heute in Lime, erledigte weiß mit Rand und Haken; die Lektionsknöpfe sind jetzt 44 px hoch. Struktur und Verhalten bleiben gleich. Abweichung vom Vorschlag: der Balken im lila Kopf ist weiß statt Eco Deep Green, weil dunkles Grün auf Lila kaum zu sehen ist.
- **Begründung:** Das Panel wirkte neben der neu gestalteten Seite überholt und farblos; die Farben folgen den vorhandenen Regeln (Lila = Plattform, Aktivitätsfarben, Lime = jetzt, Fortschritt neutral).
- **Folgen:** Reine Gestaltung, keine neuen Daten, keine Migration, keine neue SR.
- **Status:** teilweise ersetzt durch „Programmseite: diese Woche zuerst“ (2026-12-23), nur lila Kopf und Lime für heute
- **Belegt:** `src/app/(learner)/content/inhalte-panel.tsx`

### 2026-12-07 – Einheitlichkeit Paket 1: Knöpfe, Tippflächen, Lime, Statuswort

**Status:** teilweise ersetzt durch „Live-, Material- und Kapitel-Lektionen: gleiche Knöpfe und Schriftgrößen“ (2026-12-23), nur Knopffarbe und Lime in Lektionen; „Kleine Seiten“ (2026-12-23), Knopffarbe in Anmeldung und Profil

**Kontext:** Nach dem Bau der Programmseite zeigte ein Durchgang über alle Lernenden-Seiten Abweichungen: Login und ältere Bausteine (Erledigt-Knopf, Profil-Dialog) im alten Stil, Tippflächen unter 44 px, Lime auch für Dinge, die nicht „jetzt“ sind, Auswahl im Praxis-Ablauf in Schwarz, drei Wörter für denselben Status.

**Entscheidung:**
- Ein Knopfstil: Lila (`bg-brand`), rund, mindestens 44 px, Fokus-Ring Lila. Gilt jetzt auch für Login, „Als erledigt markieren“ und den Profil-Dialog; der gemeinsame Dialog-Baustein hat `rounded-karte` und einen 44-px-Schließen-Knopf mit deutschem Label.
- Tippflächen mindestens 44 px (Stundenplan-Pfeile, Chat-Kopf und Senden, Filter-Chips, Zurück-Links im Praxisbereich, Lektions-Knöpfe). Der Avatar-Knopf im Kopf bleibt sichtbar 36 px, die Tippfläche ist per unsichtbarem Rand 44 px.
- Lime nur für „jetzt“ (heute, läuft gerade, aktueller Schritt). Download auf Hilfe in Lila; Termin-Pill für spätere Tage ruhig; Wochen-Haken weiß mit grünem Haken; eigener Chat-Avatar Lila-hell; Ungelesen-Zähler Lila bzw. auf Lila weiß; Kompetenz-Balken im Kopf weiß.
- Auswahl im Praxis-Ablauf (Ja/Nein, Optionen, Dateien) in Lila statt Schwarz.
- Ein Statuswort: „Erledigt“ (Gegenteil „Offen“). „Geschafft!“ bleibt nur das Lob auf Abschluss-Bildschirmen und im Wochenrückblick. `abgeschlossen` bleibt Datenbankwert.

**Folge:** SR-13 ist in Notion auf „Erledigt“ angeglichen (07.12.2026). Der Unterlagen-Chip im Stundenplan-Block bleibt 36 px hoch, weil der Block bei kurzen Terminen sonst abschneidet; der ganze Block ist zusätzlich Tippfläche. Nicht geändert, weil bewusst so: Radien im Quiz, H1-Größen, Hilfe-Nummernkreise, Praxis-H1, Abschlusstitel im Sprachtrainer.

### 2026-12-07 – Einheitlichkeit Paket 2: ein Hauptknopf je Ort, Rückfrage im Chat, Kompetenz-Panel

**Status:** teilweise ersetzt durch „Kompetenzseite: ein Prozentwert, ein Aussehen“ (2026-12-22), nur der Punkt zum Kompetenz-Panel; „Live-, Material- und Kapitel-Lektionen: gleiche Knöpfe und Schriftgrößen“ (2026-12-23), nur die Knopffarben in der Lektion

**Kontext:** Nach Paket 1 blieben Stellen, an denen mehrere Knöpfe gleich laut waren, ein Browser-Dialog im Chat und ein Panel im alten Look.

**Entscheidung:**
- Home: Lime nur für den Knopf der Fokus-Karte (der nächste Schritt). „Üben“ bei „Wörter von heute“ und „Wörter dieser Woche“ ist lila; „Wörter üben“ in der Lernhilfen-Leiste ist überall ein weißer Knopf mit Rand (Nebenweg).
- Lektion: „Weiter“, „Kapitel weiter“ und die Knöpfe der Prüfungsfragen sind lila (Hauptknopf); „Herunterladen“ in den Unterlagen ist weiß mit Rand.
- Lektionsende (SR-85, ergänzt): „Geschafft!“ mit genau einem Knopf, „Weiter zu den Prüfungsfragen“ (springt zum Abschnitt und setzt den Fokus auf dessen Überschrift) oder „Zurück zum Programm“.
- Chat: Löschen und Melden fragen direkt an der Nachricht nach („Wirklich löschen?“ / „Dem Team melden?“ mit Bestätigen und Abbrechen, Esc bricht ab) statt mit `window.confirm`.
- Kompetenz-Panel im Look des Inhalte-Panels: lila Kopf mit Überzeile, Name, weißem Balken und „x von y Kompetenzschritten erreicht“; der Fortschrittsring im Panel entfällt und mit ihm der Glow „heute dran“; „heute“ steht weiter an den Kompetenzschritten. Der Knopf auf der Modulkarte führt weiter direkt zur Kompetenzseite.

**Folge:** Die Lernhilfen-Leiste als Ganzes wird mit Design noch einmal angeschaut; die Farbe ist jetzt schon angeglichen.

### 2026-12-07 – Teilschritte statt Lernziele (SR-105, SR-114, SR-115)

**Status:** gültig

**Kontext:** Learning Design mappt alle Inhalte (Lektion, Übung, Prüfungsfragen, Video) auf die vorhandenen Kompetenzen und Teilschritte, nicht auf eigene Lernziele.

**Entscheidung:**
- Teilschritte bekommen eine feste Kennung (`competency_step.kennung`, Spalte Kennung im Tab Teilschritte, z. B. M04-K02-T03); der Plan-Import setzt sie und findet Teilschritte zuerst darüber, sonst wie bisher über den Namen.
- Prüfungsfragen und Übungsstationen tragen einen theoretischen Teilschritt aus ihrem Programm statt einer Lernziel-ID. Das Mapping dient der Auswertung und späteren Empfehlungen; der Kompetenzfortschritt läuft weiter über den Lektionsabschluss.
- Die Tabelle `lernziel` (0077) und der Tab Lernziele entfallen (Staging: nur Testdaten; Production: 0077 noch nicht angewendet). Video und Tabellenbuch je Lernziel entfallen mit; Videos werden Abschnitte der Lektion (SR-114).

**Folge:** Migration 0082; die Auswertung `scripts/sql/pruefung_auswertung.sql` gruppiert je Teilschritt. Learning Design braucht die Teilschritt-Kennungen aus der Plan-Excel; vor dem ersten Prüfungs- oder Übungsimport muss der Plan einmal mit Migration 0082 laufen. Antworten auf Prüfungsfragen speichern den Teilschritt nicht selbst (anders als Übungsversuche); bei Umhängen einer Frage zählt sie rückwirkend zum neuen Teilschritt.

### 2026-12-07 – Interaktive Übungen: Datenmodell und Import (SR-114, SR-115, Teil 1)

**Status:** gültig

**Kontext:** Learning Design will Übungen (Beschriften, Fehler finden, Reihenfolge, Zuordnen, Lückentext, Schaltplan) in Selbstlern-Lektionen, ohne neue SCORM-Pakete und über denselben Import wie die Prüfungsfragen. Spätere Empfehlungen brauchen verlässliche Daten je Teilschritt.

**Entscheidung:**
- Eine Übung ist ein Abschnitt der Selbstlern-Lektion (`uebung.position`); sie hat Stationen, jede mit eigenem theoretischem Teilschritt und fester Kennung.
- Lösungen bleiben auf dem Server: Lernende lesen Stationen nur ohne Lösung (`fn_uebungen_lektion`), geprüft wird in der Datenbank (`fn_uebung_antworten`).
- Rückmeldung: Nach jeder Antwort, richtig oder falsch, die Erklärung, wenn Learning Design eine geliefert hat (Erklärung ist ein wichtiger Lerneffekt); ohne Erklärung ein Standardtext („Richtig!“ bzw. „Noch nicht richtig. Versuch es nochmal oder lass dir die Lösung zeigen.“).
- Wiederholen: beliebig oft. „Lösung zeigen“ ab dem zweiten Fehlversuch an einer Station (in der Datenbank geprüft); das Anzeigen wird protokolliert und markiert spätere Versuche (`loesung_vorher_gesehen`). „Übung neu starten“ setzt nur die Anzeige zurück. Empfehlungen werten später den ersten Versuch.
- Jeder Versuch ist eine unveränderliche Zeile mit Versuchsnummer und dem Teilschritt der Station zum Zeitpunkt des Versuchs (eine spätere Umhängung ändert alte Auswertungen nicht); Admin-Vorschau wird ausgewertet, aber nicht gespeichert.
- Hat eine Station Versuche, sind Aufgabe und Lösung fest; eine inhaltliche Änderung braucht eine neue Stations-ID (wie bei Prüfungsfragen). Entfernte Übungen und Stationen werden inaktiv, nicht gelöscht.
- Import: Tabs „Übungen“ und „Stationen“ in der Prüfungs-Excel; Koordinaten in Prozent der Bildgröße, Radius beim Fehlerbild Standard 8 %. Angegebene Positionen bleiben (Lücken für andere Abschnitte), leere füllen die kleinste freie Nummer. Die Reihenfolge-Schritte mischt der Import fest (nie die richtige Reihenfolge). Der Import veröffentlicht keine Lektion.
- Bilder im privaten Bucket `uebung-bilder` (2 MB, PNG/JPG/WebP), Ordner je Lektion; lesbar nur, wenn eine aktive Übung der lesbaren Lektion die Datei nutzt.
- Bestehende SCORM-Übungen bleiben unverändert.

**Folge:** Migration 0083. Ansicht der Formate folgt in eigenen PRs (Reihenfolge + Fehler im Bild, Beschriften + Schaltplan, Lückentext + Zuordnen). Supabase-Kosten: eine Zeile je Versuch (klein), Bilder zählen gegen Speicher und Egress; bei 2 MB je Bild und wenigen Bildern je Lektion vernachlässigbar.

### 2026-12-09 – Fragen-Thread auch auf Staging aus

- **Entscheidung:** (Produkt-Lead) Der Fragen-Thread in Lektionen (SR-74) verschwindet auch auf Staging: `FRAGEN_THREAD=aus` in Vercel auch für Staging (Preview, Branch `dev`), gesetzt von der Produkt-Lead. Der Code bleibt unverändert.
- **Begründung:** Der Thread wird nicht genutzt (Modul II: 5 von 8 haben nie eine Frage gestellt) und passt nicht zum neuen Lektionslayout. So zeigen Production und Staging dasselbe.
- **Folgen:** Production und Staging sind aus, lokal ohne Variable bleibt er an. Code und Daten bleiben; die Änderung wirkt erst nach einem neuen Deployment. Wird der Thread wieder gebraucht, die Variable entfernen (auf Production vorher Datenschutzerklärung ergänzen, Eintrag 2026-11-30).
- **Status:** gültig
- **Belegt:** `umgebungen.md` (Schalter je Umgebung); Wert in Vercel (nicht im Repo)

### 2026-12-09 – Kompetenzschritt verlangt Live-Teilnahme und Selbstlern-Lektion

- **Entscheidung:** (Produkt-Lead) Ein theoretischer Teilschritt ist erst erreicht, wenn die Anwesenheit im Live-Unterricht bestätigt **und** die zugehörige Selbstlern-Lektion erledigt ist (mit Prüfung: erster bestandener Abschlusstest, 0077). Gilt für alle Module; bisher reichte die Live-Lektion.
- **Umsetzung:** Jede Selbstlern-Lektion erbt die Zuordnungen ihrer Live-Lektion (`lesson.live_lektion_id`). `competency_fulfilment` (0052) verlangt schon jetzt alle zugeordneten Lektionen, also bleibt die Sicht unverändert. Bestand: `scripts/sql/kompetenz_selbstlern_zuordnen.sql`; neue Importe: `scripts/import-plan/import.sql`.
- **Folgen:** Ringe sinken, bis die Selbstlern-Lektion erledigt ist; im Pilot ausdrücklich in Kauf genommen. Die Lektionsseite zeigt den Kompetenz-Kreis jetzt auch in der Selbstlern-Lektion.
- **Status:** gültig
- **Belegt:** Staging mit Probelauf und Freigabe der Produkt-Lead; Production: siehe nächster Eintrag

### 2026-12-14 – Kompetenzschritt-Regel auf Production nur ab Modul IV

- **Entscheidung:** (Produkt-Lead) Auf Production gilt „Live-Teilnahme und Selbstlern-Lektion“ nur für Modul IV, nicht rückwirkend für Modul I und II. Der Import von Modul IV hat die Zuordnungen schon selbst gesetzt; `kompetenz_selbstlern_zuordnen.sql` wird auf Production nicht ausgeführt.
- **Begründung:** Der Probelauf auf Production zeigte: Rückwirkend wären bei den Lernenden von 91 erreichten Teilschritten nur 18 übrig geblieben (38 neue Zuordnungen für Selbstlern-Lektionen aus Modul I/II, deren SCORM-Abschluss auf der Plattform nicht als erledigt zählt). Die Teilnahme im Live-Unterricht war aber bestätigt.
- **Folge:** Wird die Regel später auch für Modul I/II gewünscht, braucht es vorher eine Entscheidung, ob SCORM-Abschlüsse als erledigt zählen.
- **Status:** gültig
- **Belegt:** Probelauf auf Production am 14.12.2026 (nichts gespeichert)

### 2026-12-10 – Lernhilfen als zwei schwebende Knöpfe, Home „Richtung Jetzt-Karte“

- **Entscheidung:** (Produkt-Lead, Entwurf „Richtung Jetzt-Karte“) Sprachtrainer und Kohorten-Chat sind auf allen Lernenden-Seiten zwei runde Knöpfe unten rechts (grün und lila, rote Zahl). Sie ersetzen die Pill-Leiste (SR-107) und für Lernende den runden Chat-Knopf. Auf den Fokus-Seiten der Lektion (Test, Übungen) erscheinen sie nicht.
- **Zahlen:** Chat = alle ungelesenen Nachrichten, Ankündigungen mitgezählt. Sprachtrainer = Wörter im heutigen Warm-up, solange es nicht erledigt ist; der Knopf führt trotzdem zu allen Wörtern des Moduls, das aria-label nennt beides.
- **Home:** Links die unveränderte Jetzt-Karte und darunter „Heute noch“ (restliche feste Termine von heute: Uhrzeit, Titel, mit wem), rechts „Ohne feste Zeit“ mit „Wörter von heute“ und der Selbstlern-Karte. Die Zeile „Als Nächstes · …“ und die Einladung „Wörter dieser Woche“ am freien Tag entfallen; was die Jetzt-Karte selbst über den nächsten Tag sagt, bleibt.
- **Weitere Einstiege:** nur noch „Wörter von heute“ (Home, Stundenplan) und „Mit wem du lernst“ (Programm, öffnet den Chat).
- **Folgen:** Keine Migration. Das Layout lädt für die Zahl die Wörter von heute (zwei kleine Abfragen je Seitenaufruf, auf Home über React `cache` geteilt); kein messbarer Einfluss auf die Supabase-Kosten. Die Zahl am Sprachtrainer folgt dem Layout und aktualisiert sich bei Navigation innerhalb der App erst nach einem Neuladen.
- **Status:** teilweise ersetzt durch 2026-12-18 (Prüfungstrainer statt Sprachtrainer) und 2026-12-22 (Chat im Kopf)
- **Belegt:** `src/components/lernhilfen/lernhilfen-knoepfe.tsx`, `src/lib/lernhilfen.ts` (Test), `src/lib/home-tag.ts` (`heuteNoch`, Test), `src/app/(learner)/home/dein-tag.tsx`, `src/lib/queries/heute.ts`

### 2026-12-10 – Klickmessung für die Evaluation Modul IV (0090)

- **Entscheidung:** (Produkt-Lead, Evaluationsdesign Modul IV) Die Plattform speichert zwei Klicks, die sonst nirgends sichtbar sind: Sprachtrainer geöffnet (mit Reiter) und Empfehlung nach nicht bestandenem Abschlusstest geklickt (Teilschritt-Box, „Gezielt üben“, Hauptempfehlung, Kachel mit Empfehlung).
- **Umsetzung:** Eigene Tabelle `lern_ereignis` statt `praxis_ereignis`, damit Zweck und Löschung getrennt bleiben. Nur Ziel-Kennungen, keine Inhalte oder Titel. Ohne Einschreibung nichts; gleiches Ereignis innerhalb von 3 Sekunden nur einmal. Nur AfCJ admin liest, Auswertung nur aggregiert.
- **Folgen:** Kein Analyse-Tool, keine Cookies, daher kein Banner. Absatz in der Datenschutzerklärung (Technische Protokolle, Speicherdauer), Verzeichnis 3d, Löschweg. Löschfrist wie die Praxisflow-Ereignisse. Kosten vernachlässigbar. Rechtlich nicht geprüft.
- **Status:** gültig
- **Korrektur 11.12.2026 (0091):** „Sprachtrainer geöffnet“ wurde nicht gespeichert, weil 0090 eine Woche (`module`) statt eines Moduls (`modul`) erwartete. Die Spalte heißt jetzt `modul_id` und verweist auf `modul`; die Funktion sucht die Einschreibung über das Programm des Moduls. Es gingen keine Daten verloren (noch nicht auf Production).
- **Belegt:** `supabase/migrations/0090_lern_ereignis.sql`, `supabase/migrations/0091_lern_ereignis_modul.sql`, `src/lib/lern-ereignis.ts` (Test), `src/components/lern-ereignis/lern-ereignis.tsx`, `scripts/sql/lern_ereignis_auswertung.sql`

### 2026-12-11 – Programmseite ruhiger: alle Module einzeln, Fortschritt oben, Inhalte als Hauptknopf

- **Entscheidung:** (Produkt-Lead, SR-111 angepasst, Entwurf Design „Variante A · Ruhige Liste“) Über „Dein Weg“ steht „x von y Modulen erledigt“ mit einem Balken in Abschnitten (ein Abschnitt je Modul ohne Abschluss, das aktuelle anteilig nach erledigten Lerntagen). Erledigte Module werden nicht mehr zu einer Zeile zusammengefasst; jedes steht einzeln mit „Erledigt“ und zeigt aufgeklappt seine Kennzahlen. Das aufgeklappte Modul ist eine weiße Karte mit lila Rand statt mit lila Kopf; Kompetenzschritte und Lerntage tragen einen Balken in Eco Deep Green. „Inhalte ansehen“ ist der Hauptknopf, „Kompetenzen im Modul“ der zweite. Ein Modul ohne eigene Termine gilt als erledigt, sobald ein späteres Modul begonnen hat. „Mit wem du lernst“ bekommt einen frischeren Look (Gruppe auf hellem Lila, Symbol wie der Chat-Knopf der Lernhilfen-Leiste); Verhalten nach SR-112/113 unverändert. Die beiden Farben der Lernhilfen-Knöpfe sind jetzt Tokens (`--lernhilfe-woerter`, `--lernhilfe-chat` in `globals.css`) statt fester Werte.
- **Begründung:** Die Seite hatte zu viele Zustände; das Zusammenfassen erledigter Module nahm das Gefühl, voranzukommen, und die Programme haben nur wenige Module. Manche Module übernehmen andere Anbieter und haben keine Termine im Stundenplan, bekamen aber nie einen Haken. Die Inhalte sind der häufigste Weg von hier aus.
- **Folgen:** Keine Migration, keine neuen Abfragen (Kennzahlen aller Module kamen schon beim Laden mit). Andere Seiten (Stundenplan, Kompetenzen, Sprachtrainer, Home, Lernhilfen-Leiste) lesen aus `modulStatus` nur das aktuelle Modul; das bleibt unverändert. Löst im Eintrag „Programmseite: ‚Dein Weg‘ senkrecht“ (07.12.2026) die Sammelzeile und „Kompetenzen im Modul“ als Hauptknopf ab.
- **Status:** gültig
- **Belegt:** `src/app/(learner)/content/weg-liste.tsx`, `src/app/(learner)/content/page.tsx`, `src/app/(learner)/content/mit-wem-du-lernst.tsx`, `src/lib/programm.ts` (Test `src/lib/programm.test.ts`); SR-111 in Notion und `requirements.md`

### 2026-12-14 – Ereignis „Vokabel geöffnet“ (0092, SR-24 Ergänzung A)

- **Entscheidung:** (Produkt-Lead und Geschäftsführung, Vokabelklick Variante B2) Öffnet eine eingeschriebene Person die Erklärung zu einem Fachwort, speichert die Plattform ein Lernereignis. Mit Wort-Kennung (Produkt-Lead 14.12.2026), damit sichtbar wird, welche Wörter nachgeschlagen werden.
- **Umsetzung:** `lern_ereignis.art = 'vokabel_geoeffnet'` mit `vokabel_id` (FK auf `vokabel`, `cascade`) und Ort als Ziel (lektion, uebung, wissens_check, hilfe, chat). Eigene Funktion `fn_lern_ereignis_vokabel`, Einschreibung über das Programm des Worts, ohne Einschreibung nichts, gleiches Wort und Ort höchstens alle 3 Sekunden. Kein Text, kein Satz, keine Antwort.
- **Folgen:** Datenschutzerklärung (drittes Ereignis, Speicherdauer), Verzeichnis 3d, Löschweg, Auswertungsskript. Kosten vernachlässigbar. Daten gibt es in Modul IV erst mit der Markierung in Übungen und Wissens-Check (SR-24 Ergänzung B).
- **Status:** gültig
- **Belegt:** `supabase/migrations/0092_lern_ereignis_vokabel.sql`, `supabase/tests/database/057_lern_ereignis_vokabel.test.sql`, `src/lib/lern-ereignis.ts` (Test), `src/components/fachsprache/worterklaerung.tsx`, `scripts/sql/lern_ereignis_auswertung.sql`

### 2026-12-14 – Vokabelklick in Übungen und Wissens-Check (SR-24 Ergänzung B)

- **Entscheidung:** (Produkt-Lead und Geschäftsführung, Variante B2) Fachwörter sind auch in den Fokus-Seiten „Üben“ antippbar, weil Modul IV keine nativen Lektionen nutzt und der Vokabelklick dort sonst nirgends greift.
- **Umsetzung:** `VokabelBereich` und `MarkierterText` (`src/components/fachsprache/vokabel-bereich.tsx`). Markiert werden Aufgabentext, Frage des Wissens-Checks und die Erklärungen nach der Antwort; je Textstück nur das erste Vorkommen. Nicht markiert: Antwortoptionen, Felder, Knöpfe, Texte mit Formeln und der Abschlusstest (ohne Bereich bleibt der Text unverändert). Das Fenster meldet „Vokabel geöffnet“ mit Ort `uebung` bzw. `wissens_check` (0092).
- **Folgen:** Keine Migration, kein Einfluss auf die Supabase-Kosten (eine Abfrage der Wörter je Seitenaufruf, wie in der Lektion).
- **Status:** teilweise ersetzt durch „Worterklärung klappt unter dem Satz auf“ (2026-12-22)
- **Belegt:** `src/components/fachsprache/vokabel-bereich.tsx`, `src/app/(learner)/content/[lessonId]/ueben/[nr]/page.tsx`, `uebungen-abschnitt.tsx`, `wissens-check.tsx`

### 2026-12-14 – Vokabelklick B2: Übungskarten und Antworten nach dem Beantworten

- **Entscheidung:** (Produkt-Lead, Entwurf SR-24 Ergänzung B2) Titel, Anleitung und Zuordnen-Karte sind markiert. Textantworten sind erst nach dem Beantworten markiert, damit Antippen vor der Antwort immer auswählt.
- **Nicht markiert:** Abschlusstest, Symbolkacheln, Lückentext, Reihenfolge, Bildbeschriftungen.
- **Status:** gültig, SR in Notion noch freizugeben
- **Belegt:** `src/app/(learner)/content/[lessonId]/uebungen-abschnitt.tsx` (`Auswahl`, `ZuordnenKarte`)

### 2026-12-14 – Vokabelklick E: aus der Erklärung in den Sprachtrainer

- **Entscheidung:** (Produkt-Lead, SR-24 Ergänzung E) Das Erklärfenster hat den Link „Im Sprachtrainer wiederholen“. Er öffnet den Sprachtrainer am frühesten Tag, an dem das Wort im Stundenplan liegt, sonst mit dem ganzen Modul. Die Messung zählt ihn als „Sprachtrainer geöffnet“ mit Ziel `vokabel`.
- **Umsetzung:** Adresse `/fachsprache/sprachtrainer?vokabel=<Wort-Kennung>`; `vokabelEinstieg` in `src/lib/sprachtrainer.ts`. Das Modul ist wie ohne Angabe das aktuelle der Kohorte. Keine Migration (das Ziel ist ein freier Text).
- **Status:** gültig, SR in Notion noch freizugeben
- **Belegt:** `src/lib/sprachtrainer.ts`, `src/app/(learner)/fachsprache/sprachtrainer/laden.ts`, `src/components/fachsprache/worterklaerung.tsx`

### 2026-12-14 – Vokabelklick F: Titel von Videos, Lektionen und Teilschritten

- **Entscheidung:** (Produkt-Lead, SR-24 Ergänzung F) Fachwörter sind in Videotiteln (Ansehen-Seite), Lektionstitel und Teilschritt-Namen der Lektionsübersicht antippbar. Nicht markiert: Kacheln und Listen, die selbst antippbar sind (Kompetenzliste, Programm, Stundenplan).
- **Umsetzung:** `MarkierterText` mit Ort je Textstück; neue Orte `video` und `teilschritt` in `VOKABEL_ORTE`. Keine Migration (die Datenbank erlaubt freie Orte). Eine Abfrage der Wörter mehr je Aufruf der Ansehen-Seite und der Lektionsübersicht.
- **Zurückgestellt:** Titel im Kompetenz-Fenster (Fenster über Fenster, Wörter des Programms ohne Lektion, nur Namen ohne Beschreibung); Entscheidung nach den ersten Messdaten.
- **Status:** gültig
- **Belegt:** `src/components/fachsprache/vokabel-bereich.tsx`, `src/lib/lern-ereignis.ts`, `video-abschnitt.tsx`, `lektion-uebersicht.tsx`, `ansehen/[nr]/page.tsx`
### 2026-12-14 – Sprachtrainer: Zurück dorthin, wo man herkam

- **Entscheidung:** (Produkt-Lead) Kommt man aus dem Erklärfenster in den Sprachtrainer, führt „Zurück“ zur Übung bzw. Lektion statt zur Startseite.
- **Umsetzung:** Parameter `zurueck` (nur Adressen `/content/<id>…`, geprüft in `zurueckZiel`, nie fremde Adressen); bleibt beim Umschalten von Reitern und in der Druckliste erhalten. Ohne Parameter wie bisher die Startseite.
- **Folge:** Eine begonnene Übung setzt an der gespeicherten Stelle fort; der Wissens-Check beginnt neu (gemischt).
- **Status:** gültig
- **Belegt:** `src/lib/sprachtrainer.ts`, `src/app/(learner)/fachsprache/sprachtrainer/laden.ts`, `page.tsx`, `src/components/fachsprache/worterklaerung.tsx`

### 2026-12-14 – Vokabelklick F: Teilschritt-Box und Kompetenz-Panel

- **Entscheidung:** (Produkt-Lead) Fachwörter sind auch in der Teilschritt-Box nach einem nicht bestandenen Test und im Seitenpanel der Kompetenzen antippbar: Titel (Kompetenzname) und Teilschritt-Namen. Das ersetzt die Zurückstellung des Kompetenz-Fensters vom selben Tag. Kompetenzliste, Programm und Stundenplan bleiben unmarkiert (antippbare Kacheln).
- **Umsetzung:** Ort `kompetenz` (Titel) und `teilschritt`. Das Erklärfenster liegt im Panel, damit es darüber steht; Esc schließt zuerst das Erklärfenster. Die Wörter des Programms werden nur bei geöffnetem Panel geladen (`getVokabelnFuerProgramm`, eine Abfrage). Ein Wort in einer aufklappbaren Zeile öffnet das Erklärfenster, ohne die Zeile umzuschalten. Keine Migration.
- **Status:** teilweise ersetzt durch „Worterklärung klappt unter dem Satz auf“ (2026-12-22)
- **Belegt:** `src/app/(learner)/kompetenzen/kompetenz-panel.tsx`, `kompetenz-detail.tsx`, `page.tsx`, `src/lib/queries/fachsprache.ts`, `teilschritt-auswertung.tsx`

### 2026-12-14 – Vokabelklick C: Hilfe und Kohorten-Chat

- **Entscheidung:** (Produkt-Lead, SR-24 Ergänzung C; vor dem 04.01. statt danach) Fachwörter sind in den Antworten der Hilfe und im Text von Chat-Nachrichten (auch eigenen) antippbar. Nicht markiert: Links, Knöpfe, Überschriften der Fragen, Namen, Zitate und Vorschauen, Eingabefelder.
- **Umsetzung:** Hilfe: `hilfeMarkiert` geht die Antworten durch (Ort `hilfe`). Chat: Ort `chat`; die Wörter des Programms werden erst beim ersten Öffnen des Chats per Server-Aktion geladen (`vokabelnFuerChat`), nicht für Trainer:innen. Die Markierung läuft nur im Browser; kein Chat-Text geht dafür an den Server oder irgendwohin. Je Textstück (Absatz, Listenpunkt, Nachricht) wird jedes Wort beim ersten Vorkommen markiert. Keine Migration.
- **Kosten:** eine Abfrage der Wörter mit signierten Bild-Links je Aufruf der Hilfe und je erstem Öffnen des Chats in einer Sitzung.
- **Status:** gültig, SR in Notion noch freizugeben
- **Belegt:** `src/app/(learner)/hilfe/markiert.tsx`, `page.tsx`, `src/components/chat/kohorten-chat.tsx`, `src/app/(learner)/vokabeln-actions.ts`
### 2026-12-14 – Vokabelklick D: gebeugte Formen und zusammengesetzte Wörter

- **Entscheidung:** (Produkt-Lead, SR-24 Ergänzung D) Fachwörter werden auch über übliche Endungen (-s, -es, -n, -en, -e, -er, -ern) und in zusammengesetzten Wörtern erkannt (Fachwort ab 5 Buchstaben am Ende oder am Anfang, Rest mindestens 3 Buchstaben, am Anfang mit Fugen-s). Das Fenster zeigt die Grundform.
- **Regeln:** genauer Treffer vor Endung vor Zusammensetzung (je Wort und Text zählt der beste Treffer); Grundwort am Ende vor Bestimmungswort am Anfang; längere Begriffe vor kürzeren. Nomen treffen nur großgeschriebene Wörter („schützen“ ist nicht „das Schütz“).
- **Abweichung vom SR-Entwurf:** Die Ausschlussliste liegt vorerst im Code (`AUSSCHLUSS` in `src/lib/vokabeln.ts`), nicht im Import; die Stichprobe auf Staging (535 Texte, 29 neue Treffer) zeigte keinen Fehltreffer. Import-Spalte erst, wenn das LD Fälle meldet.
- **Folgen:** Keine Migration, keine Kosten; gilt überall, wo markiert wird (Lektion, Übungen, Wissens-Check, Titel, Teilschritte, Kompetenz-Panel).
- **Status:** gültig, SR in Notion noch freizugeben
- **Belegt:** `src/lib/vokabeln.ts` (`formTreffer`, `markieren`), `src/lib/vokabeln.test.ts`

### 2026-12-14 – Vokabelklick F: Titel der Live- und Material-Lektionen

- **Entscheidung:** (Produkt-Lead) Der Lektionstitel zeigt Fachwörter auch bei Live-, Material- und SCORM-Lektionen (bisher nur im neuen Layout). Die Wörter werden dafür bei jedem Lektionsaufruf geladen (eine Abfrage, wie in der nativen Lektion).
- **Nicht markiert:** „Gehört zum Live-Unterricht: …“ (Link), Karten in Programm, Stundenplan und Home (antippbar).
- **Zurückgenommen:** Teilschritte in der Kompetenz-Karte der Lektionsübersicht sind wieder nicht markiert (das Layout in der schmalen Spalte stimmt mit Markierungen nicht); im Kompetenz-Panel bleiben sie markiert.
- **Bild-Links:** Wortbilder gelten jetzt 60 Minuten statt 10 (`BILD_GUELTIGKEIT_SEKUNDEN`). Bei länger offener Seite waren die Bilder im Erklärfenster nicht mehr ladbar. Kosten: keine, nur längere Gültigkeit der signierten Links.
- **Status:** gültig
- **Belegt:** `src/app/(learner)/content/[lessonId]/page.tsx`

### 2026-12-14 – Praxisflow: Phasenzuschnitt nach der vollständigen Handlung (Version 2)

- **Entscheidung:** (Produkt-Lead, nach der Rückmeldung des Trainers aus der ersten Praxiswoche) Informieren mit Notizen; Planen mit Materialplan (Bezeichnung und Stückzahl Pflicht) und Arbeitsplan (Arbeitsschritt, gemeinsame Spalte Werkzeug/Hilfsmittel/Vorschrift) als Tabellen; Entscheiden mit bearbeitbarem Plan bis zur Freigabe; Durchführen zeigt den ganzen Plan nur zum Lesen, ohne Abhaken; Kontrollieren mit Messen, Prüfprotokoll und Rückblick; Bewerten mit den Freitexten zur Deutung; die Reflexion (Selbst-, Peer- und Fremdbewertung) ist eine eigene Phase außerhalb der vollständigen Handlung, mit Codewort und Auswahl der Trainer:in vor den Punkten. „Was machst du beim nächsten Mal anders?“ entfällt. „Ausführen“ heißt in der Oberfläche „Durchführen“ (Kennung bleibt `ausfuehren`).
- **Umsetzung:** Neue Regeln nur für Aufträge mit `praxisflow.version = 2`, gesetzt über `fn_praxis_version2_starten` bei einem unberührten Auftrag; alle anderen laufen unverändert. Freigaben bleiben vorerst beim Codewort; `fn_praxis_trainer_freischalten` kapselt die Fremdbewertung für ein späteres Trainer-Backend. Nach altem Ablauf begonnene Aufträge (Modul II) werden in der Oberfläche nur noch lesbar; Teilschritte und Anrechnung bleiben.
- **Warum:** Messen gehört zu Kontrollieren, Deuten zu Bewerten, Plan und Werkzeuge gehören zusammen; laufende Aufträge dürfen nicht brechen.
- **Nachtrag 14.12.2026 (Test auf Staging):** Material- und Arbeitsplan sind echte Tabellen (Spalten, eine Zeile je Eintrag, auch in Entscheiden, Durchführen und der Zusammenfassung). Menge und Preis sind Freitext (höchstens 30 Zeichen, „5 m“, „3 Stück“), nicht nur Zahlen (Migration `0095`). Die Reflexion ist ein eigener Screen ohne Phasenleiste, Unterlagen und Auftragskopf, damit man optisch nicht mehr in der Handlung steckt; die Datenbankphase `reflexion` bleibt.
- **Nachtrag 15.12.2026:** Die Auftragsakte zeigt Version 2 mit Notizen und den beiden Plantabellen und benennt die Abschnitte nach den Phasen (Kontrollieren, Bewerten, Reflexion). Verlauf und Rückblick-Fragen sagen „Durchführen“; der Verlauf alter Aufträge behält seinen Wortlaut.
- **Status:** gültig
- **Belegt:** `supabase/migrations/0094_praxisflow_zuschnitt.sql`, `supabase/migrations/0095_praxisflow_tabelle_freitext.sql`, `supabase/tests/database/059_praxisflow_zuschnitt.test.sql`, `src/components/praxisflow/plan-tabellen.tsx`

## 2026-12-15 – Kleinigkeiten vor dem Launch (Anzeige)

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead, Rückmeldung der Geschäftsführung nach dem Release vom 14.12.) Ein Modul ohne Plattform-Termine zwischen zwei geplanten Modulen gilt als erledigt, sobald das davor vorbei ist (Anzeige „Ohne Plattform-Termine“ statt „Termine folgen“). Das ändert die Regel aus SR-111 vom 11.12.: Dort blieb ein solches Modul in der Pause vor dem nächsten Modul „kommend“. Nur Anzeige, keine Wirkung auf Lektionsstatus, Kompetenzen oder Auswertungen.
- **Entscheidung:** Lernhilfen-Knöpfe (SR-107) mit 56 px statt 60/72 px; der Chat-Knopf wieder dunkler (Markenfarbe) wie vor dem 10.12., der Sprachtrainer-Knopf in Dunkelgrün angepasst.
- **Entscheidung:** Stundenplan Woche und Tag: Warm-up oben, Selbstlern-Lektion unten als Tagesabschluss, beide ohne Uhrzeit. (Der Zusatz „wann du willst“ an den Zeilenköpfen entfiel am selben Tag, sah nicht gut aus.) Ob die Lernenden dem Rhythmus folgen, prüft die Evaluation von Modul IV.

## 2026-12-15 – Hilfe-Seite robust gegen Änderungen

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead) Die Hilfe-Seite arbeitet mit Text und den echten Symbolen der Plattform statt mit Screenshots mit Markierungen. Screenshots bei sechs Fragen (Anmelden, Home, Stundenplan, Praxistag, Kompetenzen, Programm; Stand 15.12.2026, bei Änderungen am Aussehen neu aufnehmen; Stundenplan, Praxistag, Kompetenzen und Programm am 23.12.2026 aus den Vorschau-Seiten `/vorschau/…` mit Beispieldaten), ohne Markierungen, Dateien in `public/hilfe`. Namen, E-Mail-Adressen und Fotos von Personen sind im Bild verwischt oder abgeschnitten (das Repo ist öffentlich); am besten mit einem Test-Konto aufnehmen. Die PDF-Kurzanleitung entfällt, sie veraltete mit jeder Änderung.
- **Entscheidung:** Namen von Knöpfen, Reitern und Bereichen stehen in `inhalte.tsx` in `<Ui>…</Ui>`. Der Test `src/lib/hilfe-inhalt.test.ts` prüft, dass jeder Name noch im Code vorkommt und dass „Kohorte“ nicht im Text steht (für Lernende heißt es „Gruppe“).
- **Entscheidung:** Öffentliche Seite `/anmeldehilfe` (ohne Login) mit der Antwort auf „Wie melde ich mich an?“ aus demselben Text wie die Hilfe (ohne die Kontaktfrage, Produkt-Lead 15.12.); Link „Probleme beim Anmelden?“ auf der Login-Seite.
- **Entscheidung:** Was im Code als fester Wert steht, liest die Hilfe von dort und ändert sich automatisch mit: die vier Bereiche der Navigation (`lib/nav-bereiche.ts`, auch von der Kopfleiste genutzt), die sechs Praxisschritte (`PHASEN`), die Chat-Reaktionen (`REAKTIONEN`), „Lösung zeigen“ ab dem n-ten Fehlversuch (`FEHLVERSUCHE_BIS_LOESUNG`) und der Vorlauf zum Live-Raum (`LIVE_VORLAUF_MIN`, vorher eine nackte 15 im Stundenplan).
- **Bekannte Lücke:** Was nur in der Datenbank steht, steht in der Hilfe als Text und ist von Hand zu pflegen: Bestehensgrenze (7 von 10, Migration 0077), Anzahl Versuche und Fragen im Abschlusstest, 5 Fragen im Wissens-Check (Migration 0088). Ändern sich diese Regeln, die Hilfe mit ändern.
- **Pflegeregel:** Wer eine Funktion für Lernende ändert oder umbenennt, prüft die Hilfe (`src/app/(learner)/hilfe/inhalte.tsx`) und die fünf Screenshots. Die PR-Vorlage fragt dazu.

## 2026-12-15 – Begriffe einheitlich

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead) Der Tagesstart heißt überall „Sprachtrainer“ (nicht mehr „Warm-up“ oder „Wörter von heute“), die Zeile ohne Uhrzeit „Flexibel“ (auf Home vorher „Ohne feste Zeit“), die Selbstlern-Lektion zum Live-Unterricht „Wissen festigen“, auch in der Monatsansicht. „Selbstlernen“ bleibt die Farbe und Gruppe (grün) und der Name für Selbstlern-Lektionen ohne Live-Bezug.

## 2026-12-15 – Hilfsfunktionen der Zugriffsregeln im Schema privat

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead) Die 29 `SECURITY DEFINER`-Hilfsfunktionen, die nur Zugriffsregeln und andere Funktionen brauchen (z. B. `fn_is_afcj_admin`, `fn_kann_lektion_lesen`, `fn_praxis_codewort_setzen`), liegen ab Migration `0096` im Schema `privat`. Die API bietet nur `public` und `graphql_public` an (`supabase/config.toml`), per `rpc` sind sie nicht mehr aufrufbar. Funktionen, die die App per `rpc` aufruft, bleiben in `public`.
- **Regel für neue Migrationen:** Eine neue oder ersetzte Funktion, die eine Hilfsfunktion beim Namen aufruft, bekommt `set search_path = public, privat` (sonst findet sie die Hilfsfunktion nicht). Eine neue Hilfsfunktion nur für Zugriffsregeln wird direkt in `privat` angelegt. Test `060` prüft beides beim Zurücksetzen der Datenbank. Import-Skripte, die Hilfsfunktionen nutzen, setzen den Suchpfad selbst (`scripts/import-plan/pruefungen.sql`, `uebungen.sql`).
- **Begründung:** Entfernt die Warnungen des Security Advisors zu den Hilfsfunktionen (Eintrag 2026-11-04). Kein neues Verhalten: Zugriffsregeln verweisen intern auf die Funktion, nicht auf den Namen, und Rechte bleiben an der Funktion.
- **Folgen:** Das Codewort für den Praxisflow setzt AfCJ admin nicht mehr über die API, sondern im SQL Editor (`privat.fn_praxis_codewort_setzen`) oder per direktem Insert (`scripts/sql/praxisflow_testauftrag.sql`); eine Oberfläche dafür gab es nicht.

## 2026-12-16 – Trainer:innen laden Unterlagen zu ihren Live-Terminen hoch

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead) Trainer:innen laden zu Live-Terminen, an denen sie die Anwesenheit bestätigen dürfen, Unterlagen hoch und entfernen ihre eigenen wieder (SR-81, ergänzt 16.12.2026). Es bleibt bei einem Begriff „Unterlagen“ ohne Unterart (kein eigenes „Tafelbild“). Die Dateien hängen wie bisher an der Live-Lektion des Termins (`lesson_resource`, Bucket `lesson-resources`, SR-68) und liegen im Ordner `termin/<Termin>/`; daran hängen die neuen Zugriffsregeln (Migration `0097`). Unterlagen von AfCJ sehen Trainer:innen, entfernen können sie sie nicht. Beim Hochladen gibt es die Checkbox „Im Chat ankündigen“ (vorausgewählt, nur bei eingeschaltetem Chat der Kohorte); dieselbe Nachricht entsteht innerhalb von 10 Minuten nur einmal.
- **Begründung:** Kleinster Zuschnitt für die Trainer:innen bis 18.01.2027: kein neues Datenmodell, Lernende finden die Unterlagen dort, wo sie sie schon kennen (Stundenplan, Lektion).
- **Folgen:** Unterlagen gelten vorerst programmweit, also für alle Kohorten des Programms; das Scoping je Kohorte steht in Asana („Plattform für weitere Kohorten und Programme vorbereiten“). Termine von Begleitkursen haben keine Live-Lektion und damit keine Unterlagen. Fotos werden im Browser auf 1600 px verkleinert, das hält den Speicher klein (Supabase Storage).
- **Belegt:** `supabase/migrations/0097_trainer_unterlagen.sql`, `supabase/tests/database/061_trainer_unterlagen.test.sql`, `src/app/(trainer)/trainer/unterlagen-actions.ts`, `src/lib/trainer-unterlagen.ts`

## 2026-12-16 – Notiz zur Anwesenheit und Nachtragen ohne Frist

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead) Trainer:innen können je Person und Live-Termin eine kurze Notiz festhalten (z. B. „kam 30 Minuten später“). Sie steht in einer eigenen Tabelle `anwesenheit_notiz` (Migration `0098`), nicht in `attendance`: Die Anwesenheit bleibt unveränderlich, die Notiz darf sich ändern und ist kein Nachweis. Sichtbar nur für Trainer:innen der Kohorte und AfCJ admin. Anwesenheit vergangener Termine lässt sich ohne Frist nachtragen; solange bei einem vergangenen eigenen Termin (Trainer:in des Termins) Anwesenheit fehlt, steht oben auf „Heute“ ein Hinweis mit „Jetzt nachtragen“. Mehrere Termine ergeben einen Hinweis mit Anzahl, der Knopf führt zum ältesten.
- **Begründung:** Trainer:innen vergessen das Bestätigen im Unterricht; der Hinweis holt es nach, ohne dass Nachweise verloren gehen (SR-81, ergänzt 16.12.2026).
- **Folgen:** Freitext über Personen: steht im Verarbeitungsverzeichnis (Tätigkeit 3) und im Löschweg. Lernende sehen die Notiz nicht.
- **Belegt:** `supabase/migrations/0098_anwesenheit_notiz.sql`, `supabase/tests/database/062_anwesenheit_notiz.test.sql`, `src/lib/trainer-tag.ts` (`nachtragOffen`), `src/lib/queries/trainer-bereich.ts` (`getNachtragOffen`)

## 2026-12-16 – Trainer:innen sehen das Selbstlernen ihrer Lernenden als Kennzahlen

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead, SR-117) Der Trainer-Bereich hat die Reiter „Heute“ und „Lernende“. „Lernende“ zeigt je Kohorte drei Kennzahlen und je Person Lektionen fertig (von den laut Stundenplan bis heute geplanten Selbstlern-Lektionen), Prüfungen (bestanden von versucht, Fehlversuche), Tage mit geübten Wörtern in den letzten 7 Tagen (erledigte Wort-Einheiten und Warm-ups), zuletzt aktiv und den Hinweis „Länger nicht aktiv“ ab 5 Tagen. Technisch bekommen Trainer:innen keine neuen Leserechte auf Tabellen, sondern eine Funktion `fn_trainer_selbstlernen` (Migration `0099`), die nur diese Zahlen für Kohorten mit eigenem Termin liefert. Wissens-Check und `lern_ereignis` bleiben außen vor (bisher nur Person selbst und AfCJ admin). „Chat“ öffnet das vorhandene Chat-Fenster statt einer eigenen Seite; die Zahl neuer Nachrichten steht am Reiter. Auf „Heute“ kommen die Kacheln „Selbstlernen“ (wartet etwas, wenn jemand länger nicht aktiv ist) und „Chat“ (neue Nachrichten) dazu; „Alles erledigt“ gilt erst, wenn auch sie ruhig sind.
- **Begründung:** Trainer:innen sollen sehen, wer im Selbstlernen hängt, ohne Einblick in Antworten. Eine Funktion mit Zahlen ist datensparsamer und leichter zu prüfen als neue Policies auf mehreren Tabellen.
- **Folgen:** Verarbeitungsverzeichnis (Tätigkeit 3) ergänzt; die Datenschutzerklärung muss die Verarbeitung nennen (SR-117). Gezählt werden nur aktive Einschreibungen; wer alle geplanten Lektionen fertig hat, gilt nicht als „länger nicht aktiv“. Wiederholtes Üben einer schon erledigten Wort-Einheit wird nicht gespeichert und zählt deshalb nicht als Übungstag.
- **Belegt:** `supabase/migrations/0099_trainer_selbstlernen.sql`, `supabase/tests/database/063_trainer_selbstlernen.test.sql`, `src/lib/trainer-lernende.ts`, `src/app/(trainer)/trainer/lernende/page.tsx`

## 2026-12-16 – Testkonten in echten Kohorten zählen nicht als Lernende

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead) Konten von Team und Bildungsträger dürfen in echten Kohorten eingeschrieben sein, um die Plattform wie Lernende zu erleben. Sie bekommen die Markierung `person.testkonto` (Migration `0100`), keine zusätzliche Rolle. In einer Kohorte mit mindestens einer echten Person werden Testkonten für andere ausgeblendet: Anwesenheitsliste, Hinweis zum Nachtragen und „Lernende“ im Trainer-Bereich, „Mit wem du lernst“, Nachrichten und Reaktionen im Kohorten-Chat, Beiträge im Fragen-Thread unter Lektionen (sehen nur das Testkonto selbst und AfCJ admin). Als echt zählt eine Einschreibung „aktiv“ oder „abgeschlossen“. In einer reinen Testkohorte bleibt alles sichtbar. Die eigene Ansicht des Testkontos ändert sich nie. Die Regel steht an einer Stelle (`privat.fn_testkonto_ausblenden`), die Markierung wird nur per SQL gesetzt.
- **Begründung:** Rollen vergeben Rechte (`afcj_admin`, `trainer`), und eine aktive Einschreibung führt immer in den Lernenden-Bereich; eine zusätzliche Rolle würde Testkonten Rechte geben, ohne das Problem zu lösen. Eine Regel über E-Mail-Domains wäre spröde (neue Bildungsträger) und gehört nicht in den Code. Anlass: In der Pilotkohorte stecken Team-Konten, die für Trainer:innen dauerhaft als „Anwesenheit fehlt“ und „länger nicht aktiv“ erschienen wären.
- **Nur für Lernkonten:** Die Markierung ist in diesem ersten Zuschnitt ausdrücklich nur für Lernkonten gedacht, **nicht** für Konten mit Rolle `trainer` oder `afcj_admin`. Ein markiertes Trainer-Konto wäre mit seinen Chat-Nachrichten und Ankündigungen für die Gruppe unsichtbar. Wer beides braucht (z. B. eine Trainer:in, die die Sicht der Gruppe mitverfolgt), hat zwei Konten: ein Trainer-Konto (nicht markiert) und ein Lernkonto (markiert). Beim Markieren vorher die Rollen der Konten prüfen.
- **Folgen:** Neue Auswertungen über Lernende einer Kohorte müssen die Hilfsfunktion nutzen; Test `064` prüft die bestehenden Stellen. Die Pilot-Auswertung kann statt nach Domain nach der Markierung filtern. Später denkbar: befristete Schnupper-Konten (eigene Story, nicht Teil dieser Entscheidung).
- **Belegt:** `supabase/migrations/0100_testkonten.sql`, `supabase/tests/database/064_testkonten.test.sql`

## 2026-12-16 – Einmaliger Nachtrag der Anwesenheit nach dem Release des Trainer-Bereichs

- **Status:** gültig (einmalige Maßnahme)
- **Entscheidung:** (Produkt-Lead) Mit dem Release vom 16.12.2026 zeigt der Trainer-Bereich einen Hinweis, wenn bei vergangenen Terminen Anwesenheit fehlt. Damit die Trainer:innen nicht mit einem Berg alter Termine starten, wurde auf Production einmalig „anwesend“ nachgetragen: 48 Einträge, davon 27 in der Pilotkohorte (13.11. Begleitkurs und Live-Lektion, 28.11. Begleitkurs, je 9 Lernende) und 21 in der Test-Kohorte. Nur Personen ohne Testkonto, die zum Termin schon eingeschrieben waren und noch keinen Eintrag hatten. Bestätigt über das Admin-Konto (`bestaetigt_von`), Zeitpunkt der Bestätigung 16.12.2026, nicht der Termintag; so sind die Einträge von echten Bestätigungen unterscheidbar.
- **Begründung:** Die Plattform ist im Pilot nicht die verbindliche Quelle für Anwesenheit. Die Theorie in Modul II wurde in der App konsequent gepflegt; die Lücken betrafen den letzten Tag und Begleitkurse. Laut Produkt-Lead waren die Lernenden anwesend; die Folgen für den Kompetenzfortschritt (Live-Lektion vom 13.11. gilt als erledigt) sind bewusst in Kauf genommen.
- **Folgen:** Hinweis zum Nachtragen, Tagesansicht und Anwesenheitsliste zählen ab jetzt nur Personen, die am Termintag schon eingeschrieben waren (`zumTerminEingeschrieben`); sonst bliebe der Begleitkurs vom 24.10. dauerhaft offen. Korrekturen gehen wie immer per Storno-Zeile.
- **Belegt:** `src/lib/trainer-tag.ts`, `src/lib/queries/trainer-bereich.ts`; Release-Notiz in Asana

## 2026-12-16 – Prüfungstrainer: Pool ab dem Tag der Lektion, sicher nach zwei richtigen Antworten

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead) Der Prüfungstrainer (SR-118, Migration `0102`) übt mit den Prüfungsfragen der Lektionen, die laut Stundenplan der Kohorte bis heute dran waren, ab dem Tag der Lektion, nicht erst nach dem eigenen Abschlusstest. Eine Frage ist „sicher“, wenn die letzten zwei Antworten richtig waren; Antworten aus dem Abschlusstest zählen mit, der Wissens-Check nicht. Sichtbar je Kohorte ab `cohort.pruefungstrainer_ab` (Pilotkohorte ab 15.01.2027, per SQL).
- **Begründung:** Täglich kurz üben soll ab dem ersten Tag möglich sein. Dass man vor einem Wiederholungsdurchgang alle Fragen einer Lektion samt Lösung üben kann, ist bewusst in Kauf genommen (anders als beim Wissens-Check, der am 09.12. auf fünf feste Fragen begrenzt wurde).
- **Folgen:** Die öffentlichen Funktionen nehmen kein Datum entgegen (heute = Europe/Berlin), damit niemand Fragen künftiger Lektionen abruft. Trainer:innen sehen die Trainingsantworten im ersten Schritt nicht.
- **Belegt:** `supabase/migrations/0102_pruefungstrainer.sql`, `supabase/tests/database/066_pruefungstrainer.test.sql`

## 2026-12-17 – SRs schreibt die Story-Sitzung, Claude Code liest sie nur

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead) Storys schreibt die Story-Sitzung (Claude Cowork mit dem Skill für Storys): Asana-Karte mit Story, Kontext und Entscheidungen, SR-Entwürfe und Änderungen direkt in Notion mit Status „Entwurf“. Die Produkt-Lead setzt „Bestätigt“. Prüfbare Akzeptanzkriterien stehen nur im Acceptance Check der SR; die Karte verweist auf die SR. Die Claude-Code-Sitzung holt sich Karten vom Entwicklungs-Board, liest SRs nur, ändert sie nie und baut erst, wenn die SR auf „Bestätigt“ steht; sonst fragt sie nach.
- **Begründung:** Eine Quelle für Akzeptanzkriterien und eine Stelle, an der SRs entstehen; Claude Code baut nur gegen bestätigte Anforderungen.
- **Folgen:** `CLAUDE.md` und `arbeitsweise.md` angepasst. Ändert sich ein Acceptance Check beim Bauen, hält die Sitzung an; die Änderung läuft über die Story-Sitzung.
- **Belegt:** Notion „Wofür wir es bauen“ und „Wie wir arbeiten“ (Definition of Ready)

## 2026-12-17 – Gleichrangige Trainer:innen je Praxistag

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead) Alle einem Praxistag zugeordneten Trainer:innen sind gleichrangig (SR-78). Der Zugriff auf die Kohorte hängt an der Zuordnung in `field_job_trainer`, nicht mehr nur an `field_job.instructor_id`; damit hat die zweite Trainer:in dieselben Kohortenrechte wie die erste (Lernende, Praxisberichte, Anwesenheit). Freigaben und Einschätzung im Trainer-Bereich folgen derselben Zuordnung. Die automatische Verifizierung speichert die Person, die eingeschätzt hat, auch AfCJ admin (SR-03); ohne zugeordnete Trainer:in wird weiter nicht angerechnet. Plan-Dateien und Prüfprotokoll sehen Trainer:innen des Praxistags und AfCJ admin (SR-88).
- **Begründung:** Beide Praxistrainer müssen ab Modul IV freigeben und einschätzen können; Grundlage für Freigaben im Trainer-Bereich statt Codewort.
- **Folgen:** Migration `0104`. `instructor_id` und `zweit_trainer_id` bleiben die Eingabe für Import und SQL; ein Trigger hält `field_job_trainer` gleich, weitere Trainer:innen ordnet AfCJ admin direkt zu. Lernende sehen in Home, Stundenplan und Praxisauftrag weiter höchstens zwei Namen (erste und zweite Trainer:in). Im bisherigen Ablauf (Version 1) gibt es keine gespeicherte Person; dort steht wie bisher die erste Trainer:in in der Verifizierung. Erste und zweite Trainer:in ändert man über die beiden Spalten; eine dort eingetragene Person nur aus der Tabelle zu löschen, ließe Tabelle und Spalten auseinanderlaufen.
- **Belegt:** `supabase/migrations/0104_trainer_je_praxistag.sql`, `supabase/tests/database/068_trainer_je_praxistag.test.sql`; Notion SR-03, SR-78, SR-88

## 2026-12-17 – Freigaben im Trainer-Bereich statt Codewort

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead) Im neuen Ablauf (Version 2) schickt die lernende Person Plan-Freigabe und Zuschalten per Knopf an den Trainer-Bereich; die Trainer-Einschätzung wird beim Erreichen des Schritts automatisch angefragt. Entscheiden und einschätzen dürfen die Trainer:innen des Praxistags und AfCJ admin auf ihrem eigenen Gerät (SR-65, SR-67, SR-89). Das Codewort bleibt nur für Praxisaufträge im bisherigen Ablauf, also die laufenden aus Modul II; seine Tabellen werden gelöscht, wenn diese abgeschlossen sind.
- **Begründung:** Das Codewort war die Übergangslösung für den Modul-II-Piloten ohne Trainer-Bereich. Ab Modul IV entscheiden die Trainer:innen im Trainer-Bereich; Anfrage und Entscheidung liefern Wartezeiten für die Evaluation.
- **Folgen:** Migration `0105` mit Tabelle `praxis_freigabe`. Ändert die lernende Person den Plan oder verlässt sie die Phase, wird eine offene Anfrage zurückgezogen. Die Seite der Lernenden lädt bei offener Anfrage alle 5 Sekunden neu, die Übersicht der Trainer:innen alle 15 Sekunden. Die Übersicht zeigt nur Praxistage der laufenden Woche. AfCJ admin kommt in den Trainer-Bereich und sieht dort alle Anfragen; „Heute“ und „Lernende“ zeigen für AfCJ admin keine eigenen Termine. Ein Datenschritt zum Umstellen der Modul-IV-Aufträge ist nicht nötig: Unberührte Praxisaufträge starten beim ersten Öffnen in Version 2. „Nicht freigeben“ und neue Ereignisarten folgen in Schritt C.
- **Belegt:** `supabase/migrations/0105_freigaben_trainer_bereich.sql`, `supabase/tests/database/069_freigaben_trainer_bereich.test.sql`; Notion SR-65, SR-67, SR-89

## 2026-12-17 – „Nicht freigeben“ mit optionalem Kommentar

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead, SR-119) An den Gates Plan und Zuschalten kann die Trainer:in des Praxistags oder AfCJ admin „Nicht freigeben“ wählen, optional mit Kommentar; geklärt wird vor Ort. Der Praxisauftrag bleibt, wo er ist: In Entscheiden ist der Plan weiter bearbeitbar, beim Zuschalten bleibt die lernende Person am Gate. Sie sieht „Nicht freigegeben“ und den Kommentar und fragt neu an. Trainer:innen ändern den Plan nicht.
- **Folgen:** Migration `0106`: `fn_praxis_nicht_freigeben`, Trigger macht entschiedene Anfragen unveränderlich (auch für den Superuser), Ereignisse `freigabe_angefragt`, `freigabe_erteilt`, `freigabe_nicht_erteilt` (nur Gate und Phase, kein Kommentar, SR-92). Wartezeit und Nicht-Freigaben je Gate stehen aggregiert in `scripts/sql/praxis_auswertung.sql`. Zurückgezogene Anfragen werden weiter gelöscht und zählen dort nicht. Test `070_nicht_freigeben`.

## 2026-12-18 – Prüfungstrainer in die Lernhilfen-Leiste, Sprachtrainer ohne Knopf

- **Status:** teilweise ersetzt durch 2026-12-22 (Chat im Kopf; neue Home mit Prüfungstrainer)
- **Entscheidung:** (Produkt-Lead, SR-107 bis 110 und 118) Der Prüfungstrainer übernimmt den grünen Knopf neben dem Chat (Doktorhut, ohne Zahl), ab `cohort.pruefungstrainer_ab` an jedem Tag, nicht in Lektionen (`/content/<id>`). Keine Prüfungstrainer-Kachel auf Home und keine Zeile im Stundenplan mehr; der Verweis nach jedem Abschlusstest bleibt. Ohne Fragen zeigt die Seite einen Hinweis statt 404; ohne Wahl öffnet sie das aktuelle Modul (das der zuletzt geplanten Lektion mit Fragen). Der Sprachtrainer bleibt über „Wörter von heute“, die Einladung am freien Tag (wieder da) und den Vokabelklick erreichbar. „Wissen festigen“ gilt auf Home wie im Stundenplan nur zur Live-Lektion desselben Tages. Pilotkohorte auf Production ab 04.01.2027.
- **Folgen:** Einstiegsart `leiste` im Ereignis „Prüfungstrainer geöffnet“. Weil 0103 noch nicht auf Production lief, ist `leiste` direkt in `0103` ergänzt; `0110` bringt Staging idempotent nach (läuft auf Production später ohne Wirkung mit). Ältere Einstiege `home` und `stundenplan` bleiben gültig. Das Layout fragt statt Modul und offenen Wörtern nur noch das Datum der Kohorte ab.
- **Belegt:** `supabase/migrations/0103_lern_ereignis_pruefungstrainer.sql`, `supabase/migrations/0110_pruefungstrainer_leiste.sql`, `supabase/tests/database/067_lern_ereignis_pruefungstrainer.test.sql`

## 2026-12-21 – Ausnahme: Trainer:innen pflegen Kontrollschritte und Dateien ihrer Praxisaufgaben im Backend

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead, SR-123, SR-124, SR-91, SR-88) Inhalte und Dateien pflegt grundsätzlich nur AfCJ (Eintrag zu `lernmaterialien-upload.md`). Dafür gilt eine eng gefasste Ausnahme: Trainer:innen pflegen im Trainer-Bereich (Inhalte › Praxis) je Praxisaufgabe die Kontrollschritte (Vorlage wählen, anlegen, bearbeiten, ausblenden, sortieren, prüfen) sowie Auftragsblatt, Hilfsmittel und Dateien je Kontrollschritt. Berechtigt sind Trainer:innen, denen ein Praxistag einer Kohorte des Programms zugeordnet ist, und AfCJ admin. Eine Änderung gilt für die Aufgabe im Programm und damit für alle Kohorten. Alles andere an Inhalten bleibt bei AfCJ.
- **Begründung:** Die Trainer:innen kennen die Prüfabläufe und die Grenzwert-Tabellen. Ohne diese Ausnahme müsste jede Änderung über AfCJ laufen und käme zu spät in die Praxisphase.
- **Absicherung:** Pflege nur über `fn_kontrollschritt_*` (kein direkter Schreibzugriff), jede Änderung mit Person und Zeitstempel in `kontrollschritt_protokoll`; Lernende sehen nur Schritte mit Status „geprüft“, und „geprüft“ setzt nur das ausdrückliche Prüfen. Laufende Praxisaufträge behalten die Fassung vom Eintritt in die Messphase. Dateien (PR 3) liegen in einem privaten Bucket und dürfen keine personenbezogenen Daten enthalten.
- **Folgen:** Migration `0111` (PR 1); Trainer-Seite (PR 2) und Dateien (PR 3) folgen bis 13.01.2027. Zugriffsmatrix und Datenmodell sind nachgezogen.
- **Belegt:** `supabase/migrations/0111_kontrollschritte.sql`, `supabase/tests/database/074_kontrollschritte.test.sql`, `docs/access-matrix.md`, `docs/data-model.md`, Pull Request 413

## 2026-12-22 – Chat oben rechts im Kopf statt schwebendem Knopf

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead, SR-107) Der Kohorten-Chat steht auf allen Seiten der Lernenden oben rechts neben dem Profil, mit Symbol und dem Wort „Chat“, am Handy und am Laptop am gleichen Platz. Eine Zahl zeigt neue Nachrichten, ein Megafon eine neue Ankündigung. Im Abschlusstest ist er ausgeblendet, bis das Ergebnis da ist. Der Prüfungstrainer bekommt seinen festen Platz auf Home (SR-109, SR-118); der Teil der Entscheidung vom 18.12.2026 dazu ist damit zurückgenommen.
- **Begründung:** Nichts Schwebendes verdeckt mehr Inhalt.
- **Folgen:** Auf den Fokus-Seiten der Lektion kommt der Chat mit dem Fokus-Rahmen.
- **Belegt:** `src/components/nav/chat-knopf.tsx`, `src/components/lernhilfen/chat-hinweis-kontext.tsx` (`ChatAusImTest`), `src/lib/lernhilfen.ts`

## 2026-12-22 – Home zeigt genau eine Hauptaufgabe

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead, SR-73, SR-79, SR-93, SR-109, SR-118) Home hat eine feste Reihenfolge: Begrüßung, eine Hauptaufgabe mit höchstens einem Hauptknopf, „Jeden Tag ein bisschen“ (Prüfungstrainer, Sprachtrainer), „Nächster Termin“, Kompetenzringe des Moduls. Vorrang hat, was gerade läuft, dann was heute noch kommt, dann was heute offen ist; Prüfungen und Veranstaltungen zählen dabei wie Termine. Weitere Einträge von heute stehen ruhig unter „Heute außerdem“. Am freien Tag lädt Home zum Prüfungstrainer ein, sonst zu den Wörtern der Woche. Der Wochenrückblick, die eigene Ansicht ab 17 Uhr, die Druckliste am freien Tag und das Menü „⋯“ am Live-Termin entfallen. Der Einstieg heißt überall „Sprachtrainer“.
- **Begründung:** Lernende sehen sofort, was jetzt dran ist und wann sie fertig sind.
- **Folgen:** Keine Migration. Der schwebende Prüfungstrainer-Knopf entfällt; der Prüfungstrainer ist über Home und den Verweis nach dem Abschlusstest erreichbar, sein Einstieg auf Home zählt als `home`. „Test offen“ steht an einer begonnenen Lektion, solange ein gewerteter Versuch möglich ist, weil alles vor dem Test freiwillig ist. Offenes von früheren Tagen erscheint nur am freien Tag. Ist der Abschlusstest dreimal gewertet und nicht bestanden, gilt die Lektion auf Home als geschlossen und wird nicht mehr angeboten; auf Teilschritt und Kompetenz wird sie nicht angerechnet (`unit_progress` bleibt unverändert). Ein Praxistag mit Uhrzeit hat nur noch in seiner Zeit Vorrang vor einem Live-Termin, ohne Uhrzeit den ganzen Tag.
- **Belegt:** `src/lib/home-tag.ts` (`getDayState`, `weitereHeute`, `freieLage`, Test), `src/app/(learner)/home/`, `src/app/vorschau/home/page.tsx`

## 2026-12-22 – Videos und Übungen: eine Sache zur Zeit, immer überspringbar

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead, SR-107, SR-114, SR-115) Videos, Übungen und der Wissens-Check stehen im gemeinsamen Fokus-Rahmen: oben Schließen, Tätigkeit und Chat, unten die eine Hauptaktion. „Freiwillig“ steht sichtbar dabei. „Überspringen“ führt zum nächsten Inhalt, „Direkt zum Test“ zum Abschlusstest, solange er sich noch machen lässt. Am Laptop steht links die Liste der Lektion, am Handy öffnet „Video 2 von 4“ das Panel der Tätigkeit.
- **Begründung:** Pflicht ist nur der Abschlusstest. Wer etwas nicht braucht, kommt mit einem Tipp weiter.
- **Folgen:** Keine Migration. Nach bestandenem Test und nach dem dritten Versuch führen die Seiten nicht mehr zum Test, sondern zurück zur Lektion. Der Knopf heißt weiter „Video laden“, weil die Datenschutzerklärung ihn so nennt. Lektionen mit SCORM-Paket behalten Aufbau und Ablauf; Antwortfelder haben dort und im Prüfungstrainer nur einen deutlicheren Rand und etwas größere Schrift.
- **Belegt:** `src/app/(learner)/content/[lessonId]/fokus-seite.tsx`, `video-fokus.tsx`, `uebungen-abschnitt.tsx`, `wissens-check.tsx`, `src/lib/lektion-layout.ts` (`nebenwege`, `testMachbar`), `src/app/vorschau/lektion/fokus/page.tsx`

## 2026-12-22 – Abschlusstest: Fokus-Rahmen und ein klares Ergebnis

- **Status:** teilweise ersetzt durch „Verweis zum Prüfungstrainer erst ab dem Tag der Lektion“ (2026-12-22)
- **Entscheidung:** (Produkt-Lead, SR-105, SR-107, SR-118) Der Abschlusstest und „Antworten ansehen“ stehen im gemeinsamen Fokus-Rahmen. Im Test gibt es keinen Chat und keine Nebenwege, nur „Schließen“ und die eine Hauptaktion. Das Ergebnis steht in der Lektion. Darunter führt „Jeden Tag ein bisschen“ nach jedem abgeschlossenen Versuch zum Prüfungstrainer, sobald er für die Kohorte freigeschaltet ist, aber nicht, solange ein weiterer Versuch läuft (dort stehen sofort Lösungen aus demselben Fragenpool). Sind alle Teilschritte erreicht, heißt der Abschnitt „Das kannst du jetzt“ und zeigt die Kann-Sätze offen.
- **Begründung:** Im Test zählt nur die Frage. Danach sollen Lernende sofort sehen, was sie geschafft haben und wie es weitergeht.
- **Folgen:** Keine Migration. Ziehung, Wertung und Abschluss bleiben unverändert. Den Verweis zum Prüfungstrainer gab es bisher nur in älteren Lektionen, jetzt auch im neuen Lektionslayout.
- **Belegt:** `src/app/(learner)/content/[lessonId]/test/test-fokus.tsx`, `test/antworten/antworten-ansicht.tsx`, `lektion-uebersicht.tsx`, `src/app/vorschau/lektion/test/page.tsx`

## 2026-12-22 – Prüfungstrainer: Startseite mit einem Knopf, Runde im Fokus-Rahmen

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead, SR-107, SR-118) Der Prüfungstrainer zeigt zuerst die Hauptkarte mit „10 Fragen starten“, daneben den Stand „sicher, üben, neu“. Eine Runde steht im gemeinsamen Fokus-Rahmen mit „3 von 10“ und Chat. Am Ende stehen das Ergebnis und die Fragen, die wiederkommen.
- **Begründung:** Wer nur zehn Minuten hat, soll sofort anfangen können und beim Üben nur die eine Frage sehen.
- **Folgen:** Keine Migration. Auswahl, Wertung und „heute geübt“ bleiben unverändert. „Schließen“ führt zu Home; eine nicht beendete Runde wird wie bisher nicht fortgesetzt, die gegebenen Antworten bleiben gespeichert. Geht nur die Rückmeldung unterwegs verloren, geht es ohne Erklärung weiter, und das Ergebnis zählt nur die ausgewerteten Fragen. In Wissens-Check, Prüfungstrainer und älteren Lektionen sind alle Antwortfelder jetzt gleich breit.
- **Belegt:** `src/app/(learner)/pruefungstrainer/trainer-ansicht.tsx`, `runde.tsx`, `src/lib/mit-verbindung.ts`, `src/app/vorschau/pruefungstrainer/page.tsx`

## 2026-12-22 – Sprachtrainer: eine Karte, ein Hauptknopf

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead, SR-107, SR-110) Der Sprachtrainer steht im gemeinsamen Fokus-Rahmen mit Chat. Oben stehen die Reiter „Heute“, „Diese Woche“ und „Modul“, darunter eine Karte. Der Hauptknopf heißt zuerst „Erklärung zeigen“, dann „Nächstes Wort“. Wer das Wort schon kennt, geht direkt weiter. Am Ende steht „Geschafft!“ mit der Zahl der geübten Wörter.
- **Begründung:** Vorher standen bis zu fünf Knöpfe gleichzeitig da. Am Handy war der wichtigste erst nach dem Scrollen zu sehen.
- **Folgen:** Keine Migration. Reiter, Startlogik, „erledigt“ nach der letzten Karte und Druckliste bleiben. Wer über ein einzelnes Wort kommt und dann einen Reiter antippt, zählt nicht mehr als zweites Öffnen, weil der Wechsel im Browser läuft. Das Warm-up behält seine Darstellung. Nach der letzten Karte bleibt der Abschluss stehen, auch wenn die Seite ohne Reiter in der Adresse geöffnet wurde.
- **Belegt:** `src/app/(learner)/fachsprache/sprachtrainer/sprachtrainer-ansicht.tsx`, `trainer-karten.tsx`, `src/app/vorschau/sprachtrainer/page.tsx`

## 2026-12-22 – Lektion: gleicher Kompetenzwert wie auf Home, sofortige Reaktion beim Tippen

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead, SR-62, SR-107, SR-114) Der Ring in der Lektion rechnet wie Home und die Kompetenzseite: Angefangene Teilschritte zählen anteilig. Der helle Teil zeigt nur, was diese eine Lektion noch bringt; bei erledigter oder nach drei Versuchen geschlossener Lektion fehlt er. Beim Wechsel zu Übung, Video oder Test steht sofort der Fokus-Rahmen mit „Wird geladen …“. Die Listen „4 Videos“ und „6 Übungen“ haben einen weißen Kopf, Text ab 16 px und den Hauptknopf in Lime.
- **Begründung:** Im Test zeigte dieselbe Kompetenz auf Home 10 %, in der Lektion 0 %. „Übung starten“ blieb rund zwei Sekunden ohne sichtbare Reaktion und wirkte kaputt.
- **Folgen:** Keine Migration. „Erfüllt“ bleibt die AND-Regel aus der Datenbank.
- **Belegt:** `src/lib/kompetenz-anteil.ts` (Test `src/lib/kompetenz-anteil.test.ts`), `src/app/(learner)/content/[lessonId]/fokus-laedt.tsx`, `loading.tsx`, `taetigkeit-panel.tsx`

## 2026-12-22 – Verweis zum Prüfungstrainer erst ab dem Tag der Lektion

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead, SR-118) „Diese Fragen im Prüfungstrainer wiederholen“ steht nach dem Abschlusstest erst, wenn die Lektion im eigenen Stundenplan dran war.
- **Begründung:** Der Fragenpool enthält nur Lektionen bis heute. Wer vorarbeitet, landete sonst auf „Noch keine Fragen“.
- **Folgen:** Keine Migration. Schränkt den Verweis nach jedem Abschlusstest ein; der Wortlaut von SR-118 wird in Notion ergänzt.
- **Belegt:** `src/lib/pruefungstrainer.ts` (`trainerVerweisHref`), `src/lib/queries/pruefungstrainer.ts` (`getLektionAb`), `src/app/(learner)/content/[lessonId]/page.tsx`

## 2026-12-22 – Worterklärung klappt unter dem Satz auf

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead, SR-24) Die Erklärung zu einem Fachwort öffnet sich nicht mehr in einem Fenster, sondern klappt direkt unter dem Satz auf. Bei Titeln, Namen, Übungskarten und Chat-Nachrichten steht sie unter dem Element. Es ist immer nur eine Erklärung offen. Erneutes Antippen, „Schließen“ oder Esc klappt sie zu. Das angetippte Wort bleibt an seiner Stelle auf dem Bildschirm.
- **Begründung:** Das Fenster verdeckte den Satz, den man gerade verstehen wollte.
- **Folgen:** Keine Migration. Inhalt, Vorlesen, Link in den Sprachtrainer und Messung bleiben. Das Satzende wird im Text erkannt; Punkte nach Abkürzungen, einzelnen Buchstaben und Zahlen beenden keinen Satz. Endet der Satz erst hinter einer fetten Stelle oder einem Link, steht die Erklärung unter dem Absatz. Der Chat springt bei Nachrichten von anderen nicht ans Ende, solange dort eine Erklärung offen ist. In Fenstern schließt Esc zuerst die Erklärung.
- **Belegt:** `src/components/fachsprache/vokabel-bereich.tsx`, `worterklaerung.tsx`, `wort-offen.ts`, `src/lib/vokabeln.ts` (`satzEnde`, Test), `src/app/vorschau/woerter/page.tsx`

## 2026-12-22 – Kompetenzseite: ein Prozentwert, ein Aussehen

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead, SR-61, SR-62, SR-63) Das Kompetenz-Fenster zeigt denselben Prozentwert wie Liste, Home und Lektion: Angefangene Schritte zählen anteilig. Es hat einen weißen Kopf, die lila Fläche gibt es nur noch einmal auf der Seite. Je Schritt steht das Zeichen links und darunter der Stand in Worten. „Heute dran“ steht auch in der Liste als Text.
- **Begründung:** Dieselbe Kompetenz zeigte im Fenster 0 % und in der Liste 24 %. Viele Texte waren klein und grau, „Heute dran“ war in der Liste nur am Leuchten zu erkennen.
- **Folgen:** Keine Migration. Text ab 16 px; `ProgrammZeile`, `ModulZeichen` und `LeerHinweis` sind damit auf allen Lernenden-Seiten größer und dunkel, der Labortag bleibt. Die Lernaktivitäten nennen nur noch das Modul, nicht mehr zusätzlich seinen Namen.
- **Belegt:** `src/app/(learner)/kompetenzen/`, `src/components/fortschritts-ring.tsx`, `src/app/vorschau/kompetenzen/page.tsx`

## 2026-12-23 – Stundenplan: gleicher Aufbau, größere Schrift

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead, SR-13, SR-68) Aufbau, Zustände und Wege im Stundenplan bleiben. Titel, Umschalter, Tage, Selbstlern- und Sprachtrainer-Zeilen haben Text ab 16 px in dunkler Farbe, Umschalter, Pfeile und Tage sind mindestens 44 px hoch. 14 px steht nur im Raster: Uhrzeiten, Zusatzzeilen und Knöpfe in den Blöcken der Woche, Titel gleichzeitiger Termine, Monatseinträge am Laptop. Vergangenes ohne Abschluss bleibt gedämpft, weil SR-13 drei unterscheidbare Zustände verlangt. Eine Stunde ist am Handy 80 px und in der Tagesansicht am Laptop 72 px hoch.
- **Zwei Termine zur gleichen Zeit:** In der Woche und am Handy zeigen die Blöcke Symbol, Uhrzeit und Titel, bei offenem Live-Raum dazu „Live“. Trainer:in und Ort stehen für Bildschirmleser weiter im Link und sichtbar in der Tagesansicht am Laptop. In schmalen Spalten stehen Beginn und Ende untereinander.
- **Begründung:** Die Schrift war mit 11 bis 13 px zu klein und oft grau, Titel waren bei gleichzeitigen Terminen abgeschnitten.
- **Folgen:** Keine Migration. Die Tagesansicht am Handy ist länger als vorher.
- **Belegt:** `src/app/(learner)/schedule/`, `src/app/vorschau/stundenplan/page.tsx`

## 2026-12-23 – Programmseite: diese Woche zuerst

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead, SR-14, SR-111) Unter dem Kopf steht „Diese Woche“ mit den Themen der laufenden Kalenderwoche nach dem Stundenplan; ihre Lektionen sind direkt antippbar, Praxisaufträge nur bei eingeschaltetem Link (`PRAXISAUFGABE_LINK`). Zugewiesene Praxisaufträge stehen einmal, beim Praxistag. Darunter bleiben „x von y Modulen erledigt“, „Dein Weg“ mit allen Modulen und die Gruppe wie bisher. Ohne Termine in dieser Woche fällt der Abschnitt weg. „Inhalte ansehen“ ist der eine Hauptknopf in Lime; Lektionen von heute tragen einen dunklen Rand und das Wort „heute“ statt Lime.
- **Begründung:** Zur Lektion von heute führte der Weg bisher über Modul, „Inhalte ansehen“ und Woche. Viele Texte waren klein und grau.
- **Folgen:** Keine Migration, keine zusätzliche Abfrage. Das Fenster mit den Inhalten hat einen weißen Kopf wie das Kompetenz-Fenster.
- **Belegt:** `src/app/(learner)/content/`, `themenDieserWoche` in `src/lib/programm-inhalte.ts` mit Test, `src/app/vorschau/programm/page.tsx`

## 2026-12-23 – Live-, Material- und Kapitel-Lektionen: gleiche Knöpfe und Schriftgrößen

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead, SR-15, SR-68, SR-85, SR-102, SR-105, SR-114) Lektionen ohne den neuen Aufbau in Schritten nutzen dieselben Bausteine: Lime für die Hauptaktion („Beitreten“, „Weiter“, „Als erledigt markieren“, Prüfungsfragen starten). Hat eine Live-Lektion auch Prüfungsfragen, sind „Beitreten“ und der Start der Prüfungsfragen beide Lime, jeweils in der eigenen Karte. Weiß mit Rand sind Freiwilliges und Nebenwege (Übung starten, „Üben (zählt nicht)“, Video laden, „Wissen festigen“, Unterlagen). Text ab 16 px und dunkel. Ausnahmen in 14 px: Bildquellen an Antworten und Beschriftungen im Bild. Der Hinweis zu YouTube steht direkt unter der Videofläche statt darin, weil er am Handy abgeschnitten war.
- **Begründung:** Neue und ältere Lektionen sollen gleich aussehen. Viele Texte waren klein und grau.
- **Folgen:** Aufbau, Ablauf und Daten bleiben gleich, keine Migration. Videos laden weiterhin erst nach dem Klick.
- **Belegt:** `src/app/(learner)/content/[lessonId]/`, `src/components/zaehlt-nicht-etikett.tsx`, `src/app/vorschau/lektion/bausteine/page.tsx`

## 2026-12-23 – Praxisflow: eine Datei je Phase, alter Ablauf entfernt

- **Status:** gültig
- **Entscheidung:** Der Praxisflow lag in einer Datei mit 1.965 Zeilen. Stand und Navigation bleiben in `praxisflow-ablauf.tsx`, die Karten liegen je Phase in `phasen/`, die Reihenfolge der Schritte in `src/lib/praxisflow-weg.ts` (mit Unit-Test). Am Aussehen und an den Funktionen ändert sich nichts.
- **Entscheidung:** Die Bearbeitung im früheren Ablauf (Version 1) ist aus der Oberfläche entfernt: Listen für Werkzeuge und Material, einzelne Arbeitsschritte abhaken, Codewort-Felder, Diktat. Sie war seit dem 14.12.2026 nicht mehr erreichbar. Begonnene alte Aufträge bleiben lesbar und melden für die Auswertung (SR-92) nur noch das Öffnen, keine Schritte; abgeschlossene zeigen weiter ihre Auftragsakte. Die Funktionen in der Datenbank bleiben unverändert.
- **Vorschau:** `/vorschau/praxisflow` zeigt jeden Schritt mit Beispieldaten.

## 2026-12-23 – Praxisauftrag: Rahmen wie in der Lektion, „Alle Phasen“ und „Unterlagen“

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead, SR-64, SR-88, SR-107) Der Praxisauftrag nutzt den Fokus-Rahmen: oben Schließen, „2 von 6“ und Chat, die Navigation ist ausgeblendet. Unten stehen „Unterlagen“ und am Handy „Alle Phasen“, am Laptop stehen die Phasen links. Erreichte Phasen sind antippbar wie bisher, gesperrte tragen ein Schloss, dazu steht in einem Satz, was zuerst fertig sein muss.
- **Unterlagen:** Ein Fenster mit Auftrag, Hilfen, Plänen und Protokoll ersetzt die vier Kacheln. Bei Aufgaben ohne Prüfung fehlt „Protokoll“.
- **Ende einer Phase:** eine lila Fläche mit dem nächsten Schritt, darunter der Weg, unten „Weiter: Planen“. Nach Bewerten steht „Alle 6 Phasen geschafft!“ statt „Vollständige Handlung geschafft!“.
- **Schließen statt „Zurück zum …“:** Das Ziel bleibt die Seite, von der aus der Auftrag geöffnet wurde; Screenreader hören es dazu. SR-64 nennt noch den früheren Wortlaut.
- **Folgen:** Keine Migration. Für die Auswertung (SR-92) melden nur noch geöffnete Fächer mit Dateien `hilfe_geoeffnet` und `vorschau_geoeffnet`, leere Fächer nicht mehr. Labortage bleiben unverändert.
- **Belegt:** `praxisflow-rahmen.tsx` und `praxisflow-unterlagen.tsx` in `src/app/(learner)/praxistag/[fieldJobId]/`, `src/components/lernen/weg.tsx`, `/vorschau/praxisflow`

## 2026-12-23 – Praxisauftrag: Informieren mit Foto-Prüfung, Hauptknopf unten fest

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead, SR-64, SR-88) Je Schritt steht oben eine Frage und unten im Rahmen genau eine Hauptaktion. Nach dem Hochladen fragt der Auftrag „Kann man alles lesen?“ mit „Ja, weiter“ und „Nein, neues Foto“.
- **Hochladen:** An Geräten mit Touch öffnet „Foto machen“ die Kamera, „Datei wählen“ die Dateien; mit Maus gibt es einen Knopf. Formate und Größengrenze bleiben.
- **Neues Foto:** Es ersetzt die einzige vorhandene Datei. Die alte wird erst gelöscht, wenn die neue gespeichert ist. Bei mehreren Seiten löscht man einzeln und fügt hinzu.
- **Auftragsblatt der Trainer:in (SR-124):** „Dein Auftrag ist da“, ohne Hochladen.
- **Folgen:** Keine Migration. Die Zahl der Schritte und ihre Kennungen bleiben, damit auch die Auswertung (SR-92).
- **Belegt:** `praxisflow-schritt.tsx`, `phasen/informieren.tsx` und `useDateiAblage` in `praxisflow-dateien.tsx` unter `src/app/(learner)/praxistag/[fieldJobId]/`

## 2026-12-23 – Praxisauftrag: Planen und Entscheiden, Freigabe als eigene Ansicht

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead, SR-64, SR-65, SR-119) Material und Arbeitsschritte stehen am Handy als Liste, ein Tipp öffnet eine Zeile zum Bearbeiten; ab Tablet-Breite bleibt es eine Tabelle. Entscheiden fragt „Stimmt dein Plan?“ und hat danach je Stand eine eigene Ansicht: wartet, nicht freigegeben mit Kommentar, freigegeben.
- **Gesperrt beim Warten:** Solange die Anfrage offen ist, lassen sich Plan und Zeichnung in der Oberfläche nicht ändern (SR-64). Die Datenbank sperrt nicht: Speichert ein zweites Gerät mit eigenen Änderungen, zieht der Trigger aus `0105` die Anfrage zurück.
- **Zwei Geräte:** Ein neuerer Stand vom Server ersetzt den lokalen, solange hier nichts geändert ist. Haben beide Geräte geändert, gilt das letzte Speichern.
- **Hauptknopf:** Er ist nie gesperrt, weil etwas fehlt; er führt zum fehlenden Feld. Gesperrt ist er nur, während gespeichert wird.
- **Freigabe:** Sie ist selbst der Moment am Ende von Entscheiden, „Ich fange an“ führt direkt zu Durchführen. Bei zwei Trainer:innen steht kein Name, weil jede von beiden freigeben kann (SR-78).
- **Schließen:** Plan und Notizen werden vorher gespeichert. Klappt das nicht oder ist eine Zeile halb fertig, fragt ein Fenster nach. Der Zurück-Knopf des Browsers und das Schließen des Tabs speichern nicht; am Handy ist jede übernommene Zeile schon gespeichert.
- **Folgen:** Keine Migration. Schritte und Kennungen bleiben, damit auch die Auswertung (SR-92).
- **Belegt:** `praxisflow-plan.tsx`, `praxisflow-freigabe.tsx`, `praxisflow-schliessen.tsx`, `phasen/planen.tsx` und `phasen/entscheiden.tsx` unter `src/app/(learner)/praxistag/[fieldJobId]/`

## 2026-12-23 – Praxisauftrag: Durchführen und Kontrollieren, Rückblick je Phase eine Frage

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead, SR-64, SR-65, SR-91, SR-123) Durchführen zeigt den ganzen Plan zum Lesen. Kontrollieren beginnt mit einem Überblick über die Teile, danach ein Prüfschritt je Ansicht. Der Rückblick stellt je Phase eine eigene Frage; „Noch nicht“ führt in die Phase, die bestätigten Phasen bleiben bestätigt.
- **Spannung:** Vor der Freigabe und beim Warten steht groß, dass noch nichts eingeschaltet wird. Auch nach der Freigabe heißt es „nur, wenn die Trainer:in dabei ist“, weil die App das nicht wissen kann. Beim Nachsehen fordert nichts mehr zum Einschalten auf.
- **Doppeltipp:** Der Hauptknopf liegt in jedem Schritt an derselben Stelle. Deshalb nimmt ein neuer Schritt 500 ms lang keine Klicks an, sonst wäre die nächste Prüfung abgehakt; zurücknehmen lässt sie sich nicht.
- **Prüfprotokoll:** Nach dem Hochladen fragt „Ist alles ausgefüllt?“ nach Mängeln, Name, Datum und Unterschrift.
- **Folgen:** Keine Migration. Schritte und Kennungen bleiben, damit auch die Auswertung (SR-92).
- **Belegt:** `phasen/durchfuehren.tsx`, `phasen/kontrollieren.tsx`, `phasen/rueckblick.tsx` und `praxisflow-schritt.tsx` unter `src/app/(learner)/praxistag/[fieldJobId]/`

## 2026-12-23 – Praxisauftrag: Bewerten, Reflexion und Abschluss, Auftragsakte auf Tipp

- **Status:** gültig
- **Entscheidung:** (Produkt-Lead, SR-64, SR-89, SR-90) Nach dem Abschluss steht „Praxisauftrag geschafft!“ mit dem nächsten Auftrag; die Auftragsakte öffnet sich auf Tipp. Gedruckt wird immer die Akte, auch wenn sie zu ist.
- **Bewerten:** Eine angefangene Deutung wird bei „Zurück“, „Alle Phasen“ und „Schließen“ gespeichert, wie Plan und Notizen.
- **Reflexion:** Jedes Kriterium ist eine kurze Frage, die für die eigene Einschätzung und die der Gruppe passt. Übersprungenes bekommt keinen Haken. Im Ergebnis stehen nur Spalten von Personen, die Punkte gegeben haben.
- **Namen:** Die zweite Person heißt „eine Person aus deiner Gruppe“ statt „Peer“. Über den Punkten steht „Trainer:in“ ohne Namen, weil auch eine andere berechtigte Person einschätzen darf.
- **Punkte 10 bis 0:** Die Beschreibungen sind gekürzt und gelten für Lernende und Trainer:innen gleich, damit beide nach derselben Skala einschätzen. Kriterien, Skala und K.-o.-Regel bleiben.
- **Folgen:** Keine Migration. Schritte und Kennungen bleiben, damit auch die Auswertung (SR-92). Aufträge aus dem früheren Ablauf bleiben lesbar.
- **Belegt:** `phasen/bewerten.tsx`, `phasen/reflexion.tsx`, `praxisflow-fertig.tsx`, `praxisflow-akte.tsx` und `praxisflow-punkte.tsx` unter `src/app/(learner)/praxistag/[fieldJobId]/`

## 2026-12-23 – Kleine Seiten: gleiche Knöpfe und Schriftgrößen, „Gruppe“ statt „Kohorte“ im Profil

- **Status:** gültig
- **Kontext:** Anmeldung, Hilfe, Profil, Konto-Menü, Navigation, Fußzeile, Fachsprache-Einheit, Warm-up und Tagesübersicht hatten noch graue Texte unter 16 px und eigene Knöpfe.
- **Entscheidung:** (Produkt-Lead, SR-13, SR-16, SR-77, SR-84, SR-101, SR-103) Sie nutzen die Bausteine aus `src/components/lernen/`: Text ab 16 px und dunkel, Lime nur für die eine Hauptaktion (auch „Anmeldelink anfordern“), der aktuelle Fortschritt in Lila, Erledigtes grün mit Haken. Im Profil heißt es „Gruppe“, in der Foto-Einwilligung „Gruppe (Kohorte)“, damit sie zur Datenschutzerklärung passt. Im Quiz steht bei einer falschen Antwort „Das stimmt noch nicht. Versuch es noch einmal.“ Kleiner bleiben nur die Wörter der unteren Leiste (13 px) und Bildquellen (14 px).
- **Folgen:** Fußzeile und Anmeldung gelten auch für Trainer:innen und Admins. Der Trainer-Bereich sagt weiter „Kohorte“.
- **Belegt:** `src/app/login/`, `src/components/nav/`, `src/app/(learner)/hilfe/`, `src/app/(learner)/fachsprache/`

## 2026-12-23 – Chat-Fenster: größere Schrift, „Gruppe“ für Lernende

- **Status:** gültig
- **Kontext:** Im Chat waren viele Texte 11 bis 14 px groß und grau, die Knöpfe an der Nachricht schwer zu treffen.
- **Entscheidung:** (Produkt-Lead, SR-83, SR-106, SR-117) Text ab 16 px und dunkel (nur Kürzel im Kreis kleiner), „Antworten“, „Melden“, „Löschen“ und Reaktionen mit 44 px Tippfläche und immer voll sichtbar. Für Lernende heißt es „Chat deiner Gruppe“ und „Für alle in deiner Gruppe“. Aufbau, Rechte und Reaktionen bleiben. Der Wortlaut der Chat-Regeln bleibt unverändert.
- **Folgen:** Dieselbe Komponente steht im Trainer-Bereich; dort bleibt „Kohorte“.
- **Belegt:** `src/components/chat/kohorten-chat.tsx`

### 2026-12-23 – Ladezeit: Seiten eine Minute merken, Abfragen bündeln
- **Entscheidung:** Home, Stundenplan, Kompetenzen, Programm und Hilfe bleiben im Browser eine Minute im Zwischenspeicher (`unstable_dynamicStaleTime = 60` je Seite). Speichern über Server Actions mit `revalidatePath`, `router.refresh()` und Abmelden leeren ihn. `requireCurrentLearner` lädt Person, Einschreibung, Kohorte, Programm und Organisation in einer Welle statt in drei; das Profilfoto holt nur noch das Layout. Unabhängige Abfragen auf Home, Programm, Kompetenzen und in Lektionen laufen gleichzeitig. Keine Migration, Zugriff weiter über RLS.
- **Begründung:** Jeder Klick lud die ganze Seite neu, auch beim Zurückspringen; die Wartezeit entstand vor allem durch Abfragen nacheinander. Folge: Änderungen von außen (z. B. Freigabe, Planänderung) und Uhrzeit-Wechsel (z. B. Beginn eines Live-Termins) erscheinen auf diesen fünf Seiten bis zu eine Minute später. Der Praxisauftrag und Lektionen merken sich nichts und laden immer frisch. Die Einstellung ist in Next.js noch als „unstable“ benannt: bei einem Next-Update prüfen; fällt sie weg, laden die Seiten wieder bei jedem Klick.
- **Status:** gültig
- **Belegt:** SR-13, SR-14, SR-24; `src/lib/queries/session.ts`, `src/lib/queries/content.ts`, Seiten unter `src/app/(learner)/`

### 2026-12-23 – Gestaltungsregeln der Lernenden an einem Ort
- **Entscheidung:** Regeln, Maße und Bausteine der Lernenden-Oberfläche stehen in `docs/design-lernende.md` und gehen dort Abschnitt 1 der Design-Vorgaben vor. `CLAUDE.md` verweist darauf, der PR-Prüfer (`.claude/agents/code-reviewer.md`) prüft sie. Der Trainer-Bereich behält sein eigenes Aussehen.
- **Begründung:** Der ältere grüne Stil und die Regeln für Lernende standen gleichrangig nebeneinander, und keine Prüfung griff sie auf. So bleiben neue Seiten einheitlich.
- **Status:** gültig
- **Belegt:** `docs/design-lernende.md`, `docs/design-specifications.md` (Abschnitte 1 und 1.1a)

## Offene technische Schulden

Diese Punkte sind keine Entscheidungen, sondern bekannte Lücken; was daraus wird, steht in Asana.

**Nachweise sind nicht durchgehend unveränderlich.** Belegt ist: `attendance` und `verification` haben seit Migration `0032` einen `BEFORE UPDATE`-Trigger (`unveraenderlich`), der jedes Update ablehnt, auch für AfCJ admin; Korrekturen laufen als Storno-Zeile mit `korrigiert_id`. Löschen ist dort nicht gesperrt: `attendance_admin_all` und `verification_admin_all` (Migration `0009`) bleiben bestehen, und der Kommentar zu `fn_unveraenderlich` in `0032` sagt, dass das Löschen für AfCJ admin bleibt, bis der Löschweg entschieden ist. Für `unit_progress`, `field_capture` und `field_capture_antwort` findet sich in den Migrationen kein Schutz-Trigger; sie sind veränderbar.

**Löschweg.** Löschen einer Person ist ein manuelles Verfahren, beschrieben in `loeschweg.md`. Die Abwägung zwischen Löschanspruch, Unveränderlichkeit der Nachweise und Aufbewahrungspflicht ist nicht rechtlich geprüft.

**`field_job` ohne Verweis auf die Einschreibung.** Ein Praxistag verweist auf die lernende Person (`learner_id`, Löschweitergabe) und auf den Auftragstyp, aber nicht auf die Einschreibung (Migration `0005`, keine spätere Migration ergänzt einen Verweis). Korrektur zur ersten Fassung dieses Abschnitts: Nur der Plan-Eintrag `schedule_entry` trägt die `enrolment_id` und kaskadiert mit der Einschreibung (`0005`). Wird die Einschreibung gelöscht, bleibt die `field_job`-Zeile bestehen, ohne dass ein Plan-Eintrag der Einschreibung auf sie zeigt; das ist die Folge des fehlenden Verweises, im Betrieb nicht geprüft.

**Hilfsfunktionen über die API erreichbar.** Erledigt mit Migration `0096` (Eintrag 2026-12-15, „Hilfsfunktionen der Zugriffsregeln im Schema privat“). Offen bleiben die Warnungen zu den Funktionen, die die App per `rpc` aufruft; sie sind gewollt.
