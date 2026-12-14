-- 052_pruefung_optionen_bilder.test.sql
-- SR-105 (ergänzt 03.12.2026, Migration 0081): Bilder in den Antwortoptionen.
-- Geprüft: Option mit Text, Bild oder beidem; leerer Text nur mit Bild;
-- Pflicht-Beschreibung, Quelle nur mit Bild (höchstens 300 Zeichen),
-- Listen gleich lang; der Durchgang liefert das Bild je Option; Lernende
-- lesen Optionsbilder nur aktiver Fragen lesbarer Lektionen; Optionsbilder
-- einer beantworteten Frage bleiben fest, Beschreibungen korrigierbar.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(13);

-- ------------------------------------------------------------
-- Fixtures (als Superuser), Kennungen …052xxx
-- L1 Kohorte K1 (Programm P1), L2 Kohorte K2 (Programm P2). P1: LS mit
-- Prüfung PR1: F-1 (Option A nur Bild, B Text und Bild, C nur Text),
-- F-2 ohne Bilder, F-3 inaktiv mit Optionsbild.
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000052001', 'pc-l1@example.test'),
  ('00000000-0000-0000-0000-000000052002', 'pc-l2@example.test');

insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000052011', 'Betrieb A', 'employer', 'aktiv');

insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000052001', 'pc-l1@example.test', 'Lernende Eins', 'pc_l1', 'DE'),
  ('00000000-0000-0000-0000-000000052002', 'pc-l2@example.test', 'Lernende Zwei', 'pc_l2', 'DE');

insert into org_membership (person_id, organisation_id) values
  ('00000000-0000-0000-0000-000000052001', '00000000-0000-0000-0000-000000052011'),
  ('00000000-0000-0000-0000-000000052002', '00000000-0000-0000-0000-000000052011');

insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000052001', '00000000-0000-0000-0000-000000052011', 'learner'),
  ('00000000-0000-0000-0000-000000052002', '00000000-0000-0000-0000-000000052011', 'learner');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000052021', 'Programm 1', 'PC-P1', 'published'),
  ('00000000-0000-0000-0000-000000052022', 'Programm 2', 'PC-P2', 'published');

