-- 056_sondertermin.test.sql
-- Migration 0087: Prüfungen, Feiertage, Puffertage und Veranstaltungen im
-- Stundenplan. Geprüft: Pflichtfelder und Zeitregel, Kennung je Kohorte
-- eindeutig, Lernende lesen nur ihre Kohorte, Trainer:innen nur Kohorten mit
-- eigenem Termin, Lernende schreiben nicht, AfCJ admin schreibt.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(10);

-- ------------------------------------------------------------
-- Fixtures (als Superuser), Kennungen …056xxx
-- L1 Kohorte K1, L3 Kohorte K2, L4 ohne Einschreibung,
-- TR Trainer:in mit Termin in K1, ADM AfCJ admin.
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000056001', 'st-l1@example.test'),
  ('00000000-0000-0000-0000-000000056003', 'st-l3@example.test'),
  ('00000000-0000-0000-0000-000000056004', 'st-l4@example.test'),
  ('00000000-0000-0000-0000-000000056005', 'st-tr@example.test'),
  ('00000000-0000-0000-0000-000000056006', 'st-adm@example.test');

insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000056011', 'Betrieb A', 'employer', 'aktiv'),
  ('00000000-0000-0000-0000-000000056013', 'AfCJ', 'afcj', 'aktiv');

insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000056001', 'st-l1@example.test', 'Lernende Eins', 'st_l1', 'DE'),
  ('00000000-0000-0000-0000-000000056003', 'st-l3@example.test', 'Lernende Drei', 'st_l3', 'DE'),
  ('00000000-0000-0000-0000-000000056004', 'st-l4@example.test', 'Lernende Vier', 'st_l4', 'DE'),
  ('00000000-0000-0000-0000-000000056005', 'st-tr@example.test', 'Trainerin', 'st_tr', 'DE'),
  ('00000000-0000-0000-0000-000000056006', 'st-adm@example.test', 'Admin', 'st_adm', 'DE');

insert into org_membership (person_id, organisation_id) values
  ('00000000-0000-0000-0000-000000056001', '00000000-0000-0000-0000-000000056011'),
  ('00000000-0000-0000-0000-000000056003', '00000000-0000-0000-0000-000000056011'),
  ('00000000-0000-0000-0000-000000056004', '00000000-0000-0000-0000-000000056011'),
  ('00000000-0000-0000-0000-000000056005', '00000000-0000-0000-0000-000000056011'),
  ('00000000-0000-0000-0000-000000056006', '00000000-0000-0000-0000-000000056013');

insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000056001', '00000000-0000-0000-0000-000000056011', 'learner'),
  ('00000000-0000-0000-0000-000000056003', '00000000-0000-0000-0000-000000056011', 'learner'),
  ('00000000-0000-0000-0000-000000056004', '00000000-0000-0000-0000-000000056011', 'learner'),
  ('00000000-0000-0000-0000-000000056005', '00000000-0000-0000-0000-000000056011', 'trainer'),
  ('00000000-0000-0000-0000-000000056006', '00000000-0000-0000-0000-000000056013', 'afcj_admin');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000056021', 'Programm 1', 'ST-P1', 'published');

