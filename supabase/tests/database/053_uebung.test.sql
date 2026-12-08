-- 053_uebung.test.sql
-- SR-114, SR-115 (Migrationen 0083, 0084): Interaktive Übungen mit Stationen,
-- SR-100: Versuche je Station speichern, Sicht für Lernende und Trainer:innen.
-- Geprüft: Programm- und Teilschrittbezug, Pflichtfelder je Format, Lernende
-- lesen keine Lösungen, Auswertung in der Datenbank (Auswahl, Stelle im Bild,
-- Reihenfolge), Erklärung auch bei falsch, Lösung erst nach zwei
-- Fehlversuchen, Versuchsnummer und „Lösung vorher gesehen“, Versuche
-- unveränderlich, Inhaltssperre bei Versuchen, Trainer:innen nur eigene
-- Kohorten, Team-Vorschau ohne Speichern, Bilder im Bucket, Löschweg.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(45);

-- ------------------------------------------------------------
-- Fixtures (als Superuser), Kennungen …051xxx
-- L1, L2 Kohorte K1 (Programm P1), L3 Kohorte K2 (Programm P2),
-- L4 ohne Einschreibung, TR Trainer:in mit Termin in K1, TR2 mit Termin in K2,
-- ADM AfCJ admin. Lektionen P1: LS (veröffentlicht), LO (veröffentlicht),
-- LX (unveröffentlicht). P2: LP.
-- Übungen an LS: U1 Beschriften (S1), U2 Fehler im Bild (S2), U3 Reihenfolge (S3).
-- UX an LX (SX), UP an LP (SP).
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000051001', 'ub-l1@example.test'),
  ('00000000-0000-0000-0000-000000051002', 'ub-l2@example.test'),
  ('00000000-0000-0000-0000-000000051003', 'ub-l3@example.test'),
  ('00000000-0000-0000-0000-000000051004', 'ub-l4@example.test'),
  ('00000000-0000-0000-0000-000000051005', 'ub-tr@example.test'),
  ('00000000-0000-0000-0000-000000051006', 'ub-adm@example.test'),
  ('00000000-0000-0000-0000-000000051007', 'ub-tr2@example.test');

insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000051011', 'Betrieb A', 'employer', 'aktiv'),
  ('00000000-0000-0000-0000-000000051013', 'AfCJ', 'afcj', 'aktiv');

insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000051001', 'ub-l1@example.test', 'Lernende Eins', 'ub_l1', 'DE'),
  ('00000000-0000-0000-0000-000000051002', 'ub-l2@example.test', 'Lernende Zwei', 'ub_l2', 'DE'),
  ('00000000-0000-0000-0000-000000051003', 'ub-l3@example.test', 'Lernende Drei', 'ub_l3', 'DE'),
  ('00000000-0000-0000-0000-000000051004', 'ub-l4@example.test', 'Lernende Vier', 'ub_l4', 'DE'),
  ('00000000-0000-0000-0000-000000051005', 'ub-tr@example.test', 'Trainerin', 'ub_tr', 'DE'),
  ('00000000-0000-0000-0000-000000051006', 'ub-adm@example.test', 'Admin', 'ub_adm', 'DE'),
  ('00000000-0000-0000-0000-000000051007', 'ub-tr2@example.test', 'Trainerin Zwei', 'ub_tr2', 'DE');

insert into org_membership (person_id, organisation_id) values
  ('00000000-0000-0000-0000-000000051001', '00000000-0000-0000-0000-000000051011'),
  ('00000000-0000-0000-0000-000000051002', '00000000-0000-0000-0000-000000051011'),
  ('00000000-0000-0000-0000-000000051003', '00000000-0000-0000-0000-000000051011'),
  ('00000000-0000-0000-0000-000000051004', '00000000-0000-0000-0000-000000051011'),
  ('00000000-0000-0000-0000-000000051005', '00000000-0000-0000-0000-000000051011'),
  ('00000000-0000-0000-0000-000000051006', '00000000-0000-0000-0000-000000051013'),
  ('00000000-0000-0000-0000-000000051007', '00000000-0000-0000-0000-000000051011');

insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000051001', '00000000-0000-0000-0000-000000051011', 'learner'),
  ('00000000-0000-0000-0000-000000051002', '00000000-0000-0000-0000-000000051011', 'learner'),
  ('00000000-0000-0000-0000-000000051003', '00000000-0000-0000-0000-000000051011', 'learner'),
  ('00000000-0000-0000-0000-000000051004', '00000000-0000-0000-0000-000000051011', 'learner'),
  ('00000000-0000-0000-0000-000000051005', '00000000-0000-0000-0000-000000051011', 'trainer'),
  ('00000000-0000-0000-0000-000000051006', '00000000-0000-0000-0000-000000051013', 'afcj_admin'),
  ('00000000-0000-0000-0000-000000051007', '00000000-0000-0000-0000-000000051011', 'trainer');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000051021', 'Programm 1', 'UB-P1', 'published'),
  ('00000000-0000-0000-0000-000000051022', 'Programm 2', 'UB-P2', 'published');

insert into course (id, programme_id, name, typ, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000051031', '00000000-0000-0000-0000-000000051021', 'Kurs 1', 'synchron', 1, 'published'),
  ('00000000-0000-0000-0000-000000051032', '00000000-0000-0000-0000-000000051022', 'Kurs 2', 'synchron', 1, 'published');

insert into lesson (id, course_id, name, content_type, reihenfolge, status) values
  ('00000000-0000-0000-0000-0000000510a1', '00000000-0000-0000-0000-000000051031', 'LS', 'scorm', 1, 'published'),
  ('00000000-0000-0000-0000-0000000510a2', '00000000-0000-0000-0000-000000051031', 'LO', 'scorm', 2, 'published'),
  ('00000000-0000-0000-0000-0000000510a3', '00000000-0000-0000-0000-000000051031', 'LX', 'scorm', 3, 'unpublished'),
  ('00000000-0000-0000-0000-0000000510a4', '00000000-0000-0000-0000-000000051032', 'LP', 'scorm', 1, 'published');

insert into cohort (id, programme_id, name, start_datum) values
  ('00000000-0000-0000-0000-000000051051', '00000000-0000-0000-0000-000000051021', 'K1', '2027-01-04'),
  ('00000000-0000-0000-0000-000000051052', '00000000-0000-0000-0000-000000051022', 'K2', '2027-01-04');

insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000051061', '00000000-0000-0000-0000-000000051011', '00000000-0000-0000-0000-000000051001', '00000000-0000-0000-0000-000000051051', 'aktiv'),
  ('00000000-0000-0000-0000-000000051062', '00000000-0000-0000-0000-000000051011', '00000000-0000-0000-0000-000000051002', '00000000-0000-0000-0000-000000051051', 'aktiv'),
  ('00000000-0000-0000-0000-000000051063', '00000000-0000-0000-0000-000000051011', '00000000-0000-0000-0000-000000051003', '00000000-0000-0000-0000-000000051052', 'aktiv');

insert into live_session (id, course_id, datum, start, ende, trainer_id) values
  ('00000000-0000-0000-0000-000000051071', '00000000-0000-0000-0000-000000051031', '2027-01-04', '09:00', '12:00', '00000000-0000-0000-0000-000000051005'),
  ('00000000-0000-0000-0000-000000051072', '00000000-0000-0000-0000-000000051032', '2027-01-04', '09:00', '12:00', '00000000-0000-0000-0000-000000051007');
insert into schedule_entry (organisation_id, datum, art, reihenfolge, cohort_id, enrolment_id, live_session_id, field_job_id) values
  ('00000000-0000-0000-0000-000000051011', '2027-01-04', 'live', 1, '00000000-0000-0000-0000-000000051051', null, '00000000-0000-0000-0000-000000051071', null),
  ('00000000-0000-0000-0000-000000051011', '2027-01-04', 'live', 1, '00000000-0000-0000-0000-000000051052', null, '00000000-0000-0000-0000-000000051072', null);

insert into modul (id, programme_id, ueberzeile, name, reihenfolge, status) values
  ('00000000-0000-0000-0000-0000000510e1', '00000000-0000-0000-0000-000000051021', 'Modul I', 'Modul P1', 1, 'published'),
  ('00000000-0000-0000-0000-0000000510e2', '00000000-0000-0000-0000-000000051022', 'Modul I', 'Modul P2', 1, 'published');
insert into competency (id, name, kompetenzbereich) values
  ('00000000-0000-0000-0000-0000000510f1', 'Kompetenz P1', 'Bereich'),
  ('00000000-0000-0000-0000-0000000510f2', 'Kompetenz P2', 'Bereich');
insert into modul_competency (modul_id, competency_id, kuerzel, reihenfolge) values
  ('00000000-0000-0000-0000-0000000510e1', '00000000-0000-0000-0000-0000000510f1', 'K01', 1),
  ('00000000-0000-0000-0000-0000000510e2', '00000000-0000-0000-0000-0000000510f2', 'K01', 1);
insert into competency_step (id, name, typ, kennung) values
  ('00000000-0000-0000-0000-0000000510b1', 'Bauteile benennen', 'theoretisch', 'UB1-K01-T01'),
  ('00000000-0000-0000-0000-0000000510b2', 'Praktisch verdrahten', 'praktisch', 'UB1-K01-T02'),
  ('00000000-0000-0000-0000-0000000510b4', 'Teilschritt P2', 'theoretisch', 'UB2-K01-T01');
insert into competency_competency_step (competency_id, competency_step_id, reihenfolge) values
  ('00000000-0000-0000-0000-0000000510f1', '00000000-0000-0000-0000-0000000510b1', 1),
  ('00000000-0000-0000-0000-0000000510f1', '00000000-0000-0000-0000-0000000510b2', 2),
  ('00000000-0000-0000-0000-0000000510f2', '00000000-0000-0000-0000-0000000510b4', 1);

insert into uebung (id, programme_id, kennung, lesson_id, position, format, titel, bild, bild_alt, optionen) values
  ('00000000-0000-0000-0000-0000000510c1', '00000000-0000-0000-0000-000000051021', 'U-1', '00000000-0000-0000-0000-0000000510a1', 1,
   'beschriften', 'Schütz beschriften', 'plan.png', 'Schütz', '[{"wert":"A1"},{"wert":"A2"},{"wert":"13","bild":"symbol.png"}]'),
  ('00000000-0000-0000-0000-0000000510c4', '00000000-0000-0000-0000-000000051021', 'U-3', '00000000-0000-0000-0000-0000000510a1', 3,
   'reihenfolge', 'Selbsthaltung', null, null, null),
  ('00000000-0000-0000-0000-0000000510c5', '00000000-0000-0000-0000-000000051021', 'U-X', '00000000-0000-0000-0000-0000000510a3', 1,
   'reihenfolge', 'Entwurf', null, null, null),
  ('00000000-0000-0000-0000-0000000510c6', '00000000-0000-0000-0000-000000051022', 'U-1', '00000000-0000-0000-0000-0000000510a4', 1,
   'reihenfolge', 'Programm 2', null, null, null);
insert into uebung (id, programme_id, kennung, lesson_id, position, format, titel, bild, bild_alt) values
  ('00000000-0000-0000-0000-0000000510c2', '00000000-0000-0000-0000-000000051021', 'U-2', '00000000-0000-0000-0000-0000000510a1', 2,
   'fehler', 'Fehler finden', 'fehler.png', 'Schaltplan mit Fehler');

insert into uebung_station (id, programme_id, kennung, uebung_id, teilschritt_id, position, aufgabe, loesung, erklaerung) values
  ('00000000-0000-0000-0000-0000000510d1', '00000000-0000-0000-0000-000000051021', 'S-1', '00000000-0000-0000-0000-0000000510c1',
   '00000000-0000-0000-0000-0000000510b1', 1, '{"x":10,"y":20}', '{"wert":"A1"}', 'A1 ist der Spulenanschluss.'),
  ('00000000-0000-0000-0000-0000000510d2', '00000000-0000-0000-0000-000000051021', 'S-2', '00000000-0000-0000-0000-0000000510c2',
   '00000000-0000-0000-0000-0000000510b1', 1, '{"text":"Finde den falschen Kontakt."}', '{"x":50,"y":50,"r":10}', null),
  ('00000000-0000-0000-0000-0000000510d3', '00000000-0000-0000-0000-000000051021', 'S-3', '00000000-0000-0000-0000-0000000510c4',
   '00000000-0000-0000-0000-0000000510b1', 1, '{"schritte":["b","a"]}', '{"reihenfolge":["a","b"]}', 'Erst a, dann b.'),
  ('00000000-0000-0000-0000-0000000510d5', '00000000-0000-0000-0000-000000051021', 'S-X', '00000000-0000-0000-0000-0000000510c5',
   '00000000-0000-0000-0000-0000000510b1', 1, '{"schritte":["b","a"]}', '{"reihenfolge":["a","b"]}', 'Erst a.'),
  ('00000000-0000-0000-0000-0000000510d6', '00000000-0000-0000-0000-000000051022', 'S-1', '00000000-0000-0000-0000-0000000510c6',
   '00000000-0000-0000-0000-0000000510b4', 1, '{"schritte":["b","a"]}', '{"reihenfolge":["a","b"]}', 'Erst a.');

insert into storage.objects (bucket_id, name) values
  ('uebung-bilder', '00000000-0000-0000-0000-0000000510a1/plan.png'),
  ('uebung-bilder', '00000000-0000-0000-0000-0000000510a1/symbol.png'),
  ('uebung-bilder', '00000000-0000-0000-0000-0000000510a1/verwaist.png'),
  ('uebung-bilder', '00000000-0000-0000-0000-0000000510a3/plan.png');

-- ------------------------------------------------------------
-- Schema: Programm, Lektion, Pflichtfelder je Format
-- ------------------------------------------------------------
select throws_ok(
  $$insert into uebung (programme_id, kennung, lesson_id, position, format, titel)
    values ('00000000-0000-0000-0000-000000051022', 'U-F', '00000000-0000-0000-0000-0000000510a1', 9, 'reihenfolge', 'Falsch')$$,
  '23514', null, 'SR-114: Übung gehört zum Programm ihrer Lektion');
select throws_ok(
  $$insert into uebung_station (programme_id, kennung, uebung_id, teilschritt_id, position, aufgabe, loesung, erklaerung)
    values ('00000000-0000-0000-0000-000000051021', 'S-F', '00000000-0000-0000-0000-0000000510c4',
            '00000000-0000-0000-0000-0000000510b2', 2, '{}', '{}', 'E')$$,
  '23514', null, 'SR-115: Teilschritt einer Station ist theoretisch');
select throws_ok(
  $$insert into uebung (programme_id, kennung, lesson_id, position, format, titel, optionen)
    values ('00000000-0000-0000-0000-000000051021', 'U-F', '00000000-0000-0000-0000-0000000510a1', 9, 'beschriften', 'Ohne Bild',
            '[{"wert":"a"},{"wert":"b"}]')$$,
  '23514', null, 'SR-115: Beschriften braucht ein Bild');
select throws_ok(
  $$insert into uebung (programme_id, kennung, lesson_id, position, format, titel, optionen)
    values ('00000000-0000-0000-0000-000000051021', 'U-F', '00000000-0000-0000-0000-0000000510a1', 9, 'lueckentext', 'Ohne Text',
            '[{"wert":"a"},{"wert":"b"}]')$$,
  '23514', null, 'SR-115: Lückentext braucht einen Text');

-- ------------------------------------------------------------
-- Lesen und Üben als L1
-- ------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000051001', 'role', 'authenticated')::text, true);

select is_empty($$select 1 from uebung_station$$, 'SR-115: Lernende lesen Stationen (mit Lösung) nicht direkt');
select results_eq(
  $$select id from uebung order by position$$,
  $$values ('00000000-0000-0000-0000-0000000510c1'::uuid), ('00000000-0000-0000-0000-0000000510c2'::uuid), ('00000000-0000-0000-0000-0000000510c4'::uuid)$$,
  'SR-114: L1 sieht nur Übungen lesbarer Lektionen des eigenen Programms, in Abschnittsreihenfolge');
select is(jsonb_array_length(fn_uebungen_lektion('00000000-0000-0000-0000-0000000510a1')), 3,
  'SR-114: fn_uebungen_lektion liefert alle Übungen der Lektion');
select ok(fn_uebungen_lektion('00000000-0000-0000-0000-0000000510a1')::text not like '%"loesung":%',
  'SR-115: fn_uebungen_lektion enthält keine Lösung');
select is(fn_uebungen_lektion('00000000-0000-0000-0000-0000000510a3'), '[]'::jsonb,
  'SR-114: unveröffentlichte Lektion liefert keine Übungen');
select is(fn_uebungen_lektion('00000000-0000-0000-0000-0000000510a4'), '[]'::jsonb,
  'SR-114: Lektion eines anderen Programms liefert keine Übungen');
select throws_ok(
  $$select fn_uebung_antworten('00000000-0000-0000-0000-0000000510d5', '{"reihenfolge":["a","b"]}')$$,
  'P0002', null, 'SR-115: Station einer unveröffentlichten Lektion ist nicht beantwortbar');
select throws_ok(
  $$select fn_uebung_antworten('00000000-0000-0000-0000-0000000510d6', '{"reihenfolge":["a","b"]}')$$,
  'P0002', null, 'SR-115: Station eines anderen Programms ist nicht beantwortbar');

select is(fn_uebung_antworten('00000000-0000-0000-0000-0000000510d1', '{"wert":"A2"}') -> 'richtig', 'false'::jsonb,
  'SR-115: falsche Auswahl ist falsch');
select is(
  (select antwort from uebung_versuch where station_id = '00000000-0000-0000-0000-0000000510d1' and nummer = 1),
  '{"wert":"A2"}'::jsonb, 'SR-100: Versuch speichert die gewählte Antwort');
select is(fn_uebung_antworten('00000000-0000-0000-0000-0000000510d1', '{"wert":"A1"}'),
  '{"richtig":true,"erklaerung":"A1 ist der Spulenanschluss.","versuch":2,"gespeichert":true}'::jsonb,
  'SR-115: richtige Auswahl ist richtig, mit Erklärung und Versuchsnummer 2');
select is(fn_uebung_antworten('00000000-0000-0000-0000-0000000510d2', '{"x":55,"y":52}') -> 'richtig', 'true'::jsonb,
  'SR-115: Stelle innerhalb des Radius ist richtig');
select is(fn_uebung_antworten('00000000-0000-0000-0000-0000000510d2', '{"x":80,"y":80}') - 'versuch',
  '{"richtig":false,"erklaerung":null,"gespeichert":true}'::jsonb,
  'SR-115: Stelle außerhalb des Radius ist falsch; ohne importierte Erklärung kommt null (App zeigt Standardtext)');
select throws_ok(
  $$select fn_uebung_antworten('00000000-0000-0000-0000-0000000510d2', '{"x":120,"y":0}')$$,
  '22023', null, 'SR-115: Stelle außerhalb des Bildes ist ungültig');
select is(fn_uebung_antworten('00000000-0000-0000-0000-0000000510d3', '{"reihenfolge":["a","b"]}') -> 'richtig', 'true'::jsonb,
  'SR-115: richtige Reihenfolge ist richtig');
select throws_ok(
  $$select fn_uebung_antworten('00000000-0000-0000-0000-0000000510d1', '{}')$$,
  '22023', null, 'SR-115: Antwort ohne Auswahl ist ungültig');

select throws_ok(
  $$select fn_uebung_loesung_zeigen('00000000-0000-0000-0000-0000000510d1')$$,
  'P0001', null, 'SR-115: Lösung erst nach zwei Fehlversuchen');
select is(fn_uebung_antworten('00000000-0000-0000-0000-0000000510d1', '{"wert":"A2"}') -> 'erklaerung',
  '"A1 ist der Spulenanschluss."'::jsonb, 'SR-115: auch falsche Antwort bringt die Erklärung');
select is(fn_uebung_loesung_zeigen('00000000-0000-0000-0000-0000000510d1') -> 'loesung', '{"wert":"A1"}'::jsonb,
  'SR-115: Lösung zeigen liefert die Lösung');
select is(fn_uebung_antworten('00000000-0000-0000-0000-0000000510d1', '{"wert":"A1"}') -> 'versuch', '4'::jsonb,
  'SR-115: nächster Versuch hat Nummer 4');
select results_eq(
  $$select nummer, loesung_vorher_gesehen from uebung_versuch
    where station_id = '00000000-0000-0000-0000-0000000510d1' order by nummer$$,
  $$values (1, false), (2, false), (3, false), (4, true)$$,
  'SR-115: nur Versuche nach dem Anzeigen der Lösung tragen loesung_vorher_gesehen');
select is((select count(*)::int from uebung_versuch), 7, 'SR-100: L1 sieht ihre sieben Versuche');
select is((select count(*)::int from uebung_versuch where teilschritt_id = '00000000-0000-0000-0000-0000000510b1'), 7,
  'SR-115: jeder Versuch speichert den Teilschritt der Station');
select is(
  jsonb_path_query_first(fn_uebungen_lektion('00000000-0000-0000-0000-0000000510a1'), '$[0].stationen[0]'),
  '{"id":"00000000-0000-0000-0000-0000000510d1","kennung":"S-1","position":1,"aufgabe":{"x":10,"y":20},"versuche":4,"fehlversuche":2,"zuletzt_richtig":true,"loesung_gesehen":true,"letzte_richtige_antwort":{"wert":"A1"}}'::jsonb,
  'SR-115: Stand je Station (Versuche, zuletzt richtig, Lösung gesehen)');
select is(
  jsonb_path_query_first(fn_uebungen_lektion('00000000-0000-0000-0000-0000000510a1'), '$[1].stationen[0].letzte_richtige_antwort'),
  'null'::jsonb,
  'SR-115 (0084): letzte Antwort falsch -> keine Antwort im Stand');
select throws_ok(
  $$insert into uebung_versuch (organisation_id, learner_id, station_id, teilschritt_id, nummer, antwort, richtig, loesung_vorher_gesehen)
    values ('00000000-0000-0000-0000-000000051011', '00000000-0000-0000-0000-000000051001',
            '00000000-0000-0000-0000-0000000510d2', '00000000-0000-0000-0000-0000000510b1', 9, '{"x":50,"y":50}', true, false)$$,
  '42501', null, 'SR-100: Lernende schreiben Versuche nur über die Funktion');
select results_eq(
  $$select name from storage.objects where bucket_id = 'uebung-bilder' order by name$$,
  $$values ('00000000-0000-0000-0000-0000000510a1/plan.png'::text), ('00000000-0000-0000-0000-0000000510a1/symbol.png'::text)$$,
  'SR-114: Bilder nur, wenn eine aktive Übung einer lesbaren Lektion sie nutzt (auch als Auswahl-Bild)');

-- ------------------------------------------------------------
-- Andere Lernende, Trainer:innen, Team-Vorschau
-- ------------------------------------------------------------
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000051002', 'role', 'authenticated')::text, true);
select is_empty($$select 1 from uebung_versuch union all select 1 from uebung_loesung_gezeigt$$,
  'SR-100: Lernende derselben Kohorte sehen fremde Versuche nicht');
select is(
  jsonb_path_query_first(fn_uebungen_lektion('00000000-0000-0000-0000-0000000510a1'), '$[0].stationen[0].letzte_richtige_antwort'),
  'null'::jsonb,
  'SR-100 (0084): fremde richtige Antworten erscheinen nicht im eigenen Stand');
select is(
  jsonb_path_query_first(fn_uebungen_lektion('00000000-0000-0000-0000-0000000510a1'), '$[0].stationen[0].versuche'),
  '0'::jsonb,
  'SR-100: eigener Stand zählt nur eigene Versuche');

select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000051004', 'role', 'authenticated')::text, true);
select is(fn_uebungen_lektion('00000000-0000-0000-0000-0000000510a1'), '[]'::jsonb,
  'SR-114: ohne Einschreibung keine Übungen');

select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000051005', 'role', 'authenticated')::text, true);
select is((select count(*)::int from uebung_versuch where learner_id = '00000000-0000-0000-0000-000000051001'), 7,
  'SR-100: Trainer:in mit Termin in der Kohorte sieht die Versuche');
select is((select count(*)::int from uebung_loesung_gezeigt where learner_id = '00000000-0000-0000-0000-000000051001'), 1,
  'SR-100: Trainer:in sieht, dass die Lösung angezeigt wurde');

select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000051007', 'role', 'authenticated')::text, true);
select is_empty($$select 1 from uebung_versuch$$, 'SR-100: Trainer:in einer anderen Kohorte sieht keine Versuche');

select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000051006', 'role', 'authenticated')::text, true);
select is(fn_uebung_antworten('00000000-0000-0000-0000-0000000510d1', '{"wert":"A1"}') -> 'gespeichert', 'false'::jsonb,
  'SR-115: Team-Vorschau wertet aus, speichert aber nichts');
select is(jsonb_array_length(fn_uebungen_lektion('00000000-0000-0000-0000-0000000510a3')), 1,
  'SR-114: AfCJ admin sieht Übungen auch in unveröffentlichten Lektionen');

-- ------------------------------------------------------------
-- Unveränderlich, Inhaltssperre, Löschweg (als Superuser)
-- ------------------------------------------------------------
reset role;

select throws_ok(
  $$update uebung_versuch set richtig = true where station_id = '00000000-0000-0000-0000-0000000510d1'$$,
  '42501', null, 'SR-100: Versuche sind unveränderlich, auch für Superuser');
select throws_ok(
  $$update uebung_station set loesung = '{"wert":"A2"}' where id = '00000000-0000-0000-0000-0000000510d1'$$,
  '23514', null, 'SR-115: Lösung einer Station mit Versuchen bleibt fest');
select lives_ok(
  $$update uebung_station set erklaerung = 'A1 und A2 sind die Spule.' where id = '00000000-0000-0000-0000-0000000510d1'$$,
  'SR-115: Erklärung bleibt korrigierbar');
select lives_ok(
  $$update uebung_station set aufgabe = '{"schritte":["a","b"]}' where id = '00000000-0000-0000-0000-0000000510d5'$$,
  'SR-115: Stationen ohne Versuche bleiben änderbar');

delete from person where id = '00000000-0000-0000-0000-000000051001';
select is_empty(
  $$select 1 from uebung_versuch where learner_id = '00000000-0000-0000-0000-000000051001'
    union all select 1 from uebung_loesung_gezeigt where learner_id = '00000000-0000-0000-0000-000000051001'$$,
  'SR-100: Löschweg entfernt Versuche und angezeigte Lösungen mit der Person');

select * from finish();
rollback;