insert into course (id, programme_id, name, typ, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000052031', '00000000-0000-0000-0000-000000052021', 'Kurs 1', 'synchron', 1, 'published'),
  ('00000000-0000-0000-0000-000000052032', '00000000-0000-0000-0000-000000052022', 'Kurs 2', 'synchron', 1, 'published');

insert into lesson (id, course_id, name, content_type, reihenfolge, status) values
  ('00000000-0000-0000-0000-0000000520a1', '00000000-0000-0000-0000-000000052031', 'LS', 'scorm', 1, 'published'),
  ('00000000-0000-0000-0000-0000000520a3', '00000000-0000-0000-0000-000000052031', 'LX', 'scorm', 2, 'unpublished');

insert into cohort (id, programme_id, name, start_datum) values
  ('00000000-0000-0000-0000-000000052051', '00000000-0000-0000-0000-000000052021', 'K1', '2027-01-04'),
  ('00000000-0000-0000-0000-000000052052', '00000000-0000-0000-0000-000000052022', 'K2', '2027-01-04');

insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000052061', '00000000-0000-0000-0000-000000052011', '00000000-0000-0000-0000-000000052001', '00000000-0000-0000-0000-000000052051', 'aktiv'),
  ('00000000-0000-0000-0000-000000052062', '00000000-0000-0000-0000-000000052011', '00000000-0000-0000-0000-000000052002', '00000000-0000-0000-0000-000000052052', 'aktiv');

insert into pruefung (id, lesson_id, ziehgroesse) values
  ('00000000-0000-0000-0000-0000000520c1', '00000000-0000-0000-0000-0000000520a1', 10),
  ('00000000-0000-0000-0000-0000000520c3', '00000000-0000-0000-0000-0000000520a3', 10);

insert into pruefungsfrage (id, programme_id, kennung, pruefung_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen,
                            optionen_bild, optionen_bild_alt, optionen_bild_quelle, aktiv) values
  ('00000000-0000-0000-0000-0000000520d1', '00000000-0000-0000-0000-000000052021', 'F-1', '00000000-0000-0000-0000-0000000520c1',
   'anwendung', 'Welches Schaltzeichen?', '{"",Text B,Text C}', 1, '{a,b,c}',
   '{zeichen-a.png,zeichen-b.png,NULL}', '{"Schaltzeichen A","Schaltzeichen B",NULL}', '{"Grafik: Team",NULL,NULL}', true),
  ('00000000-0000-0000-0000-0000000520d2', '00000000-0000-0000-0000-000000052021', 'F-2', '00000000-0000-0000-0000-0000000520c1',
   'rechnen', 'Frage 2', '{A,B,C}', 1, '{a,b,c}', null, null, null, true),
  ('00000000-0000-0000-0000-0000000520d3', '00000000-0000-0000-0000-000000052021', 'F-3', '00000000-0000-0000-0000-0000000520c1',
   'anwendung', 'Frage 3', '{A,B,C}', 1, '{a,b,c}', '{alt.png,NULL,NULL}', '{"Alt",NULL,NULL}', '{NULL,NULL,NULL}', false);

insert into storage.objects (bucket_id, name) values
  ('fachsprache-bilder', 'pruefungen/00000000-0000-0000-0000-000000052021/zeichen-a.png'),
  ('fachsprache-bilder', 'pruefungen/00000000-0000-0000-0000-000000052021/zeichen-b.png'),
  ('fachsprache-bilder', 'pruefungen/00000000-0000-0000-0000-000000052021/alt.png');

-- ------------------------------------------------------------
-- Datenregeln (als Superuser)
-- ------------------------------------------------------------
select lives_ok(
  $$insert into pruefungsfrage (programme_id, kennung, pruefung_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen, optionen_bild, optionen_bild_alt, optionen_bild_quelle)
    values ('00000000-0000-0000-0000-000000052021', 'F-8', '00000000-0000-0000-0000-0000000520c1', 'rechnen', 'x', '{"",B,C}', 1, '{a,b,c}', '{a.png,NULL,NULL}', '{"Bild A",NULL,NULL}', '{NULL,NULL,NULL}')$$,
  'SR-105: Option nur mit Bild (ohne Text) ist erlaubt');
select throws_ok(
  $$insert into pruefungsfrage (programme_id, kennung, pruefung_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen, optionen_bild, optionen_bild_alt, optionen_bild_quelle)
    values ('00000000-0000-0000-0000-000000052021', 'F-9', '00000000-0000-0000-0000-0000000520c1', 'rechnen', 'x', '{"",B,C}', 1, '{a,b,c}', null, null, null)$$,
  '23514', null, 'SR-105: leerer Optionstext nur mit Bild');
select throws_ok(
  $$insert into pruefungsfrage (programme_id, kennung, pruefung_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen, optionen_bild, optionen_bild_alt, optionen_bild_quelle)
    values ('00000000-0000-0000-0000-000000052021', 'F-9', '00000000-0000-0000-0000-0000000520c1', 'rechnen', 'x', '{A,B,C}', 1, '{a,b,c}', '{a.png,NULL,NULL}', '{NULL,NULL,NULL}', '{NULL,NULL,NULL}')$$,
  '23514', null, 'SR-105: Optionsbild nur mit Bildbeschreibung');
select throws_ok(
  $$insert into pruefungsfrage (programme_id, kennung, pruefung_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen, optionen_bild, optionen_bild_alt, optionen_bild_quelle)
    values ('00000000-0000-0000-0000-000000052021', 'F-9', '00000000-0000-0000-0000-0000000520c1', 'rechnen', 'x', '{A,B,C}', 1, '{a,b,c}', '{NULL,NULL,NULL}', '{"x",NULL,NULL}', '{NULL,NULL,NULL}')$$,
  '23514', null, 'SR-105: Bildbeschreibung einer Option nur mit Bild');
select throws_ok(
  $$insert into pruefungsfrage (programme_id, kennung, pruefung_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen, optionen_bild, optionen_bild_alt, optionen_bild_quelle)
    values ('00000000-0000-0000-0000-000000052021', 'F-9', '00000000-0000-0000-0000-0000000520c1', 'rechnen', 'x', '{A,B,C}', 1, '{a,b,c}', '{a.png,NULL}', '{"x",NULL}', '{NULL,NULL}')$$,
  '23514', null, 'SR-105: Bildlisten so lang wie die Optionen');
select throws_ok(
  $$insert into pruefungsfrage (programme_id, kennung, pruefung_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen, optionen_bild, optionen_bild_alt, optionen_bild_quelle)
    values ('00000000-0000-0000-0000-000000052021', 'F-9', '00000000-0000-0000-0000-0000000520c1', 'rechnen', 'x', '{A,B,C}', 1, '{a,b,c}', '{../a.png,NULL,NULL}', '{"x",NULL,NULL}', '{NULL,NULL,NULL}')$$,
  '23514', null, 'SR-105: Optionsbild nur als einfacher Dateiname');
select throws_ok(
  $$insert into pruefungsfrage (programme_id, kennung, pruefung_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen, optionen_bild, optionen_bild_alt, optionen_bild_quelle)
    values ('00000000-0000-0000-0000-000000052021', 'F-9', '00000000-0000-0000-0000-0000000520c1', 'rechnen', 'x', '{A,B,C}', 1, '{a,b,c}',
            '{a.png,NULL,NULL}', '{x,NULL,NULL}', array[repeat('q', 301), null, null])$$,
  '23514', null, 'SR-105: Bildquelle einer Option höchstens 300 Zeichen');
delete from pruefungsfrage where kennung = 'F-8';

-- ------------------------------------------------------------
-- Als L1
-- ------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000052001', 'role', 'authenticated')::text, true);

create temp table d1 as select fn_pruefung_starten('00000000-0000-0000-0000-0000000520a1') as id;

select results_eq(
  $$select o->>'text' as text, o->>'bild' as bild, o->>'bild_alt' as bild_alt, o->>'bild_quelle' as bild_quelle
      from fn_pruefung_durchgang_fragen((select id from d1)) f, jsonb_array_elements(f.optionen) o
     where f.fragetext = 'Welches Schaltzeichen?' order by (o->>'nr')::int$$,
  $$values (''::text, 'zeichen-a.png'::text, 'Schaltzeichen A'::text, 'Grafik: Team'::text), ('Text B', 'zeichen-b.png', 'Schaltzeichen B', null),
           ('Text C', null, null, null)$$,
  'SR-105: der Durchgang liefert je Option Text, Bild, Beschreibung und Quelle');
select results_eq(
  $$select storage.filename(name) from storage.objects where bucket_id = 'fachsprache-bilder' and name like 'pruefungen/%' order by name$$,
  $$values ('zeichen-a.png'), ('zeichen-b.png')$$,
  'SR-105: L1 liest Optionsbilder aktiver Fragen lesbarer Lektionen, nicht die inaktiver Fragen');

select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000052002', 'role', 'authenticated')::text, true);
select is_empty(
  $$select 1 from storage.objects where bucket_id = 'fachsprache-bilder' and name like 'pruefungen/%'$$,
  'SR-105: L2 liest keine Optionsbilder eines anderen Programms');

select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000052001', 'role', 'authenticated')::text, true);
select is(
  (fn_pruefung_antworten((select id from d1), '00000000-0000-0000-0000-0000000520d1', 1::smallint) ->> 'richtig')::boolean,
  true, 'SR-105: Option nur mit Bild lässt sich wählen');

-- ------------------------------------------------------------
-- Inhaltssperre (als Superuser)
-- ------------------------------------------------------------
reset role;
select throws_ok(
  $$update pruefungsfrage set optionen_bild = '{zeichen-x.png,zeichen-b.png,NULL}' where id = '00000000-0000-0000-0000-0000000520d1'$$,
  '23514', null, 'SR-105: Optionsbilder einer beantworteten Frage bleiben fest');
select lives_ok(
  $$update pruefungsfrage set optionen_bild_alt = '{"Schaltzeichen Schütz","Schaltzeichen B",NULL}', optionen_bild_quelle = '{NULL,NULL,NULL}'
     where id = '00000000-0000-0000-0000-0000000520d1'$$,
  'SR-105: Beschreibungen und Quellen der Optionsbilder bleiben korrigierbar');

select * from finish();
rollback;
