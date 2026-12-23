# Dokumentation: Einstieg

Dieses Verzeichnis enthält den technischen Stand der Plattform, ihre Abläufe und die technischen Entscheidungen. Das Repository ist öffentlich: Hier stehen weder Personennamen noch E-Mail-Adressen noch Listen mit Personenbezug, und es stehen hier keine Zugangsdaten. Rollen (Produkt-Lead, Trainer:in, Sitzung) ersetzen Namen.

## Was steht wo

Jede Art von Information hat genau einen Ort. Gibt es zu einer Sache zwei Fassungen, gilt die am Ort aus der Tabelle; die andere wird gelöscht oder durch einen Verweis ersetzt.

| Was | Wo |
|---|---|
| Aufgaben, Status, Prioritäten, Termine, Bauzeiträume | nur in Asana |
| Technischer Stand, Abläufe, technische Entscheidungen | Repository, dieses Verzeichnis `docs/` |
| System Requirements (SR-Datenbank, SR-Nummern, Regeln auf „Wofür wir es bauen“), Produktbeschreibung („Was es ist und wie es funktioniert“), Datenschutz-Dokumentation („Wie wir Daten und Menschen schützen“), alles mit Personenbezug (Kontaktwege, Listen, Zuständigkeiten mit Namen) | Notion |
| Skizzen und Diagramme ohne Status | Miro |
| Passwörter, Schlüssel, Zugangsdaten | nur im Team-Passwort-Manager, nie in Chat, Notion, Asana oder Repository |

Statusdokumente („Stand vom …“, „offen“, „erledigt“) gehören nicht nach `docs/`. Ein Dokument beschreibt, wie etwas funktioniert oder warum es so entschieden wurde, und bleibt damit gültig, bis sich der Mechanismus ändert. Was sich pro Woche ändert, steht in Asana. Wie die Arbeit mit Claude-Code-Sitzungen abläuft, steht in `arbeitsweise.md`; die Regeln für den Code stehen in `CLAUDE.md` im Wurzelverzeichnis.

## Index der aktiven Dokumente

**Spezifikation, Datenmodell, Rechte**

| Datei | Zweck |
|---|---|
| `requirements.md` | Auszug der System Requirements aus Notion (Nummer, Titel, Typ, Acceptance Check); wird nicht von Hand geändert. |
| `sr-registry.json` | Die in Notion vergebenen SR-Nummern, gegen die ein Test Code und Doku prüft. |
| `traceability.md` | Wo jede SR im Code, in Migrationen und Tests umgesetzt ist, dazu die Tabelle der alten, im Repo vergebenen Nummern. |
| `data-model.md` | Entitäten, Attribute und Beziehungen; verbindlich für neue Migrationen. |
| `er-diagram.md` | Das Datenmodell als Mermaid-Diagramm. |
| `access-matrix.md` | Welche Rolle welche Daten lesen und schreiben darf; Grundlage der RLS-Policies. |

**Entscheidungen**

| Datei | Zweck |
|---|---|
| `decisions.md` | Entscheidungslog, chronologisch, jeder Eintrag mit Status `gültig` oder `ersetzt`, dazu die bekannten technischen Schulden. |

**Funktionen**

| Datei | Zweck |
|---|---|
| `praxisflow.md` | Ablauf eines Praxisauftrags: Phasen, Codewort, Einschätzungen, Anrechnung, Labortag. |
| `fachsprache.md` | Fachsprache-Einheiten, Warm-up, Vokabelklick und Sprachtrainer: Sichtbarkeit, Pflege, Fehlersuche. |
| `fragen-thread.md` | Fragen-Thread je Lektion: Regeln und wie man ihn je Lektion einschaltet. |
| `organisations-logo.md` | Logo der Organisation im Seitenkopf. |

**Design**

| Datei | Zweck |
|---|---|
| `design-specifications.md` | Design-Tokens, Abläufe, Begriffsliste und Grundsätze für Dienste mit Personendaten. |
| `design-lernende.md` | Regeln, Maße und Bausteine der Lernenden-Oberfläche; gilt dort vor `design-specifications.md`, Abschnitt 1. |
| `design_handoff_lernplattform/` | HTML-Referenzen und Auftrag der Design-Übergabe; Vorlage, kein Produktionscode. |

