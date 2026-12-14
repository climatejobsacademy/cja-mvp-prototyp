-- 048_pruefung.test.sql
-- SR-105 (Migration 0077): Prüfungsfragen als Lektionsabschluss, SR-100:
-- Antworten je Durchgang speichern, Sicht für Lernende und Trainer:innen.
-- Geprüft: Lernende lesen keine Lösungen, Ziehung höchstens Poolgröße,
-- offener Durchgang wird fortgesetzt, Antworten unveränderlich, Bestehen ab
-- 70 % (aufgerundet), gewertet bis zum ersten bestandenen bzw. höchstens
-- drei, Abschluss über unit_progress nur nach Bestehen, Trainer:innen nur
-- eigene Kohorten, Programm-Prüfung, Inhaltssperre beantworteter Fragen,
-- Löschweg.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(63);

-- ------------------------------------------------------------
-- Fixtures (als Superuser), Kennungen …048xxx
-- L1, L2 Kohorte K1 (Programm P1), L3 Kohorte K2 (Programm P2),
-- L4 ohne Einschreibung, TR Trainer:in mit Termin in K1, TR2 mit Termin in K2,
-- ADM AfCJ admin. L2 ist zusätzlich in K2 eingeschrieben (anderes Programm).
-- Lektionen P1: LS (Selbstlern, Prüfung PR1: 4 Fragen, Ziehgröße 10),
-- LO (Selbstlern ohne Prüfung), LX (unveröffentlicht, Prüfung PRX).
-- P2: LP (Selbstlern, Prüfung PR2: 3 Fragen). Richtige Option immer 1.
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000048001', 'pf-l1@example.test'),
  ('00000000-0000-0000-0000-000000048002', 'pf-l2@example.test'),
  ('00000000-0000-0000-0000-000000048003', 'pf-l3@example.test'),
  ('00000000-0000-0000-0000-000000048004', 'pf-l4@example.test'),
  ('00000000-0000-0000-0000-000000048005', 'pf-tr@example.test'),
  ('00000000-0000-0000-0000-000000048006', 'pf-adm@example.test'),
  ('00000000-0000-0000-0000-000000048007', 'pf-tr2@example.test');

insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000048011', 'Betrieb A', 'employer', 'aktiv'),
  ('00000000-0000-0000-0000-000000048013', 'AfCJ', 'afcj', 'aktiv');

insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000048001', 'pf-l1@example.test', 'Lernende Eins', 'pf_l1', 'DE'),
  ('00000000-0000-0000-0000-000000048002', 'pf-l2@example.test', 'Lernende Zwei', 'pf_l2', 'DE'),
  ('00000000-0000-0000-0000-000000048003', 'pf-l3@example.test', 'Lernende Drei', 'pf_l3', 'DE'),
  ('00000000-0000-0000-0000-000000048004', 'pf-l4@example.test', 'Lernende Vier', 'pf_l4', 'DE'),
  ('00000000-0000-0000-0000-000000048005', 'pf-tr@example.test', 'Trainerin', 'pf_tr', 'DE'),
  ('00000000-0000-0000-0000-000000048006', 'pf-adm@example.test', 'Admin', 'pf_adm', 'DE'),
  ('00000000-0000-0000-0000-000000048007', 'pf-tr2@example.test', 'Trainerin Zwei', 'pf_tr2', 'DE');

insert into org_membership (person_id, organisation_id) values
  ('00000000-0000-0000-0000-000000048001', '00000000-0000-0000-0000-000000048011'),
  ('00000000-0000-0000-0000-000000048002', '00000000-0000-0000-0000-000000048011'),
  ('00000000-0000-0000-0000-000000048003', '00000000-0000-0000-0000-000000048011'),
  ('00000000-0000-0000-0000-000000048004', '00000000-0000-0000-0000-000000048011'),
  ('00000000-0000-0000-0000-000000048005', '00000000-0000-0000-0000-000000048011'),
  ('00000000-0000-0000-0000-000000048006', '00000000-0000-0000-0000-000000048013'),
  ('00000000-0000-0000-0000-000000048007', '00000000-0000-0000-0000-000000048011');

insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000048001', '00000000-0000-0000-0000-000000048011', 'learner'),
  ('00000000-0000-0000-0000-000000048002', '00000000-0000-0000-0000-000000048011', 'learner'),
  ('00000000-0000-0000-0000-000000048003', '00000000-0000-0000-0000-000000048011', 'learner'),
  ('00000000-0000-0000-0000-000000048004', '00000000-0000-0000-0000-000000048011', 'learner'),
  ('00000000-0000-0000-0000-000000048005', '00000000-0000-0000-0000-000000048011', 'trainer'),
  ('00000000-0000-0000-0000-000000048006', '00000000-0000-0000-0000-000000048013', 'afcj_admin'),
  ('00000000-0000-0000-0000-000000048007', '00000000-0000-0000-0000-000000048011', 'trainer');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000048021', 'Programm 1', 'PF-P1', 'published'),
  ('00000000-0000-0000-0000-000000048022', 'Programm 2', 'PF-P2', 'published');

insert into course (id, programme_id, name, typ, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000048031', '00000000-0000-0000-0000-000000048021', 'Kurs 1', 'synchron', 1, 'published'),
  ('00000000-0000-0000-0000-000000048032', '00000000-0000-0000-0000-000000048022', 'Kurs 2', 'synchron', 1, 'published');

insert into lesson (id, course_id, name, content_type, reihenfolge, status) values
  ('00000000-0000-0000-0000-0000000480a0', '00000000-0000-0000-0000-000000048031', 'Live', 'live', 1, 'published'),
  ('00000000-0000-0000-0000-0000000480a1', '00000000-0000-0000-0000-000000048031', 'LS', 'scorm', 2, 'published'),
  ('00000000-0000-0000-0000-0000000480a2', '00000000-0000-0000-0000-000000048031', 'LO', 'scorm', 3, 'published'),
  ('00000000-0000-0000-0000-0000000480a3', '00000000-0000-0000-0000-000000048031', 'LX', 'scorm', 4, 'unpublished'),
  ('00000000-0000-0000-0000-0000000480a4', '00000000-0000-0000-0000-000000048032', 'LP', 'scorm', 1, 'published');

insert into cohort (id, programme_id, name, start_datum) values
  ('00000000-0000-0000-0000-000000048051', '00000000-0000-0000-0000-000000048021', 'K1', '2027-01-04'),
  ('00000000-0000-0000-0000-000000048052', '00000000-0000-0000-0000-000000048022', 'K2', '2027-01-04');

insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000048061', '00000000-0000-0000-0000-000000048011', '00000000-0000-0000-0000-000000048001', '00000000-0000-0000-0000-000000048051', 'aktiv'),
  ('00000000-0000-0000-0000-000000048062', '00000000-0000-0000-0000-000000048011', '00000000-0000-0000-0000-000000048002', '00000000-0000-0000-0000-000000048051', 'aktiv'),
  ('00000000-0000-0000-0000-000000048063', '00000000-0000-0000-0000-000000048011', '00000000-0000-0000-0000-000000048003', '00000000-0000-0000-0000-000000048052', 'aktiv'),
  ('00000000-0000-0000-0000-000000048064', '00000000-0000-0000-0000-000000048011', '00000000-0000-0000-0000-000000048002', '00000000-0000-0000-0000-000000048052', 'aktiv');

insert into live_session (id, course_id, datum, start, ende, trainer_id) values
  ('00000000-0000-0000-0000-000000048071', '00000000-0000-0000-0000-000000048031', '2027-01-04', '09:00', '12:00', '00000000-0000-0000-0000-000000048005'),
  ('00000000-0000-0000-0000-000000048072', '00000000-0000-0000-0000-000000048032', '2027-01-04', '09:00', '12:00', '00000000-0000-0000-0000-000000048007');
insert into schedule_entry (organisation_id, datum, art, reihenfolge, cohort_id, enrolment_id, live_session_id, field_job_id) values
  ('00000000-0000-0000-0000-000000048011', '2027-01-04', 'live', 1, '00000000-0000-0000-0000-000000048051', null, '00000000-0000-0000-0000-000000048071', null),
  ('00000000-0000-0000-0000-000000048011', '2027-01-04', 'live', 1, '00000000-0000-0000-0000-000000048052', null, '00000000-0000-0000-0000-000000048072', null);

insert into modul (id, programme_id, ueberzeile, name, reihenfolge, status) values
  ('00000000-0000-0000-0000-0000000480e1', '00000000-0000-0000-0000-000000048021', 'Modul I', 'Modul P1', 1, 'published'),
  ('00000000-0000-0000-0000-0000000480e2', '00000000-0000-0000-0000-000000048022', 'Modul I', 'Modul P2', 1, 'published');
insert into competency (id, name, kompetenzbereich) values
  ('00000000-0000-0000-0000-0000000480f1', 'Kompetenz P1', 'Bereich'),
  ('00000000-0000-0000-0000-0000000480f2', 'Kompetenz P2', 'Bereich');
insert into modul_competency (modul_id, competency_id, kuerzel, reihenfolge) values
  ('00000000-0000-0000-0000-0000000480e1', '00000000-0000-0000-0000-0000000480f1', 'K01', 1),
  ('00000000-0000-0000-0000-0000000480e2', '00000000-0000-0000-0000-0000000480f2', 'K01', 1);
insert into competency_step (id, name, typ, kennung) values
  ('00000000-0000-0000-0000-0000000480b1', 'Strom berechnen', 'theoretisch', 'M01-K01-T01'),
  ('00000000-0000-0000-0000-0000000480b2', 'Praktisch messen', 'praktisch', 'M01-K01-T02'),
  ('00000000-0000-0000-0000-0000000480b3', 'Anderes Programm', 'theoretisch', 'X01-K01-T01');
insert into competency_competency_step (competency_id, competency_step_id, reihenfolge) values
  ('00000000-0000-0000-0000-0000000480f1', '00000000-0000-0000-0000-0000000480b1', 1),
  ('00000000-0000-0000-0000-0000000480f1', '00000000-0000-0000-0000-0000000480b2', 2),
  ('00000000-0000-0000-0000-0000000480f2', '00000000-0000-0000-0000-0000000480b3', 1);

insert into pruefung (id, lesson_id, ziehgroesse) values
  ('00000000-0000-0000-0000-0000000480c1', '00000000-0000-0000-0000-0000000480a1', 10),
  ('00000000-0000-0000-0000-0000000480c2', '00000000-0000-0000-0000-0000000480a4', 10),
  ('00000000-0000-0000-0000-0000000480c3', '00000000-0000-0000-0000-0000000480a3', 10);

insert into pruefungsfrage (id, programme_id, kennung, pruefung_id, teilschritt_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen, loesungsweg, quelle) values
  ('00000000-0000-0000-0000-0000000480d1', '00000000-0000-0000-0000-000000048021', 'F-1', '00000000-0000-0000-0000-0000000480c1', '00000000-0000-0000-0000-0000000480b1',
   'rechnen', 'Frage 1', '{A,B,C}', 1, '{"A stimmt","B nicht","C nicht"}', 'I = U / R', 'S. 42'),
  ('00000000-0000-0000-0000-0000000480d2', '00000000-0000-0000-0000-000000048021', 'F-2', '00000000-0000-0000-0000-0000000480c1', null,
   'wissen_begriffe', 'Frage 2', '{A,B,C,D}', 1, '{"A stimmt","B nicht","C nicht","D nicht"}', null, null),
  ('00000000-0000-0000-0000-0000000480d3', '00000000-0000-0000-0000-000000048021', 'F-3', '00000000-0000-0000-0000-0000000480c1', null,
   'anwendung', 'Frage 3', '{A,B,C}', 1, '{"A stimmt","B nicht","C nicht"}', null, null),
  ('00000000-0000-0000-0000-0000000480d4', '00000000-0000-0000-0000-000000048021', 'F-4', '00000000-0000-0000-0000-0000000480c1', null,
   'verstaendnis_ablauf', 'Frage 4', '{A,B,C}', 1, '{"A stimmt","B nicht","C nicht"}', null, null),
  ('00000000-0000-0000-0000-0000000480d5', '00000000-0000-0000-0000-000000048021', 'F-5', '00000000-0000-0000-0000-0000000480c3', null,
   'anwendung', 'Frage X', '{A,B,C}', 1, '{"A stimmt","B nicht","C nicht"}', null, null),
  ('00000000-0000-0000-0000-0000000480d6', '00000000-0000-0000-0000-000000048022', 'F-1', '00000000-0000-0000-0000-0000000480c2', null,
   'anwendung', 'Frage P2', '{A,B,C}', 1, '{"A stimmt","B nicht","C nicht"}', null, null);

-- ------------------------------------------------------------
-- Datenregeln (als Superuser)
-- ------------------------------------------------------------
select throws_ok(
  $$insert into pruefungsfrage (programme_id, kennung, pruefung_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen)
    values ('00000000-0000-0000-0000-000000048021', 'F-9', '00000000-0000-0000-0000-0000000480c1', 'rechnen', 'x', '{A,B}', 1, '{a,b}')$$,
  '23514', null, 'SR-105: weniger als drei Optionen sind nicht erlaubt');
select throws_ok(
  $$insert into pruefungsfrage (programme_id, kennung, pruefung_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen)
    values ('00000000-0000-0000-0000-000000048021', 'F-9', '00000000-0000-0000-0000-0000000480c1', 'rechnen', 'x', '{A,B,C}', 1, '{a,b}')$$,
  '23514', null, 'SR-105: je Option genau eine Erklärung');
select throws_ok(
  $$insert into pruefungsfrage (programme_id, kennung, pruefung_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen)
    values ('00000000-0000-0000-0000-000000048021', 'F-9', '00000000-0000-0000-0000-0000000480c1', 'rechnen', 'x', '{A,B,C}', 4, '{a,b,c}')$$,
  '23514', null, 'SR-105: die richtige Option muss existieren');
select throws_ok(
  $$insert into pruefungsfrage (programme_id, kennung, pruefung_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen)
    values ('00000000-0000-0000-0000-000000048021', 'F-9', '00000000-0000-0000-0000-0000000480c1', 'rechnen', 'x', '{A," ",C}', 1, '{a,b,c}')$$,
  '23514', null, 'SR-105: leere Option ist nicht erlaubt');
select throws_ok(
  $$insert into pruefungsfrage (programme_id, kennung, pruefung_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen)
    values ('00000000-0000-0000-0000-000000048022', 'F-9', '00000000-0000-0000-0000-0000000480c1', 'rechnen', 'x', '{A,B,C}', 1, '{a,b,c}')$$,
  '23514', null, 'SR-105: Frage und Lektion ihrer Prüfung gehören zum selben Programm');
select throws_ok(
  $$insert into pruefungsfrage (programme_id, kennung, pruefung_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen)
    values ('00000000-0000-0000-0000-000000048021', 'F-9', '00000000-0000-0000-0000-0000000480c1', 'raten', 'x', '{A,B,C}', 1, '{a,b,c}')$$,
  '23514', null, 'SR-105: Fragetyp nur aus der festen Liste');
select throws_ok(
  $$insert into pruefungsfrage (programme_id, kennung, pruefung_id, teilschritt_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen)
    values ('00000000-0000-0000-0000-000000048021', 'F-9', '00000000-0000-0000-0000-0000000480c1', '00000000-0000-0000-0000-0000000480b2',
            'rechnen', 'x', '{A,B,C}', 1, '{a,b,c}')$$,
  '23514', null, 'SR-105: Teilschritt einer Frage ist theoretisch');
select throws_ok(
  $$insert into pruefungsfrage (programme_id, kennung, pruefung_id, teilschritt_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen)
    values ('00000000-0000-0000-0000-000000048021', 'F-9', '00000000-0000-0000-0000-0000000480c1', '00000000-0000-0000-0000-0000000480b3',
            'rechnen', 'x', '{A,B,C}', 1, '{a,b,c}')$$,
  '23514', null, 'SR-105: Teilschritt einer Frage gehört zum Programm der Frage');
select throws_ok(
  $$insert into competency_step (name, typ, kennung) values ('Doppelt', 'theoretisch', 'M01-K01-T01')$$,
  '23505', null, 'SR-105: Teilschritt-Kennung ist eindeutig');

-- ------------------------------------------------------------
-- Lesen und Durchgang als L1
-- ------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000048001', 'role', 'authenticated')::text, true);

select is_empty($$select 1 from pruefungsfrage$$,
  'SR-105: Lernende lesen Fragen (mit Lösung) nicht direkt');
select results_eq(
  $$select id from pruefung order by id$$,
  $$values ('00000000-0000-0000-0000-0000000480c1'::uuid)$$,
  'SR-105: L1 sieht nur die Prüfung einer lesbaren Lektion des eigenen Programms');
select throws_ok(
  $$select fn_pruefung_starten('00000000-0000-0000-0000-0000000480a3')$$,
  'P0002', null, 'SR-105: Prüfung einer unveröffentlichten Lektion lässt sich nicht starten');
select throws_ok(
  $$select fn_pruefung_starten('00000000-0000-0000-0000-0000000480a4')$$,
  'P0002', null, 'SR-105: Prüfung eines anderen Programms lässt sich nicht starten');
select throws_ok(
  $$select fn_pruefung_starten('00000000-0000-0000-0000-0000000480a2')$$,
  'P0002', null, 'SR-105: Lektion ohne Prüfung hat keinen Durchgang');

create temp table d1 as select fn_pruefung_starten('00000000-0000-0000-0000-0000000480a1') as id;
select is(
  (select fn_pruefung_starten('00000000-0000-0000-0000-0000000480a1')), (select id from d1),
  'SR-105: ein offener Durchgang wird fortgesetzt statt neu gezogen');
select is(
  (select anzahl_fragen from pruefung_durchgang where id = (select id from d1)), 4,
  'SR-105: gezogen werden höchstens so viele Fragen, wie der Pool hat');
select is(
  (select count(*)::int from fn_pruefung_durchgang_fragen((select id from d1)) where richtige_option is null and erklaerung_richtig is null), 4,
  'SR-105: vor der Antwort keine Lösung und keine Erklärung');
select is(
  (select count(*)::int from fn_pruefung_durchgang_fragen((select id from d1)) where jsonb_array_length(optionen) between 3 and 4), 4,
  'SR-105: jede Frage kommt mit ihren 3 bis 4 Optionen');

-- Erste Frage falsch beantworten.
create temp table f as select frage_id, "position" from fn_pruefung_durchgang_fragen((select id from d1)) order by "position";
create temp table r1 as select fn_pruefung_antworten((select id from d1), (select frage_id from f where "position" = 1), 2::smallint) as j;
select is((select (j->>'richtig')::boolean from r1), false, 'SR-105: falsche Antwort wird als falsch gemeldet');
select is((select j->>'erklaerung_gewaehlt' from r1), 'B nicht', 'SR-105: bei falsch kommt die Erklärung zur gewählten Option');
select is((select (j->>'richtige_option')::int from r1), 1, 'SR-105: nach der Antwort wird die richtige Option genannt');
select throws_ok(
  format($$select fn_pruefung_antworten(%L, %L, 1::smallint)$$, (select id from d1), (select frage_id from f where "position" = 1)),
  '23505', null, 'SR-100: eine beantwortete Frage lässt sich nicht erneut beantworten');
select throws_ok(
  format($$select fn_pruefung_antworten(%L, %L, 9::smallint)$$, (select id from d1), (select frage_id from f where "position" = 2)),
  '22023', null, 'SR-105: ungültige Option wird abgelehnt');
select is(
  (select richtige_option::int from fn_pruefung_durchgang_fragen((select id from d1)) where "position" = 1), 1,
  'SR-105: beim Fortsetzen zeigt die beantwortete Frage ihre Rückmeldung');
select throws_ok(
  $$insert into pruefung_antwort (organisation_id, learner_id, durchgang_id, frage_id, gewaehlte_option, richtig)
    select organisation_id, learner_id, id, (select frage_id from f where "position" = 2), 1, true from pruefung_durchgang limit 1$$,
  '42501', null, 'SR-100: Lernende schreiben Antworten nicht direkt');
select throws_ok(
  $$insert into unit_progress (organisation_id, learner_id, lesson_id, status, abgeschlossen_am)
    values ('00000000-0000-0000-0000-000000048011', '00000000-0000-0000-0000-000000048001', '00000000-0000-0000-0000-0000000480a1', 'abgeschlossen', now())$$,
  '42501', null, 'SR-105: eine Lektion mit Prüfung setzen Lernende nicht selbst auf abgeschlossen');
select lives_ok(
  $$insert into unit_progress (organisation_id, learner_id, lesson_id, status)
    values ('00000000-0000-0000-0000-000000048011', '00000000-0000-0000-0000-000000048001', '00000000-0000-0000-0000-0000000480a1', 'in Bearbeitung')$$,
  'SR-105: „in Bearbeitung“ beim ersten Öffnen bleibt erlaubt');
select lives_ok(
  $$insert into unit_progress (organisation_id, learner_id, lesson_id, status, abgeschlossen_am)
    values ('00000000-0000-0000-0000-000000048011', '00000000-0000-0000-0000-000000048001', '00000000-0000-0000-0000-0000000480a2', 'abgeschlossen', now())$$,
  'SR-105: Lektionen ohne Prüfung schließen wie bisher ab');
select throws_ok(
  $$update unit_progress set status = 'abgeschlossen', abgeschlossen_am = now()
     where learner_id = '00000000-0000-0000-0000-000000048001' and lesson_id = '00000000-0000-0000-0000-0000000480a1'$$,
  '42501', null, 'SR-105: auch per Update setzen Lernende eine Lektion mit Prüfung nicht auf abgeschlossen');
select is(
  (select abgeschlossen_am from pruefung_durchgang where id = (select id from d1)), null,
  'SR-105: ein Durchgang zählt erst, wenn alle Fragen beantwortet sind');

-- Restliche drei Fragen richtig: 3 von 4 = 75 % -> bestanden.
create temp table r2 as select fn_pruefung_antworten((select id from d1), frage_id, 1::smallint) as j from f where "position" > 1;
select results_eq(
  $$select richtig, gewertet, bestanden from pruefung_durchgang where id = (select id from d1)$$,
  $$values (3, true, true)$$,
  'SR-105: 3 von 4 richtig ist bestanden (70 %, aufgerundet) und gewertet');
select is(
  (select status from unit_progress where lesson_id = '00000000-0000-0000-0000-0000000480a1'), 'abgeschlossen',
  'SR-105: der erste bestandene Durchgang schließt die Lektion ab');

-- Weiterüben nach dem Bestehen: alles falsch, zählt nicht, Abschluss bleibt.
create temp table d2 as select fn_pruefung_starten('00000000-0000-0000-0000-0000000480a1') as id;
create temp table r3 as select fn_pruefung_antworten((select id from d2), frage_id, 2::smallint) as j from fn_pruefung_durchgang_fragen((select id from d2));
select results_eq(
  $$select nummer, richtig, gewertet, bestanden from pruefung_durchgang where id = (select id from d2)$$,
  $$values (2, 0, false, false)$$,
  'SR-105: Durchgänge nach dem ersten bestandenen sind Übung');
select is(
  (select status from unit_progress where lesson_id = '00000000-0000-0000-0000-0000000480a1'), 'abgeschlossen',
  'SR-105: der Abschluss bleibt beim Weiterüben bestehen');
select is((select count(*)::int from pruefung_antwort), 8, 'SR-100: jede Antwort ist eine eigene Zeile');

-- ------------------------------------------------------------
-- L2: sieht nichts von L1; drei nicht bestandene, dann Übung
-- ------------------------------------------------------------
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000048002', 'role', 'authenticated')::text, true);

select is_empty($$select 1 from pruefung_durchgang union all select 1 from pruefung_antwort union all select 1 from pruefung_durchgang_frage$$,
  'SR-100: L2 sieht keine Durchgänge und Antworten von L1');
select is_empty(format($$select 1 from fn_pruefung_durchgang_fragen(%L)$$, (select id from d1)),
  'SR-105: fremde Durchgänge liefern keine Fragen');
select throws_ok(
  format($$select fn_pruefung_antworten(%L, %L, 1::smallint)$$, (select id from d1), (select frage_id from f where "position" = 1)),
  'P0002', null, 'SR-105: in fremden Durchgängen lässt sich nicht antworten');

do $$
declare
  v_d uuid;
  v_f record;
begin
  for i in 1..4 loop
    v_d := fn_pruefung_starten('00000000-0000-0000-0000-0000000480a1');
    for v_f in select frage_id from fn_pruefung_durchgang_fragen(v_d) loop
      perform fn_pruefung_antworten(v_d, v_f.frage_id, 2::smallint);
    end loop;
  end loop;
end;
$$;
select results_eq(
  $$select nummer, gewertet, bestanden from pruefung_durchgang order by nummer$$,
  $$values (1, true, false), (2, true, false), (3, true, false), (4, false, false)$$,
  'SR-105: höchstens drei Durchgänge werden gewertet, danach Übung');
select is_empty($$select 1 from unit_progress where status = 'abgeschlossen'$$,
  'SR-105: ohne Bestehen kein Abschluss');

-- L3 (Programm P2) übt einmal für die Trainer-Sicht.
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000048003', 'role', 'authenticated')::text, true);
select lives_ok($$select fn_pruefung_starten('00000000-0000-0000-0000-0000000480a4')$$,
  'SR-105: L3 startet die Prüfung des eigenen Programms');

-- L4 ohne Einschreibung
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000048004', 'role', 'authenticated')::text, true);
select throws_ok(
  $$select fn_pruefung_starten('00000000-0000-0000-0000-0000000480a1')$$,
  'P0002', null, 'SR-105: ohne Einschreibung keine Prüfung');

-- ------------------------------------------------------------
-- Trainer:in (Termin in K1)
-- ------------------------------------------------------------
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000048005', 'role', 'authenticated')::text, true);
select results_eq(
  $$select distinct learner_id from pruefung_durchgang order by learner_id$$,
  $$values ('00000000-0000-0000-0000-000000048001'::uuid), ('00000000-0000-0000-0000-000000048002'::uuid)$$,
  'SR-100: Trainer:in sieht Durchgänge der Lernenden ihrer Kohorten, nicht anderer Kohorten');
select is((select count(*)::int from pruefung_antwort), 24,
  'SR-100: Trainer:in sieht die Antworten der Lernenden ihrer Kohorten');
select results_eq(
  $$select distinct d.learner_id from pruefung_durchgang_frage f join pruefung_durchgang d on d.id = f.durchgang_id order by 1$$,
  $$values ('00000000-0000-0000-0000-000000048001'::uuid), ('00000000-0000-0000-0000-000000048002'::uuid)$$,
  'SR-100: Trainer:in sieht die gezogenen Fragen der Durchgänge ihrer Kohorten');
select is_empty($$select 1 from pruefungsfrage$$, 'SR-105: Trainer:in liest die Fragen nicht direkt');
select lives_ok($$update pruefung_durchgang set bestanden = true$$,
  'SR-100: Update der Trainer:in läuft ohne Fehler ins Leere (keine Update-Policy)');
select is((select count(*)::int from pruefung_durchgang where bestanden), 1,
  'SR-100: Trainer:in ändert keine Durchgänge');

-- TR2 (Termin in K2, Programm P2): L2 ist auch in K2, ihre Durchgänge in P1 bleiben unsichtbar.
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000048007', 'role', 'authenticated')::text, true);
select results_eq(
  $$select distinct learner_id from pruefung_durchgang order by learner_id$$,
  $$values ('00000000-0000-0000-0000-000000048003'::uuid)$$,
  'SR-100: Trainer:in sieht nur Durchgänge im Programm ihrer Kohorte, nicht die einer anderen Kohorte oder eines anderen Programms');
select is_empty(
  $$select 1 from pruefung_durchgang_frage f where not exists (select 1 from pruefung_durchgang d where d.id = f.durchgang_id)$$,
  'SR-100: TR2 sieht keine gezogenen Fragen fremder Durchgänge');

-- ------------------------------------------------------------
-- AfCJ admin: liest und pflegt alles (admin_all)
-- ------------------------------------------------------------
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000048006', 'role', 'authenticated')::text, true);
select results_eq(
  $$select distinct learner_id from pruefung_durchgang order by learner_id$$,
  $$values ('00000000-0000-0000-0000-000000048001'::uuid), ('00000000-0000-0000-0000-000000048002'::uuid), ('00000000-0000-0000-0000-000000048003'::uuid)$$,
  'SR-100: Admin sieht alle Durchgänge');
select is((select count(*)::int from pruefung_antwort), 24, 'SR-100: Admin sieht alle Antworten');
select isnt_empty($$select 1 from pruefung_durchgang_frage f join pruefung_durchgang d on d.id = f.durchgang_id
                    where d.learner_id = '00000000-0000-0000-0000-000000048003'$$,
  'SR-100: Admin sieht die gezogenen Fragen aller Durchgänge');
select isnt_empty($$select 1 from pruefungsfrage$$, 'SR-105: Admin liest die Fragen');
select lives_ok($$update pruefung set ziehgroesse = 5 where lesson_id = '00000000-0000-0000-0000-0000000480a1'$$,
  'SR-105: Admin pflegt den Fragenpool');
select is((select ziehgroesse from pruefung where lesson_id = '00000000-0000-0000-0000-0000000480a1'), 5,
  'SR-105: die Änderung des Admins ist gespeichert');

-- ------------------------------------------------------------
-- Unveränderlichkeit und Löschweg (als Superuser)
-- ------------------------------------------------------------
reset role;
select throws_ok(
  $$update pruefung_antwort set richtig = not richtig$$,
  '42501', null, 'SR-100: gespeicherte Antworten sind unveränderlich, auch für Superuser');
select throws_ok(
  $$update pruefungsfrage set fragetext = 'Neu' where id = '00000000-0000-0000-0000-0000000480d1'$$,
  '23514', null, 'SR-105: Fragetext einer beantworteten Frage bleibt fest');
select throws_ok(
  $$update pruefungsfrage set richtige_option = 2 where id = '00000000-0000-0000-0000-0000000480d1'$$,
  '23514', null, 'SR-105: richtige Option einer beantworteten Frage bleibt fest');
select lives_ok(
  $$update pruefungsfrage set erklaerungen = '{"A stimmt genau","B nicht","C nicht"}' where id = '00000000-0000-0000-0000-0000000480d1'$$,
  'SR-105: Erklärungen bleiben korrigierbar');
select lives_ok(
  $$update pruefungsfrage set fragetext = 'Neu' where id = '00000000-0000-0000-0000-0000000480d5'$$,
  'SR-105: unbeantwortete Fragen bleiben änderbar');
select is_empty(
  $$select 1 from competency_evidence where learner_id in ('00000000-0000-0000-0000-000000048001', '00000000-0000-0000-0000-000000048002')$$,
  'SR-100: Antworten erzeugen keinen Kompetenznachweis');

delete from person where id = '00000000-0000-0000-0000-000000048001';
select is_empty(
  $$select 1 from pruefung_durchgang where learner_id = '00000000-0000-0000-0000-000000048001'
    union all select 1 from pruefung_antwort where learner_id = '00000000-0000-0000-0000-000000048001'$$,
  'SR-100: Löschweg entfernt Durchgänge und Antworten mit der Person');

select * from finish();
rollback;
