-- 061_trainer_unterlagen.test.sql
-- Trainer:innen laden Unterlagen zu Live-Terminen ihrer Kohorten hoch
-- (SR-81, ergänzt 16.12.2026). Migration 0097.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(16);

-- ------------------------------------------------------------
-- Fixtures (als Superuser)
-- 61001 Lernende A (K1), 61002 Lernende B (K2), 61004 Trainer:in T (Termin in K1),
-- 61005 Trainer:in U (Termin nur in K2)
-- Live-Lektion L1 mit Termin S1 (K1); Live-Lektion L2 mit Termin S2 (K2)
-- AfCJ-Unterlage R0 an L1 (Pfad ohne termin/)
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000061001', 'tap61-a@example.test'),
  ('00000000-0000-0000-0000-000000061002', 'tap61-b@example.test'),
  ('00000000-0000-0000-0000-000000061004', 'tap61-t@example.test'),
  ('00000000-0000-0000-0000-000000061005', 'tap61-u@example.test');

insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000061011', 'Betrieb', 'employer', 'aktiv'),
  ('00000000-0000-0000-0000-000000061012', 'AfCJ', 'afcj', 'aktiv');

insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000061001', 'tap61-a@example.test', 'Anna Lernend', 'tap61_a', 'DE'),
  ('00000000-0000-0000-0000-000000061002', 'tap61-b@example.test', 'Ben Lernend', 'tap61_b', 'DE'),
  ('00000000-0000-0000-0000-000000061004', 'tap61-t@example.test', 'Tina Trainer', 'tap61_t', 'DE'),
  ('00000000-0000-0000-0000-000000061005', 'tap61-u@example.test', 'Ute Trainer', 'tap61_u', 'DE');

insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000061001', '00000000-0000-0000-0000-000000061011', 'learner'),
  ('00000000-0000-0000-0000-000000061002', '00000000-0000-0000-0000-000000061011', 'learner'),
  ('00000000-0000-0000-0000-000000061004', '00000000-0000-0000-0000-000000061012', 'trainer'),
  ('00000000-0000-0000-0000-000000061005', '00000000-0000-0000-0000-000000061012', 'trainer');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000061021', 'Programm', 'TAP-61', 'published'),
  ('00000000-0000-0000-0000-000000061022', 'Anderes Programm', 'TAP-61B', 'published');

