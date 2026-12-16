-- 051_pruefung_optionen_bild.test.sql
-- SR-105 (ergänzt 03.12.2026, Migration 0080): Prüfungsfragen mit 3 bis 5
-- Optionen und optional einem Bild zur Frage. Geprüft: Grenzen der Optionen,
-- Bildregeln (Dateiname, Pflicht-Beschreibung, Quelle nur mit Bild),
-- Bild kommt über fn_pruefung_durchgang_fragen, Lesen der Bilddateien nur
-- für Fragen lesbarer Lektionen (nicht unveröffentlicht, nicht inaktiv,
-- nicht anderes Programm, keine verwaisten Dateien), Bild einer beantworteten
-- Frage fest, Beschreibung und Quelle korrigierbar.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(17);

-- ------------------------------------------------------------
-- Fixtures (als Superuser), Kennungen …051xxx
-- L1 Kohorte K1 (Programm P1), L2 Kohorte K2 (Programm P2).
-- P1: LS (Selbstlern, Prüfung PR1: F-1 mit Bild, F-2 mit 5 Optionen,
-- F-3 inaktiv mit Bild), LX (unveröffentlicht, Prüfung PRX: F-4 mit Bild).
-- Richtige Option immer 1.
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000051001', 'pb-l1@example.test'),
  ('00000000-0000-0000-0000-000000051002', 'pb-l2@example.test');

insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000051011', 'Betrieb A', 'employer', 'aktiv');

insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000051001', 'pb-l1@example.test', 'Lernende Eins', 'pb_l1', 'DE'),
  ('00000000-0000-0000-0000-000000051002', 'pb-l2@example.test', 'Lernende Zwei', 'pb_l2', 'DE');

insert into org_membership (person_id, organisation_id) values
  ('00000000-0000-0000-0000-000000051001', '00000000-0000-0000-0000-000000051011'),
  ('00000000-0000-0000-0000-000000051002', '00000000-0000-0000-0000-000000051011');

insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000051001', '00000000-0000-0000-0000-000000051011', 'learner'),
  ('00000000-0000-0000-0000-000000051002', '00000000-0000-0000-0000-000000051011', 'learner');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000051021', 'Programm 1', 'PB-P1', 'published'),
  ('00000000-0000-0000-0000-000000051022', 'Programm 2', 'PB-P2', 'published');

