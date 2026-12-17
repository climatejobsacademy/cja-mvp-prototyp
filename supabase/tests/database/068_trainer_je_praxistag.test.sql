-- 068_trainer_je_praxistag.test.sql
-- SR-78, SR-03, SR-88 (Karte „Freigaben im Backend statt Codewort“, Schritt A):
-- Alle Trainer:innen eines Praxistags sind gleichrangig (Tabelle
-- field_job_trainer); sie und AfCJ admin sehen Plan-Dateien und
-- Prüfprotokoll, sonst keine Dateien der Lernenden; die automatische
-- Verifizierung speichert die Person, die eingeschätzt hat.
--
-- Wichtigster Teil: Zugriff der Hilfsfunktionen. Ein Fehler würde ganze
-- Kohorten öffnen oder sperren; deshalb jede Rolle einzeln.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(51);

-- ------------------------------------------------------------
-- Fixtures (als Superuser)
-- 68001 Lernende 1 (Kohorte K1), 68002 Lernende 2 (K2), 68003 AfCJ admin,
-- 68004 Trainer:in 1 (erste am Praxistag J1), 68005 Trainer:in 2 (zweite an J1),
-- 68006 Trainer:in 3 (nur ein Live-Termin in K1, keinem Praxistag zugeordnet),
-- 68007 Trainer:in 4 (Praxistag in K2), 68008 Trainer:in 5 (dritte an J1,
-- nur über field_job_trainer), 68009 Person ohne Rolle trainer.
-- Praxisaufträge: J1 (L1; T1, T2, T5), J2 (L1; T1), J3 (L1; ohne Trainer:in),
-- J4 (L2; T4), J5 (L1; T1), J6 (L1; für den Abgleich der Spalten).
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000068001', 'tjp-1@example.test'),
  ('00000000-0000-0000-0000-000000068002', 'tjp-2@example.test'),
  ('00000000-0000-0000-0000-000000068003', 'tjp-3@example.test'),
  ('00000000-0000-0000-0000-000000068004', 'tjp-4@example.test'),
  ('00000000-0000-0000-0000-000000068005', 'tjp-5@example.test'),
  ('00000000-0000-0000-0000-000000068006', 'tjp-6@example.test'),
  ('00000000-0000-0000-0000-000000068007', 'tjp-7@example.test'),
  ('00000000-0000-0000-0000-000000068008', 'tjp-8@example.test'),
  ('00000000-0000-0000-0000-000000068009', 'tjp-9@example.test');

insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000068011', 'Betrieb', 'employer', 'aktiv'),
  ('00000000-0000-0000-0000-000000068012', 'AfCJ', 'afcj', 'aktiv');

insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000068001', 'tjp-1@example.test', 'Lernende 1', 'tjp_1', 'DE'),
  ('00000000-0000-0000-0000-000000068002', 'tjp-2@example.test', 'Lernende 2', 'tjp_2', 'DE'),
  ('00000000-0000-0000-0000-000000068003', 'tjp-3@example.test', 'Admin', 'tjp_3', 'DE'),
  ('00000000-0000-0000-0000-000000068004', 'tjp-4@example.test', 'Trainer 1', 'tjp_4', 'DE'),
  ('00000000-0000-0000-0000-000000068005', 'tjp-5@example.test', 'Trainer 2', 'tjp_5', 'DE'),
  ('00000000-0000-0000-0000-000000068006', 'tjp-6@example.test', 'Trainer 3', 'tjp_6', 'DE'),
  ('00000000-0000-0000-0000-000000068007', 'tjp-7@example.test', 'Trainer 4', 'tjp_7', 'DE'),
  ('00000000-0000-0000-0000-000000068008', 'tjp-8@example.test', 'Trainer 5', 'tjp_8', 'DE'),
  ('00000000-0000-0000-0000-000000068009', 'tjp-9@example.test', 'Ohne Rolle', 'tjp_9', 'DE');