insert into course (id, programme_id, name, typ, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000061031', '00000000-0000-0000-0000-000000061021', 'Kurs', 'synchron', 1, 'published'),
  ('00000000-0000-0000-0000-000000061032', '00000000-0000-0000-0000-000000061022', 'Kurs B', 'synchron', 1, 'published');

insert into lesson (id, course_id, name, content_type, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000061041', '00000000-0000-0000-0000-000000061031', 'Live L1', 'live', 1, 'published'),
  ('00000000-0000-0000-0000-000000061042', '00000000-0000-0000-0000-000000061032', 'Live L2', 'live', 1, 'published');

insert into cohort (id, programme_id, name, start_datum) values
  ('00000000-0000-0000-0000-000000061051', '00000000-0000-0000-0000-000000061021', 'K1', '2027-01-04'),
  ('00000000-0000-0000-0000-000000061052', '00000000-0000-0000-0000-000000061022', 'K2', '2027-01-04');

insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000061061', '00000000-0000-0000-0000-000000061011', '00000000-0000-0000-0000-000000061001', '00000000-0000-0000-0000-000000061051', 'aktiv'),
  ('00000000-0000-0000-0000-000000061062', '00000000-0000-0000-0000-000000061011', '00000000-0000-0000-0000-000000061002', '00000000-0000-0000-0000-000000061052', 'aktiv');

insert into live_session (id, lesson_id, datum, start, ende, trainer_id) values
  ('00000000-0000-0000-0000-000000061071', '00000000-0000-0000-0000-000000061041', '2027-01-04', '08:00', '12:00', '00000000-0000-0000-0000-000000061004'),
  ('00000000-0000-0000-0000-000000061072', '00000000-0000-0000-0000-000000061042', '2027-01-04', '08:00', '12:00', '00000000-0000-0000-0000-000000061005');

insert into schedule_entry (organisation_id, datum, art, reihenfolge, cohort_id, live_session_id) values
  ('00000000-0000-0000-0000-000000061011', '2027-01-04', 'live', 1, '00000000-0000-0000-0000-000000061051', '00000000-0000-0000-0000-000000061071'),
  ('00000000-0000-0000-0000-000000061011', '2027-01-04', 'live', 1, '00000000-0000-0000-0000-000000061052', '00000000-0000-0000-0000-000000061072');

insert into file_asset (id, dateiname, dateityp, storage_pfad) values
  ('00000000-0000-0000-0000-000000061081', 'skript.pdf', 'application/pdf', 'afcj/skript.pdf');
insert into lesson_resource (id, lesson_id, reihenfolge, typ, file_asset_id, titel) values
  ('00000000-0000-0000-0000-000000061091', '00000000-0000-0000-0000-000000061041', 1, 'datei', '00000000-0000-0000-0000-000000061081', 'Skript');
insert into storage.objects (bucket_id, name) values ('lesson-resources', 'afcj/skript.pdf');

-- ------------------------------------------------------------
-- Hilfsfunktion Pfad
-- ------------------------------------------------------------
select is(privat.fn_termin_aus_pfad('termin/00000000-0000-0000-0000-000000061071/a.jpg'),
  '00000000-0000-0000-0000-000000061071'::uuid, 'Termin aus Pfad termin/<id>/…');
select is(privat.fn_termin_aus_pfad('termin/kein-uuid/a.jpg'), null, 'kein Termin bei falschem Muster');

-- ------------------------------------------------------------
-- Als Trainer:in T (Termin S1, Lektion L1, Kohorte K1)
-- ------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000061004', 'role', 'authenticated')::text, true);

select results_eq('select id from lesson_resource',
  $$values ('00000000-0000-0000-0000-000000061091'::uuid)$$, 'T sieht die AfCJ-Unterlage der eigenen Live-Lektion');
select is((select count(*)::int from storage.objects where name = 'afcj/skript.pdf'), 1, 'T liest die AfCJ-Datei');

select lives_ok($$insert into storage.objects (bucket_id, name)
  values ('lesson-resources', 'termin/00000000-0000-0000-0000-000000061071/tafel.jpg')$$,
  'T lädt in den Ordner des eigenen Termins hoch');
select throws_ok($$insert into storage.objects (bucket_id, name)
  values ('lesson-resources', 'termin/00000000-0000-0000-0000-000000061072/fremd.jpg')$$,
  '42501', null, 'T lädt nicht in den Ordner eines fremden Termins hoch');
select throws_ok($$insert into storage.objects (bucket_id, name)
  values ('lesson-resources', 'afcj/eigenes.pdf')$$,
  '42501', null, 'T lädt nicht außerhalb von termin/ hoch');

select lives_ok($$insert into file_asset (id, dateiname, dateityp, storage_pfad, hochgeladen_von)
  values ('00000000-0000-0000-0000-000000061082', 'tafel.jpg', 'image/jpeg',
          'termin/00000000-0000-0000-0000-000000061071/tafel.jpg', '00000000-0000-0000-0000-000000061004')$$,
  'T legt file_asset im eigenen Termin an');
select lives_ok($$insert into lesson_resource (id, lesson_id, reihenfolge, typ, file_asset_id, titel)
  values ('00000000-0000-0000-0000-000000061092', '00000000-0000-0000-0000-000000061041', 2, 'datei',
          '00000000-0000-0000-0000-000000061082', 'Tafelbild')$$,
  'T hängt die Datei als Unterlage an die Live-Lektion des Termins');
select throws_ok($$insert into lesson_resource (lesson_id, reihenfolge, typ, file_asset_id, titel)
  values ('00000000-0000-0000-0000-000000061042', 3, 'datei', '00000000-0000-0000-0000-000000061082', 'Falsch')$$,
  '42501', null, 'T hängt die Datei nicht an eine andere Lektion');

delete from lesson_resource where id = '00000000-0000-0000-0000-000000061091';
reset role;
select is((select count(*)::int from lesson_resource where id = '00000000-0000-0000-0000-000000061091'), 1,
  'T kann die AfCJ-Unterlage nicht löschen');

-- ------------------------------------------------------------
-- Als Lernende A (K1): sieht die neue Unterlage; B (K2) nicht
-- ------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000061001', 'role', 'authenticated')::text, true);
select is((select count(*)::int from lesson_resource where id = '00000000-0000-0000-0000-000000061092'), 1,
  'A sieht die Unterlage am Termin');
select is((select count(*)::int from storage.objects where name = 'termin/00000000-0000-0000-0000-000000061071/tafel.jpg'), 1,
  'A liest die hochgeladene Datei');

select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000061002', 'role', 'authenticated')::text, true);
select is((select count(*)::int from lesson_resource where id = '00000000-0000-0000-0000-000000061092'), 0,
  'B (anderes Programm) sieht die Unterlage nicht');

-- ------------------------------------------------------------
-- Als Trainer:in U (nur K2): sieht und löscht nichts an L1
-- ------------------------------------------------------------
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000061005', 'role', 'authenticated')::text, true);
select is((select count(*)::int from lesson_resource where lesson_id = '00000000-0000-0000-0000-000000061041'), 0,
  'U sieht keine Unterlagen einer Lektion ohne eigenen Termin');

-- ------------------------------------------------------------
-- T löscht die eigene Unterlage wieder
-- ------------------------------------------------------------
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000061004', 'role', 'authenticated')::text, true);
delete from lesson_resource where id = '00000000-0000-0000-0000-000000061092';
delete from file_asset where id = '00000000-0000-0000-0000-000000061082';
reset role;
select is((select count(*)::int from lesson_resource where id = '00000000-0000-0000-0000-000000061092'), 0,
  'T löscht die eigene Unterlage');
select is((select count(*)::int from file_asset where id = '00000000-0000-0000-0000-000000061082'), 0,
  'T löscht das eigene file_asset');

select * from finish();
rollback;
