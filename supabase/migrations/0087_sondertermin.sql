-- 0087_sondertermin.sql
-- Prüfungen, Feiertage, Puffertage und Veranstaltungen im Stundenplan
-- (Asana „Feiertage, Prüfungstage, Puffertage im Stundenplan zeigen“, UN-27).
--
-- Entwurfsentscheidungen (Produkt-Lead, 08.12.2026):
--   - Die Termine kommen als eigene Zeilen aus dem Tab Stundenplan der
--     Plan-Excel (Termintyp Prüfung, Feiertag, Puffertag, Veranstaltung). Kein
--     eingebauter Feiertagskalender: Feiertage sind regional, die Excel legt
--     fest, was für die Kohorte gilt.
--   - Eigene Tabelle statt schedule_entry: ein Sondertermin hat weder Lektion
--     noch Kurs noch Auftrag, es gibt keine Anwesenheit und nichts zu
--     erledigen. Er gilt für die ganze Kohorte.
--   - Uhrzeit optional: mit Uhrzeit (z. B. Prüfung 08:00–17:00) wird sie
--     angezeigt, ohne gilt der Termin ganztägig.
--   - Schlüssel für den Import ist die Kennung aus der Excel je Kohorte.
--   - Lesen: Lernende ihrer Kohorte (wie schedule_entry), Trainer:innen mit
--     Termin in der Kohorte, AfCJ admin. Schreiben nur AfCJ admin (Import).

create table sondertermin (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  organisation_id uuid not null references organisation (id) on delete cascade,
  cohort_id uuid not null references cohort (id) on delete cascade,
  kennung text not null check (kennung ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$'),
  datum date not null,
  art text not null check (art in ('pruefung', 'feiertag', 'puffertag', 'veranstaltung')),
  titel text not null check (btrim(titel) <> '' and char_length(titel) <= 200),
  thema text check (thema is null or (btrim(thema) <> '' and char_length(thema) <= 300)),
  start time,
  ende time,
  -- Ort oder Lage („Präsenz“, „online“) aus der Excel
  ort text check (ort is null or (btrim(ort) <> '' and char_length(ort) <= 200)),

  constraint sondertermin_zeit check (
    (start is null and ende is null) or (start is not null and ende is not null and ende > start)
  ),
  unique (cohort_id, kennung)
);

create index sondertermin_kohorte_datum on sondertermin (cohort_id, datum);

create trigger set_updated_at before update on sondertermin
  for each row execute function set_updated_at();

comment on table sondertermin is
  'Prüfung, Feiertag, Puffertag oder Veranstaltung einer Kohorte im Stundenplan (0087). Kein Lernfortschritt, keine Anwesenheit.';

alter table sondertermin enable row level security;
revoke all on sondertermin from public, anon, authenticated;
grant select, insert, update, delete on sondertermin to authenticated;

create policy sondertermin_learner_select on sondertermin
  for select to authenticated
  using (cohort_id in (select fn_current_cohort_ids()));

create policy sondertermin_trainer_select on sondertermin
  for select to authenticated
  using (cohort_id in (select fn_trainer_kohorten_ids()));

create policy sondertermin_admin_all on sondertermin
  for all to authenticated
  using (fn_is_afcj_admin())
  with check (fn_is_afcj_admin());