insert into org_membership (person_id, organisation_id) values
  ('00000000-0000-0000-0000-000000068001', '00000000-0000-0000-0000-000000068011'),
  ('00000000-0000-0000-0000-000000068002', '00000000-0000-0000-0000-000000068011'),
  ('00000000-0000-0000-0000-000000068003', '00000000-0000-0000-0000-000000068012'),
  ('00000000-0000-0000-0000-000000068004', '00000000-0000-0000-0000-000000068012'),
  ('00000000-0000-0000-0000-000000068005', '00000000-0000-0000-0000-000000068012'),
  ('00000000-0000-0000-0000-000000068006', '00000000-0000-0000-0000-000000068012'),
  ('00000000-0000-0000-0000-000000068007', '00000000-0000-0000-0000-000000068012'),
  ('00000000-0000-0000-0000-000000068008', '00000000-0000-0000-0000-000000068012'),
  ('00000000-0000-0000-0000-000000068009', '00000000-0000-0000-0000-000000068012');

insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000068001', '00000000-0000-0000-0000-000000068011', 'learner'),
  ('00000000-0000-0000-0000-000000068002', '00000000-0000-0000-0000-000000068011', 'learner'),
  ('00000000-0000-0000-0000-000000068003', '00000000-0000-0000-0000-000000068012', 'afcj_admin'),
  ('00000000-0000-0000-0000-000000068004', '00000000-0000-0000-0000-000000068012', 'trainer'),
  ('00000000-0000-0000-0000-000000068005', '00000000-0000-0000-0000-000000068012', 'trainer'),
  ('00000000-0000-0000-0000-000000068006', '00000000-0000-0000-0000-000000068012', 'trainer'),
  ('00000000-0000-0000-0000-000000068007', '00000000-0000-0000-0000-000000068012', 'trainer'),
  ('00000000-0000-0000-0000-000000068008', '00000000-0000-0000-0000-000000068012', 'trainer');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000068021', 'Programm', 'TJP-68', 'published');