insert into course (id, programme_id, name, typ, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000056031', '00000000-0000-0000-0000-000000056021', 'Kurs 1', 'synchron', 1, 'published');

insert into cohort (id, programme_id, name, start_datum) values
  ('00000000-0000-0000-0000-000000056051', '00000000-0000-0000-0000-000000056021', 'K1', '2027-01-04'),
  ('00000000-0000-0000-0000-000000056052', '00000000-0000-0000-0000-000000056021', 'K2', '2027-01-04');

insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000056061', '00000000-0000-0000-0000-000000056011', '00000000-0000-0000-0000-000000056001', '00000000-0000-0000-0000-000000056051', 'aktiv'),
  ('00000000-0000-0000-0000-000000056063', '00000000-0000-0000-0000-000000056011', '00000000-0000-0000-0000-000000056003', '00000000-0000-0000-0000-000000056052', 'aktiv');

insert into live_session (id, course_id, datum, start, ende, trainer_id) values
  ('00000000-0000-0000-0000-000000056071', '00000000-0000-0000-0000-000000056031', '2027-01-05', '09:00', '12:00', '00000000-0000-0000-0000-000000056005');
insert into schedule_entry (organisation_id, datum, art, reihenfolge, cohort_id, live_session_id) values
  ('00000000-0000-0000-0000-000000056011', '2027-01-05', 'live', 1, '00000000-0000-0000-0000-000000056051', '00000000-0000-0000-0000-000000056071');

insert into sondertermin (id, organisation_id, cohort_id, kennung, datum, art, titel) values
  ('00000000-0000-0000-0000-000000056081', '00000000-0000-0000-0000-000000056011', '00000000-0000-0000-0000-000000056051', 'M04-S030', '2027-01-06', 'feiertag', 'Feiertag'),
  ('00000000-0000-0000-0000-000000056082', '00000000-0000-0000-0000-000000056011', '00000000-0000-0000-0000-000000056052', 'M04-S030', '2027-01-06', 'feiertag', 'Feiertag');
insert into sondertermin (id, organisation_id, cohort_id, kennung, datum, art, titel, start, ende, ort) values
  ('00000000-0000-0000-0000-000000056083', '00000000-0000-0000-0000-000000056011', '00000000-0000-0000-0000-000000056051', 'M02-S036', '2027-01-08', 'pruefung', 'Test Modul', '08:00', '17:00', 'Präsenz');

-- ------------------------------------------------------------
-- Regeln
-- ------------------------------------------------------------
select throws_ok(
  $$insert into sondertermin (organisation_id, cohort_id, kennung, datum, art, titel)
    values ('00000000-0000-0000-0000-000000056011', '00000000-0000-0000-0000-000000056051', 'X-1', '2027-01-07', 'urlaub', 'Urlaub')$$,
  '23514', null, 'Unbekannte Art wird abgelehnt');
select throws_ok(
  $$insert into sondertermin (organisation_id, cohort_id, kennung, datum, art, titel, start)
    values ('00000000-0000-0000-0000-000000056011', '00000000-0000-0000-0000-000000056051', 'X-2', '2027-01-07', 'pruefung', 'Test', '08:00')$$,
  '23514', null, 'Beginn ohne Ende wird abgelehnt');
select throws_ok(
  $$insert into sondertermin (organisation_id, cohort_id, kennung, datum, art, titel)
    values ('00000000-0000-0000-0000-000000056011', '00000000-0000-0000-0000-000000056051', 'M04-S030', '2027-01-07', 'puffertag', 'Puffer')$$,
  '23505', null, 'Kennung ist je Kohorte eindeutig');

-- ------------------------------------------------------------
-- Lesen
-- ------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000056001', 'role', 'authenticated')::text, true);
select results_eq(
  $$select id from sondertermin order by datum$$,
  $$values ('00000000-0000-0000-0000-000000056081'::uuid), ('00000000-0000-0000-0000-000000056083'::uuid)$$,
  'Lernende lesen die Sondertermine ihrer Kohorte, nicht die anderer Kohorten');
select throws_ok(
  $$insert into sondertermin (organisation_id, cohort_id, kennung, datum, art, titel)
    values ('00000000-0000-0000-0000-000000056011', '00000000-0000-0000-0000-000000056051', 'X-3', '2027-01-07', 'puffertag', 'Puffer')$$,
  '42501', null, 'Lernende legen keine Sondertermine an');

select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000056003', 'role', 'authenticated')::text, true);
select results_eq(
  $$select id from sondertermin$$,
  $$values ('00000000-0000-0000-0000-000000056082'::uuid)$$,
  'Lernende der anderen Kohorte sehen nur ihren eigenen Feiertag');

select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000056004', 'role', 'authenticated')::text, true);
select is_empty($$select 1 from sondertermin$$, 'Ohne Einschreibung keine Sondertermine');

select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000056005', 'role', 'authenticated')::text, true);
select results_eq(
  $$select id from sondertermin order by datum$$,
  $$values ('00000000-0000-0000-0000-000000056081'::uuid), ('00000000-0000-0000-0000-000000056083'::uuid)$$,
  'Trainer:innen lesen nur Kohorten mit eigenem Termin');

select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000056006', 'role', 'authenticated')::text, true);
select lives_ok(
  $$insert into sondertermin (organisation_id, cohort_id, kennung, datum, art, titel)
    values ('00000000-0000-0000-0000-000000056011', '00000000-0000-0000-0000-000000056052', 'AB-S005', '2027-02-19', 'veranstaltung', 'Abschlussfeier')$$,
  'AfCJ admin legt Sondertermine an');
select is((select count(*)::int from sondertermin), 4, 'AfCJ admin liest alle Sondertermine');

select * from finish();
rollback;
