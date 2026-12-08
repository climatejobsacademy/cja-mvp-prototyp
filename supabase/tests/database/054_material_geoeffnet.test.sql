-- 054_material_geoeffnet.test.sql
-- Lektionslayout (Migration 0085): „geöffnet“ für Materialien und Videos.
-- Geprüft: Merken über die Funktion (einmal je Person und Eintrag), nur
-- eigene Zeilen lesbar, kein direktes Schreiben, nur lesbare Lektionen,
-- Team-Vorschau ohne Speichern, Löschweg mit der Person.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(9);

-- ------------------------------------------------------------
-- Fixtures (als Superuser), Kennungen …054xxx
-- L1, L2 Kohorte K1 (Programm P1), L3 Kohorte K2 (Programm P2), ADM AfCJ admin.
-- Lektion LS (P1) mit Eintrag R1, Lektion LP (P2) mit Eintrag RP.
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000054001', 'mg-l1@example.test'),
  ('00000000-0000-0000-0000-000000054002', 'mg-l2@example.test'),
  ('00000000-0000-0000-0000-000000054003', 'mg-l3@example.test'),
  ('00000000-0000-0000-0000-000000054006', 'mg-adm@example.test');

insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000054011', 'Betrieb A', 'employer', 'aktiv'),
  ('00000000-0000-0000-0000-000000054013', 'AfCJ', 'afcj', 'aktiv');

insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000054001', 'mg-l1@example.test', 'Lernende Eins', 'mg_l1', 'DE'),
  ('00000000-0000-0000-0000-000000054002', 'mg-l2@example.test', 'Lernende Zwei', 'mg_l2', 'DE'),
  ('00000000-0000-0000-0000-000000054003', 'mg-l3@example.test', 'Lernende Drei', 'mg_l3', 'DE'),
  ('00000000-0000-0000-0000-000000054006', 'mg-adm@example.test', 'Admin', 'mg_adm', 'DE');

insert into org_membership (person_id, organisation_id) values
  ('00000000-0000-0000-0000-000000054001', '00000000-0000-0000-0000-000000054011'),
  ('00000000-0000-0000-0000-000000054002', '00000000-0000-0000-0000-000000054011'),
  ('00000000-0000-0000-0000-000000054003', '00000000-0000-0000-0000-000000054011'),
  ('00000000-0000-0000-0000-000000054006', '00000000-0000-0000-0000-000000054013');

insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000054001', '00000000-0000-0000-0000-000000054011', 'learner'),
  ('00000000-0000-0000-0000-000000054002', '00000000-0000-0000-0000-000000054011', 'learner'),
  ('00000000-0000-0000-0000-000000054003', '00000000-0000-0000-0000-000000054011', 'learner'),
  ('00000000-0000-0000-0000-000000054006', '00000000-0000-0000-0000-000000054013', 'afcj_admin');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000054021', 'Programm 1', 'MG-P1', 'published'),
  ('00000000-0000-0000-0000-000000054022', 'Programm 2', 'MG-P2', 'published');

insert into course (id, programme_id, name, typ, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000054031', '00000000-0000-0000-0000-000000054021', 'Kurs 1', 'synchron', 1, 'published'),
  ('00000000-0000-0000-0000-000000054032', '00000000-0000-0000-0000-000000054022', 'Kurs 2', 'synchron', 1, 'published');

insert into lesson (id, course_id, name, content_type, reihenfolge, status) values
  ('00000000-0000-0000-0000-0000000540a1', '00000000-0000-0000-0000-000000054031', 'LS', 'scorm', 1, 'published'),
  ('00000000-0000-0000-0000-0000000540a4', '00000000-0000-0000-0000-000000054032', 'LP', 'scorm', 1, 'published');

insert into lesson_resource (id, lesson_id, reihenfolge, typ, external_url, titel) values
  ('00000000-0000-0000-0000-0000000540b1', '00000000-0000-0000-0000-0000000540a1', 1, 'link', 'https://www.youtube.com/watch?v=abcdefghijk', 'Video 1'),
  ('00000000-0000-0000-0000-0000000540b4', '00000000-0000-0000-0000-0000000540a4', 1, 'link', 'https://www.youtube.com/watch?v=abcdefghijk', 'Video P2');

insert into cohort (id, programme_id, name, start_datum) values
  ('00000000-0000-0000-0000-000000054051', '00000000-0000-0000-0000-000000054021', 'K1', '2027-01-04'),
  ('00000000-0000-0000-0000-000000054052', '00000000-0000-0000-0000-000000054022', 'K2', '2027-01-04');

insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000054061', '00000000-0000-0000-0000-000000054011', '00000000-0000-0000-0000-000000054001', '00000000-0000-0000-0000-000000054051', 'aktiv'),
  ('00000000-0000-0000-0000-000000054062', '00000000-0000-0000-0000-000000054011', '00000000-0000-0000-0000-000000054002', '00000000-0000-0000-0000-000000054051', 'aktiv'),
  ('00000000-0000-0000-0000-000000054063', '00000000-0000-0000-0000-000000054011', '00000000-0000-0000-0000-000000054003', '00000000-0000-0000-0000-000000054052', 'aktiv');

-- ------------------------------------------------------------
-- L1
-- ------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000054001', 'role', 'authenticated')::text, true);

select lives_ok($$select fn_material_geoeffnet('00000000-0000-0000-0000-0000000540b1')$$,
  'Lektionslayout: L1 merkt „geöffnet“ für ein Video der eigenen Lektion');
select lives_ok($$select fn_material_geoeffnet('00000000-0000-0000-0000-0000000540b1')$$,
  'Lektionslayout: erneutes Öffnen ist kein Fehler');
select results_eq($$select count(*)::int from material_geoeffnet$$, $$values (1)$$,
  'Lektionslayout: eine Zeile je Person und Eintrag, eigene Zeile lesbar');
select throws_ok($$select fn_material_geoeffnet('00000000-0000-0000-0000-0000000540b4')$$,
  '42501', null, 'Lektionslayout: Einträge fremder Programme lassen sich nicht merken');
select throws_ok(
  $$insert into material_geoeffnet (organisation_id, learner_id, resource_id)
    values ('00000000-0000-0000-0000-000000054011', '00000000-0000-0000-0000-000000054001', '00000000-0000-0000-0000-0000000540b1')$$,
  '42501', null, 'Lektionslayout: kein direktes Schreiben, nur über die Funktion');

-- ------------------------------------------------------------
-- L2 und Team-Vorschau
-- ------------------------------------------------------------
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000054002', 'role', 'authenticated')::text, true);
select is_empty($$select 1 from material_geoeffnet$$, 'Lektionslayout: L2 sieht nicht, was L1 geöffnet hat');

select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000054006', 'role', 'authenticated')::text, true);
select lives_ok($$select fn_material_geoeffnet('00000000-0000-0000-0000-0000000540b1')$$,
  'Lektionslayout: AfCJ admin kann die Lektion öffnen (Vorschau)');

reset role;
select is_empty($$select 1 from material_geoeffnet where learner_id = '00000000-0000-0000-0000-000000054006'$$,
  'Lektionslayout: ohne Einschreibung wird nichts gespeichert');

-- ------------------------------------------------------------
-- Löschweg
-- ------------------------------------------------------------
delete from person where id = '00000000-0000-0000-0000-000000054001';
select is_empty($$select 1 from material_geoeffnet where learner_id = '00000000-0000-0000-0000-000000054001'$$,
  'Lektionslayout: Löschweg entfernt „geöffnet“ mit der Person');

select * from finish();
rollback;