insert into course (id, programme_id, name, typ, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000068031', '00000000-0000-0000-0000-000000068021', 'Kurs', 'synchron', 1, 'published');
insert into field_job_type (id, titel, programme_id, reihenfolge, status, ablauf) values
  ('00000000-0000-0000-0000-000000068041', 'Praxisaufgabe', '00000000-0000-0000-0000-000000068021', 1, 'published', 'gefuehrt');
insert into cohort (id, programme_id, name, start_datum) values
  ('00000000-0000-0000-0000-000000068051', '00000000-0000-0000-0000-000000068021', 'K1', '2027-01-04'),
  ('00000000-0000-0000-0000-000000068052', '00000000-0000-0000-0000-000000068021', 'K2', '2027-01-04');
insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000068061', '00000000-0000-0000-0000-000000068011', '00000000-0000-0000-0000-000000068001', '00000000-0000-0000-0000-000000068051', 'aktiv'),
  ('00000000-0000-0000-0000-000000068062', '00000000-0000-0000-0000-000000068011', '00000000-0000-0000-0000-000000068002', '00000000-0000-0000-0000-000000068052', 'aktiv');
insert into live_session (id, course_id, datum, start, ende, trainer_id) values
  ('00000000-0000-0000-0000-000000068071', '00000000-0000-0000-0000-000000068031', '2027-01-11', '13:00', '17:00', '00000000-0000-0000-0000-000000068006');

insert into field_job (id, organisation_id, datum, field_job_type_id, learner_id, instructor_id, zweit_trainer_id, praxisflow) values
  ('00000000-0000-0000-0000-000000068081', '00000000-0000-0000-0000-000000068011', '2027-01-18', '00000000-0000-0000-0000-000000068041', '00000000-0000-0000-0000-000000068001', '00000000-0000-0000-0000-000000068004', '00000000-0000-0000-0000-000000068005', '{"version": "2"}'),
  ('00000000-0000-0000-0000-000000068082', '00000000-0000-0000-0000-000000068011', '2027-01-19', '00000000-0000-0000-0000-000000068041', '00000000-0000-0000-0000-000000068001', '00000000-0000-0000-0000-000000068004', null, '{"version": "2"}'),
  ('00000000-0000-0000-0000-000000068083', '00000000-0000-0000-0000-000000068011', '2027-01-20', '00000000-0000-0000-0000-000000068041', '00000000-0000-0000-0000-000000068001', null, null, '{"version": "2"}'),
  ('00000000-0000-0000-0000-000000068084', '00000000-0000-0000-0000-000000068011', '2027-01-18', '00000000-0000-0000-0000-000000068041', '00000000-0000-0000-0000-000000068002', '00000000-0000-0000-0000-000000068007', null, '{"version": "2"}'),
  ('00000000-0000-0000-0000-000000068085', '00000000-0000-0000-0000-000000068011', '2027-01-21', '00000000-0000-0000-0000-000000068041', '00000000-0000-0000-0000-000000068001', '00000000-0000-0000-0000-000000068004', null, '{"version": "2"}'),
  ('00000000-0000-0000-0000-000000068086', '00000000-0000-0000-0000-000000068011', '2027-01-22', '00000000-0000-0000-0000-000000068041', '00000000-0000-0000-0000-000000068001', '00000000-0000-0000-0000-000000068004', '00000000-0000-0000-0000-000000068005', '{"version": "2"}');

insert into schedule_entry (organisation_id, datum, art, reihenfolge, cohort_id, enrolment_id, live_session_id, field_job_id) values
  ('00000000-0000-0000-0000-000000068011', '2027-01-11', 'live', 1, '00000000-0000-0000-0000-000000068051', null, '00000000-0000-0000-0000-000000068071', null),
  ('00000000-0000-0000-0000-000000068011', '2027-01-18', 'feld', 1, null, '00000000-0000-0000-0000-000000068061', null, '00000000-0000-0000-0000-000000068081'),
  ('00000000-0000-0000-0000-000000068011', '2027-01-19', 'feld', 1, null, '00000000-0000-0000-0000-000000068061', null, '00000000-0000-0000-0000-000000068082'),
  ('00000000-0000-0000-0000-000000068011', '2027-01-20', 'feld', 1, null, '00000000-0000-0000-0000-000000068061', null, '00000000-0000-0000-0000-000000068083'),
  ('00000000-0000-0000-0000-000000068011', '2027-01-18', 'feld', 1, null, '00000000-0000-0000-0000-000000068062', null, '00000000-0000-0000-0000-000000068084'),
  ('00000000-0000-0000-0000-000000068011', '2027-01-21', 'feld', 1, null, '00000000-0000-0000-0000-000000068061', null, '00000000-0000-0000-0000-000000068085'),
  ('00000000-0000-0000-0000-000000068011', '2027-01-22', 'feld', 1, null, '00000000-0000-0000-0000-000000068061', null, '00000000-0000-0000-0000-000000068086');

-- Dateien: an J1 alle vier Arten, an J4 ein Plan.
insert into storage.objects (bucket_id, name) values
  ('praxis-dateien', '00000000-0000-0000-0000-000000068001/00000000-0000-0000-0000-000000068081/auftrag.pdf'),
  ('praxis-dateien', '00000000-0000-0000-0000-000000068001/00000000-0000-0000-0000-000000068081/hilfe.pdf'),
  ('praxis-dateien', '00000000-0000-0000-0000-000000068001/00000000-0000-0000-0000-000000068081/plan.pdf'),
  ('praxis-dateien', '00000000-0000-0000-0000-000000068001/00000000-0000-0000-0000-000000068081/protokoll.pdf'),
  ('praxis-dateien', '00000000-0000-0000-0000-000000068002/00000000-0000-0000-0000-000000068084/plan.pdf');
insert into field_job_datei (organisation_id, field_job_id, learner_id, art, storage_pfad, dateiname, mime_type, groesse) values
  ('00000000-0000-0000-0000-000000068011', '00000000-0000-0000-0000-000000068081', '00000000-0000-0000-0000-000000068001', 'auftrag', '00000000-0000-0000-0000-000000068001/00000000-0000-0000-0000-000000068081/auftrag.pdf', 'auftrag.pdf', 'application/pdf', 1024),
  ('00000000-0000-0000-0000-000000068011', '00000000-0000-0000-0000-000000068081', '00000000-0000-0000-0000-000000068001', 'hilfe', '00000000-0000-0000-0000-000000068001/00000000-0000-0000-0000-000000068081/hilfe.pdf', 'hilfe.pdf', 'application/pdf', 1024),
  ('00000000-0000-0000-0000-000000068011', '00000000-0000-0000-0000-000000068081', '00000000-0000-0000-0000-000000068001', 'plan', '00000000-0000-0000-0000-000000068001/00000000-0000-0000-0000-000000068081/plan.pdf', 'plan.pdf', 'application/pdf', 1024),
  ('00000000-0000-0000-0000-000000068011', '00000000-0000-0000-0000-000000068081', '00000000-0000-0000-0000-000000068001', 'protokoll', '00000000-0000-0000-0000-000000068001/00000000-0000-0000-0000-000000068081/protokoll.pdf', 'protokoll.pdf', 'application/pdf', 1024),
  ('00000000-0000-0000-0000-000000068011', '00000000-0000-0000-0000-000000068084', '00000000-0000-0000-0000-000000068002', 'plan', '00000000-0000-0000-0000-000000068002/00000000-0000-0000-0000-000000068084/plan.pdf', 'plan.pdf', 'application/pdf', 1024);

-- ------------------------------------------------------------
-- Schema und Abgleich mit den bisherigen Spalten
-- ------------------------------------------------------------
select has_table('public', 'field_job_trainer', 'Tabelle field_job_trainer gibt es (SR-78)');
select ok((select relrowsecurity from pg_class where oid = 'public.field_job_trainer'::regclass),
  'RLS ist auf field_job_trainer eingeschaltet');
select set_eq(
  $$select person_id from field_job_trainer where field_job_id = '00000000-0000-0000-0000-000000068081'$$,
  array['00000000-0000-0000-0000-000000068004', '00000000-0000-0000-0000-000000068005']::uuid[],
  'Erste und zweite Trainer:in aus den bisherigen Spalten stehen in field_job_trainer'
);
update field_job set zweit_trainer_id = null where id = '00000000-0000-0000-0000-000000068086';
select set_eq(
  $$select person_id from field_job_trainer where field_job_id = '00000000-0000-0000-0000-000000068086'$$,
  array['00000000-0000-0000-0000-000000068004']::uuid[],
  'Wird die zweite Trainer:in entfernt, fällt sie auch aus field_job_trainer'
);
update field_job set instructor_id = '00000000-0000-0000-0000-000000068008' where id = '00000000-0000-0000-0000-000000068086';
select set_eq(
  $$select person_id from field_job_trainer where field_job_id = '00000000-0000-0000-0000-000000068086'$$,
  array['00000000-0000-0000-0000-000000068008']::uuid[],
  'Wechselt die erste Trainer:in, wechselt sie auch in field_job_trainer'
);
select lives_ok(
  $$insert into field_job_trainer (field_job_id, person_id) values ('00000000-0000-0000-0000-000000068081', '00000000-0000-0000-0000-000000068008')$$,
  'Eine dritte Trainer:in lässt sich direkt zuordnen'
);
select throws_ok(
  $$insert into field_job_trainer (field_job_id, person_id) values ('00000000-0000-0000-0000-000000068082', '00000000-0000-0000-0000-000000068009')$$,
  '23514', null,
  'Nur Personen mit Rolle trainer lassen sich einem Praxistag zuordnen'
);
select throws_ok(
  $$insert into field_job_trainer (field_job_id, person_id) values ('00000000-0000-0000-0000-000000068081', '00000000-0000-0000-0000-000000068004')$$,
  '23505', null,
  'Dieselbe Trainer:in steht höchstens einmal je Praxistag'
);

select set_config('storage.allow_delete_query', 'true', true);
set local role authenticated;

-- ------------------------------------------------------------
-- Zugriff auf Kohorten (privat.fn_trainer_kohorten_ids)
-- ------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068004', 'role', 'authenticated')::text, true);
select set_eq($$select privat.fn_trainer_kohorten_ids()$$, array['00000000-0000-0000-0000-000000068051']::uuid[],
  'Erste Trainer:in sieht die Kohorte ihres Praxistags, nicht K2');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068005', 'role', 'authenticated')::text, true);
select set_eq($$select privat.fn_trainer_kohorten_ids()$$, array['00000000-0000-0000-0000-000000068051']::uuid[],
  'Zweite Trainer:in sieht jetzt dieselbe Kohorte (vorher keine)');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068008', 'role', 'authenticated')::text, true);
select set_eq($$select privat.fn_trainer_kohorten_ids()$$, array['00000000-0000-0000-0000-000000068051']::uuid[],
  'Dritte Trainer:in, nur über field_job_trainer zugeordnet, sieht die Kohorte');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068006', 'role', 'authenticated')::text, true);
select set_eq($$select privat.fn_trainer_kohorten_ids()$$, array['00000000-0000-0000-0000-000000068051']::uuid[],
  'Trainer:in mit Live-Termin sieht ihre Kohorte weiter wie bisher');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068007', 'role', 'authenticated')::text, true);
select set_eq($$select privat.fn_trainer_kohorten_ids()$$, array['00000000-0000-0000-0000-000000068052']::uuid[],
  'Trainer:in aus K2 sieht K1 nicht');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068001', 'role', 'authenticated')::text, true);
select is_empty($$select privat.fn_trainer_kohorten_ids()$$,
  'Lernende bekommen keine Trainer-Kohorten');

-- ------------------------------------------------------------
-- Zuordnung zum Praxistag (privat.fn_trainer_des_praxisauftrags)
-- ------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068004', 'role', 'authenticated')::text, true);
select ok(privat.fn_trainer_des_praxisauftrags('00000000-0000-0000-0000-000000068081'), 'Erste Trainer:in ist Trainer:in von J1');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068005', 'role', 'authenticated')::text, true);
select ok(privat.fn_trainer_des_praxisauftrags('00000000-0000-0000-0000-000000068081'), 'Zweite Trainer:in ist gleichrangig Trainer:in von J1');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068008', 'role', 'authenticated')::text, true);
select ok(privat.fn_trainer_des_praxisauftrags('00000000-0000-0000-0000-000000068081'), 'Dritte Trainer:in ist gleichrangig Trainer:in von J1');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068006', 'role', 'authenticated')::text, true);
select ok(not privat.fn_trainer_des_praxisauftrags('00000000-0000-0000-0000-000000068081'),
  'Trainer:in mit anderem Termin in der Kohorte ist nicht Trainer:in von J1');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068007', 'role', 'authenticated')::text, true);
select ok(not privat.fn_trainer_des_praxisauftrags('00000000-0000-0000-0000-000000068081'), 'Trainer:in aus K2 ist nicht Trainer:in von J1');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068003', 'role', 'authenticated')::text, true);
select ok(not privat.fn_trainer_des_praxisauftrags('00000000-0000-0000-0000-000000068081'),
  'AfCJ admin ist nicht zugeordnet (Rechte von AfCJ admin laufen getrennt)');

-- ------------------------------------------------------------
-- Praxisaufträge lesen und Anzeige für Lernende
-- ------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068005', 'role', 'authenticated')::text, true);
select set_eq($$select id from field_job$$, array['00000000-0000-0000-0000-000000068081', '00000000-0000-0000-0000-000000068082', '00000000-0000-0000-0000-000000068083', '00000000-0000-0000-0000-000000068085', '00000000-0000-0000-0000-000000068086']::uuid[],
  'Zweite Trainer:in liest die Praxisaufträge ihrer Kohorte (wie die erste)');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068007', 'role', 'authenticated')::text, true);
select is_empty($$select id from field_job where id = '00000000-0000-0000-0000-000000068081'$$, 'Trainer:in aus K2 liest J1 nicht');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068001', 'role', 'authenticated')::text, true);
select set_eq($$select person_id from fn_meine_trainer()$$, array['00000000-0000-0000-0000-000000068004', '00000000-0000-0000-0000-000000068005', '00000000-0000-0000-0000-000000068006', '00000000-0000-0000-0000-000000068008']::uuid[],
  'Lernende sehen alle Trainer:innen ihrer Termine, auch die dritte am Praxistag');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068002', 'role', 'authenticated')::text, true);
select set_eq($$select person_id from fn_meine_trainer()$$, array['00000000-0000-0000-0000-000000068007']::uuid[],
  'Lernende sehen keine Trainer:innen fremder Termine');

-- ------------------------------------------------------------
-- field_job_trainer: nur lesen, nie selbst schreiben
-- ------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068001', 'role', 'authenticated')::text, true);
select is_empty($$select person_id from field_job_trainer$$, 'Lernende lesen field_job_trainer nicht direkt');
select throws_ok(
  $$insert into field_job_trainer (field_job_id, person_id) values ('00000000-0000-0000-0000-000000068082', '00000000-0000-0000-0000-000000068006')$$,
  '42501', null, 'Lernende ordnen keine Trainer:in zu');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068006', 'role', 'authenticated')::text, true);
select throws_ok(
  $$insert into field_job_trainer (field_job_id, person_id) values ('00000000-0000-0000-0000-000000068081', '00000000-0000-0000-0000-000000068006')$$,
  '42501', null, 'Trainer:innen ordnen sich nicht selbst einem Praxistag zu');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068004', 'role', 'authenticated')::text, true);
select lives_ok($$delete from field_job_trainer where field_job_id = '00000000-0000-0000-0000-000000068081'$$,
  'Löschversuch einer Trainer:in läuft ohne Wirkung (Prüfung unten)');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068003', 'role', 'authenticated')::text, true);
select is((select count(*) from field_job_trainer where field_job_id = '00000000-0000-0000-0000-000000068081'), 3::bigint,
  'Die Zuordnung an J1 ist unverändert (drei Trainer:innen)');

-- ------------------------------------------------------------
-- Dateien (SR-88): Plan und Prüfprotokoll für Trainer:innen des Praxistags
-- ------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068004', 'role', 'authenticated')::text, true);
select set_eq($$select art from field_job_datei$$, array['plan', 'protokoll'],
  'Erste Trainer:in sieht an J1 nur Plan und Prüfprotokoll');
select set_eq($$select name from storage.objects where bucket_id = 'praxis-dateien'$$,
  array['00000000-0000-0000-0000-000000068001/00000000-0000-0000-0000-000000068081/plan.pdf', '00000000-0000-0000-0000-000000068001/00000000-0000-0000-0000-000000068081/protokoll.pdf'],
  'Erste Trainer:in bekommt im Speicher nur Plan und Prüfprotokoll von J1');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068005', 'role', 'authenticated')::text, true);
select set_eq($$select art from field_job_datei$$, array['plan', 'protokoll'],
  'Zweite Trainer:in sieht dieselben Dateien wie die erste');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068006', 'role', 'authenticated')::text, true);
select is_empty($$select id from field_job_datei$$,
  'Trainer:in mit anderem Termin in der Kohorte sieht keine Dateien von J1');
select is_empty($$select name from storage.objects where bucket_id = 'praxis-dateien'$$,
  'und bekommt keine Datei im Speicher');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068007', 'role', 'authenticated')::text, true);
select set_eq($$select field_job_id from field_job_datei$$, array['00000000-0000-0000-0000-000000068084']::uuid[],
  'Trainer:in aus K2 sieht nur den Plan ihres eigenen Praxistags');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068003', 'role', 'authenticated')::text, true);
select set_eq($$select storage_pfad from field_job_datei$$,
  array['00000000-0000-0000-0000-000000068001/00000000-0000-0000-0000-000000068081/plan.pdf', '00000000-0000-0000-0000-000000068001/00000000-0000-0000-0000-000000068081/protokoll.pdf', '00000000-0000-0000-0000-000000068002/00000000-0000-0000-0000-000000068084/plan.pdf'],
  'AfCJ admin sieht alle Plan-Dateien und Prüfprotokolle, keinen Arbeitsauftrag und keine Hilfe');
select set_eq($$select name from storage.objects where bucket_id = 'praxis-dateien'$$,
  array['00000000-0000-0000-0000-000000068001/00000000-0000-0000-0000-000000068081/plan.pdf', '00000000-0000-0000-0000-000000068001/00000000-0000-0000-0000-000000068081/protokoll.pdf', '00000000-0000-0000-0000-000000068002/00000000-0000-0000-0000-000000068084/plan.pdf'],
  'AfCJ admin bekommt im Speicher dieselben Dateien');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068002', 'role', 'authenticated')::text, true);
select set_eq($$select name from storage.objects where bucket_id = 'praxis-dateien'$$,
  array['00000000-0000-0000-0000-000000068002/00000000-0000-0000-0000-000000068084/plan.pdf'],
  'Andere Lernende bekommen keine Datei von Lernende 1');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068004', 'role', 'authenticated')::text, true);
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('praxis-dateien', '00000000-0000-0000-0000-000000068001/00000000-0000-0000-0000-000000068081/von-trainer.pdf')$$,
  '42501', null, 'Trainer:innen laden keine Dateien in den Ordner der Lernenden');
