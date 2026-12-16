-- 0098_anwesenheit_notiz.sql
-- Notiz je Person und Live-Termin bei der Anwesenheit (SR-81, ergänzt
-- 16.12.2026), z. B. „kam 30 Minuten später“. Sichtbar nur für
-- Trainer:innen der Kohorte und AfCJ admin, nicht für Lernende.
--
-- Eigene Tabelle statt Spalte in attendance: attendance ist unveränderlich
-- (0032, SR-07), eine Notiz darf sich ändern und gehört nicht zum Nachweis.
-- Eine Notiz je Person und Termin; leer heißt löschen (macht die App).
-- Rechte wie beim Bestätigen der Anwesenheit (fn_trainer_darf_anwesenheit,
-- fn_trainer_darf_session aus 0032, Schema privat seit 0096).

create table anwesenheit_notiz (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  organisation_id uuid not null references organisation (id) on delete cascade,
  live_session_id uuid not null references live_session (id) on delete cascade,
  learner_id uuid not null references person (id) on delete cascade,
  text text not null,
  geaendert_von uuid references person (id) on delete set null,

  constraint anwesenheit_notiz_text_laenge check (char_length(btrim(text)) between 1 and 500),
  constraint anwesenheit_notiz_eine_je_termin unique (live_session_id, learner_id)
);

comment on table anwesenheit_notiz is
  'Notiz der Trainer:in je Person und Live-Termin (SR-81). Kein Nachweis, änderbar; '
  'nur Trainer:innen der Kohorte und AfCJ admin sehen sie.';

create trigger set_updated_at before update on anwesenheit_notiz
  for each row execute function set_updated_at();

alter table anwesenheit_notiz enable row level security;
revoke all on anwesenheit_notiz from public, anon, authenticated;
grant select, insert, update, delete on anwesenheit_notiz to authenticated;

create policy anwesenheit_notiz_admin_all on anwesenheit_notiz
  for all to authenticated
  using (privat.fn_is_afcj_admin())
  with check (privat.fn_is_afcj_admin());

create policy anwesenheit_notiz_trainer_select on anwesenheit_notiz
  for select to authenticated
  using (privat.fn_trainer_darf_session(live_session_id));

create policy anwesenheit_notiz_trainer_insert on anwesenheit_notiz
  for insert to authenticated
  with check (
    geaendert_von = auth.uid()
    and privat.fn_trainer_darf_anwesenheit(learner_id, live_session_id, organisation_id)
  );

create policy anwesenheit_notiz_trainer_update on anwesenheit_notiz
  for update to authenticated
  using (privat.fn_trainer_darf_anwesenheit(learner_id, live_session_id, organisation_id))
  with check (
    geaendert_von = auth.uid()
    and privat.fn_trainer_darf_anwesenheit(learner_id, live_session_id, organisation_id)
  );

create policy anwesenheit_notiz_trainer_delete on anwesenheit_notiz
  for delete to authenticated
  using (privat.fn_trainer_darf_session(live_session_id));