insert into course (id, programme_id, name, typ, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000051031', '00000000-0000-0000-0000-000000051021', 'Kurs 1', 'synchron', 1, 'published'),
  ('00000000-0000-0000-0000-000000051032', '00000000-0000-0000-0000-000000051022', 'Kurs 2', 'synchron', 1, 'published');

insert into lesson (id, course_id, name, content_type, reihenfolge, status) values
  ('00000000-0000-0000-0000-0000000510a1', '00000000-0000-0000-0000-000000051031', 'LS', 'scorm', 1, 'published'),
  ('00000000-0000-0000-0000-0000000510a3', '00000000-0000-0000-0000-000000051031', 'LX', 'scorm', 2, 'unpublished');

insert into cohort (id, programme_id, name, start_datum) values
  ('00000000-0000-0000-0000-000000051051', '00000000-0000-0000-0000-000000051021', 'K1', '2027-01-04'),
  ('00000000-0000-0000-0000-000000051052', '00000000-0000-0000-0000-000000051022', 'K2', '2027-01-04');

insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000051061', '00000000-0000-0000-0000-000000051011', '00000000-0000-0000-0000-000000051001', '00000000-0000-0000-0000-000000051051', 'aktiv'),
  ('00000000-0000-0000-0000-000000051062', '00000000-0000-0000-0000-000000051011', '00000000-0000-0000-0000-000000051002', '00000000-0000-0000-0000-000000051052', 'aktiv');

insert into pruefung (id, lesson_id, ziehgroesse) values
  ('00000000-0000-0000-0000-0000000510c1', '00000000-0000-0000-0000-0000000510a1', 10),
  ('00000000-0000-0000-0000-0000000510c3', '00000000-0000-0000-0000-0000000510a3', 10);

insert into pruefungsfrage (id, programme_id, kennung, pruefung_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen, bild, bild_alt, bild_quelle, aktiv) values
  ('00000000-0000-0000-0000-0000000510d1', '00000000-0000-0000-0000-000000051021', 'F-1', '00000000-0000-0000-0000-0000000510c1',
   'anwendung', 'Frage 1', '{A,B,C}', 1, '{a,b,c}', 'schaltung.png', 'Ein Schaltplan', 'Grafik: Team', true),
  ('00000000-0000-0000-0000-0000000510d2', '00000000-0000-0000-0000-000000051021', 'F-2', '00000000-0000-0000-0000-0000000510c1',
   'rechnen', 'Frage 2', '{A,B,C,D,E}', 1, '{a,b,c,d,e}', null, null, null, true),
  ('00000000-0000-0000-0000-0000000510d3', '00000000-0000-0000-0000-000000051021', 'F-3', '00000000-0000-0000-0000-0000000510c1',
   'anwendung', 'Frage 3', '{A,B,C}', 1, '{a,b,c}', 'alt.png', 'Altes Bild', null, false),
  ('00000000-0000-0000-0000-0000000510d4', '00000000-0000-0000-0000-000000051021', 'F-4', '00000000-0000-0000-0000-0000000510c3',
   'anwendung', 'Frage 4', '{A,B,C}', 1, '{a,b,c}', 'entwurf.png', 'Entwurf', null, true);

insert into storage.objects (bucket_id, name) values
  ('fachsprache-bilder', 'pruefungen/00000000-0000-0000-0000-000000051021/schaltung.png'),
  ('fachsprache-bilder', 'pruefungen/00000000-0000-0000-0000-000000051021/alt.png'),
  ('fachsprache-bilder', 'pruefungen/00000000-0000-0000-0000-000000051021/entwurf.png'),
  ('fachsprache-bilder', 'pruefungen/00000000-0000-0000-0000-000000051021/verwaist.png'),
  ('fachsprache-bilder', 'pruefungen/00000000-0000-0000-0000-000000051022/schaltung.png');

-- ------------------------------------------------------------
-- Datenregeln (als Superuser)
-- ------------------------------------------------------------
select is((select array_length(optionen, 1) from pruefungsfrage where kennung = 'F-2' and programme_id = '00000000-0000-0000-0000-000000051021'), 5,
  'SR-105: fünf Optionen sind erlaubt');
select throws_ok(
  $$insert into pruefungsfrage (programme_id, kennung, pruefung_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen)
    values ('00000000-0000-0000-0000-000000051021', 'F-9', '00000000-0000-0000-0000-0000000510c1', 'rechnen', 'x', '{A,B,C,D,E,F}', 1, '{a,b,c,d,e,f}')$$,
  '23514', null, 'SR-105: mehr als fünf Optionen sind nicht erlaubt');
select throws_ok(
  $$insert into pruefungsfrage (programme_id, kennung, pruefung_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen, bild)
    values ('00000000-0000-0000-0000-000000051021', 'F-9', '00000000-0000-0000-0000-0000000510c1', 'rechnen', 'x', '{A,B,C}', 1, '{a,b,c}', 'a.png')$$,
  '23514', null, 'SR-105: Bild nur mit Bildbeschreibung');
select throws_ok(
  $$insert into pruefungsfrage (programme_id, kennung, pruefung_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen, bild_alt)
    values ('00000000-0000-0000-0000-000000051021', 'F-9', '00000000-0000-0000-0000-0000000510c1', 'rechnen', 'x', '{A,B,C}', 1, '{a,b,c}', 'x')$$,
  '23514', null, 'SR-105: Bildbeschreibung nur mit Bild');
select throws_ok(
  $$insert into pruefungsfrage (programme_id, kennung, pruefung_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen, bild_quelle)
    values ('00000000-0000-0000-0000-000000051021', 'F-9', '00000000-0000-0000-0000-0000000510c1', 'rechnen', 'x', '{A,B,C}', 1, '{a,b,c}', 'Foto: X')$$,
  '23514', null, 'SR-105: Bildquelle nur mit Bild');
select throws_ok(
  $$insert into pruefungsfrage (programme_id, kennung, pruefung_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen, bild, bild_alt)
    values ('00000000-0000-0000-0000-000000051021', 'F-9', '00000000-0000-0000-0000-0000000510c1', 'rechnen', 'x', '{A,B,C}', 1, '{a,b,c}', '../a.png', 'x')$$,
  '23514', null, 'SR-105: Bild nur als einfacher Dateiname (PNG, JPG, WebP)');
select throws_ok(
  $$insert into pruefungsfrage (programme_id, kennung, pruefung_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen, bild, bild_alt, bild_quelle)
    values ('00000000-0000-0000-0000-000000051021', 'F-9', '00000000-0000-0000-0000-0000000510c1', 'rechnen', 'x', '{A,B,C}', 1, '{a,b,c}', 'a.png', 'x', repeat('q', 301))$$,
  '23514', null, 'SR-105: Bildquelle höchstens 300 Zeichen');

-- ------------------------------------------------------------
-- Als L1: Durchgang mit Bild, Bilddateien lesen
-- ------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000051001', 'role', 'authenticated')::text, true);

create temp table d1 as select fn_pruefung_starten('00000000-0000-0000-0000-0000000510a1') as id;

select results_eq(
  $$select bild, bild_alt, bild_quelle, jsonb_array_length(optionen) from fn_pruefung_durchgang_fragen((select id from d1)) order by fragetext$$,
  $$values ('schaltung.png'::text, 'Ein Schaltplan'::text, 'Grafik: Team'::text, 3), (null, null, null, 5)$$,
  'SR-105: der Durchgang liefert Bild, Beschreibung und Quelle zur Frage und alle fünf Optionen');
select results_eq(
  $$select storage.filename(name) from storage.objects where bucket_id = 'fachsprache-bilder' and name like 'pruefungen/%' order by name$$,
  $$values ('schaltung.png')$$,
  'SR-105: L1 liest nur Bilder aktiver Fragen lesbarer Lektionen des eigenen Programms');
select ok(privat.fn_kann_pruefungsbild_lesen('00000000-0000-0000-0000-000000051021', 'schaltung.png'),
  'SR-105: Bild einer Frage der lesbaren Lektion ist lesbar');
select ok(not privat.fn_kann_pruefungsbild_lesen('00000000-0000-0000-0000-000000051021', 'entwurf.png'),
  'SR-105: Bild einer Frage aus unveröffentlichter Lektion ist nicht lesbar');
select ok(not privat.fn_kann_pruefungsbild_lesen('00000000-0000-0000-0000-000000051021', 'alt.png'),
  'SR-105: Bild einer inaktiven Frage ist nicht lesbar');

select is(
  (fn_pruefung_antworten((select id from d1), '00000000-0000-0000-0000-0000000510d1', 1::smallint) ->> 'richtig')::boolean,
  true, 'SR-105: Frage mit Bild lässt sich beantworten');

-- ------------------------------------------------------------
-- Als L2 (anderes Programm)
-- ------------------------------------------------------------
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000051002', 'role', 'authenticated')::text, true);
select is_empty(
  $$select 1 from storage.objects where bucket_id = 'fachsprache-bilder' and name like 'pruefungen/%'$$,
  'SR-105: L2 liest keine Prüfungsbilder eines anderen Programms (auch nicht bei gleichem Dateinamen)');

-- ------------------------------------------------------------
-- Inhaltssperre (als Superuser)
-- ------------------------------------------------------------
reset role;
select throws_ok(
  $$update pruefungsfrage set bild = 'neu.png' where id = '00000000-0000-0000-0000-0000000510d1'$$,
  '23514', null, 'SR-105: Bild einer beantworteten Frage bleibt fest');
select lives_ok(
  $$update pruefungsfrage set bild_alt = 'Ein korrigierter Schaltplan', bild_quelle = null where id = '00000000-0000-0000-0000-0000000510d1'$$,
  'SR-105: Bildbeschreibung und Bildquelle bleiben korrigierbar');
select lives_ok(
  $$update pruefungsfrage set bild = 'neu.png', bild_alt = 'Neu' where id = '00000000-0000-0000-0000-0000000510d2'$$,
  'SR-105: unbeantwortete Frage bekommt ein Bild');

select * from finish();
rollback;