select lives_ok(
  $$delete from storage.objects where bucket_id = 'praxis-dateien' and name = '00000000-0000-0000-0000-000000068001/00000000-0000-0000-0000-000000068081/plan.pdf'$$,
  'Löschversuch einer Trainer:in im Speicher läuft ohne Wirkung (Prüfung unten)');
select lives_ok($$delete from field_job_datei$$, 'Löschversuch einer Trainer:in an Dateizeilen läuft ohne Wirkung');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068001', 'role', 'authenticated')::text, true);
select is((select count(*) from field_job_datei), 4::bigint, 'Lernende 1 hat alle vier Dateizeilen noch');
select is((select count(*) from storage.objects where bucket_id = 'praxis-dateien'), 4::bigint,
  'und alle vier Dateien im Speicher');

-- ------------------------------------------------------------
-- Verifizierung (SR-03): gespeichert wird, wer eingeschätzt hat
-- ------------------------------------------------------------
reset role;
update field_job set phase = 'reflexion',
  praxisflow = praxisflow || jsonb_build_object('einschaetzung', jsonb_build_object('trainer', '{}'::jsonb), 'bewertet_von', '00000000-0000-0000-0000-000000068005')
  where id = '00000000-0000-0000-0000-000000068081';
update field_job set phase = 'reflexion',
  praxisflow = praxisflow || jsonb_build_object('einschaetzung', jsonb_build_object('trainer', '{}'::jsonb), 'bewertet_von', '00000000-0000-0000-0000-000000068003')
  where id in ('00000000-0000-0000-0000-000000068082', '00000000-0000-0000-0000-000000068083');