**Betrieb und Release**

| Datei | Zweck |
|---|---|
| `umgebungen.md` | Umgebungen (Production, Staging, `demo`, lokal), ihre Datenbanken und der einzige Ort für den Stand der Schalter je Umgebung. |
| `runbook.md` | Was zu tun ist, wenn etwas bricht, wer entscheidet, Variablen, Sicherung und lesender Datenbankzugriff. |
| `release.md` | Weg von `dev` nach Production mit Checkliste und Rückweg. |
| `definition-of-done.md` | Wann ein Pull Request fertig ist. |
| `arbeitsweise.md` | Wie die Arbeit mit Claude-Code-Sitzungen, Branches und Pull Requests abläuft. |

**Importe und Inhalte einspielen**

| Datei | Zweck |
|---|---|
| `import-plan.md` | Excel-Import für Stundenplan, Kompetenzen, Aufträge, Fachsprache-Einheiten, Vokabelquelle mit Warm-ups, Prüfungsfragen und Übungen. |
| `lernende-anlegen.md` | Konten, Profile und Einschreibungen anlegen. |
| `scorm-einspielen.md` | Selbstlern-Pakete einspielen und Lektionen veröffentlichen. |
| `live-links.md` | Teams-Links in Live-Termine schreiben. |
| `lernmaterialien-upload.md` | Dateien, Links und YouTube-Videos an Lektionen hängen. |
| `praxis-hilfen-einspielen.md` | Hilfsunterlagen je Praxisaufgabe einspielen. |
| `import-pruefprotokolle.md` | Prüfprotokoll-Varianten des Praxisflows einspielen; Vorlagen in `vorlagen/`. |

**Datenschutz** (alle ohne rechtliche Prüfung)

| Datei | Zweck |
|---|---|
| `verarbeitungsverzeichnis.md` | Verzeichnis der Verarbeitungstätigkeiten nach Art. 30 DSGVO. |
| `loeschweg.md` | Wie die Daten einer Person gelöscht werden. |
| `tia-supabase.md` | Risikoanalyse zur Drittlandübermittlung bei Supabase. |

Die Datenschutzerklärung selbst ist Code: `src/app/(rechtliches)/datenschutz/page.tsx`.

## Archiv

`archiv/` enthält Dokumente, die nicht mehr gepflegt werden: abgeschlossene Planungen, umgesetzte Entwürfe und frühe Analysen. Jede Datei nennt oben, wann und warum sie archiviert wurde. Ältere Kommentare in Migrationen und Code verweisen noch auf die alten Pfade `docs/open-questions.md`, `docs/praxisflow-realbau.md` und `docs/datenschutz-offene-punkte.md` (ohne `archiv/`); gemeint sind die Dateien in `archiv/`. Die Regeln für neue Dokumente gelten für das Archiv nicht: Archivierte Dateien bleiben inhaltlich, wie sie waren, mit Stand-Angaben und Bearbeitungsständen ihrer Zeit.

## Regeln für neue Dokumente

Ein neues Dokument bekommt einen Satz in diesem Index. Es nennt Rollen statt Namen, keine Kalenderdaten für geplante Arbeit und keinen Fortschritt. Was nach der Lektüre ein Mensch noch tun muss, steht als Aufgabe in Asana und höchstens als Verweis in der Datei. Unsicheres wird als Vermutung gekennzeichnet; „belegt“ heißt, dass es im Code, in einer Migration oder im Git-Verlauf nachzulesen ist. Ein Stand-Datum im Dokument gilt nicht als Beleg für Aktualität, die Git-Historie zeigt, wann eine Datei zuletzt geändert wurde. Bearbeitungsstände wie Entwurf, offen, in Arbeit oder nicht angewendet stehen nicht in `docs/`, und Entscheidungseinträge tragen ein Datum und einen Gültigkeitsstatus (`gültig` oder `ersetzt`).
