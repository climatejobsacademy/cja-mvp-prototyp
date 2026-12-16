-- 063_trainer_selbstlernen.test.sql
-- SR-117, Migration 0099: Kennzahlen zum Selbstlernen nur für Trainer:innen
-- mit Termin in der Kohorte; Lernende und anon sehen nichts.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(9);

-- ------------------------------------------------------------
-- Fixtures (als Superuser)
-- 63001 Lernende A (K1), 63002 Lernende B (K2), 63004 Trainer:in T (Termin in K1),
-- 63005 Trainer:in U (Termin nur in K2)
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000063001', 'tap63-a@example.test'),
  ('00000000-0000-0000-0000-000000063002', 'tap63-b@example.test'),
  ('00000000-0000-0000-0000-000000063004', 'tap63-t@example.test'),
  ('00000000-0000-0000-0000-000000063005', 'tap63-u@example.test');

insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000063011', 'Betrieb', 'employer', 'aktiv'),
  ('00000000-0000-0000-0000-000000063012', 'AfCJ', 'afcj', 'aktiv');

insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000063001', 'tap63-a@example.test', 'Anna Lernend', 'tap63_a', 'DE'),
  ('00000000-0000-0000-0000-000000063002', 'tap63-b@example.test', 'Ben Lernend', 'tap63_b', 'DE'),
  ('00000000-0000-0000-0000-000000063004', 'tap63-t@example.test', 'Tina Trainer', 'tap63_t', 'DE'),
  ('00000000-0000-0000-0000-000000063005', 'tap63-u@example.test', 'Ute Trainer', 'tap63_u', 'DE');

insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000063001', '00000000-0000-0000-0000-000000063011', 'learner'),
  ('00000000-0000-0000-0000-000000063002', '00000000-0000-0000-0000-000000063011', 'learner'),
  ('00000000-0000-0000-0000-000000063004', '00000000-0000-0000-0000-000000063012', 'trainer'),
  ('00000000-0000-0000-0000-000000063005', '00000000-0000-0000-0000-000000063012', 'trainer');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000063021', 'Programm', 'TAP-63', 'published');

insert into course (id, programme_id, name, typ, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000063031', '00000000-0000-0000-0000-000000063021', 'Live', 'synchron', 1, 'published'),
  ('00000000-0000-0000-0000-000000063032', '00000000-0000-0000-0000-000000063021', 'Selbstlernen', 'asynchron', 2, 'published');

-- Zwei Selbstlern-Lektionen, beide bis heute geplant; A schließt eine ab.
insert into lesson (id, course_id, name, content_type, reihenfolge, status) values
  ('00000000-0000-0000-0000-0000000630a1', '00000000-0000-0000-0000-000000063032', 'S1', 'repository', 1, 'published'),
  ('00000000-0000-0000-0000-0000000630a2', '00000000-0000-0000-0000-000000063032', 'S2', 'repository', 2, 'published'),
  ('00000000-0000-0000-0000-0000000630a3', '00000000-0000-0000-0000-000000063032', 'S3 später', 'repository', 3, 'published');

insert into cohort (id, programme_id, name, start_datum) values
  ('00000000-0000-0000-0000-000000063051', '00000000-0000-0000-0000-000000063021', 'K1', '2027-01-04'),
  ('00000000-0000-0000-0000-000000063052', '00000000-0000-0000-0000-000000063021', 'K2', '2027-01-04');

insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000063061', '00000000-0000-0000-0000-000000063011', '00000000-0000-0000-0000-000000063001', '00000000-0000-0000-0000-000000063051', 'aktiv'),
  ('00000000-0000-0000-0000-000000063062', '00000000-0000-0000-0000-000000063011', '00000000-0000-0000-0000-000000063002', '00000000-0000-0000-0000-000000063052', 'aktiv');

insert into live_session (id, course_id, datum, start, ende, trainer_id) values
  ('00000000-0000-0000-0000-000000063071', '00000000-0000-0000-0000-000000063031', '2027-01-04', '08:00', '12:00', '00000000-0000-0000-0000-000000063004'),
  ('00000000-0000-0000-0000-000000063072', '00000000-0000-0000-0000-000000063031', '2027-01-04', '08:00', '12:00', '00000000-0000-0000-0000-000000063005');

insert into schedule_entry (organisation_id, datum, art, reihenfolge, cohort_id, live_session_id, lesson_id) values
  ('00000000-0000-0000-0000-000000063011', '2027-01-04', 'live', 1, '00000000-0000-0000-0000-000000063051', '00000000-0000-0000-0000-000000063071', null),
  ('00000000-0000-0000-0000-000000063011', '2027-01-04', 'live', 1, '00000000-0000-0000-0000-000000063052', '00000000-0000-0000-0000-000000063072', null),
  ('00000000-0000-0000-0000-000000063011', '2027-01-05', 'asynchron', 1, '00000000-0000-0000-0000-000000063051', null, '00000000-0000-0000-0000-0000000630a1'),
  ('00000000-0000-0000-0000-000000063011', '2027-01-06', 'asynchron', 1, '00000000-0000-0000-0000-000000063051', null, '00000000-0000-0000-0000-0000000630a2'),
  ('00000000-0000-0000-0000-000000063011', '2027-02-01', 'asynchron', 1, '00000000-0000-0000-0000-000000063051', null, '00000000-0000-0000-0000-0000000630a3');

insert into unit_progress (organisation_id, learner_id, lesson_id, status, abgeschlossen_am) values
  ('00000000-0000-0000-0000-000000063011', '00000000-0000-0000-0000-000000063001', '00000000-0000-0000-0000-0000000630a1', 'abgeschlossen', now());

-- ------------------------------------------------------------
-- Als Trainer:in T
-- ------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000063004', 'role', 'authenticated')::text, true);

select is((select count(*)::int from fn_trainer_selbstlernen('2027-01-10')), 1, 'T sieht genau eine Person (A in K1)');
select is((select learner_id from fn_trainer_selbstlernen('2027-01-10')),
  '00000000-0000-0000-0000-000000063001'::uuid, 'die Person ist A');
select is((select lektionen_geplant from fn_trainer_selbstlernen('2027-01-10')), 2,
  'zwei Lektionen bis heute geplant (die spätere zählt nicht)');
select is((select lektionen_fertig from fn_trainer_selbstlernen('2027-01-10')), 1, 'eine davon fertig');
select ok((select zuletzt_aktiv is not null from fn_trainer_selbstlernen('2027-01-10')), 'zuletzt aktiv ist gesetzt');

-- ------------------------------------------------------------
-- Trainer:in U, Lernende A, anon
-- ------------------------------------------------------------
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000063005', 'role', 'authenticated')::text, true);
select is((select array_agg(learner_id) from fn_trainer_selbstlernen('2027-01-10')),
  array['00000000-0000-0000-0000-000000063002'::uuid], 'U sieht nur B aus der eigenen Kohorte');

select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000063001', 'role', 'authenticated')::text, true);
select is((select count(*)::int from fn_trainer_selbstlernen('2027-01-10')), 0, 'Lernende A sieht nichts');

reset role;
select ok(not has_function_privilege('anon', 'public.fn_trainer_selbstlernen(date)', 'execute'),
  'anon darf die Funktion nicht ausführen');
select is((select provolatile::text || prosecdef::text from pg_proc where proname = 'fn_trainer_selbstlernen'),
  'strue', 'stable und security definer');

select * from finish();
rollback;
