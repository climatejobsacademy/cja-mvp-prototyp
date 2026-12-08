-- 055_lektion_empfehlung.test.sql
-- Lektionslayout (Migration 0086): Teilschritt an Lernmaterialien (Videos) und
-- Empfehlungen nach nicht bestandenem Test über Teilschritte.
-- Geprüft: Teilschritt theoretisch und im Programm der Lektion, Empfehlung
-- aus den falsch beantworteten Fragen des letzten eigenen Durchgangs (Videos
-- und Übungen mit Zahl der Fragen), nur eigene Durchgänge, leer ohne Durchgang.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(5);

-- ------------------------------------------------------------
-- Fixtures (als Superuser), Kennungen …055xxx
-- L1, L2 Kohorte K1 (Programm P1). Lektion LS mit Videos V1 (T1), V2 (T2),
-- Übungen U1 (Station T1), U2 (Station T2), Prüfung mit Fragen F1, F2 (T1),
-- F3 (T2), F4 (ohne Teilschritt). Lektion LO ohne Durchgang.
-- L1: F1, F2, F4 falsch. L2: F3 falsch.
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000055001', 'em-l1@example.test'),
  ('00000000-0000-0000-0000-000000055002', 'em-l2@example.test');

insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000055011', 'Betrieb A', 'employer', 'aktiv');

insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000055001', 'em-l1@example.test', 'Lernende Eins', 'em_l1', 'DE'),
  ('00000000-0000-0000-0000-000000055002', 'em-l2@example.test', 'Lernende Zwei', 'em_l2', 'DE');

insert into org_membership (person_id, organisation_id) values
  ('00000000-0000-0000-0000-000000055001', '00000000-0000-0000-0000-000000055011'),
  ('00000000-0000-0000-0000-000000055002', '00000000-0000-0000-0000-000000055011');

insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000055001', '00000000-0000-0000-0000-000000055011', 'learner'),
  ('00000000-0000-0000-0000-000000055002', '00000000-0000-0000-0000-000000055011', 'learner');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000055021', 'Programm 1', 'EM-P1', 'published'),
  ('00000000-0000-0000-0000-000000055022', 'Programm 2', 'EM-P2', 'published');

