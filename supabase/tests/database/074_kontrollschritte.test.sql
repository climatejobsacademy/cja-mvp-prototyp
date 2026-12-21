-- 074_kontrollschritte.test.sql
-- SR-123, SR-91, SR-65 (Karte „Trainer:innen pflegen Praxisaufträge:
-- Auftragsblatt und Kontrollschritte“, PR 1): Kontrollschritte je Aufgabe mit
-- Herkunft und Status, Pflege nur über Funktionen, „geprüft“ nur durch Prüfen,
-- Fassung beim Eintritt in Kontrollieren, Vorlage „Ohne Prüfung“.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(46);

-- ------------------------------------------------------------
-- Fixtures (als Superuser)
-- 74001 Lernende, 74002 AfCJ admin, 74003 Trainer:in 1 (Praxistag in K1),
-- 74004 Trainer:in 2 (nur Live-Termin in K1, kein Praxistag).
-- Programm P mit Aufgaben A und B, Programm Q mit Aufgabe X.
-- Vorlage V: s1 ohne Spannung, u1 unter Spannung.
-- Aufträge der Lernenden (Version 2): J1, J2 zu A, J3 zu B.
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000074001', 'ks-1@example.test'),
  ('00000000-0000-0000-0000-000000074002', 'ks-2@example.test'),
  ('00000000-0000-0000-0000-000000074003', 'ks-3@example.test'),
  ('00000000-0000-0000-0000-000000074004', 'ks-4@example.test');
insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000074011', 'Betrieb', 'employer', 'aktiv'),
  ('00000000-0000-0000-0000-000000074012', 'AfCJ', 'afcj', 'aktiv');
insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000074001', 'ks-1@example.test', 'Lernende', 'ks_1', 'DE'),
  ('00000000-0000-0000-0000-000000074002', 'ks-2@example.test', 'Admin', 'ks_2', 'DE'),
  ('00000000-0000-0000-0000-000000074003', 'ks-3@example.test', 'Trainer 1', 'ks_3', 'DE'),
  ('00000000-0000-0000-0000-000000074004', 'ks-4@example.test', 'Trainer 2', 'ks_4', 'DE');
insert into org_membership (person_id, organisation_id) values
  ('00000000-0000-0000-0000-000000074001', '00000000-0000-0000-0000-000000074011'),
  ('00000000-0000-0000-0000-000000074002', '00000000-0000-0000-0000-000000074012'),
  ('00000000-0000-0000-0000-000000074003', '00000000-0000-0000-0000-000000074012'),
  ('00000000-0000-0000-0000-000000074004', '00000000-0000-0000-0000-000000074012');
insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000074001', '00000000-0000-0000-0000-000000074011', 'learner'),
  ('00000000-0000-0000-0000-000000074002', '00000000-0000-0000-0000-000000074012', 'afcj_admin'),
  ('00000000-0000-0000-0000-000000074003', '00000000-0000-0000-0000-000000074012', 'trainer'),
  ('00000000-0000-0000-0000-000000074004', '00000000-0000-0000-0000-000000074012', 'trainer');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000074021', 'Programm P', 'KS-74P', 'published'),
  ('00000000-0000-0000-0000-000000074022', 'Programm Q', 'KS-74Q', 'published');
insert into modul (id, programme_id, ueberzeile, name, reihenfolge, status, praxis_zuweisung) values
  ('00000000-0000-0000-0000-000000074023', '00000000-0000-0000-0000-000000074021', 'Modul IV', 'Modul', 1, 'published', true);
insert into module (id, programme_id, modul_id, name, reihenfolge, wochentyp, lage) values
  ('00000000-0000-0000-0000-000000074024', '00000000-0000-0000-0000-000000074021', '00000000-0000-0000-0000-000000074023', 'Praxiswoche', 1, 'praxis', 'praesenz');
