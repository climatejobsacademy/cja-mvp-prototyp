-- 072_praxis_zuweisung.test.sql
-- SR-121, SR-78 (Karte „Trainer:innen weisen Praxisaufträge aus dem Pool zu“,
-- Schritt B): Trainer:innen eines Praxistags weisen Praxisaufgaben aus dem
-- Pool des Moduls zu, der ganzen Kohorte oder ausgewählten Personen, und
-- nehmen nicht begonnene Zuweisungen zurück. Jede Zuweisung und Zurücknahme
-- wird mit Person und Zeitstempel gespeichert.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(54);

-- ------------------------------------------------------------
-- Fixtures (als Superuser)
-- 72001 Lernende 1, 72002 Lernende 2 (K1, aktiv), 72003 Lernende 3 (K1, abgebrochen),
-- 72004 Lernende 4 (K2), 72005 AfCJ admin,
-- 72006 Trainer:in 1 und 72007 Trainer:in 2 (Praxistag P1 in K1),
-- 72008 Trainer:in 3 (Live-Termin in K1, keinem Praxistag zugeordnet).
-- Modul IV mit Zuweisung: Aufgaben A, B, E (veröffentlicht), C (Entwurf),
-- L (Labortag). Modul II mit Plan: Aufgabe D.
-- Praxistage in K1: P1 (künftig, IV, T1+T2), P2 (vergangen, IV), P3 (Labortag, IV),
-- P4 (künftig, II mit Plan).
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000072001', 'pzw-1@example.test'),
  ('00000000-0000-0000-0000-000000072002', 'pzw-2@example.test'),
  ('00000000-0000-0000-0000-000000072003', 'pzw-3@example.test'),
  ('00000000-0000-0000-0000-000000072004', 'pzw-4@example.test'),
  ('00000000-0000-0000-0000-000000072005', 'pzw-5@example.test'),
  ('00000000-0000-0000-0000-000000072006', 'pzw-6@example.test'),
  ('00000000-0000-0000-0000-000000072007', 'pzw-7@example.test'),
  ('00000000-0000-0000-0000-000000072008', 'pzw-8@example.test');

insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000072011', 'Betrieb', 'employer', 'aktiv'),
  ('00000000-0000-0000-0000-000000072012', 'AfCJ', 'afcj', 'aktiv');

insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000072001', 'pzw-1@example.test', 'Lernende 1', 'pzw_1', 'DE'),
  ('00000000-0000-0000-0000-000000072002', 'pzw-2@example.test', 'Lernende 2', 'pzw_2', 'DE'),
  ('00000000-0000-0000-0000-000000072003', 'pzw-3@example.test', 'Lernende 3', 'pzw_3', 'DE'),
  ('00000000-0000-0000-0000-000000072004', 'pzw-4@example.test', 'Lernende 4', 'pzw_4', 'DE'),
  ('00000000-0000-0000-0000-000000072005', 'pzw-5@example.test', 'Admin', 'pzw_5', 'DE'),
  ('00000000-0000-0000-0000-000000072006', 'pzw-6@example.test', 'Trainer 1', 'pzw_6', 'DE'),
  ('00000000-0000-0000-0000-000000072007', 'pzw-7@example.test', 'Trainer 2', 'pzw_7', 'DE'),
  ('00000000-0000-0000-0000-000000072008', 'pzw-8@example.test', 'Trainer 3', 'pzw_8', 'DE');

insert into org_membership (person_id, organisation_id) values
  ('00000000-0000-0000-0000-000000072001', '00000000-0000-0000-0000-000000072011'),
  ('00000000-0000-0000-0000-000000072002', '00000000-0000-0000-0000-000000072011'),
  ('00000000-0000-0000-0000-000000072003', '00000000-0000-0000-0000-000000072011'),
  ('00000000-0000-0000-0000-000000072004', '00000000-0000-0000-0000-000000072011'),
  ('00000000-0000-0000-0000-000000072005', '00000000-0000-0000-0000-000000072012'),
  ('00000000-0000-0000-0000-000000072006', '00000000-0000-0000-0000-000000072012'),
  ('00000000-0000-0000-0000-000000072007', '00000000-0000-0000-0000-000000072012'),
  ('00000000-0000-0000-0000-000000072008', '00000000-0000-0000-0000-000000072012');

insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000072001', '00000000-0000-0000-0000-000000072011', 'learner'),
  ('00000000-0000-0000-0000-000000072002', '00000000-0000-0000-0000-000000072011', 'learner'),
  ('00000000-0000-0000-0000-000000072003', '00000000-0000-0000-0000-000000072011', 'learner'),
  ('00000000-0000-0000-0000-000000072004', '00000000-0000-0000-0000-000000072011', 'learner'),
  ('00000000-0000-0000-0000-000000072005', '00000000-0000-0000-0000-000000072012', 'afcj_admin'),
  ('00000000-0000-0000-0000-000000072006', '00000000-0000-0000-0000-000000072012', 'trainer'),
  ('00000000-0000-0000-0000-000000072007', '00000000-0000-0000-0000-000000072012', 'trainer'),
  ('00000000-0000-0000-0000-000000072008', '00000000-0000-0000-0000-000000072012', 'trainer');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000072021', 'Programm', 'PZW-72', 'published');
insert into modul (id, programme_id, ueberzeile, name, reihenfolge, status, praxis_zuweisung) values
  ('00000000-0000-0000-0000-000000072022', '00000000-0000-0000-0000-000000072021', 'Modul II', 'Modul mit Plan', 1, 'published', false),
  ('00000000-0000-0000-0000-000000072023', '00000000-0000-0000-0000-000000072021', 'Modul IV', 'Modul mit Zuweisung', 2, 'published', true);
insert into module (id, programme_id, modul_id, name, reihenfolge, wochentyp, lage) values
  ('00000000-0000-0000-0000-000000072024', '00000000-0000-0000-0000-000000072021', '00000000-0000-0000-0000-000000072022', 'Praxiswoche II', 1, 'praxis', 'praesenz'),
  ('00000000-0000-0000-0000-000000072025', '00000000-0000-0000-0000-000000072021', '00000000-0000-0000-0000-000000072023', 'Praxiswoche IV', 2, 'praxis', 'praesenz');
