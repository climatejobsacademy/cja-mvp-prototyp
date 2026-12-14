-- 057_lern_ereignis_vokabel.test.sql
-- SR-24 Ergänzung A (Migration 0092): „Vokabel geöffnet“ ohne Inhalte.
-- Geprüft: Melden über die Funktion mit Wort und Ort, Doppelklick zählt einmal,
-- Lernende lesen nichts, kein direktes Schreiben, Wort eines fremden Programms
-- und Team-Vorschau ohne Speichern, falscher Ort abgelehnt, Löschweg mit
-- Person und Wort.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(11);

-- ------------------------------------------------------------
-- Fixtures (als Superuser), Kennungen …057xxx
-- L1, L2 Kohorte K1 (Programm P1), L3 Kohorte K2 (Programm P2), ADM AfCJ admin.
-- Wort V1 (P1), Wort V2 (P2).
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000057001', 'lv-l1@example.test'),
  ('00000000-0000-0000-0000-000000057002', 'lv-l2@example.test'),
  ('00000000-0000-0000-0000-000000057003', 'lv-l3@example.test'),
  ('00000000-0000-0000-0000-000000057006', 'lv-adm@example.test');

insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000057011', 'Betrieb A', 'employer', 'aktiv'),
  ('00000000-0000-0000-0000-000000057013', 'AfCJ', 'afcj', 'aktiv');

insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000057001', 'lv-l1@example.test', 'Lernende Eins', 'lv_l1', 'DE'),
  ('00000000-0000-0000-0000-000000057002', 'lv-l2@example.test', 'Lernende Zwei', 'lv_l2', 'DE'),
  ('00000000-0000-0000-0000-000000057003', 'lv-l3@example.test', 'Lernende Drei', 'lv_l3', 'DE'),
  ('00000000-0000-0000-0000-000000057006', 'lv-adm@example.test', 'Admin', 'lv_adm', 'DE');

insert into org_membership (person_id, organisation_id) values
  ('00000000-0000-0000-0000-000000057001', '00000000-0000-0000-0000-000000057011'),
  ('00000000-0000-0000-0000-000000057002', '00000000-0000-0000-0000-000000057011'),
  ('00000000-0000-0000-0000-000000057003', '00000000-0000-0000-0000-000000057011'),
  ('00000000-0000-0000-0000-000000057006', '00000000-0000-0000-0000-000000057013');

insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000057001', '00000000-0000-0000-0000-000000057011', 'learner'),
  ('00000000-0000-0000-0000-000000057002', '00000000-0000-0000-0000-000000057011', 'learner'),
  ('00000000-0000-0000-0000-000000057003', '00000000-0000-0000-0000-000000057011', 'learner'),
  ('00000000-0000-0000-0000-000000057006', '00000000-0000-0000-0000-000000057013', 'afcj_admin');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000057021', 'Programm 1', 'LV-P1', 'published'),
  ('00000000-0000-0000-0000-000000057022', 'Programm 2', 'LV-P2', 'published');

insert into vokabel (id, programme_id, kennung, wort, erklaerung, beispiel) values
  ('00000000-0000-0000-0000-0000000570c1', '00000000-0000-0000-0000-000000057021', 'V1', 'der Ständer', 'Der feste Teil im Motor.', 'Der Ständer steht still.'),
  ('00000000-0000-0000-0000-0000000570c2', '00000000-0000-0000-0000-000000057022', 'V2', 'der Läufer', 'Der drehende Teil im Motor.', 'Der Läufer dreht sich.');

insert into cohort (id, programme_id, name, start_datum) values
  ('00000000-0000-0000-0000-000000057051', '00000000-0000-0000-0000-000000057021', 'K1', '2027-01-04'),
  ('00000000-0000-0000-0000-000000057052', '00000000-0000-0000-0000-000000057022', 'K2', '2027-01-04');

insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000057061', '00000000-0000-0000-0000-000000057011', '00000000-0000-0000-0000-000000057001', '00000000-0000-0000-0000-000000057051', 'aktiv'),
  ('00000000-0000-0000-0000-000000057062', '00000000-0000-0000-0000-000000057011', '00000000-0000-0000-0000-000000057002', '00000000-0000-0000-0000-000000057051', 'aktiv'),
  ('00000000-0000-0000-0000-000000057063', '00000000-0000-0000-0000-000000057011', '00000000-0000-0000-0000-000000057003', '00000000-0000-0000-0000-000000057052', 'aktiv');

-- ------------------------------------------------------------
-- L1
-- ------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000057001', 'role', 'authenticated')::text, true);

select lives_ok($$select fn_lern_ereignis_vokabel('00000000-0000-0000-0000-0000000570c1', 'uebung')$$,
  'Vokabel geöffnet: L1 meldet ein Wort des eigenen Programms');
select lives_ok($$select fn_lern_ereignis_vokabel('00000000-0000-0000-0000-0000000570c1', 'uebung')$$,
  'Vokabel geöffnet: Doppelklick ist kein Fehler');
select is_empty($$select 1 from lern_ereignis$$, 'Vokabel geöffnet: Lernende lesen keine Ereignisse');
select throws_ok($$select fn_lern_ereignis_vokabel('00000000-0000-0000-0000-0000000570c1', 'Übung mit Text')$$,
  '22023', null, 'Vokabel geöffnet: Ort mit Text wird abgelehnt');
select lives_ok($$select fn_lern_ereignis_vokabel('00000000-0000-0000-0000-0000000570c2', 'uebung')$$,
  'Vokabel geöffnet: Wort eines fremden Programms ist kein Fehler, wird aber nicht gespeichert');
select throws_ok(
  $$insert into lern_ereignis (organisation_id, learner_id, art, vokabel_id, ziel)
    values ('00000000-0000-0000-0000-000000057011', '00000000-0000-0000-0000-000000057001', 'vokabel_geoeffnet', '00000000-0000-0000-0000-0000000570c1', 'uebung')$$,
  '42501', null, 'Vokabel geöffnet: kein direktes Schreiben, nur über die Funktion');

-- Team-Vorschau
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000057006', 'role', 'authenticated')::text, true);
select lives_ok($$select fn_lern_ereignis_vokabel('00000000-0000-0000-0000-0000000570c1', 'lektion')$$,
  'Vokabel geöffnet: AfCJ admin ohne Einschreibung, kein Fehler');

reset role;
select results_eq(
  $$select learner_id::text, vokabel_id::text, ziel, (lesson_id is null and modul_id is null) from lern_ereignis where art = 'vokabel_geoeffnet'$$,
  $$values ('00000000-0000-0000-0000-000000057001', '00000000-0000-0000-0000-0000000570c1', 'uebung', true)$$,
  'Vokabel geöffnet: genau eine Zeile (L1, V1, uebung), kein fremdes Programm, keine Vorschau');

-- ------------------------------------------------------------
-- Löschweg
-- ------------------------------------------------------------
delete from vokabel where id = '00000000-0000-0000-0000-0000000570c1';
select is_empty($$select 1 from lern_ereignis where art = 'vokabel_geoeffnet'$$,
  'Vokabel geöffnet: Löschweg entfernt das Ereignis mit dem Wort');

set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000057003', 'role', 'authenticated')::text, true);
select lives_ok($$select fn_lern_ereignis_vokabel('00000000-0000-0000-0000-0000000570c2', 'chat')$$, 'Vokabel geöffnet: L3 meldet ein Wort');
reset role;
delete from person where id = '00000000-0000-0000-0000-000000057003';
select is_empty($$select 1 from lern_ereignis where learner_id = '00000000-0000-0000-0000-000000057003'$$,
  'Vokabel geöffnet: Löschweg entfernt das Ereignis mit der Person');
select * from finish();
rollback;
