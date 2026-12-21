-- 075_praxisaufgabe_dateien.test.sql
-- SR-124, SR-88 (Karte „Trainer:innen pflegen Praxisaufträge“, PR 3):
-- Auftragsblatt, Hilfsmittel und Dateien je Kontrollschritt. Schreiben nur
-- über Funktionen und nur für Trainer:innen mit Praxistag im Programm und
-- AfCJ admin; Lernende sehen Dateien eines Kontrollschritts erst, wenn er
-- geprüft ist; Auftragsblatt ersetzt die eigene Datei „Auftrag“.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(43);

-- ------------------------------------------------------------
-- Fixtures (als Superuser)
-- 75001 Lernende L (Auftrag zu A), 75002 AfCJ admin, 75003 Trainer:in T
-- (Praxistag in K1), 75004 Trainer:in F (kein Praxistag), 75005 Lernende M
-- (kein Auftrag zu A). Programm P mit Aufgabe A, Programm Q mit Aufgabe X.
-- Kontrollschritte an A: S1 geprüft, S2 Entwurf; an X: SX.
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000075001', 'ad-1@example.test'),
  ('00000000-0000-0000-0000-000000075002', 'ad-2@example.test'),
  ('00000000-0000-0000-0000-000000075003', 'ad-3@example.test'),
  ('00000000-0000-0000-0000-000000075004', 'ad-4@example.test'),
  ('00000000-0000-0000-0000-000000075005', 'ad-5@example.test');
insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000075011', 'Betrieb', 'employer', 'aktiv'),
  ('00000000-0000-0000-0000-000000075012', 'AfCJ', 'afcj', 'aktiv');
insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000075001', 'ad-1@example.test', 'Lernende L', 'ad_1', 'DE'),
  ('00000000-0000-0000-0000-000000075002', 'ad-2@example.test', 'Admin', 'ad_2', 'DE'),
  ('00000000-0000-0000-0000-000000075003', 'ad-3@example.test', 'Trainer T', 'ad_3', 'DE'),
  ('00000000-0000-0000-0000-000000075004', 'ad-4@example.test', 'Trainer F', 'ad_4', 'DE'),
  ('00000000-0000-0000-0000-000000075005', 'ad-5@example.test', 'Lernende M', 'ad_5', 'DE');
insert into org_membership (person_id, organisation_id) values
  ('00000000-0000-0000-0000-000000075001', '00000000-0000-0000-0000-000000075011'),
  ('00000000-0000-0000-0000-000000075002', '00000000-0000-0000-0000-000000075012'),
  ('00000000-0000-0000-0000-000000075003', '00000000-0000-0000-0000-000000075012'),
  ('00000000-0000-0000-0000-000000075004', '00000000-0000-0000-0000-000000075012'),
  ('00000000-0000-0000-0000-000000075005', '00000000-0000-0000-0000-000000075011');
insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000075001', '00000000-0000-0000-0000-000000075011', 'learner'),
  ('00000000-0000-0000-0000-000000075002', '00000000-0000-0000-0000-000000075012', 'afcj_admin'),
  ('00000000-0000-0000-0000-000000075003', '00000000-0000-0000-0000-000000075012', 'trainer'),
  ('00000000-0000-0000-0000-000000075004', '00000000-0000-0000-0000-000000075012', 'trainer'),
  ('00000000-0000-0000-0000-000000075005', '00000000-0000-0000-0000-000000075011', 'learner');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000075021', 'Programm P', 'AD-75P', 'published'),
  ('00000000-0000-0000-0000-000000075022', 'Programm Q', 'AD-75Q', 'published');
insert into modul (id, programme_id, ueberzeile, name, reihenfolge, status, praxis_zuweisung) values
  ('00000000-0000-0000-0000-000000075023', '00000000-0000-0000-0000-000000075021', 'Modul IV', 'Modul', 1, 'published', true);
insert into module (id, programme_id, modul_id, name, reihenfolge, wochentyp, lage) values
  ('00000000-0000-0000-0000-000000075024', '00000000-0000-0000-0000-000000075021', '00000000-0000-0000-0000-000000075023', 'Praxiswoche', 1, 'praxis', 'praesenz');
