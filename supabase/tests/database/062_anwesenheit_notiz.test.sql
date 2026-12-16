-- 062_anwesenheit_notiz.test.sql
-- Notiz je Person und Live-Termin (SR-81, ergänzt 16.12.2026). Migration 0098.
-- Trainer:innen der Kohorte schreiben und lesen, Lernende und fremde
-- Trainer:innen sehen nichts.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(11);

-- ------------------------------------------------------------
-- Fixtures (als Superuser)
-- 62001 Lernende A (K1), 62002 Lernende B (K2), 62004 Trainer:in T (Termin S1 in K1),
-- 62005 Trainer:in U (Termin S2 nur in K2)
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000062001', 'tap62-a@example.test'),
  ('00000000-0000-0000-0000-000000062002', 'tap62-b@example.test'),
  ('00000000-0000-0000-0000-000000062004', 'tap62-t@example.test'),
  ('00000000-0000-0000-0000-000000062005', 'tap62-u@example.test');

insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000062011', 'Betrieb', 'employer', 'aktiv'),
  ('00000000-0000-0000-0000-000000062012', 'AfCJ', 'afcj', 'aktiv');

insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000062001', 'tap62-a@example.test', 'Anna Lernend', 'tap62_a', 'DE'),
  ('00000000-0000-0000-0000-000000062002', 'tap62-b@example.test', 'Ben Lernend', 'tap62_b', 'DE'),
  ('00000000-0000-0000-0000-000000062004', 'tap62-t@example.test', 'Tina Trainer', 'tap62_t', 'DE'),
  ('00000000-0000-0000-0000-000000062005', 'tap62-u@example.test', 'Ute Trainer', 'tap62_u', 'DE');

insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000062001', '00000000-0000-0000-0000-000000062011', 'learner'),
  ('00000000-0000-0000-0000-000000062002', '00000000-0000-0000-0000-000000062011', 'learner'),
  ('00000000-0000-0000-0000-000000062004', '00000000-0000-0000-0000-000000062012', 'trainer'),
  ('00000000-0000-0000-0000-000000062005', '00000000-0000-0000-0000-000000062012', 'trainer');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000062021', 'Programm', 'TAP-62', 'published');