insert into course (id, programme_id, name, typ, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000072026', '00000000-0000-0000-0000-000000072021', 'Kurs', 'synchron', 1, 'published');
insert into field_job_type (id, titel, module_id, reihenfolge, status, ablauf) values
  ('00000000-0000-0000-0000-0000000720a1', 'Aufgabe A', '00000000-0000-0000-0000-000000072025', 1, 'published', 'gefuehrt'),
  ('00000000-0000-0000-0000-0000000720a2', 'Aufgabe B', '00000000-0000-0000-0000-000000072025', 2, 'published', 'gefuehrt'),
  ('00000000-0000-0000-0000-0000000720a3', 'Aufgabe C', '00000000-0000-0000-0000-000000072025', 3, 'unpublished', 'gefuehrt'),
  ('00000000-0000-0000-0000-0000000720a4', 'Labor L', '00000000-0000-0000-0000-000000072025', 4, 'published', 'labor'),
  ('00000000-0000-0000-0000-0000000720a5', 'Aufgabe E', '00000000-0000-0000-0000-000000072025', 5, 'published', 'gefuehrt'),
  ('00000000-0000-0000-0000-0000000720a6', 'Aufgabe D', '00000000-0000-0000-0000-000000072024', 1, 'published', 'gefuehrt');
insert into cohort (id, programme_id, name, start_datum) values
  ('00000000-0000-0000-0000-000000072031', '00000000-0000-0000-0000-000000072021', 'K1', '2027-01-04'),
  ('00000000-0000-0000-0000-000000072032', '00000000-0000-0000-0000-000000072021', 'K2', '2027-01-04');
insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000072041', '00000000-0000-0000-0000-000000072011', '00000000-0000-0000-0000-000000072001', '00000000-0000-0000-0000-000000072031', 'aktiv'),
  ('00000000-0000-0000-0000-000000072042', '00000000-0000-0000-0000-000000072011', '00000000-0000-0000-0000-000000072002', '00000000-0000-0000-0000-000000072031', 'aktiv'),
  ('00000000-0000-0000-0000-000000072043', '00000000-0000-0000-0000-000000072011', '00000000-0000-0000-0000-000000072003', '00000000-0000-0000-0000-000000072031', 'abgebrochen'),
  ('00000000-0000-0000-0000-000000072044', '00000000-0000-0000-0000-000000072011', '00000000-0000-0000-0000-000000072004', '00000000-0000-0000-0000-000000072032', 'aktiv');
insert into live_session (id, course_id, datum, start, ende, trainer_id) values
  ('00000000-0000-0000-0000-000000072051', '00000000-0000-0000-0000-000000072026', '2099-01-04', '08:00', '12:00', '00000000-0000-0000-0000-000000072008');
insert into schedule_entry (organisation_id, datum, art, reihenfolge, cohort_id, live_session_id) values
  ('00000000-0000-0000-0000-000000072011', '2099-01-04', 'live', 1, '00000000-0000-0000-0000-000000072031', '00000000-0000-0000-0000-000000072051');

insert into praxistag (id, organisation_id, cohort_id, datum, start, ende, standort, modul_id, labor) values
  ('00000000-0000-0000-0000-000000072061', '00000000-0000-0000-0000-000000072011', '00000000-0000-0000-0000-000000072031', '2099-01-10', '08:00', '15:00', 'Werkstatt', '00000000-0000-0000-0000-000000072023', false),
  ('00000000-0000-0000-0000-000000072062', '00000000-0000-0000-0000-000000072011', '00000000-0000-0000-0000-000000072031', '2020-01-10', '08:00', '15:00', 'Werkstatt', '00000000-0000-0000-0000-000000072023', false),
  ('00000000-0000-0000-0000-000000072063', '00000000-0000-0000-0000-000000072011', '00000000-0000-0000-0000-000000072031', '2099-01-11', '08:00', '15:00', 'Labor', '00000000-0000-0000-0000-000000072023', true),
  ('00000000-0000-0000-0000-000000072064', '00000000-0000-0000-0000-000000072011', '00000000-0000-0000-0000-000000072031', '2099-01-12', '08:00', '15:00', 'Werkstatt', '00000000-0000-0000-0000-000000072022', false);
insert into praxistag_trainer (praxistag_id, person_id) values
  ('00000000-0000-0000-0000-000000072061', '00000000-0000-0000-0000-000000072006'),
  ('00000000-0000-0000-0000-000000072061', '00000000-0000-0000-0000-000000072007'),
  ('00000000-0000-0000-0000-000000072062', '00000000-0000-0000-0000-000000072006'),
  ('00000000-0000-0000-0000-000000072063', '00000000-0000-0000-0000-000000072006'),
  ('00000000-0000-0000-0000-000000072064', '00000000-0000-0000-0000-000000072006');

-- ------------------------------------------------------------
-- Schema
-- ------------------------------------------------------------
select has_table('public', 'praxis_zuweisung', 'Tabelle praxis_zuweisung gibt es (SR-121)');
select ok((select relrowsecurity from pg_class where oid = 'public.praxis_zuweisung'::regclass), 'RLS ist auf praxis_zuweisung eingeschaltet');

set local role authenticated;

-- ------------------------------------------------------------
-- Trainer:in 1 des Praxistags: Pool und Zuweisen
-- ------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000072006', 'role', 'authenticated')::text, true);

select set_eq(
  $$select field_job_type_id from fn_praxis_pool('00000000-0000-0000-0000-000000072061')$$,
  array['00000000-0000-0000-0000-0000000720a1', '00000000-0000-0000-0000-0000000720a2', '00000000-0000-0000-0000-0000000720a5']::uuid[],
  'Pool: veröffentlichte Aufgaben des Moduls, ohne Entwurf, Labortag und andere Module');

select is(
  fn_praxis_zuweisen('00000000-0000-0000-0000-000000072061',
    array['00000000-0000-0000-0000-0000000720a2', '00000000-0000-0000-0000-0000000720a1']::uuid[], null),
  4, 'Zuweisung an alle: zwei Aufgaben für die zwei aktiven Lernenden');
select is(
  fn_praxis_zuweisen('00000000-0000-0000-0000-000000072061',
    array['00000000-0000-0000-0000-0000000720a2', '00000000-0000-0000-0000-0000000720a1']::uuid[], null),
  0, 'Ein wiederholter Aufruf (Doppelklick) ändert nichts');
select is(
  fn_praxis_zuweisen('00000000-0000-0000-0000-000000072061',
    array['00000000-0000-0000-0000-0000000720a1']::uuid[], array['00000000-0000-0000-0000-000000072001']::uuid[]),
  0, 'Dieselbe Aufgabe derselben Person am selben Tag nicht zweimal');

reset role;
select is((select count(*)::int from field_job where praxistag_id = '00000000-0000-0000-0000-000000072061'), 4,
  'Genau vier Praxisaufträge am Praxistag');
select is_empty(
  $$select 1 from field_job where learner_id = '00000000-0000-0000-0000-000000072003'$$,
  'Abgebrochene Einschreibung bekommt nichts');
select results_eq(
  $$select t.titel, se.reihenfolge from schedule_entry se
      join field_job fj on fj.id = se.field_job_id
      join field_job_type t on t.id = fj.field_job_type_id
     where fj.learner_id = '00000000-0000-0000-0000-000000072001'
     order by se.reihenfolge$$,
  $$values ('Aufgabe B'::text, 1), ('Aufgabe A'::text, 2)$$,
  'Reihenfolge des Tages ist die Reihenfolge der Auswahl');
select results_eq(
  $$select distinct fj.datum, fj.start, fj.ende, fj.standort, fj.instructor_id, fj.zweit_trainer_id, fj.organisation_id
      from field_job fj where fj.praxistag_id = '00000000-0000-0000-0000-000000072061'$$,
  $$values ('2099-01-10'::date, '08:00'::time, '15:00'::time, 'Werkstatt'::text,
            '00000000-0000-0000-0000-000000072006'::uuid, '00000000-0000-0000-0000-000000072007'::uuid,
            '00000000-0000-0000-0000-000000072011'::uuid)$$,
  'Aufträge übernehmen Datum, Uhrzeit, Ort und Trainer:innen des Praxistags');
select set_eq(
  $$select distinct t.person_id from field_job_trainer t join field_job fj on fj.id = t.field_job_id
     where fj.praxistag_id = '00000000-0000-0000-0000-000000072061'$$,
  array['00000000-0000-0000-0000-000000072006', '00000000-0000-0000-0000-000000072007']::uuid[],
  'Alle Trainer:innen des Praxistags stehen an den zugewiesenen Aufträgen');
select is(
  (select count(*)::int from praxis_zuweisung
    where praxistag_id = '00000000-0000-0000-0000-000000072061'
      and zugewiesen_von = '00000000-0000-0000-0000-000000072006' and zugewiesen_am is not null
      and zurueckgenommen_am is null and field_job_id is not null),
  4, 'Jede Zuweisung ist mit Person und Zeitstempel gespeichert');

-- Später hinzugekommene Aufgabe für eine Person: hinten angehängt.
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000072006', 'role', 'authenticated')::text, true);
select is(
  fn_praxis_zuweisen('00000000-0000-0000-0000-000000072061',
    array['00000000-0000-0000-0000-0000000720a5']::uuid[], array['00000000-0000-0000-0000-000000072002']::uuid[]),
  1, 'Zuweisung an eine ausgewählte Person');
reset role;
select is(
  (select se.reihenfolge from schedule_entry se join field_job fj on fj.id = se.field_job_id
    where fj.learner_id = '00000000-0000-0000-0000-000000072002'
      and fj.field_job_type_id = '00000000-0000-0000-0000-0000000720a5'),
  3, 'Eine spätere Zuweisung kommt ans Ende des Tages');
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000072006', 'role', 'authenticated')::text, true);

-- Abgelehnte Zuweisungen
select throws_ok(
  $$select fn_praxis_zuweisen('00000000-0000-0000-0000-000000072061',
      array['00000000-0000-0000-0000-0000000720a1']::uuid[], array['00000000-0000-0000-0000-000000072004']::uuid[])$$,
  '22023', null, 'Personen anderer Kohorten lassen sich nicht zuweisen');
select throws_ok(
  $$select fn_praxis_zuweisen('00000000-0000-0000-0000-000000072061',
      array['00000000-0000-0000-0000-0000000720a1']::uuid[], array['00000000-0000-0000-0000-000000072003']::uuid[])$$,
  '22023', null, 'Personen mit beendeter Einschreibung lassen sich nicht zuweisen');
select throws_ok(
  $$select fn_praxis_zuweisen('00000000-0000-0000-0000-000000072061',
      array['00000000-0000-0000-0000-0000000720a3']::uuid[], null)$$,
  '22023', null, 'Aufgaben im Entwurf gehören nicht zum Pool');
select throws_ok(
  $$select fn_praxis_zuweisen('00000000-0000-0000-0000-000000072061',
      array['00000000-0000-0000-0000-0000000720a4']::uuid[], null)$$,
  '22023', null, 'Labortage gehören nicht zum Pool');
select throws_ok(
  $$select fn_praxis_zuweisen('00000000-0000-0000-0000-000000072061',
      array['00000000-0000-0000-0000-0000000720a6']::uuid[], null)$$,
  '22023', null, 'Aufgaben anderer Module gehören nicht zum Pool');
select throws_ok(
  $$select fn_praxis_zuweisen('00000000-0000-0000-0000-000000072061', array[]::uuid[], null)$$,
  '22023', null, 'Ohne Aufgabe keine Zuweisung');
select throws_ok(
  $$select fn_praxis_zuweisen('00000000-0000-0000-0000-000000072062',
      array['00000000-0000-0000-0000-0000000720a1']::uuid[], null)$$,
  '23514', null, 'Nach dem Praxistag lässt sich nicht mehr zuweisen');
select throws_ok(
  $$select fn_praxis_zuweisen('00000000-0000-0000-0000-000000072063',
      array['00000000-0000-0000-0000-0000000720a1']::uuid[], null)$$,
  '23514', null, 'An einem Labortag wird nicht zugewiesen');
select throws_ok(
  $$select fn_praxis_zuweisen('00000000-0000-0000-0000-000000072064',
      array['00000000-0000-0000-0000-0000000720a6']::uuid[], null)$$,
  '23514', null, 'In einem Modul mit festen Aufträgen wird nicht zugewiesen');
select throws_ok(
  $$select * from fn_praxis_pool('00000000-0000-0000-0000-000000072063')$$,
  '23514', null, 'Ein Labortag hat keinen Pool');

-- Übersicht des Tages
select is(
  (select count(*)::int from fn_praxis_zuweisungen('00000000-0000-0000-0000-000000072061')),
  5, 'Übersicht: fünf aktive Zuweisungen');
select ok(
  (select bool_and(not begonnen) from fn_praxis_zuweisungen('00000000-0000-0000-0000-000000072061')),
  'Noch keine Zuweisung ist begonnen');

-- ------------------------------------------------------------
-- Zurücknehmen
-- ------------------------------------------------------------
reset role;
-- Geöffnet (Version 2 gestartet), aber nicht begonnen: L1, Aufgabe A.
update field_job set praxisflow = '{"version": "2"}'
 where learner_id = '00000000-0000-0000-0000-000000072001' and field_job_type_id = '00000000-0000-0000-0000-0000000720a1';
-- Begonnen über die Phase: L1, Aufgabe B.
update field_job set phase = 'planen', praxisflow = '{"version": "2"}'
 where learner_id = '00000000-0000-0000-0000-000000072001' and field_job_type_id = '00000000-0000-0000-0000-0000000720a2';
-- Begonnen über eine Datei: L2, Aufgabe A.
insert into storage.objects (bucket_id, name)
  select 'praxis-dateien', '00000000-0000-0000-0000-000000072002/' || id || '/auftrag.pdf' from field_job
   where learner_id = '00000000-0000-0000-0000-000000072002' and field_job_type_id = '00000000-0000-0000-0000-0000000720a1';
insert into field_job_datei (organisation_id, field_job_id, learner_id, art, storage_pfad, dateiname, mime_type, groesse)
  select organisation_id, id, learner_id, 'auftrag', '00000000-0000-0000-0000-000000072002/' || id || '/auftrag.pdf', 'auftrag.pdf', 'application/pdf', 1024
    from field_job
   where learner_id = '00000000-0000-0000-0000-000000072002' and field_job_type_id = '00000000-0000-0000-0000-0000000720a1';

create temp table _z as
  select z.id, fj.learner_id, fj.field_job_type_id, z.field_job_id
    from praxis_zuweisung z join field_job fj on fj.id = z.field_job_id;
grant select on _z to authenticated;

set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000072007', 'role', 'authenticated')::text, true);

select set_eq(
  $$select zuweisung_id from fn_praxis_zuweisungen('00000000-0000-0000-0000-000000072061') where begonnen$$,
  $$select id from _z where (learner_id, field_job_type_id) in (
      ('00000000-0000-0000-0000-000000072001'::uuid, '00000000-0000-0000-0000-0000000720a2'::uuid),
      ('00000000-0000-0000-0000-000000072002'::uuid, '00000000-0000-0000-0000-0000000720a1'::uuid))$$,
  'Begonnen heißt: Phase nach Informieren oder Datei hochgeladen; Öffnen zählt nicht');

select is(
  fn_praxis_zuweisung_zuruecknehmen((select id from _z where learner_id = '00000000-0000-0000-0000-000000072001'
                                       and field_job_type_id = '00000000-0000-0000-0000-0000000720a1')),
  true, 'Die zweite Trainer:in nimmt eine geöffnete, nicht begonnene Zuweisung zurück');
select is(
  fn_praxis_zuweisung_zuruecknehmen((select id from _z where learner_id = '00000000-0000-0000-0000-000000072001'
                                       and field_job_type_id = '00000000-0000-0000-0000-0000000720a1')),
  false, 'Ein zweites Zurücknehmen ändert nichts');
select throws_ok(
  format('select fn_praxis_zuweisung_zuruecknehmen(%L)',
    (select id from _z where learner_id = '00000000-0000-0000-0000-000000072001'
       and field_job_type_id = '00000000-0000-0000-0000-0000000720a2')),
  '23514', null, 'Begonnen über die Phase: nicht zurücknehmbar');
select throws_ok(
  format('select fn_praxis_zuweisung_zuruecknehmen(%L)',
    (select id from _z where learner_id = '00000000-0000-0000-0000-000000072002'
       and field_job_type_id = '00000000-0000-0000-0000-0000000720a1')),
  '23514', null, 'Begonnen über eine Datei: nicht zurücknehmbar');

reset role;
select is_empty(
  $$select 1 from field_job where id = (select field_job_id from _z where learner_id = '00000000-0000-0000-0000-000000072001'
                                          and field_job_type_id = '00000000-0000-0000-0000-0000000720a1')$$,
  'Der zurückgenommene Auftrag ist weg, mit seinem Eintrag im Stundenplan');
select is_empty(
  $$select 1 from schedule_entry where field_job_id = (select field_job_id from _z where learner_id = '00000000-0000-0000-0000-000000072001'
                                                          and field_job_type_id = '00000000-0000-0000-0000-0000000720a1')$$,
  'Auch der Eintrag im Stundenplan ist weg');
select results_eq(
  $$select zurueckgenommen_von, zurueckgenommen_am is not null, field_job_id is null from praxis_zuweisung
     where id = (select id from _z where learner_id = '00000000-0000-0000-0000-000000072001'
                   and field_job_type_id = '00000000-0000-0000-0000-0000000720a1')$$,
  $$values ('00000000-0000-0000-0000-000000072007'::uuid, true, true)$$,
  'Die Zurücknahme bleibt mit Person und Zeitstempel im Protokoll');
select ok(
  exists (select 1 from field_job where learner_id = '00000000-0000-0000-0000-000000072001'
            and field_job_type_id = '00000000-0000-0000-0000-0000000720a2'),
  'Begonnene Aufträge bleiben');

set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000072006', 'role', 'authenticated')::text, true);
select is(
  fn_praxis_zuweisen('00000000-0000-0000-0000-000000072061',
    array['00000000-0000-0000-0000-0000000720a1']::uuid[], array['00000000-0000-0000-0000-000000072001']::uuid[]),
  1, 'Nach dem Zurücknehmen lässt sich dieselbe Aufgabe neu zuweisen');
select is(
  (select count(*)::int from praxis_zuweisung where praxistag_id = '00000000-0000-0000-0000-000000072061'),
  6, 'Trainer:innen des Praxistags lesen das Protokoll ihres Tags (auch Zurückgenommenes)');
select throws_ok(
  $$update praxis_zuweisung set zugewiesen_von = null$$,
  '42501', null, 'Das Protokoll ändert niemand direkt');

-- ------------------------------------------------------------
-- Nicht zugeordnete Trainer:in: abgelehnt, auch mit Zugriff auf die Kohorte
-- ------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000072008', 'role', 'authenticated')::text, true);
select ok('00000000-0000-0000-0000-000000072031'::uuid in (select privat.fn_trainer_kohorten_ids()),
  'Trainer:in 3 hat über den Live-Termin Zugriff auf die Kohorte');
select throws_ok(
  $$select * from fn_praxis_pool('00000000-0000-0000-0000-000000072061')$$,
  '42501', null, 'Nicht zugeordnete Trainer:in sieht den Pool nicht');
select throws_ok(
  $$select fn_praxis_zuweisen('00000000-0000-0000-0000-000000072061', array['00000000-0000-0000-0000-0000000720a5']::uuid[], null)$$,
  '42501', null, 'Nicht zugeordnete Trainer:in weist nicht zu');
select throws_ok(
  $$select * from fn_praxis_zuweisungen('00000000-0000-0000-0000-000000072061')$$,
  '42501', null, 'Nicht zugeordnete Trainer:in sieht die Übersicht nicht');
select throws_ok(
  format('select fn_praxis_zuweisung_zuruecknehmen(%L)',
    (select id from _z where learner_id = '00000000-0000-0000-0000-000000072002'
       and field_job_type_id = '00000000-0000-0000-0000-0000000720a2')),
  '42501', null, 'Nicht zugeordnete Trainer:in nimmt nicht zurück');
select is_empty($$select 1 from praxis_zuweisung$$, 'Nicht zugeordnete Trainer:in liest das Protokoll nicht');

-- ------------------------------------------------------------
-- Lernende: abgelehnt
-- ------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000072001', 'role', 'authenticated')::text, true);
select throws_ok(
  $$select fn_praxis_zuweisen('00000000-0000-0000-0000-000000072061', array['00000000-0000-0000-0000-0000000720a5']::uuid[], null)$$,
  '42501', null, 'Lernende weisen nicht zu');
select throws_ok(
  $$select * from fn_praxis_pool('00000000-0000-0000-0000-000000072061')$$,
  '42501', null, 'Lernende sehen den Pool nicht und wählen nicht selbst');
select throws_ok(
  format('select fn_praxis_zuweisung_zuruecknehmen(%L)',
    (select id from _z where learner_id = '00000000-0000-0000-0000-000000072001'
       and field_job_type_id = '00000000-0000-0000-0000-0000000720a2')),
  '42501', null, 'Lernende nehmen nicht zurück');
select is_empty($$select 1 from praxis_zuweisung$$, 'Lernende lesen das Protokoll nicht');
select throws_ok(
  $$insert into praxis_zuweisung (organisation_id, praxistag_id, learner_id, field_job_type_id, zugewiesen_von)
    values ('00000000-0000-0000-0000-000000072011', '00000000-0000-0000-0000-000000072061',
            '00000000-0000-0000-0000-000000072001', '00000000-0000-0000-0000-0000000720a5',
            '00000000-0000-0000-0000-000000072001')$$,
  '42501', null, 'Lernende schreiben nicht ins Protokoll');

-- ------------------------------------------------------------
-- AfCJ admin
-- ------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000072005', 'role', 'authenticated')::text, true);
select set_eq(
  $$select field_job_type_id from fn_praxis_pool('00000000-0000-0000-0000-000000072061')$$,
  array['00000000-0000-0000-0000-0000000720a1', '00000000-0000-0000-0000-0000000720a2', '00000000-0000-0000-0000-0000000720a5']::uuid[],
  'AfCJ admin sieht den Pool');
select is(
  fn_praxis_zuweisen('00000000-0000-0000-0000-000000072061',
    array['00000000-0000-0000-0000-0000000720a5']::uuid[], null),
  1, 'AfCJ admin weist zu (nur wer die Aufgabe noch nicht hat)');
select is(
  (select zugewiesen_von from praxis_zuweisung
    where learner_id = '00000000-0000-0000-0000-000000072001' and field_job_type_id = '00000000-0000-0000-0000-0000000720a5'),
  '00000000-0000-0000-0000-000000072005'::uuid, 'Die Zuweisung durch AfCJ admin ist mit der Person gespeichert');
select is((select count(*)::int from praxis_zuweisung where praxistag_id = '00000000-0000-0000-0000-000000072061'), 7,
  'AfCJ admin liest das ganze Protokoll');

reset role;
select is((select count(*)::int from field_job where praxistag_id = '00000000-0000-0000-0000-000000072061'), 6,
  'Am Ende sechs Praxisaufträge am Praxistag');

select * from finish();
rollback;
