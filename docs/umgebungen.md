# Umgebungen

Welche Umgebung wofür da ist, gegen welche Datenbank sie läuft und welche Daten darin liegen. Wie man nach Production kommt, steht in `release.md`, was zu tun ist, wenn etwas bricht, in `runbook.md`. Werte von Variablen und Schlüsseln stehen hier nicht; die Projekt-Refs stehen in `CLAUDE.md`.

## Überblick

| Umgebung | Branch | Datenbank | Adresse | Daten | Wofür |
|---|---|---|---|---|---|
| Production | `main` | Supabase Frankfurt | Production-Domain (Vercel Production) | echte Lernende und Trainer:innen, dazu Testkonten des Teams | Betrieb mit der laufenden Kohorte |
| Staging | `dev` und Feature-Branches | Supabase Irland | Vercel-Previews je Branch und Pull Request | keine echten Lernenden; Testkonten und eine Demo-Kohorte | Testen jeder Änderung vor dem Release, Migrationen zuerst hier |
| demo | `demo` | keine eigene, nutzt Supabase Irland wie Staging | Vercel-Preview des Branches `demo` | wie Staging | früher Prototyp; keine Vorlage mehr für `dev` |
| lokal | beliebig | Werte in `.env.local`: Staging oder ein lokales `supabase start` | `http://localhost:3000` | wie die gewählte Datenbank | Entwickeln und Ausprobieren |

Belegt sind Branch und Datenbank von Production (`CLAUDE.md`, `release.md`) und die Werte für lokal (`.env.example`). Die Angaben zu den Daten stammen aus der Projektdoku und sind im Repository nicht prüfbar.

Staging und `demo` laufen gegen dasselbe Supabase-Projekt in Irland, Production gegen das Projekt in Frankfurt. Das ist eine Angabe der Produkt-Lead; die Einstellung steht in Vercel (Settings, Environment Variables, Variable `NEXT_PUBLIC_SUPABASE_URL` je Umgebung) und nicht im Repository. Die Funktionsschalter stehen im nächsten Abschnitt.

## Schalter je Umgebung

Dies ist der einzige Ort für den Stand der Schalter; andere Dokumente verweisen hierher. Die Logik steht in `src/lib/schalter.ts` (Test `src/lib/schalter.test.ts`). Die Werte setzt man in Vercel (Projekt, Settings, Environment Variables, getrennt für Production, Preview und Development); maßgeblich ist der Wert dort, und eine Änderung wirkt erst nach einem neuen Deployment. Preview gilt auch für `demo` und alle Branch-Vorschauen gegen Staging.

| Schalter | Steuert | Ohne Variable | Production | Preview | Development |
|---|---|---|---|---|---|
| `FACHSPRACHE_EINHEIT` | Fachsprache-Einheit, Einstieg in Stundenplan und Home, Warm-up, Vokabelklick, Glossar der Woche (`fachsprache.md`) | aus; nur `an` schaltet ein | `an` | `an` | `an` |
| `PRAXISAUFGABE_LINK` | Links zu Praxisauftrag und Praxistag aus Stundenplan, Home, Programm und Kompetenzen (`praxisflow.md`); die Seiten selbst sind immer erreichbar | aus; nur `an` schaltet ein | `an` | nicht dokumentiert | nicht dokumentiert |
| `NATIVE_SELBSTLERNEN` | native Ansicht der Selbstlern-Lektionen statt SCORM-Player; `aus` ist die Notbremse | **an**; nur `aus` schaltet ab | ohne Variable (an) | ohne Variable (an) | ohne Variable (an) |
| `FRAGEN_THREAD` | Fragen-Thread in allen Lektionen einschließlich Schreiben (`fragen-thread.md`) | **an** (dann gilt `lesson.chat_aktiv`); nur `aus` schaltet ab | `aus` | ohne Variable | ohne Variable |
| `WARTUNG` | Wartungsseite statt aller Seiten (Status 503), Pflichtseiten bleiben erreichbar (`runbook.md`, Abschnitt 6) | aus; nur `an` schaltet ein | `aus`, im Notfall `an` | ohne Variable | ohne Variable |

Die Werte für Production und für `FACHSPRACHE_EINHEIT` sind Angaben der Produkt-Lead; das Repository kann sie nicht prüfen.

**Einstellungen in der Datenbank** (je Datensatz, nicht je Umgebung):

| Einstellung | Steuert | Standard | Production |
|---|---|---|---|
| `cohort.chat_aktiv` | Kohorten-Chat einer Kohorte | aus | je Kohorte; für die Pilot-Kohorte an (Angabe Produkt-Lead) |
| `lesson.chat_aktiv` | Fragen-Thread einer Lektion | an für neue Live-Lektionen (Migration 0054), sonst aus | wirkungslos, solange `FRAGEN_THREAD=aus` |

**Einstellungen im Supabase-Dashboard:** Die Dauer einer Anmeldung ist nur in Production begrenzt (14 Tage ohne Nutzung, höchstens 30 Tage, SR-99; Werte in `runbook.md`, Abschnitt 7).

## Production

Die einzige Umgebung mit echten Personendaten. Schreiben nur über die Skripte und Abläufe aus `release.md`, aus dem Release-Ordner, mit Probelauf und getippter Freigabe. Handgeschriebenes SQL gegen Production nur lesend, mit geprüftem `transaction_read_only = on` (`runbook.md`, Anhang). Ein Merge auf `main` veröffentlicht automatisch.

Smoke-Tests und Klicktests auf Production laufen nur mit Testkonten des Teams, nie mit Konten von Lernenden (`release.md`, Abschnitt 5).

## Staging

Gegen Staging wird alles erprobt, bevor es nach Production geht: Migrationen, Importe, Skripte und neue Ansichten. Auch hier gilt der Probelauf vor dem echten Lauf. Staging enthält keine echten Lernenden, Testdaten dürfen hier entstehen und gelöscht werden, soweit sie niemand anderes gerade nutzt.

## demo

`demo` ist ein früher Abzweig von `dev` mit eigenen Commits, darunter ein Praxisflow-Prototyp ohne Server. Praxisflow und Hilfe-Seite sind inzwischen auf `dev` gebaut (`praxisflow.md`), der Branch ist keine Vorlage mehr. Er kennt viele spätere Migrationen nicht und hat keine eigene Datenbank; seine Preview läuft gegen das Staging-Projekt in Irland. Alles, was in `demo` angelegt wird, landet also in der Staging-Datenbank. Vermutung: Nicht jede Ansicht in `demo` passt zum Schema von Staging. Migrationen entstehen nie auf `demo`, sondern nur über Feature-Branches nach `dev` (`CLAUDE.md`, Regel 4).

## Lokal

Eine lokale Kopie arbeitet gegen Staging oder gegen eine lokale Supabase-Instanz (`supabase start`); die Werte stehen in `.env.local`, die nie committet wird. Eine lokale Kopie wird nie mit Production verlinkt; dafür gibt es den eigenen Release-Ordner (`release.md`, „Release-Ordner einrichten“). Jede Aktion gegen eine entfernte Datenbank nennt das Ziel mit `--project-ref`.