update field_job set phase = 'reflexion',
  praxisflow = praxisflow || jsonb_build_object('einschaetzung', jsonb_build_object('trainer', '{}'::jsonb))
  where id = '00000000-0000-0000-0000-000000068085';
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000068001', 'role', 'authenticated')::text, true);
select is(fn_praxis_abschliessen('00000000-0000-0000-0000-000000068081', null), 'angerechnet', 'J1 wird angerechnet');
select is(fn_praxis_abschliessen('00000000-0000-0000-0000-000000068082', null), 'angerechnet', 'J2 wird angerechnet');
select is(fn_praxis_abschliessen('00000000-0000-0000-0000-000000068083', null), 'ohne_trainer', 'J3 ohne zugeordnete Trainer:in wird nicht angerechnet');
select is(fn_praxis_abschliessen('00000000-0000-0000-0000-000000068085', null), 'angerechnet', 'J5 wird angerechnet');
reset role;
select is(
  (select v.verifiziert_von from verification v join field_capture c on c.id = v.field_capture_id where c.field_job_id = '00000000-0000-0000-0000-000000068081'),
  '00000000-0000-0000-0000-000000068005'::uuid,
  'Hat die zweite Trainer:in eingeschätzt, steht sie in der Verifizierung (nicht die erste)');
select is(
  (select v.verifiziert_von from verification v join field_capture c on c.id = v.field_capture_id where c.field_job_id = '00000000-0000-0000-0000-000000068082'),
  '00000000-0000-0000-0000-000000068003'::uuid,
  'Hat AfCJ admin eingeschätzt, steht AfCJ admin in der Verifizierung');
select is_empty(
  $$select v.id from verification v join field_capture c on c.id = v.field_capture_id where c.field_job_id = '00000000-0000-0000-0000-000000068083'$$,
  'Ohne zugeordnete Trainer:in entsteht keine Verifizierung, auch wenn AfCJ admin eingeschätzt hat');
select is(
  (select v.verifiziert_von from verification v join field_capture c on c.id = v.field_capture_id where c.field_job_id = '00000000-0000-0000-0000-000000068085'),
  '00000000-0000-0000-0000-000000068004'::uuid,
  'Ohne gespeicherte Person (Codewort-Zeit) steht wie bisher die erste Trainer:in in der Verifizierung');

select * from finish();
rollback;