insert into field_job_type (id, titel, module_id, programme_id, reihenfolge, status, ablauf) values
  ('00000000-0000-0000-0000-0000000750a1', 'Aufgabe A', '00000000-0000-0000-0000-000000075024', null, 1, 'published', 'gefuehrt'),
  ('00000000-0000-0000-0000-0000000750a3', 'Aufgabe X', null, '00000000-0000-0000-0000-000000075022', 1, 'published', 'gefuehrt');
insert into cohort (id, programme_id, name, start_datum) values
  ('00000000-0000-0000-0000-000000075031', '00000000-0000-0000-0000-000000075021', 'K1', '2027-01-04');
insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000075041', '00000000-0000-0000-0000-000000075011', '00000000-0000-0000-0000-000000075001', '00000000-0000-0000-0000-000000075031', 'aktiv'),
  ('00000000-0000-0000-0000-000000075042', '00000000-0000-0000-0000-000000075011', '00000000-0000-0000-0000-000000075005', '00000000-0000-0000-0000-000000075031', 'aktiv');
insert into praxistag (id, organisation_id, cohort_id, datum, start, ende, standort, modul_id, labor) values
  ('00000000-0000-0000-0000-000000075061', '00000000-0000-0000-0000-000000075011', '00000000-0000-0000-0000-000000075031', '2099-01-10', '08:00', '15:00', 'Werkstatt', '00000000-0000-0000-0000-000000075023', false);
insert into praxistag_trainer (praxistag_id, person_id) values
  ('00000000-0000-0000-0000-000000075061', '00000000-0000-0000-0000-000000075003');

insert into kontrollschritt (id, field_job_type_id, kennung, nr, teil, titel, herkunft, status, geprueft_am) values
  ('00000000-0000-0000-0000-0000000750b1', '00000000-0000-0000-0000-0000000750a1', 'ad-s1', 1, 'spannungsfrei', 'S1', 'hand', 'geprueft', now()),
  ('00000000-0000-0000-0000-0000000750b2', '00000000-0000-0000-0000-0000000750a1', 'ad-s2', 2, 'spannungsfrei', 'S2', 'hand', 'entwurf', null),
  ('00000000-0000-0000-0000-0000000750b3', '00000000-0000-0000-0000-0000000750a3', 'ad-sx', 1, 'spannungsfrei', 'SX', 'hand', 'entwurf', null);

insert into field_job (id, organisation_id, datum, field_job_type_id, learner_id, phase, praxisflow) values
  ('00000000-0000-0000-0000-000000075081', '00000000-0000-0000-0000-000000075011', '2099-01-10',
   '00000000-0000-0000-0000-0000000750a1', '00000000-0000-0000-0000-000000075001', 'informieren', '{"version": 2}');

-- Alte Hilfe von AfCJ an A (anderer Ordner) und eine von A und einer Lektion
-- geteilte Datei.
insert into storage.objects (bucket_id, name) values
  ('lesson-resources', 'praxis-hilfen/ad-alt.pdf'),
  ('lesson-resources', 'praxis-hilfen/ad-geteilt.pdf');
insert into file_asset (id, dateiname, dateityp, storage_pfad) values
  ('00000000-0000-0000-0000-0000000750f1', 'alt.pdf', 'application/pdf', 'praxis-hilfen/ad-alt.pdf'),
  ('00000000-0000-0000-0000-0000000750f2', 'geteilt.pdf', 'application/pdf', 'praxis-hilfen/ad-geteilt.pdf');
insert into field_job_type_resource (id, field_job_type_id, reihenfolge, typ, titel, file_asset_id) values
  ('00000000-0000-0000-0000-0000000750e1', '00000000-0000-0000-0000-0000000750a1', 1, 'datei', 'Alt', '00000000-0000-0000-0000-0000000750f1'),
  ('00000000-0000-0000-0000-0000000750e2', '00000000-0000-0000-0000-0000000750a1', 2, 'datei', 'Geteilt', '00000000-0000-0000-0000-0000000750f2');
insert into course (id, programme_id, name, typ, reihenfolge, status) values
  ('00000000-0000-0000-0000-0000000750c0', '00000000-0000-0000-0000-000000075021', 'Kurs', 'synchron', 1, 'published');