insert into course (id, programme_id, name, typ, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000062031', '00000000-0000-0000-0000-000000062021', 'Kurs', 'synchron', 1, 'published');

insert into cohort (id, programme_id, name, start_datum) values
  ('00000000-0000-0000-0000-000000062051', '00000000-0000-0000-0000-000000062021', 'K1', '2027-01-04'),
  ('00000000-0000-0000-0000-000000062052', '00000000-0000-0000-0000-000000062021', 'K2', '2027-01-04');

insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000062061', '00000000-0000-0000-0000-000000062011', '00000000-0000-0000-0000-000000062001', '00000000-0000-0000-0000-000000062051', 'aktiv'),
  ('00000000-0000-0000-0000-000000062062', '00000000-0000-0000-0000-000000062011', '00000000-0000-0000-0000-000000062002', '00000000-0000-0000-0000-000000062052', 'aktiv');

insert into live_session (id, course_id, datum, start, ende, trainer_id) values
  ('00000000-0000-0000-0000-000000062071', '00000000-0000-0000-0000-000000062031', '2027-01-04', '08:00', '12:00', '00000000-0000-0000-0000-000000062004'),
  ('00000000-0000-0000-0000-000000062072', '00000000-0000-0000-0000-000000062031', '2027-01-04', '08:00', '12:00', '00000000-0000-0000-0000-000000062005');

insert into schedule_entry (organisation_id, datum, art, reihenfolge, cohort_id, live_session_id) values
  ('00000000-0000-0000-0000-000000062011', '2027-01-04', 'live', 1, '00000000-0000-0000-0000-000000062051', '00000000-0000-0000-0000-000000062071'),
  ('00000000-0000-0000-0000-000000062011', '2027-01-04', 'live', 1, '00000000-0000-0000-0000-000000062052', '00000000-0000-0000-0000-000000062072');

select has_table('public', 'anwesenheit_notiz', 'Tabelle anwesenheit_notiz existiert');

-- ------------------------------------------------------------
-- Als Trainer:in T
-- ------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000062004', 'role', 'authenticated')::text, true);

select lives_ok($$insert into anwesenheit_notiz (id, organisation_id, live_session_id, learner_id, text, geaendert_von)
  values ('00000000-0000-0000-0000-000000062081', '00000000-0000-0000-0000-000000062011',
          '00000000-0000-0000-0000-000000062071', '00000000-0000-0000-0000-000000062001',
          'kam 30 Minuten später', '00000000-0000-0000-0000-000000062004')$$,
  'T schreibt eine Notiz zu A an S1');
select throws_ok($$insert into anwesenheit_notiz (organisation_id, live_session_id, learner_id, text, geaendert_von)
  values ('00000000-0000-0000-0000-000000062011', '00000000-0000-0000-0000-000000062072',
          '00000000-0000-0000-0000-000000062002', 'fremd', '00000000-0000-0000-0000-000000062004')$$,
  '42501', null, 'T schreibt keine Notiz in fremder Kohorte (B an S2)');
select throws_ok($$insert into anwesenheit_notiz (organisation_id, live_session_id, learner_id, text, geaendert_von)
  values ('00000000-0000-0000-0000-000000062011', '00000000-0000-0000-0000-000000062071',
          '00000000-0000-0000-0000-000000062001', 'doppelt', '00000000-0000-0000-0000-000000062004')$$,
  '23505', null, 'eine Notiz je Person und Termin');
select throws_ok($$insert into anwesenheit_notiz (organisation_id, live_session_id, learner_id, text, geaendert_von)
  values ('00000000-0000-0000-0000-000000062011', '00000000-0000-0000-0000-000000062071',
          '00000000-0000-0000-0000-000000062001', '   ', '00000000-0000-0000-0000-000000062004')$$,
  '23514', null, 'leere Notiz wird abgelehnt');

update anwesenheit_notiz set text = 'kam 20 Minuten später', geaendert_von = '00000000-0000-0000-0000-000000062004'
 where id = '00000000-0000-0000-0000-000000062081';
select is((select text from anwesenheit_notiz where id = '00000000-0000-0000-0000-000000062081'),
  'kam 20 Minuten später', 'T ändert die Notiz');

-- ------------------------------------------------------------
-- Lernende A und Trainer:in U sehen die Notiz nicht
-- ------------------------------------------------------------
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000062001', 'role', 'authenticated')::text, true);
select is((select count(*)::int from anwesenheit_notiz), 0, 'A sieht keine Notizen, auch nicht über sich');

select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000062005', 'role', 'authenticated')::text, true);
select is((select count(*)::int from anwesenheit_notiz), 0, 'U (andere Kohorte) sieht die Notiz nicht');
delete from anwesenheit_notiz where id = '00000000-0000-0000-0000-000000062081';
reset role;
select is((select count(*)::int from anwesenheit_notiz where id = '00000000-0000-0000-0000-000000062081'), 1,
  'U kann die Notiz nicht löschen');

-- ------------------------------------------------------------
-- T löscht die Notiz
-- ------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000062004', 'role', 'authenticated')::text, true);
delete from anwesenheit_notiz where id = '00000000-0000-0000-0000-000000062081';
reset role;
select is((select count(*)::int from anwesenheit_notiz where id = '00000000-0000-0000-0000-000000062081'), 0,
  'T löscht die Notiz');

select set_config('request.jwt.claims', '', true);
set local role anon;
select throws_ok('select count(*) from anwesenheit_notiz', '42501', null, 'anon hat keinen Zugriff');

reset role;
select * from finish();
rollback;