insert into course (id, programme_id, name, typ, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000074026', '00000000-0000-0000-0000-000000074021', 'Kurs', 'synchron', 1, 'published');
insert into field_job_type (id, titel, module_id, programme_id, reihenfolge, status, ablauf) values
  ('00000000-0000-0000-0000-0000000740a1', 'Aufgabe A', '00000000-0000-0000-0000-000000074024', null, 1, 'published', 'gefuehrt'),
  ('00000000-0000-0000-0000-0000000740a2', 'Aufgabe B', '00000000-0000-0000-0000-000000074024', null, 2, 'published', 'gefuehrt'),
  ('00000000-0000-0000-0000-0000000740a3', 'Aufgabe X', null, '00000000-0000-0000-0000-000000074022', 1, 'published', 'gefuehrt');
insert into cohort (id, programme_id, name, start_datum) values
  ('00000000-0000-0000-0000-000000074031', '00000000-0000-0000-0000-000000074021', 'K1', '2027-01-04');
insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000074041', '00000000-0000-0000-0000-000000074011', '00000000-0000-0000-0000-000000074001', '00000000-0000-0000-0000-000000074031', 'aktiv');
insert into live_session (id, course_id, datum, start, ende, trainer_id) values
  ('00000000-0000-0000-0000-000000074051', '00000000-0000-0000-0000-000000074026', '2099-01-04', '08:00', '12:00', '00000000-0000-0000-0000-000000074004');
insert into schedule_entry (organisation_id, datum, art, reihenfolge, cohort_id, live_session_id) values
  ('00000000-0000-0000-0000-000000074011', '2099-01-04', 'live', 1, '00000000-0000-0000-0000-000000074031', '00000000-0000-0000-0000-000000074051');
insert into praxistag (id, organisation_id, cohort_id, datum, start, ende, standort, modul_id, labor) values
  ('00000000-0000-0000-0000-000000074061', '00000000-0000-0000-0000-000000074011', '00000000-0000-0000-0000-000000074031', '2099-01-10', '08:00', '15:00', 'Werkstatt', '00000000-0000-0000-0000-000000074023', false);
insert into praxistag_trainer (praxistag_id, person_id) values
  ('00000000-0000-0000-0000-000000074061', '00000000-0000-0000-0000-000000074003');

insert into pruefprotokoll (id, kennung, titel, status, norm) values
  ('00000000-0000-0000-0000-000000074071', 'test-ks-v', 'Vorlage V', 'published', 'DIN VDE 0100-600');
insert into pruefprotokoll_punkt (pruefprotokoll_id, kennung, nr, teil, titel, text, punkte) values
  ('00000000-0000-0000-0000-000000074071', 's1', 1, 'spannungsfrei', 'Besichtigen', 'Sichtprüfung', array['Leitungen', 'Klemmen']),
  ('00000000-0000-0000-0000-000000074071', 'u1', 2, 'unter_spannung', 'RCD prüfen', 'Auslösen', '{}');

insert into field_job (id, organisation_id, datum, field_job_type_id, learner_id, phase, praxisflow) values
  ('00000000-0000-0000-0000-000000074081', '00000000-0000-0000-0000-000000074011', '2099-01-10',
   '00000000-0000-0000-0000-0000000740a1', '00000000-0000-0000-0000-000000074001', 'informieren', '{"version": 2}'),
  ('00000000-0000-0000-0000-000000074082', '00000000-0000-0000-0000-000000074011', '2099-01-10',
   '00000000-0000-0000-0000-0000000740a1', '00000000-0000-0000-0000-000000074001', 'informieren', '{"version": 2}'),
  ('00000000-0000-0000-0000-000000074083', '00000000-0000-0000-0000-000000074011', '2099-01-10',
   '00000000-0000-0000-0000-0000000740a2', '00000000-0000-0000-0000-000000074001', 'informieren', '{"version": 2}');

-- ------------------------------------------------------------
-- Schema
-- ------------------------------------------------------------
select has_table('public', 'kontrollschritt', 'Tabelle kontrollschritt gibt es (SR-123)');
select ok((select relrowsecurity from pg_class where oid = 'public.kontrollschritt'::regclass), 'RLS ist auf kontrollschritt eingeschaltet');
select ok((select relrowsecurity from pg_class where oid = 'public.kontrollschritt_protokoll'::regclass), 'RLS ist auf kontrollschritt_protokoll eingeschaltet');
select is((select status from pruefprotokoll where kennung = 'ohne-pruefung'), 'published', 'Vorlage „Ohne Prüfung“ ist veröffentlicht');
select is_empty($$select 1 from pruefprotokoll_punkt p join pruefprotokoll v on v.id = p.pruefprotokoll_id where v.kennung = 'ohne-pruefung'$$,
  '„Ohne Prüfung“ hat keine Punkte');

set local role authenticated;

-- ------------------------------------------------------------
-- Abgelehnt: Lernende, Trainer:in ohne Praxistag
-- ------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000074001', 'role', 'authenticated')::text, true);
select throws_ok(
  $$select fn_kontrollschritt_vorlage_waehlen('00000000-0000-0000-0000-0000000740a1', '00000000-0000-0000-0000-000000074071')$$,
  '42501', null, 'Lernende wählen keine Vorlage');
select throws_ok(
  $$insert into kontrollschritt (field_job_type_id, kennung, nr, teil, titel, herkunft)
    values ('00000000-0000-0000-0000-0000000740a1', 'x1', 1, 'spannungsfrei', 'Eigener', 'hand')$$,
  '42501', null, 'Lernende legen keinen Kontrollschritt direkt an');

select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000074004', 'role', 'authenticated')::text, true);
select throws_ok(
  $$select fn_kontrollschritt_anlegen(gen_random_uuid(), '00000000-0000-0000-0000-0000000740a1', 'spannungsfrei', 'Von Trainer 2')$$,
  '42501', null, 'Trainer:in ohne Praxistag im Programm legt nichts an (SR-123)');

-- ------------------------------------------------------------
-- Trainer:in 1: Vorlage wählen, prüfen, von Hand anlegen
-- ------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000074003', 'role', 'authenticated')::text, true);
select is(fn_kontrollschritt_vorlage_waehlen('00000000-0000-0000-0000-0000000740a1', '00000000-0000-0000-0000-000000074071'), 2,
  'Vorlage wählen legt ihre zwei Punkte als Kontrollschritte an');
select is(fn_kontrollschritt_vorlage_waehlen('00000000-0000-0000-0000-0000000740a1', '00000000-0000-0000-0000-000000074071'), 0,
  'Dieselbe Vorlage noch einmal ändert nichts');
select results_eq(
  $$select titel, teil, herkunft, status, unterpunkte from kontrollschritt
     where field_job_type_id = '00000000-0000-0000-0000-0000000740a1' order by teil, nr$$,
  $$values ('Besichtigen'::text, 'spannungsfrei'::text, 'vorlage'::text, 'entwurf'::text, array['Leitungen', 'Klemmen']::text[]),
           ('RCD prüfen', 'unter_spannung', 'vorlage', 'entwurf', '{}'::text[])$$,
  'Aus der Vorlage entstehen Entwürfe mit Herkunft „Vorlage“');
select throws_ok(
  $$update kontrollschritt set status = 'geprueft', geprueft_am = now()
     where field_job_type_id = '00000000-0000-0000-0000-0000000740a1'$$,
  '42501', null, '„Geprüft“ lässt sich nicht direkt setzen');

-- Solange kein Schritt geprüft ist: Standardliste
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000074001', 'role', 'authenticated')::text, true);
select is(fn_praxis_kontrollschritte('00000000-0000-0000-0000-000000074081') ->> 'art', 'standard',
  'Ohne geprüften Kontrollschritt gilt die Standardliste');

select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000074003', 'role', 'authenticated')::text, true);
select lives_ok(
  $$select fn_kontrollschritt_pruefen(id) from kontrollschritt where field_job_type_id = '00000000-0000-0000-0000-0000000740a1'$$,
  'Trainer:in prüft beide Schritte');
select lives_ok(
  $$select fn_kontrollschritt_pruefen(id) from kontrollschritt where field_job_type_id = '00000000-0000-0000-0000-0000000740a1'$$,
  'Erneutes Prüfen geht ohne Fehler');
select is(
  (select count(*)::int from kontrollschritt_protokoll
    where field_job_type_id = '00000000-0000-0000-0000-0000000740a1' and aktion = 'geprueft'
      and person_id = '00000000-0000-0000-0000-000000074003'),
  2, 'Jedes Prüfen steht einmal mit Person und Zeitstempel im Protokoll');
select is(
  fn_kontrollschritt_anlegen('00000000-0000-0000-0000-0000000740f1', '00000000-0000-0000-0000-0000000740a1',
    'spannungsfrei', ' Werkzeug prüfen ', 'Isolierte Werkzeuge', array['Zange', ' ', 'Schraubendreher'], null),
  '00000000-0000-0000-0000-0000000740f1'::uuid, 'Kontrollschritt von Hand anlegen');
select is(
  fn_kontrollschritt_anlegen('00000000-0000-0000-0000-0000000740f1', '00000000-0000-0000-0000-0000000740a1',
    'spannungsfrei', 'Werkzeug prüfen'),
  '00000000-0000-0000-0000-0000000740f1'::uuid, 'Derselbe Aufruf noch einmal legt nichts doppelt an');
select results_eq(
  $$select titel, herkunft, status, unterpunkte, nr from kontrollschritt where id = '00000000-0000-0000-0000-0000000740f1'$$,
  $$values ('Werkzeug prüfen'::text, 'hand'::text, 'entwurf'::text, array['Zange', 'Schraubendreher']::text[], 2)$$,
  'Von Hand: Entwurf, Herkunft „von Hand“, ans Ende seines Teils, leere Unterpunkte entfallen');
select is((select count(*)::int from kontrollschritt where field_job_type_id = '00000000-0000-0000-0000-0000000740a1'), 3,
  'Drei Kontrollschritte an Aufgabe A');

-- ------------------------------------------------------------
-- Lernende: nur geprüfte, Fassung beim Eintritt in Kontrollieren
-- ------------------------------------------------------------
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000074001', 'role', 'authenticated')::text, true);
select is_empty($$select 1 from kontrollschritt$$, 'Lernende lesen die Tabelle der Kontrollschritte nicht');
select is_empty($$select 1 from kontrollschritt_protokoll$$, 'Lernende lesen das Protokoll nicht');
select results_eq(
  $$select x.titel, x.teil, x.nr from jsonb_to_recordset(fn_praxis_kontrollschritte('00000000-0000-0000-0000-000000074081') -> 'schritte')
      as x(titel text, teil text, nr int) order by x.nr$$,
  $$values ('Besichtigen'::text, 'spannungsfrei'::text, 1), ('RCD prüfen', 'unter_spannung', 2)$$,
  'Lernende sehen nur die geprüften Schritte, ohne Spannung zuerst');

reset role;
update field_job set phase = 'kontrollieren' where id = '00000000-0000-0000-0000-000000074081';
select is(
  (select jsonb_array_length(kontrollschritte_fassung -> 'schritte') from field_job where id = '00000000-0000-0000-0000-000000074081'),
  2, 'Beim Eintritt in Kontrollieren hält der Auftrag seine Fassung fest');
select is((select kontrollschritte_fassung from field_job where id = '00000000-0000-0000-0000-000000074082'), null,
  'Ein Auftrag vor Kontrollieren hat keine Fassung');
set local role authenticated;

-- Änderung nach dem Eintritt
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000074003', 'role', 'authenticated')::text, true);
select is(
  fn_kontrollschritt_speichern((select id from kontrollschritt where field_job_type_id = '00000000-0000-0000-0000-0000000740a1' and titel = 'Besichtigen'),
    'spannungsfrei', 'Besichtigen und Fotos', 'Sichtprüfung', array['Leitungen', 'Klemmen'], null),
  'entwurf', 'Speichern mit Änderung macht den Schritt wieder zum Entwurf');
select is(
  fn_kontrollschritt_speichern((select id from kontrollschritt where field_job_type_id = '00000000-0000-0000-0000-0000000740a1' and titel = 'RCD prüfen'),
    'unter_spannung', 'RCD prüfen', 'Auslösen', '{}', null),
  'geprueft', 'Speichern ohne Änderung ändert nichts');
select is(
  (select count(*)::int from kontrollschritt_protokoll where field_job_type_id = '00000000-0000-0000-0000-0000000740a1' and aktion = 'geaendert'),
  1, 'Nur die echte Änderung steht im Protokoll');

select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000074001', 'role', 'authenticated')::text, true);
select is(
  fn_praxis_kontrollschritte('00000000-0000-0000-0000-000000074081') #>> '{schritte,0,titel}', 'Besichtigen',
  'Wer Kontrollieren begonnen hat, behält seine Fassung');
select results_eq(
  $$select x.titel from jsonb_to_recordset(fn_praxis_kontrollschritte('00000000-0000-0000-0000-000000074082') -> 'schritte') as x(titel text)$$,
  $$values ('RCD prüfen'::text)$$,
  'Ein Auftrag vor Kontrollieren sieht nur, was jetzt geprüft ist');

select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000074003', 'role', 'authenticated')::text, true);
select lives_ok(
  $$select fn_kontrollschritt_ausblenden(id) from kontrollschritt where field_job_type_id = '00000000-0000-0000-0000-0000000740a1' and titel = 'RCD prüfen'$$,
  'Trainer:in blendet einen Schritt aus');
select is(
  (select count(*)::int from kontrollschritt where field_job_type_id = '00000000-0000-0000-0000-0000000740a1' and ausgeblendet_am is not null),
  1, 'Ausblenden löscht nichts, der Schritt bleibt gespeichert');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000074001', 'role', 'authenticated')::text, true);
select is(fn_praxis_kontrollschritte('00000000-0000-0000-0000-000000074082') ->> 'art', 'standard',
  'Ohne sichtbaren geprüften Schritt gilt wieder die Standardliste');

-- Reihenfolge
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000074003', 'role', 'authenticated')::text, true);
select throws_ok(
  $$select fn_kontrollschritt_sortieren('00000000-0000-0000-0000-0000000740a1', 'spannungsfrei', array['00000000-0000-0000-0000-0000000740f1']::uuid[])$$,
  '22023', null, 'Sortieren braucht genau die sichtbaren Schritte des Teils');
select lives_ok(
  $$select fn_kontrollschritt_sortieren('00000000-0000-0000-0000-0000000740a1', 'spannungsfrei',
      array['00000000-0000-0000-0000-0000000740f1',
            (select id from kontrollschritt where field_job_type_id = '00000000-0000-0000-0000-0000000740a1' and titel = 'Besichtigen und Fotos')]::uuid[])$$,
  'Sortieren innerhalb eines Teils');
select is((select nr from kontrollschritt where id = '00000000-0000-0000-0000-0000000740f1'), 1, 'Neue Reihenfolge ist gespeichert');

-- Andere Programme
select throws_ok(
  $$select fn_kontrollschritt_anlegen(gen_random_uuid(), '00000000-0000-0000-0000-0000000740a3', 'spannungsfrei', 'Fremd')$$,
  '42501', null, 'Keine Pflege für Aufgaben anderer Programme');
select is_empty($$select 1 from kontrollschritt_protokoll where field_job_type_id = '00000000-0000-0000-0000-0000000740a3'$$,
  'Trainer:in liest kein Protokoll fremder Aufgaben');
select isnt_empty($$select 1 from kontrollschritt_protokoll where field_job_type_id = '00000000-0000-0000-0000-0000000740a1'$$,
  'Trainer:in liest das Protokoll ihrer Aufgaben');

select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000074002', 'role', 'authenticated')::text, true);
select lives_ok(
  $$select fn_kontrollschritt_anlegen(gen_random_uuid(), '00000000-0000-0000-0000-0000000740a3', 'spannungsfrei', 'Von AfCJ')$$,
  'AfCJ admin pflegt alle Aufgaben');

-- ------------------------------------------------------------
-- K.-o.: zurück vor Kontrollieren leert die Fassung
-- ------------------------------------------------------------
reset role;
update field_job set phase = 'informieren' where id = '00000000-0000-0000-0000-000000074081';
select is((select kontrollschritte_fassung from field_job where id = '00000000-0000-0000-0000-000000074081'), null,
  'Zurück vor Kontrollieren (K.-o.) leert die Fassung');

-- ------------------------------------------------------------
-- „Ohne Prüfung“: kein Messen, keine Freigabe zum Zuschalten, kein Prüfprotokoll
-- ------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000074003', 'role', 'authenticated')::text, true);
select is(fn_kontrollschritt_vorlage_waehlen('00000000-0000-0000-0000-0000000740a2', (select id from pruefprotokoll where kennung = 'ohne-pruefung')), 0,
  '„Ohne Prüfung“ legt keine Schritte an');
reset role;
update field_job set phase = 'kontrollieren', praxisflow = '{"version": 2, "rueckblick_am": "2099-01-10T10:00:00Z"}'
 where id = '00000000-0000-0000-0000-000000074083';
select is((select kontrollschritte_fassung ->> 'art' from field_job where id = '00000000-0000-0000-0000-000000074083'), 'ohne_pruefung',
  'Fassung „Ohne Prüfung“');
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000074001', 'role', 'authenticated')::text, true);
select throws_ok(
  $$select fn_praxis_freigabe_anfragen('00000000-0000-0000-0000-000000074083', 'zuschalten')$$,
  '23514', 'Bei diesem Praxisauftrag gibt es keine Freigabe zum Zuschalten',
  'Ohne Schritt unter Spannung keine Anfrage zum Zuschalten (SR-65)');
select is(fn_praxis_weiter('00000000-0000-0000-0000-000000074083', 'kontrollieren'), 'bewerten',
  'Kontrollieren endet ohne Messen und ohne Prüfprotokoll, nur mit Rückblick');
select is(fn_praxis_weiter('00000000-0000-0000-0000-000000074083', 'bewerten'), 'reflexion',
  'Bewerten braucht keine Deutungen');

select * from finish();
rollback;