insert into lesson (id, course_id, name, content_type, reihenfolge, status) values
  ('00000000-0000-0000-0000-0000000750c1', '00000000-0000-0000-0000-0000000750c0', 'Lektion', 'live', 1, 'published');
insert into lesson_resource (lesson_id, reihenfolge, typ, titel, file_asset_id) values
  ('00000000-0000-0000-0000-0000000750c1', 1, 'datei', 'Geteilt', '00000000-0000-0000-0000-0000000750f2');

-- ------------------------------------------------------------
-- Schema
-- ------------------------------------------------------------
select has_column('public', 'field_job_type_resource', 'art', 'Unterlagen haben eine Art (SR-124)');
select has_column('public', 'field_job_type_resource', 'kontrollschritt_id', 'Unterlagen können an einem Kontrollschritt hängen');
select is((select art from field_job_type_resource where id = '00000000-0000-0000-0000-0000000750e1'), 'hilfe', 'Bestehende Unterlagen sind Hilfen');
select throws_ok($$insert into field_job_type_resource (field_job_type_id, reihenfolge, typ, titel, file_asset_id, art, kontrollschritt_id)
  values ('00000000-0000-0000-0000-0000000750a1', 9, 'datei', 'x', '00000000-0000-0000-0000-0000000750f1', 'kontrollschritt', '00000000-0000-0000-0000-0000000750b3')$$,
  '23503', null, 'Datei eines Kontrollschritts einer anderen Aufgabe wird abgelehnt');
select throws_ok($$insert into field_job_type_resource (field_job_type_id, reihenfolge, typ, titel, file_asset_id, art)
  values ('00000000-0000-0000-0000-0000000750a1', 9, 'datei', 'x', '00000000-0000-0000-0000-0000000750f1', 'kontrollschritt')$$,
  '23514', null, 'Art kontrollschritt ohne Kontrollschritt wird abgelehnt');

-- ------------------------------------------------------------
-- Trainer:in T lädt hoch
-- ------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000075003', 'role', 'authenticated')::text, true);

select lives_ok($$insert into storage.objects (bucket_id, name) values
  ('lesson-resources', 'aufgabe/00000000-0000-0000-0000-0000000750a1/blatt.pdf'),
  ('lesson-resources', 'aufgabe/00000000-0000-0000-0000-0000000750a1/blatt2.pdf'),
  ('lesson-resources', 'aufgabe/00000000-0000-0000-0000-0000000750a1/s1.xlsx'),
  ('lesson-resources', 'aufgabe/00000000-0000-0000-0000-0000000750a1/s2.png')$$,
  'T lädt in den Ordner der Aufgabe A hoch');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('lesson-resources', 'aufgabe/00000000-0000-0000-0000-0000000750a3/x.pdf')$$,
  '42501', null, 'T lädt nicht in den Ordner einer Aufgabe eines anderen Programms hoch');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('lesson-resources', 'praxis-hilfen/von-t.pdf')$$,
  '42501', null, 'T lädt nicht außerhalb des Aufgabenordners hoch');

select is(fn_aufgabe_datei_anlegen('00000000-0000-0000-0000-0000000750a1', 'auftragsblatt', null,
  'aufgabe/00000000-0000-0000-0000-0000000750a1/blatt.pdf', 'Blatt.pdf', 'application/pdf'), null, 'T legt das Auftragsblatt an');
select is(fn_aufgabe_datei_anlegen('00000000-0000-0000-0000-0000000750a1', 'auftragsblatt', null,
  'aufgabe/00000000-0000-0000-0000-0000000750a1/blatt.pdf', 'Blatt.pdf', 'application/pdf'), null, 'Wiederholter Aufruf ändert nichts');
select is((select count(*)::int from field_job_type_resource where field_job_type_id = '00000000-0000-0000-0000-0000000750a1' and art = 'auftragsblatt'), 1,
  'Genau ein Auftragsblatt');
select lives_ok($$select fn_aufgabe_datei_anlegen('00000000-0000-0000-0000-0000000750a1', 'kontrollschritt', '00000000-0000-0000-0000-0000000750b1',
  'aufgabe/00000000-0000-0000-0000-0000000750a1/s1.xlsx', 'Grenzwerte.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')$$,
  'T legt eine Grenzwert-Tabelle am geprüften Schritt S1 an');
