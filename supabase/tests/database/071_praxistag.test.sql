-- 071_praxistag.test.sql
-- SR-120, SR-78 (Karte „Trainer:innen weisen Praxisaufträge aus dem Pool zu“,
-- Schritt A): Der Praxistag ist ein eigener Eintrag mit Kohorte, Datum,
-- Uhrzeit, Ort und Trainer:innen, auch ohne Praxisauftrag.
--
-- Geprüft wird vor allem der Zugriff: Ein Fehler in den Hilfsfunktionen würde
-- ganze Kohorten öffnen oder sperren; deshalb jede Rolle einzeln. Dazu der
-- Backfill (bestehende Aufträge bleiben unverändert und gehören zu ihrem
-- Praxistag) und die Richtung des Abgleichs: Trainer:innen des Praxistags
-- werden in field_job_trainer nachgetragen, nie umgekehrt.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(44);

-- ------------------------------------------------------------
-- Fixtures (als Superuser, wie der Planimport)
-- 71001 Lernende 1 (K1), 71010 Lernende 3 (K1), 71002 Lernende 2 (K2),
-- 71003 AfCJ admin,
-- 71004 Trainer:in 1 und 71005 Trainer:in 2 (Praxistag D1 in K1, aus Altaufträgen),
-- 71006 Trainer:in 3 (nur ein Live-Termin in K1, keinem Praxistag zugeordnet),
-- 71007 Trainer:in 4 (Praxistag in K2, aus Altauftrag),
-- 71008 Trainer:in 5 (nur Praxistag P ohne Auftrag in K1),
-- 71011 Trainer:in 6 (ohne jede Zuordnung), 71009 Person ohne Rolle trainer.
-- Altaufträge ohne Praxistag: J1 (L1, D1), J2 (L3, D1), J4 (L2, K2 am selben Datum).
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000071001', 'ptg-1@example.test'),
  ('00000000-0000-0000-0000-000000071002', 'ptg-2@example.test'),
  ('00000000-0000-0000-0000-000000071003', 'ptg-3@example.test'),
  ('00000000-0000-0000-0000-000000071004', 'ptg-4@example.test'),
  ('00000000-0000-0000-0000-000000071005', 'ptg-5@example.test'),
  ('00000000-0000-0000-0000-000000071006', 'ptg-6@example.test'),
  ('00000000-0000-0000-0000-000000071007', 'ptg-7@example.test'),
  ('00000000-0000-0000-0000-000000071008', 'ptg-8@example.test'),
  ('00000000-0000-0000-0000-000000071009', 'ptg-9@example.test'),
  ('00000000-0000-0000-0000-000000071010', 'ptg-10@example.test'),
  ('00000000-0000-0000-0000-000000071011', 'ptg-11@example.test');

insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000071021', 'Betrieb', 'employer', 'aktiv'),
  ('00000000-0000-0000-0000-000000071022', 'AfCJ', 'afcj', 'aktiv');

insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000071001', 'ptg-1@example.test', 'Lernende 1', 'ptg_1', 'DE'),
  ('00000000-0000-0000-0000-000000071002', 'ptg-2@example.test', 'Lernende 2', 'ptg_2', 'DE'),
  ('00000000-0000-0000-0000-000000071003', 'ptg-3@example.test', 'Admin', 'ptg_3', 'DE'),
  ('00000000-0000-0000-0000-000000071004', 'ptg-4@example.test', 'Trainer 1', 'ptg_4', 'DE'),
  ('00000000-0000-0000-0000-000000071005', 'ptg-5@example.test', 'Trainer 2', 'ptg_5', 'DE'),
  ('00000000-0000-0000-0000-000000071006', 'ptg-6@example.test', 'Trainer 3', 'ptg_6', 'DE'),
  ('00000000-0000-0000-0000-000000071007', 'ptg-7@example.test', 'Trainer 4', 'ptg_7', 'DE'),
  ('00000000-0000-0000-0000-000000071008', 'ptg-8@example.test', 'Trainer 5', 'ptg_8', 'DE'),
  ('00000000-0000-0000-0000-000000071009', 'ptg-9@example.test', 'Ohne Rolle', 'ptg_9', 'DE'),
  ('00000000-0000-0000-0000-000000071010', 'ptg-10@example.test', 'Lernende 3', 'ptg_10', 'DE'),
  ('00000000-0000-0000-0000-000000071011', 'ptg-11@example.test', 'Trainer 6', 'ptg_11', 'DE');

