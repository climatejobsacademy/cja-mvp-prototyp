# cja-mvp-prototyp

Lernplattform der Academy for Climate Jobs für die Qualifizierung von Fachkräften im Elektrohandwerk mit Schwerpunkt erneuerbare Energien. Lernende lernen in Live-Unterricht, Selbstlern-Lektionen und geführten Praxisaufträgen; alle drei zahlen auf ein Kompetenzprofil je Person ein.

- **Einstieg in die Dokumentation:** `docs/README.md` (was wo steht, Index aller Dokumente).
- **Regeln für die Arbeit am Code:** `CLAUDE.md`.
- **Umgebungen und Schalter:** `docs/umgebungen.md`.
- **Release und Betrieb:** `docs/release.md`, `docs/runbook.md`.

## Aufbau

```
src/app/            Next.js App Router: (learner)/ Lernenden-Bereich, (trainer)/ Trainer-Bereich,
                    (rechtliches)/ Impressum, Datenschutz, Barrierefreiheit, login/ und auth/ für den Magic Link
src/components/     gemeinsame Komponenten, ui/ mit shadcn/ui (Base UI, Tailwind v4)
src/lib/            Logik als reine Funktionen mit Tests (*.test.ts), queries/ für Datenzugriffe mit RLS,
                    schalter.ts für die Funktionsschalter
supabase/migrations Schema, RLS-Policies und Funktionen, je Umgebung einzeln eingespielt
supabase/tests/     pgTAP-Tests für die Zugriffsregeln
scripts/            Import- und Einspiel-Skripte (Plan, Lernende, SCORM, Teams-Links, Prüfprotokolle, Hilfen)
docs/               technische Dokumentation, Entscheidungslog, Abläufe
```

Die Verwaltung (Inhalte, Kohorten, Konten) hat keine eigene Oberfläche; sie läuft über das Supabase-Dashboard und die Skripte in `scripts/` (Anleitungen in `docs/`).

## Lokal starten

**Datenbank** (Supabase CLI und Docker):

```bash
supabase start      # lokaler Postgres mit Auth und Studio, spielt supabase/migrations/ ein
supabase test db    # pgTAP-Tests aus supabase/tests/database/
```

**App:**

```bash
npm install
cp .env.example .env.local   # Werte aus `supabase start` oder aus Staging
npm run dev
npm test                     # Unit-Tests (node:test)
npm run lint
```

Entwickelt wird lokal oder gegen Staging (Supabase Irland). Production-Werte gehören nie in `.env.local`; Schlüssel werden nie ins Repository oder in Chats kopiert. Ohne `NEXT_PUBLIC_SUPABASE_URL` und `NEXT_PUBLIC_SUPABASE_ANON_KEY` startet die App nicht; einen Mock-Modus gibt es bewusst nicht.

## Hinweis zu `src/lib/database.types.ts`

Die Datei ist von Hand geschrieben und wird je Migration ergänzt. `@supabase/postgrest-js` lässt Row-Typen, die als rohe Intersection (`Timestamps & {...}`) definiert sind, still zu `never` werden; deshalb ist jeder Row-Typ in `Flatten<...>` gewickelt (Kommentar am Dateianfang). Neue Tabellen und Views nach demselben Muster ergänzen.