select lives_ok($$select fn_aufgabe_datei_anlegen('00000000-0000-0000-0000-0000000750a1', 'kontrollschritt', '00000000-0000-0000-0000-0000000750b2',
  'aufgabe/00000000-0000-0000-0000-0000000750a1/s2.png', 'Bild.png', 'image/png')$$,
  'T legt ein Bild am Entwurf S2 an');
select is((select titel from field_job_type_resource r join file_asset fa on fa.id = r.file_asset_id where fa.storage_pfad like '%/s1.xlsx'), 'Grenzwerte',
  'Titel ist der Dateiname ohne Endung');
select is((select hochgeladen_von from file_asset where storage_pfad like '%/s1.xlsx'), '00000000-0000-0000-0000-000000075003'::uuid,
  'Hochgeladen von T ist gespeichert');

select throws_ok($$select fn_aufgabe_datei_anlegen('00000000-0000-0000-0000-0000000750a1', 'hilfe', null,
  'aufgabe/00000000-0000-0000-0000-0000000750a1/s2.png', 'x.zip', 'application/zip')$$, '22023', null, 'Anderes Format wird abgelehnt');
select throws_ok($$select fn_aufgabe_datei_anlegen('00000000-0000-0000-0000-0000000750a1', 'kontrollschritt', '00000000-0000-0000-0000-0000000750b3',
  'aufgabe/00000000-0000-0000-0000-0000000750a1/s2.png', 'x.png', 'image/png')$$, '22023', null, 'Schritt einer anderen Aufgabe wird abgelehnt');
select throws_ok($$select fn_aufgabe_datei_anlegen('00000000-0000-0000-0000-0000000750a1', 'hilfe', null,
  'praxis-hilfen/ad-alt.pdf', 'x.pdf', 'application/pdf')$$, '42501', null, 'Pfad außerhalb des Aufgabenordners wird abgelehnt');
select throws_ok($$select fn_aufgabe_datei_anlegen('00000000-0000-0000-0000-0000000750a1', 'hilfe', null,
  'aufgabe/00000000-0000-0000-0000-0000000750a1/fehlt.pdf', 'x.pdf', 'application/pdf')$$, 'P0002', null, 'Nicht hochgeladene Datei wird abgelehnt');
select throws_ok($$insert into field_job_type_resource (field_job_type_id, reihenfolge, typ, titel, file_asset_id)
  values ('00000000-0000-0000-0000-0000000750a1', 50, 'datei', 'direkt', '00000000-0000-0000-0000-0000000750f1')$$,
  '42501', null, 'Direktes Schreiben in die Tabelle wird abgelehnt');

-- Ersetzen: neues Auftragsblatt, Rückgabe ist der Pfad des alten
select is(fn_aufgabe_datei_anlegen('00000000-0000-0000-0000-0000000750a1', 'auftragsblatt', null,
  'aufgabe/00000000-0000-0000-0000-0000000750a1/blatt2.pdf', 'Blatt neu.pdf', 'application/pdf'),
  'aufgabe/00000000-0000-0000-0000-0000000750a1/blatt.pdf', 'Neues Auftragsblatt ersetzt das alte und nennt dessen Pfad');
select is((select titel from field_job_type_resource where field_job_type_id = '00000000-0000-0000-0000-0000000750a1' and art = 'auftragsblatt'), 'Blatt neu',
  'Es gilt das neue Auftragsblatt');
select set_config('storage.allow_delete_query', 'true', true);
select lives_ok($$delete from storage.objects where bucket_id = 'lesson-resources' and name = 'aufgabe/00000000-0000-0000-0000-0000000750a1/blatt.pdf'$$,
  'T löscht das alte Auftragsblatt im Speicher');

-- Speicher: T sieht die Dateien von A, auch die alte Hilfe von AfCJ
select ok(exists (select 1 from storage.objects where name = 'praxis-hilfen/ad-alt.pdf'), 'T liest die alte Hilfe von AfCJ an A');
select ok(exists (select 1 from storage.objects where name like 'aufgabe/00000000-0000-0000-0000-0000000750a1/%'), 'T liest Dateien im Ordner von A');