insert into org_membership (person_id, organisation_id) values
  ('00000000-0000-0000-0000-000000071001', '00000000-0000-0000-0000-000000071021'),
  ('00000000-0000-0000-0000-000000071002', '00000000-0000-0000-0000-000000071021'),
  ('00000000-0000-0000-0000-000000071010', '00000000-0000-0000-0000-000000071021'),
  ('00000000-0000-0000-0000-000000071003', '00000000-0000-0000-0000-000000071022'),
  ('00000000-0000-0000-0000-000000071004', '00000000-0000-0000-0000-000000071022'),
  ('00000000-0000-0000-0000-000000071005', '00000000-0000-0000-0000-000000071022'),
  ('00000000-0000-0000-0000-000000071006', '00000000-0000-0000-0000-000000071022'),
  ('00000000-0000-0000-0000-000000071007', '00000000-0000-0000-0000-000000071022'),
  ('00000000-0000-0000-0000-000000071008', '00000000-0000-0000-0000-000000071022'),
  ('00000000-0000-0000-0000-000000071009', '00000000-0000-0000-0000-000000071022'),
  ('00000000-0000-0000-0000-000000071011', '00000000-0000-0000-0000-000000071022');

insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000071001', '00000000-0000-0000-0000-000000071021', 'learner'),
  ('00000000-0000-0000-0000-000000071002', '00000000-0000-0000-0000-000000071021', 'learner'),
  ('00000000-0000-0000-0000-000000071010', '00000000-0000-0000-0000-000000071021', 'learner'),
  ('00000000-0000-0000-0000-000000071003', '00000000-0000-0000-0000-000000071022', 'afcj_admin'),
  ('00000000-0000-0000-0000-000000071004', '00000000-0000-0000-0000-000000071022', 'trainer'),
  ('00000000-0000-0000-0000-000000071005', '00000000-0000-0000-0000-000000071022', 'trainer'),
  ('00000000-0000-0000-0000-000000071006', '00000000-0000-0000-0000-000000071022', 'trainer'),
  ('00000000-0000-0000-0000-000000071007', '00000000-0000-0000-0000-000000071022', 'trainer'),
  ('00000000-0000-0000-0000-000000071008', '00000000-0000-0000-0000-000000071022', 'trainer'),
  ('00000000-0000-0000-0000-000000071011', '00000000-0000-0000-0000-000000071022', 'trainer');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000071031', 'Programm', 'PTG-71', 'published');
