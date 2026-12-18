-- 073_meine_praxistage.test.sql
-- SR-120, SR-78 (Pool-Karte, Schritt C): Lernende lesen die Praxistage ihrer
-- Kohorte mit den IDs der Trainer:innen, auch ohne Auftrag; andere Kohorten
-- und Personen ohne Einschreibung bekommen nichts.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(9);

-- 73001 Lernende 1 (K1), 73002 Lernende 2 (K2), 73003 Trainer:in 1, 73004 Trainer:in 2,
-- 73005 Person ohne Einschreibung.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000073001', 'mpt-1@example.test'),
  ('00000000-0000-0000-0000-000000073002', 'mpt-2@example.test'),
  ('00000000-0000-0000-0000-000000073003', 'mpt-3@example.test'),
  ('00000000-0000-0000-0000-000000073004', 'mpt-4@example.test'),
  ('00000000-0000-0000-0000-000000073005', 'mpt-5@example.test');
insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000073011', 'Betrieb', 'employer', 'aktiv'),
  ('00000000-0000-0000-0000-000000073012', 'AfCJ', 'afcj', 'aktiv');
insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000073001', 'mpt-1@example.test', 'Lernende 1', 'mpt_1', 'DE'),
  ('00000000-0000-0000-0000-000000073002', 'mpt-2@example.test', 'Lernende 2', 'mpt_2', 'DE'),
  ('00000000-0000-0000-0000-000000073003', 'mpt-3@example.test', 'Trainer 1', 'mpt_3', 'DE'),
  ('00000000-0000-0000-0000-000000073004', 'mpt-4@example.test', 'Trainer 2', 'mpt_4', 'DE'),
  ('00000000-0000-0000-0000-000000073005', 'mpt-5@example.test', 'Ohne', 'mpt_5', 'DE');
insert into org_membership (person_id, organisation_id) values
  ('00000000-0000-0000-0000-000000073001', '00000000-0000-0000-0000-000000073011'),
  ('00000000-0000-0000-0000-000000073002', '00000000-0000-0000-0000-000000073011'),
  ('00000000-0000-0000-0000-000000073003', '00000000-0000-0000-0000-000000073012'),
  ('00000000-0000-0000-0000-000000073004', '00000000-0000-0000-0000-000000073012'),
  ('00000000-0000-0000-0000-000000073005', '00000000-0000-0000-0000-000000073011');
insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000073001', '00000000-0000-0000-0000-000000073011', 'learner'),
  ('00000000-0000-0000-0000-000000073002', '00000000-0000-0000-0000-000000073011', 'learner'),
  ('00000000-0000-0000-0000-000000073003', '00000000-0000-0000-0000-000000073012', 'trainer'),
  ('00000000-0000-0000-0000-000000073004', '00000000-0000-0000-0000-000000073012', 'trainer'),
  ('00000000-0000-0000-0000-000000073005', '00000000-0000-0000-0000-000000073011', 'learner');
insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000073021', 'Programm', 'MPT-73', 'published');
insert into modul (id, programme_id, ueberzeile, name, reihenfolge, status, praxis_zuweisung) values
  ('00000000-0000-0000-0000-000000073022', '00000000-0000-0000-0000-000000073021', 'Modul II', 'Plan', 1, 'published', false),
  ('00000000-0000-0000-0000-000000073023', '00000000-0000-0000-0000-000000073021', 'Modul IV', 'Zuweisung', 2, 'published', true);
insert into cohort (id, programme_id, name, start_datum) values
  ('00000000-0000-0000-0000-000000073031', '00000000-0000-0000-0000-000000073021', 'K1', '2027-01-04'),
  ('00000000-0000-0000-0000-000000073032', '00000000-0000-0000-0000-000000073021', 'K2', '2027-01-04');
insert into enrolment (organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000073011', '00000000-0000-0000-0000-000000073001', '00000000-0000-0000-0000-000000073031', 'aktiv'),
  ('00000000-0000-0000-0000-000000073011', '00000000-0000-0000-0000-000000073002', '00000000-0000-0000-0000-000000073032', 'aktiv');
insert into praxistag (id, organisation_id, cohort_id, datum, start, ende, standort, modul_id, labor) values
  ('00000000-0000-0000-0000-000000073041', '00000000-0000-0000-0000-000000073011', '00000000-0000-0000-0000-000000073031', '2099-02-01', '08:00', '15:00', 'Werkstatt', '00000000-0000-0000-0000-000000073023', false),
  ('00000000-0000-0000-0000-000000073042', '00000000-0000-0000-0000-000000073011', '00000000-0000-0000-0000-000000073031', '2099-02-02', '08:00', '15:00', 'Labor', '00000000-0000-0000-0000-000000073023', true),
  ('00000000-0000-0000-0000-000000073043', '00000000-0000-0000-0000-000000073011', '00000000-0000-0000-0000-000000073031', '2099-02-03', null, null, null, '00000000-0000-0000-0000-000000073022', false),
  ('00000000-0000-0000-0000-000000073044', '00000000-0000-0000-0000-000000073011', '00000000-0000-0000-0000-000000073032', '2099-02-01', '08:00', '15:00', 'Halle', '00000000-0000-0000-0000-000000073023', false);
insert into praxistag_trainer (praxistag_id, person_id) values
  ('00000000-0000-0000-0000-000000073041', '00000000-0000-0000-0000-000000073003'),
  ('00000000-0000-0000-0000-000000073041', '00000000-0000-0000-0000-000000073004'),
  ('00000000-0000-0000-0000-000000073044', '00000000-0000-0000-0000-000000073004');

select ok(not has_function_privilege('anon', 'public.fn_meine_praxistage(date, date)', 'execute'), 'anon darf fn_meine_praxistage nicht aufrufen');

set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000073001', 'role', 'authenticated')::text, true);
select set_eq($$select id from fn_meine_praxistage('2099-01-01', '2099-12-31')$$,
  array['00000000-0000-0000-0000-000000073041', '00000000-0000-0000-0000-000000073042', '00000000-0000-0000-0000-000000073043']::uuid[],
  'Lernende sehen die Praxistage der eigenen Kohorte, auch ohne Auftrag');
select set_eq($$select unnest(trainer_ids) from fn_meine_praxistage('2099-02-01', '2099-02-01')$$,
  array['00000000-0000-0000-0000-000000073003', '00000000-0000-0000-0000-000000073004']::uuid[],
  'mit den Trainer:innen des Praxistags');
select is((select zuweisung from fn_meine_praxistage('2099-02-01', '2099-02-01')), true, 'Modul mit Zuweisung: zuweisung = true');
select is((select zuweisung from fn_meine_praxistage('2099-02-02', '2099-02-02')), false, 'Labortag: zuweisung = false');
select is((select zuweisung from fn_meine_praxistage('2099-02-03', '2099-02-03')), false, 'Modul mit Plan: zuweisung = false');
select is((select count(*)::int from fn_meine_praxistage('2099-02-02', '2099-02-03')), 2, 'Nur der Zeitraum');

select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000073002', 'role', 'authenticated')::text, true);
select set_eq($$select standort from fn_meine_praxistage('2099-01-01', '2099-12-31')$$, array['Halle'],
  'Andere Kohorte: nur ihre eigenen Praxistage');

select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000073005', 'role', 'authenticated')::text, true);
select is_empty($$select 1 from fn_meine_praxistage('2099-01-01', '2099-12-31')$$, 'Ohne Einschreibung keine Praxistage');

select * from finish();
rollback;