insert into course (id, programme_id, name, typ, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000055031', '00000000-0000-0000-0000-000000055021', 'Kurs 1', 'synchron', 1, 'published');

insert into lesson (id, course_id, name, content_type, reihenfolge, status) values
  ('00000000-0000-0000-0000-0000000550a1', '00000000-0000-0000-0000-000000055031', 'LS', 'scorm', 1, 'published'),
  ('00000000-0000-0000-0000-0000000550a2', '00000000-0000-0000-0000-000000055031', 'LO', 'scorm', 2, 'published');

insert into cohort (id, programme_id, name, start_datum) values
  ('00000000-0000-0000-0000-000000055051', '00000000-0000-0000-0000-000000055021', 'K1', '2027-01-04');

insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000055061', '00000000-0000-0000-0000-000000055011', '00000000-0000-0000-0000-000000055001', '00000000-0000-0000-0000-000000055051', 'aktiv'),
  ('00000000-0000-0000-0000-000000055062', '00000000-0000-0000-0000-000000055011', '00000000-0000-0000-0000-000000055002', '00000000-0000-0000-0000-000000055051', 'aktiv');

insert into modul (id, programme_id, ueberzeile, name, reihenfolge, status) values
  ('00000000-0000-0000-0000-0000000550e1', '00000000-0000-0000-0000-000000055021', 'Modul I', 'Modul P1', 1, 'published'),
  ('00000000-0000-0000-0000-0000000550e2', '00000000-0000-0000-0000-000000055022', 'Modul I', 'Modul P2', 1, 'published');
insert into competency (id, name, kompetenzbereich) values
  ('00000000-0000-0000-0000-0000000550f1', 'Kompetenz P1', 'Bereich'),
  ('00000000-0000-0000-0000-0000000550f2', 'Kompetenz P2', 'Bereich');
insert into modul_competency (modul_id, competency_id, kuerzel, reihenfolge) values
  ('00000000-0000-0000-0000-0000000550e1', '00000000-0000-0000-0000-0000000550f1', 'K01', 1),
  ('00000000-0000-0000-0000-0000000550e2', '00000000-0000-0000-0000-0000000550f2', 'K01', 1);
insert into competency_step (id, name, typ, kennung) values
  ('00000000-0000-0000-0000-0000000550b1', 'Netzebenen unterscheiden', 'theoretisch', 'EM1-K01-T01'),
  ('00000000-0000-0000-0000-0000000550b2', 'Hausanschluss erklären', 'theoretisch', 'EM1-K01-T02'),
  ('00000000-0000-0000-0000-0000000550b3', 'Praktisch anschließen', 'praktisch', 'EM1-K01-T03'),
  ('00000000-0000-0000-0000-0000000550b9', 'Teilschritt P2', 'theoretisch', 'EM2-K01-T01');
insert into competency_competency_step (competency_id, competency_step_id, reihenfolge) values
  ('00000000-0000-0000-0000-0000000550f1', '00000000-0000-0000-0000-0000000550b1', 1),
  ('00000000-0000-0000-0000-0000000550f1', '00000000-0000-0000-0000-0000000550b2', 2),
  ('00000000-0000-0000-0000-0000000550f1', '00000000-0000-0000-0000-0000000550b3', 3),
  ('00000000-0000-0000-0000-0000000550f2', '00000000-0000-0000-0000-0000000550b9', 1);

insert into lesson_resource (id, lesson_id, reihenfolge, typ, external_url, titel, teilschritt_id) values
  ('00000000-0000-0000-0000-0000000550c1', '00000000-0000-0000-0000-0000000550a1', 1, 'link', 'https://www.youtube.com/watch?v=abcdefghij1', 'Video 1', '00000000-0000-0000-0000-0000000550b1'),
  ('00000000-0000-0000-0000-0000000550c2', '00000000-0000-0000-0000-0000000550a1', 2, 'link', 'https://www.youtube.com/watch?v=abcdefghij2', 'Video 2', '00000000-0000-0000-0000-0000000550b2');

insert into uebung (id, programme_id, kennung, lesson_id, position, format, titel) values
  ('00000000-0000-0000-0000-0000000550d1', '00000000-0000-0000-0000-000000055021', 'EM-U1', '00000000-0000-0000-0000-0000000550a1', 1, 'reihenfolge', 'Übung 1'),
  ('00000000-0000-0000-0000-0000000550d2', '00000000-0000-0000-0000-000000055021', 'EM-U2', '00000000-0000-0000-0000-0000000550a1', 2, 'reihenfolge', 'Übung 2');
insert into uebung_station (programme_id, kennung, uebung_id, teilschritt_id, position, aufgabe, loesung) values
  ('00000000-0000-0000-0000-000000055021', 'EM-S1', '00000000-0000-0000-0000-0000000550d1', '00000000-0000-0000-0000-0000000550b1', 1, '{"schritte":["b","a"]}', '{"reihenfolge":["a","b"]}'),
  ('00000000-0000-0000-0000-000000055021', 'EM-S2', '00000000-0000-0000-0000-0000000550d2', '00000000-0000-0000-0000-0000000550b2', 1, '{"schritte":["b","a"]}', '{"reihenfolge":["a","b"]}');

insert into pruefung (id, lesson_id, ziehgroesse) values
  ('00000000-0000-0000-0000-000000055071', '00000000-0000-0000-0000-0000000550a1', 4);
insert into pruefungsfrage (id, programme_id, kennung, pruefung_id, teilschritt_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen) values
  ('00000000-0000-0000-0000-000000055081', '00000000-0000-0000-0000-000000055021', 'EM-F1', '00000000-0000-0000-0000-000000055071', '00000000-0000-0000-0000-0000000550b1', 'wissen_begriffe', 'F1', '{a,b,c}', 1, '{x,y,z}'),
  ('00000000-0000-0000-0000-000000055082', '00000000-0000-0000-0000-000000055021', 'EM-F2', '00000000-0000-0000-0000-000000055071', '00000000-0000-0000-0000-0000000550b1', 'wissen_begriffe', 'F2', '{a,b,c}', 1, '{x,y,z}'),
  ('00000000-0000-0000-0000-000000055083', '00000000-0000-0000-0000-000000055021', 'EM-F3', '00000000-0000-0000-0000-000000055071', '00000000-0000-0000-0000-0000000550b2', 'wissen_begriffe', 'F3', '{a,b,c}', 1, '{x,y,z}'),
  ('00000000-0000-0000-0000-000000055084', '00000000-0000-0000-0000-000000055021', 'EM-F4', '00000000-0000-0000-0000-000000055071', null, 'wissen_begriffe', 'F4', '{a,b,c}', 1, '{x,y,z}');

insert into pruefung_durchgang (id, organisation_id, learner_id, pruefung_id, nummer, anzahl_fragen, abgeschlossen_am, richtig, gewertet, bestanden) values
  ('00000000-0000-0000-0000-000000055091', '00000000-0000-0000-0000-000000055011', '00000000-0000-0000-0000-000000055001', '00000000-0000-0000-0000-000000055071', 1, 4, now(), 1, true, false),
  ('00000000-0000-0000-0000-000000055092', '00000000-0000-0000-0000-000000055011', '00000000-0000-0000-0000-000000055002', '00000000-0000-0000-0000-000000055071', 1, 4, now(), 3, true, true);
insert into pruefung_antwort (organisation_id, learner_id, durchgang_id, frage_id, gewaehlte_option, richtig) values
  ('00000000-0000-0000-0000-000000055011', '00000000-0000-0000-0000-000000055001', '00000000-0000-0000-0000-000000055091', '00000000-0000-0000-0000-000000055081', 2, false),
  ('00000000-0000-0000-0000-000000055011', '00000000-0000-0000-0000-000000055001', '00000000-0000-0000-0000-000000055091', '00000000-0000-0000-0000-000000055082', 2, false),
  ('00000000-0000-0000-0000-000000055011', '00000000-0000-0000-0000-000000055001', '00000000-0000-0000-0000-000000055091', '00000000-0000-0000-0000-000000055083', 1, true),
  ('00000000-0000-0000-0000-000000055011', '00000000-0000-0000-0000-000000055001', '00000000-0000-0000-0000-000000055091', '00000000-0000-0000-0000-000000055084', 2, false),
  ('00000000-0000-0000-0000-000000055011', '00000000-0000-0000-0000-000000055002', '00000000-0000-0000-0000-000000055092', '00000000-0000-0000-0000-000000055083', 2, false);

-- ------------------------------------------------------------
-- Teilschritt am Lernmaterial
-- ------------------------------------------------------------
select throws_ok(
  $$update lesson_resource set teilschritt_id = '00000000-0000-0000-0000-0000000550b3' where id = '00000000-0000-0000-0000-0000000550c1'$$,
  '23514', null, 'Lektionslayout: Teilschritt eines Videos ist theoretisch');
select throws_ok(
  $$update lesson_resource set teilschritt_id = '00000000-0000-0000-0000-0000000550b9' where id = '00000000-0000-0000-0000-0000000550c1'$$,
  '23514', null, 'Lektionslayout: Teilschritt eines Videos gehört zum Programm der Lektion');

-- ------------------------------------------------------------
-- Empfehlungen
-- ------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000055001', 'role', 'authenticated')::text, true);

select results_eq(
  $$select art, ziel_id, falsche from fn_lektion_empfehlung('00000000-0000-0000-0000-0000000550a1') order by art, ziel_id$$,
  $$values ('uebung'::text, '00000000-0000-0000-0000-0000000550d1'::uuid, 2), ('video'::text, '00000000-0000-0000-0000-0000000550c1'::uuid, 2)$$,
  'Lektionslayout: L1 bekommt Video und Übung zum Teilschritt der zwei falschen Fragen (ohne Frage ohne Teilschritt)');
select is_empty($$select 1 from fn_lektion_empfehlung('00000000-0000-0000-0000-0000000550a2')$$,
  'Lektionslayout: ohne Durchgang keine Empfehlung');

select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000055002', 'role', 'authenticated')::text, true);
select results_eq(
  $$select art, ziel_id, falsche from fn_lektion_empfehlung('00000000-0000-0000-0000-0000000550a1') order by art, ziel_id$$,
  $$values ('uebung'::text, '00000000-0000-0000-0000-0000000550d2'::uuid, 1), ('video'::text, '00000000-0000-0000-0000-0000000550c2'::uuid, 1)$$,
  'Lektionslayout: L2 bekommt nur Empfehlungen aus dem eigenen Durchgang');

select * from finish();
rollback;
