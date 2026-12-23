# Academy Platform — project rules

## What we are building
A qualification platform for new skilled workers in the electrical trade with a
focus on renewable energy. Learners in a programme learn in three contexts —
live sessions, self-paced units, app-guided field jobs — and all three produce
competency evidence in one profile per learner.
Context of the current pilot: an education provider runs a publicly funded
training measure; learners are not employed by a company. Theory runs online,
practice on site with the provider. In the data model and code, `organisation`
(type Employer) and "Betrieb"/"employer" are legacy terms for the organisation a
learner belongs to; keep them in code and schema, but don't use "Betrieb" in
learner-facing pilot texts.
Start with /docs/README.md (what lives where). Spec: /docs/requirements.md (SR-xx),
/docs/data-model.md, /docs/access-matrix.md, /docs/design-specifications.md.
Every new or changed behaviour traces to an SR-xx. No SR → ask before building.
Bug fixes (they restore existing behaviour), refactorings, operations topics and
pure documentation need no SR; a bug fix names the existing SR whose behaviour it
restores.
SR numbers are assigned only in Notion (database "System Requirements"). If no
matching SR exists, it is created there; until then the repo says "SR folgt",
and the PR replaces it as soon as the number is known. Never assign SR numbers
in the repo. Add every new Notion SR to /docs/sr-registry.json in the same PR.
SRs are written and changed only in Notion, by the story session (Claude
Cowork with the story skill, status "Entwurf"); the product lead sets
"Bestätigt". Claude Code only reads SRs: never create or change an SR, in Notion
or in the repo, and never edit /docs/requirements.md by hand, it is an extract
of Notion. Before building a card, check in Notion that its SR has status
"Bestätigt"; otherwise stop and ask. On a task with an SR, read the SR from
Notion before building, before a PR that references it and before every
release, compare the extract with it and regenerate the extract on deviation.
Testable acceptance criteria live only in the SR's Acceptance Check; the Asana
card holds story, context and decisions and points to the SR. Build against the
Acceptance Check, not against criteria on the card, and name the SR in the tests
and the PR title. If the Acceptance Check has to change while building, stop and
ask; the change goes through the story session in Notion, then the extract is
regenerated. Where what is
maintained: Notion page "Was wo lebt"; rules for User Needs and SRs: Notion
page "Wofür wir es bauen".

## Stack
- Next.js (App Router), TypeScript strict, one responsive app;
  field-workflow routes are mobile-first. The app is not installable as a
  PWA yet (no manifest, no app service worker; SR-02)
- shadcn/ui (on Base UI, not Radix) + Tailwind for components; design tokens
  and flows in /docs/design-specifications.md — respect them, don't invent new ones.
  Learner pages (`src/app/(learner)`) follow /docs/design-lernende.md: read it
  before building or changing one, and use its building blocks
- Supabase: Postgres, Auth (magic link), Storage. pgvector is not enabled yet;
  it is planned for field guidance (rule 8). Region EU: Production
  in Frankfurt (AWS eu-central-1, ref vqfnmkcfjsudsujiuoqm), Staging in Ireland
  (AWS eu-west-1, ref keijrwvegmwgpvprpoxa).
- Environments: Production = Supabase Frankfurt, served by Vercel Production
  (`main` → learn.climatejobsacademy.com). Staging = Supabase Ireland, used by
  Vercel Preview deployments, including branch `demo`, which has no database of
  its own. Overview, data per environment and what is verified:
  /docs/umgebungen.md. Never run anything against Production unless
  explicitly told; every remote DB action names its `--project-ref` explicitly.
  Feature switches per environment (Vercel variables and per-cohort settings):
  /docs/umgebungen.md is the single place for their state.

## Non-negotiable rules
1. Multi-tenancy: every employer-owned table has organization_id. No exceptions.
2. RLS is enabled on every table; policies ship in the same migration as the table.
3. Access rules come from /docs/access-matrix.md. Never widen access or invent roles.
4. Schema changes only via /supabase/migrations. Never edit schema in the dashboard.
5. Every policy change has an RLS test in /supabase/tests.
6. The competency profile is computed, never stored: no table holds it, no UI
   edits it. Progress comes from the view `competency_fulfilment`, fed only by
   unit completion (`unit_progress`), confirmed attendance at live lessons
   (`attendance`) and approved verification (`verification`). The view
   `competency_evidence` lists completion and verification only; the app does
   not read it.
7. Confirmed attendance and verification rows must be treated as immutable.
   Migration 0032 blocks every UPDATE on both tables (trigger `unveraenderlich`,
   also for AfCJ admins); a correction is a new storno row with `korrigiert_id`.
   DELETE is not blocked: AfCJ admins can still delete via the `*_admin_all`
   policies, so never write code that deletes them. `unit_progress`,
   `field_capture` and `field_capture_antwort` have no such trigger; treat them
   with the same care and don't assume the database will stop a change.
8. Field guidance (not built yet) will answer only from knowledge_chunk rows of
   verified sources and return the source ids with every answer. Nothing found →
   fixed fallback message. Never answer installation questions from general
   model knowledge.
9. No personal data in logs. Media never leaves Supabase Storage except for the
   LLM call needed for drafting, and only for that call.
10. No secrets in code.
11. No Vercel-proprietary services (KV, Postgres, Blob, Edge Config, Analytics
    etc.) and no Supabase Branching or GitHub auto-deploy of migrations.
    Migrations are applied to each Supabase project deliberately, one at a time.

## Conventions
- snake_case, English, singular table names (field_job, competency_evidence)
- Every table: id uuid, created_at, updated_at; employer-owned: organization_id
- Enums for status fields; no free-text status
- Curriculum tables are AfCJ-owned: organization_id references the AfCJ org
- One folder per screen under /app; shared components under /components
- "Today" and "now" are determined only via the Berlin helper in
  `src/lib/date.ts` (`heuteInBerlin()`, `jetztInBerlin()`), never via
  `new Date().toISOString()` in app code. (Known exception: the UTC default
  `aktiv_seit … default current_date` in the migrations, informational only.)
- Async work started inside `useEffect` (fetch calls, subscriptions, etc.) must be
  cancelled via `AbortController` in the effect's cleanup function, not just a
  boolean flag. React StrictMode double-invokes effects in dev; without a real
  abort, the stale first run keeps doing full network/CPU work in parallel with
  the second, and an unresolved stale promise can look exactly like a hang.

## Way of working
- One SR or one screen per PR. Small.
- Before implementing: write a 5-line plan listing tables, policies and screens touched.
- Definition of Done: /docs/definition-of-done.md
- Product decision unclear → stop and ask. Do not assume.
- Stacked PR (a branch built on another still-open PR's branch): before the final
  merge, run `git merge` with the target branch (usually `origin/dev`, for a
  release `origin/main`) and wait for a fresh CI run
  against that state. A green check on the original PR does not prove the
  post-merge state is correct, and retargeting a PR's base does not by itself
  trigger a new CI run.

## Documentation
- /docs holds technical state, procedures and technical decisions, no status.
  No "done", "open" or "in progress" and no calendar dates for planned work in
  /docs. Tasks, status, priorities and dates live only in Asana.
- SR numbers come only from the Notion SR database (see above); the repo never
  assigns them.
- The repo is public: no personal data in it (no names, e-mail addresses, lists
  of trainers or learners, phone numbers) and no credentials. Name roles
  instead of people. Import data stays outside the repo.