insert into modul (id, programme_id, ueberzeile, name, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000071032', '00000000-0000-0000-0000-000000071031', 'Modul II', 'Modul mit Plan', 1, 'published'),
  ('00000000-0000-0000-0000-000000071033', '00000000-0000-0000-0000-000000071031', 'Modul IV', 'Modul mit Zuweisung', 2, 'published');
insert into module (id, programme_id, modul_id, name, reihenfolge, wochentyp, lage) values
  ('00000000-0000-0000-0000-000000071034', '00000000-0000-0000-0000-000000071031', '00000000-0000-0000-0000-000000071032', 'Praxiswoche II', 1, 'praxis', 'praesenz');
insert into course (id, programme_id, name, typ, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000071035', '00000000-0000-0000-0000-000000071031', 'Kurs', 'synchron', 1, 'published');
insert into field_job_type (id, titel, module_id, reihenfolge, status, ablauf) values
  ('00000000-0000-0000-0000-000000071036', 'Praxisaufgabe II', '00000000-0000-0000-0000-000000071034', 1, 'published', 'gefuehrt');
insert into cohort (id, programme_id, name, start_datum) values
  ('00000000-0000-0000-0000-000000071041', '00000000-0000-0000-0000-000000071031', 'K1', '2027-01-04'),
  ('00000000-0000-0000-0000-000000071042', '00000000-0000-0000-0000-000000071031', 'K2', '2027-01-04');
insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000071051', '00000000-0000-0000-0000-000000071021', '00000000-0000-0000-0000-000000071001', '00000000-0000-0000-0000-000000071041', 'aktiv'),
  ('00000000-0000-0000-0000-000000071053', '00000000-0000-0000-0000-000000071021', '00000000-0000-0000-0000-000000071010', '00000000-0000-0000-0000-000000071041', 'aktiv'),
  ('00000000-0000-0000-0000-000000071052', '00000000-0000-0000-0000-000000071021', '00000000-0000-0000-0000-000000071002', '00000000-0000-0000-0000-000000071042', 'aktiv');
insert into live_session (id, course_id, datum, start, ende, trainer_id) values
  ('00000000-0000-0000-0000-000000071061', '00000000-0000-0000-0000-000000071035', '2027-01-11', '08:00', '12:00', '00000000-0000-0000-0000-000000071006');

-- Altaufträge wie aus dem Planimport (Modul mit Plan), noch ohne Praxistag.
insert into field_job (id, organisation_id, datum, standort, start, ende, field_job_type_id, learner_id, instructor_id, zweit_trainer_id, phase, praxisflow) values
  ('00000000-0000-0000-0000-000000071071', '00000000-0000-0000-0000-000000071021', '2027-01-18', 'Werkstatt', '08:00', '15:00', '00000000-0000-0000-0000-000000071036', '00000000-0000-0000-0000-000000071001', '00000000-0000-0000-0000-000000071004', '00000000-0000-0000-0000-000000071005', 'planen', '{"version": "2"}'),
  ('00000000-0000-0000-0000-000000071072', '00000000-0000-0000-0000-000000071021', '2027-01-18', 'Werkstatt', '08:00', '15:00', '00000000-0000-0000-0000-000000071036', '00000000-0000-0000-0000-000000071010', '00000000-0000-0000-0000-000000071004', '00000000-0000-0000-0000-000000071005', 'informieren', '{"version": "2"}'),
  ('00000000-0000-0000-0000-000000071074', '00000000-0000-0000-0000-000000071021', '2027-01-18', 'Werkstatt', '08:00', '15:00', '00000000-0000-0000-0000-000000071036', '00000000-0000-0000-0000-000000071002', '00000000-0000-0000-0000-000000071007', null, 'informieren', '{"version": "2"}');

insert into schedule_entry (organisation_id, datum, art, reihenfolge, cohort_id, enrolment_id, live_session_id, field_job_id) values
  ('00000000-0000-0000-0000-000000071021', '2027-01-11', 'live', 1, '00000000-0000-0000-0000-000000071041', null, '00000000-0000-0000-0000-000000071061', null),
  ('00000000-0000-0000-0000-000000071021', '2027-01-18', 'feld', 1, null, '00000000-0000-0000-0000-000000071051', null, '00000000-0000-0000-0000-000000071071'),
  ('00000000-0000-0000-0000-000000071021', '2027-01-18', 'feld', 1, null, '00000000-0000-0000-0000-000000071053', null, '00000000-0000-0000-0000-000000071072'),
  ('00000000-0000-0000-0000-000000071021', '2027-01-18', 'feld', 1, null, '00000000-0000-0000-0000-000000071052', null, '00000000-0000-0000-0000-000000071074');

-- Stand der Altaufträge vor dem Backfill, zum Vergleich danach.
create temp table _vorher as
  select id, datum, standort, start, ende, field_job_type_id, learner_id, instructor_id, zweit_trainer_id, phase, praxisflow, status
    from field_job;

-- ------------------------------------------------------------
-- Schema
-- ------------------------------------------------------------
select has_table('public', 'praxistag', 'Tabelle praxistag gibt es (SR-120)');
select has_table('public', 'praxistag_trainer', 'Tabelle praxistag_trainer gibt es (SR-120, SR-78)');
select ok((select relrowsecurity from pg_class where oid = 'public.praxistag'::regclass), 'RLS ist auf praxistag eingeschaltet');
select ok((select relrowsecurity from pg_class where oid = 'public.praxistag_trainer'::regclass), 'RLS ist auf praxistag_trainer eingeschaltet');
select has_column('public', 'field_job', 'praxistag_id', 'field_job hat praxistag_id');
select col_default_is('public', 'modul', 'praxis_zuweisung', 'false', 'Module haben standardmäßig feste Aufträge aus dem Plan');

-- ------------------------------------------------------------
-- Backfill: Altaufträge bekommen ihren Praxistag, sonst ändert sich nichts
-- ------------------------------------------------------------
select is(privat.fn_praxistag_backfill(), 2, 'Backfill legt einen Praxistag je Kohorte und Datum an (K1 und K2)');
select is(privat.fn_praxistag_backfill(), 0, 'Ein zweiter Lauf legt nichts mehr an');
select is((select count(*)::int from field_job where praxistag_id is null), 0, 'Alle Altaufträge gehören zu einem Praxistag');
select is(
  (select count(distinct praxistag_id)::int from field_job
    where id in ('00000000-0000-0000-0000-000000071071', '00000000-0000-0000-0000-000000071072')),
  1, 'Beide Aufträge in K1 am selben Tag gehören zum selben Praxistag');
select results_eq(
  $$select cohort_id, datum, start, ende, standort, modul_id, labor from praxistag
     where id = (select praxistag_id from field_job where id = '00000000-0000-0000-0000-000000071071')$$,
  $$values ('00000000-0000-0000-0000-000000071041'::uuid, '2027-01-18'::date, '08:00'::time, '15:00'::time, 'Werkstatt'::text,
            '00000000-0000-0000-0000-000000071032'::uuid, false)$$,
  'Praxistag übernimmt Kohorte, Datum, Uhrzeit, Ort und Modul der Aufträge');
select set_eq(
  $$select person_id from praxistag_trainer
     where praxistag_id = (select praxistag_id from field_job where id = '00000000-0000-0000-0000-000000071071')$$,
  array['00000000-0000-0000-0000-000000071004', '00000000-0000-0000-0000-000000071005']::uuid[],
  'Trainer:innen des Praxistags kommen aus den Altaufträgen');
select is_empty(
  $$select id, datum, standort, start, ende, field_job_type_id, learner_id, instructor_id, zweit_trainer_id, phase, praxisflow, status from field_job
    except
    select * from _vorher$$,
  'Bestehende Aufträge sind bis auf die Verknüpfung unverändert');

-- Praxistag ohne Auftrag in einem Modul mit Zuweisung (wie aus dem Planimport).
update modul set praxis_zuweisung = true where id = '00000000-0000-0000-0000-000000071033';
insert into praxistag (id, organisation_id, cohort_id, datum, start, ende, standort, modul_id) values
  ('00000000-0000-0000-0000-000000071081', '00000000-0000-0000-0000-000000071021', '00000000-0000-0000-0000-000000071041', '2027-01-25', '08:00', '15:00', 'Werkstatt', '00000000-0000-0000-0000-000000071033');
insert into praxistag_trainer (praxistag_id, person_id) values
  ('00000000-0000-0000-0000-000000071081', '00000000-0000-0000-0000-000000071008');

select throws_ok(
  $$insert into praxistag (organisation_id, cohort_id, datum, modul_id) values
    ('00000000-0000-0000-0000-000000071021', '00000000-0000-0000-0000-000000071041', '2027-01-25', '00000000-0000-0000-0000-000000071033')$$,
  '23505', null, 'Je Kohorte und Datum gibt es nur einen Praxistag');
select throws_ok(
  $$insert into praxistag_trainer (praxistag_id, person_id) values
    ('00000000-0000-0000-0000-000000071081', '00000000-0000-0000-0000-000000071009')$$,
  '23514', null, 'Nur Personen mit Rolle trainer lassen sich einem Praxistag zuordnen');

-- ------------------------------------------------------------
-- Abgleich: nur vom Praxistag zum Auftrag
-- ------------------------------------------------------------
insert into praxistag_trainer (praxistag_id, person_id)
  select praxistag_id, '00000000-0000-0000-0000-000000071006' from field_job where id = '00000000-0000-0000-0000-000000071071';
select set_eq(
  $$select field_job_id from field_job_trainer where person_id = '00000000-0000-0000-0000-000000071006'$$,
  array['00000000-0000-0000-0000-000000071071', '00000000-0000-0000-0000-000000071072']::uuid[],
  'Eine neue Trainer:in des Praxistags steht an allen Aufträgen dieses Tags');
delete from praxistag_trainer
 where person_id = '00000000-0000-0000-0000-000000071006';
select is_empty(
  $$select 1 from field_job_trainer where person_id = '00000000-0000-0000-0000-000000071006'$$,
  'Wird sie vom Praxistag entfernt, fällt sie auch an den Aufträgen weg');
delete from praxistag_trainer
 where person_id = '00000000-0000-0000-0000-000000071004';
select ok(
  exists (select 1 from field_job_trainer where person_id = '00000000-0000-0000-0000-000000071004'
           and field_job_id = '00000000-0000-0000-0000-000000071071'),
  'Erste Trainer:in eines Plan-Auftrags bleibt am Auftrag, solange sie in instructor_id steht');
insert into praxistag_trainer (praxistag_id, person_id)
  select praxistag_id, '00000000-0000-0000-0000-000000071004' from field_job where id = '00000000-0000-0000-0000-000000071071';
insert into field_job_trainer (field_job_id, person_id) values
  ('00000000-0000-0000-0000-000000071074', '00000000-0000-0000-0000-000000071011');
select ok(
  not exists (select 1 from praxistag_trainer where person_id = '00000000-0000-0000-0000-000000071011'),
  'Eine Zuordnung am einzelnen Auftrag ändert den Praxistag nicht');
delete from field_job_trainer where person_id = '00000000-0000-0000-0000-000000071011';

-- ------------------------------------------------------------
-- Zugriff: Trainer:innen
-- ------------------------------------------------------------
set local role authenticated;

-- Trainer:in 5: nur dem Praxistag P ohne Auftrag zugeordnet.
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000071008', 'role', 'authenticated')::text, true);
select set_eq($$select privat.fn_trainer_kohorten_ids()$$, array['00000000-0000-0000-0000-000000071041']::uuid[],
  'Trainer:in eines Praxistags ohne Auftrag hat Zugriff auf dessen Kohorte');
select set_eq($$select id from praxistag$$, array['00000000-0000-0000-0000-000000071081']::uuid[],
  'Sie sieht nur ihren eigenen Praxistag, nicht andere Praxistage der Kohorte');
select is((select count(*)::int from enrolment where cohort_id = '00000000-0000-0000-0000-000000071041'), 2,
  'Sie sieht die Lernenden der Kohorte auch ohne zugewiesenen Auftrag');
select is_empty($$select 1 from enrolment where cohort_id = '00000000-0000-0000-0000-000000071042'$$,
  'Andere Kohorten bleiben gesperrt');
select set_eq($$select person_id from praxistag_trainer$$, array['00000000-0000-0000-0000-000000071008']::uuid[],
  'Sie liest nur ihre eigene Zuordnung');
select throws_ok(
  $$insert into praxistag_trainer (praxistag_id, person_id) values
    ('00000000-0000-0000-0000-000000071081', '00000000-0000-0000-0000-000000071011')$$,
  '42501', null, 'Trainer:innen ordnen keine weiteren Trainer:innen zu');
select throws_ok(
  $$insert into praxistag (organisation_id, cohort_id, datum) values
    ('00000000-0000-0000-0000-000000071021', '00000000-0000-0000-0000-000000071041', '2027-02-01')$$,
  '42501', null, 'Trainer:innen legen keine Praxistage an');
update praxistag set standort = 'anderswo' where id = '00000000-0000-0000-0000-000000071081';
delete from praxistag where id = '00000000-0000-0000-0000-000000071081';
select is((select standort from praxistag where id = '00000000-0000-0000-0000-000000071081'), 'Werkstatt',
  'Trainer:innen ändern oder löschen den Praxistag nicht');

-- Trainer:in 1: Praxistag D1 aus Altaufträgen.
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000071004', 'role', 'authenticated')::text, true);
select set_eq($$select privat.fn_trainer_kohorten_ids()$$, array['00000000-0000-0000-0000-000000071041']::uuid[],
  'Trainer:in eines Praxistags mit Aufträgen hat Zugriff auf die Kohorte (wie bisher)');
select set_eq($$select datum from praxistag$$, array['2027-01-18']::date[],
  'Sie sieht nur den Praxistag, dem sie zugeordnet ist');

-- Trainer:in 3: nur Live-Termin in K1, keinem Praxistag zugeordnet.
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000071006', 'role', 'authenticated')::text, true);
select is_empty($$select 1 from praxistag$$, 'Trainer:in ohne Zuordnung sieht keinen Praxistag, auch nicht in ihrer Kohorte');
select set_eq($$select privat.fn_trainer_kohorten_ids()$$, array['00000000-0000-0000-0000-000000071041']::uuid[],
  'Ihr Zugriff auf die Kohorte kommt weiter nur aus dem Live-Termin');

-- Trainer:in 6: keine Zuordnung.
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000071011', 'role', 'authenticated')::text, true);
select is_empty($$select privat.fn_trainer_kohorten_ids()$$, 'Trainer:in ohne Termin und Praxistag hat keine Kohorte');
select is_empty($$select 1 from praxistag$$, 'und sieht keinen Praxistag');

-- ------------------------------------------------------------
-- Zugriff: Lernende
-- ------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000071001', 'role', 'authenticated')::text, true);
select set_eq($$select datum from praxistag$$, array['2027-01-18', '2027-01-25']::date[],
  'Lernende sehen die Praxistage der eigenen Kohorte, auch ohne Auftrag');
select set_eq($$select person_id from fn_meine_trainer() where person_id <> '00000000-0000-0000-0000-000000071006'$$,
  array['00000000-0000-0000-0000-000000071004', '00000000-0000-0000-0000-000000071005', '00000000-0000-0000-0000-000000071008']::uuid[],
  'fn_meine_trainer nennt auch die Trainer:in eines Praxistags ohne Auftrag');
select is_empty($$select 1 from praxistag_trainer$$, 'Lernende lesen praxistag_trainer nicht direkt (Anzeige über fn_meine_trainer)');
select throws_ok(
  $$insert into praxistag (organisation_id, cohort_id, datum) values
    ('00000000-0000-0000-0000-000000071021', '00000000-0000-0000-0000-000000071041', '2027-02-01')$$,
  '42501', null, 'Lernende legen keine Praxistage an');

select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000071002', 'role', 'authenticated')::text, true);
select set_eq($$select cohort_id from praxistag$$, array['00000000-0000-0000-0000-000000071042']::uuid[],
  'Lernende einer anderen Kohorte sehen nur ihre eigenen Praxistage');
select ok(
  not exists (select 1 from fn_meine_trainer() where person_id = '00000000-0000-0000-0000-000000071008'),
  'Trainer:innen fremder Praxistage erscheinen nicht in fn_meine_trainer');

-- ------------------------------------------------------------
-- Zugriff: AfCJ admin
-- ------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000071003', 'role', 'authenticated')::text, true);
select is((select count(*)::int from praxistag
             where cohort_id in ('00000000-0000-0000-0000-000000071041', '00000000-0000-0000-0000-000000071042')),
  3, 'AfCJ admin sieht alle Praxistage');
select lives_ok(
  $$insert into praxistag (organisation_id, cohort_id, datum) values
    ('00000000-0000-0000-0000-000000071021', '00000000-0000-0000-0000-000000071042', '2027-02-01')$$,
  'AfCJ admin legt Praxistage an');
select lives_ok(
  $$insert into praxistag_trainer (praxistag_id, person_id) values
    ('00000000-0000-0000-0000-000000071081', '00000000-0000-0000-0000-000000071011')$$,
  'AfCJ admin ordnet Trainer:innen zu');
select is((select organisation_id from praxistag_trainer where person_id = '00000000-0000-0000-0000-000000071011'),
  '00000000-0000-0000-0000-000000071021'::uuid, 'organisation_id der Zuordnung kommt immer vom Praxistag');

reset role;
select set_eq(
  $$select field_job_id from field_job_trainer where person_id = '00000000-0000-0000-0000-000000071004'$$,
  array['00000000-0000-0000-0000-000000071071', '00000000-0000-0000-0000-000000071072']::uuid[],
  'Trainer:innen sind am Ende an genau den Aufträgen ihres Praxistags');

select * from finish();
rollback;