-- Entfernen einer alten Hilfe: Speicher nur, wenn nirgends sonst verwendet
select ok(privat.fn_aufgabendatei_loeschbar('praxis-hilfen/ad-alt.pdf'), 'Alte Hilfe nur an A ist löschbar');
select ok(not privat.fn_aufgabendatei_loeschbar('praxis-hilfen/ad-geteilt.pdf'), 'Mit einer Lektion geteilte Datei ist nicht löschbar');
select lives_ok($$select fn_aufgabe_datei_entfernen('00000000-0000-0000-0000-0000000750e1')$$, 'T entfernt die alte Hilfe von AfCJ');
select is_empty($$select 1 from field_job_type_resource where id = '00000000-0000-0000-0000-0000000750e1'$$, 'Unterlage ist weg');
select lives_ok($$select fn_aufgabe_datei_entfernen('00000000-0000-0000-0000-0000000750e1')$$, 'Wiederholtes Entfernen ändert nichts');

-- ------------------------------------------------------------
-- Trainer:in F ohne Praxistag
-- ------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000075004', 'role', 'authenticated')::text, true);
select throws_ok($$insert into storage.objects (bucket_id, name) values ('lesson-resources', 'aufgabe/00000000-0000-0000-0000-0000000750a1/f.pdf')$$,
  '42501', null, 'F lädt nicht hoch');
select throws_ok($$select fn_aufgabe_datei_entfernen('00000000-0000-0000-0000-0000000750e2')$$, '42501', null, 'F entfernt nichts');
select is_empty($$select 1 from field_job_type_resource where field_job_type_id = '00000000-0000-0000-0000-0000000750a1'$$, 'F sieht keine Unterlagen von A');

-- ------------------------------------------------------------
-- Lernende
-- ------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000075001', 'role', 'authenticated')::text, true);
select set_eq($$select art from field_job_type_resource where field_job_type_id = '00000000-0000-0000-0000-0000000750a1'$$,
  array['auftragsblatt', 'hilfe', 'kontrollschritt'], 'L sieht Auftragsblatt, Hilfen und Dateien geprüfter Schritte');
select is_empty($$select 1 from field_job_type_resource where kontrollschritt_id = '00000000-0000-0000-0000-0000000750b2'$$,
  'L sieht keine Dateien eines Entwurfs');
select is_empty($$select 1 from storage.objects where name = 'aufgabe/00000000-0000-0000-0000-0000000750a1/s2.png'$$,
  'L bekommt die Datei eines Entwurfs nicht aus dem Speicher');
select ok(exists (select 1 from storage.objects where name = 'aufgabe/00000000-0000-0000-0000-0000000750a1/s1.xlsx'),
  'L bekommt die Datei des geprüften Schritts aus dem Speicher');
select set_eq($$select kennung from fn_praxis_kontrollschritt_dateien('00000000-0000-0000-0000-000000075081')$$, array['ad-s1'],
  'Dateien je Schritt-Kennung nur für geprüfte Schritte');
select throws_ok($$select fn_aufgabe_datei_entfernen('00000000-0000-0000-0000-0000000750e2')$$, '42501', null, 'L entfernt nichts');

-- SR-88: mit Auftragsblatt geht es ohne eigene Datei „Auftrag“ weiter
select lives_ok($$select fn_praxis_weiter('00000000-0000-0000-0000-000000075081', 'informieren')$$,
  'Mit Auftragsblatt geht es ohne eigene Datei „Auftrag“ zu Planen');

select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000075005', 'role', 'authenticated')::text, true);
select is_empty($$select 1 from field_job_type_resource where field_job_type_id = '00000000-0000-0000-0000-0000000750a1'$$,
  'M ohne Auftrag zu A sieht keine Unterlagen');
select is_empty($$select 1 from storage.objects where name like 'aufgabe/00000000-0000-0000-0000-0000000750a1/%'$$,
  'M bekommt keine Datei von A aus dem Speicher');

-- ------------------------------------------------------------
-- AfCJ admin
-- ------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000075002', 'role', 'authenticated')::text, true);
select lives_ok($$insert into storage.objects (bucket_id, name) values ('lesson-resources', 'aufgabe/00000000-0000-0000-0000-0000000750a3/admin.pdf')$$,
  'Admin lädt bei jeder Aufgabe hoch');

reset role;
select * from finish();
rollback;
