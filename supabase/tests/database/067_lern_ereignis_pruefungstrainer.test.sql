-- 067_lern_ereignis_pruefungstrainer.test.sql
-- SR-118 (Migration 0103, Einstieg „leiste“ seit 0110): „Prüfungstrainer geöffnet“ mit Einstieg, ohne Inhalte.
-- Geprüft: Melden mit Einstieg, Doppelklick zählt einmal, Lernende lesen
-- nichts, unbekannter Einstieg abgelehnt, Kohorte ohne Prüfungstrainer und
-- Team ohne Speichern, Löschweg mit der Person.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(9);

-- ------------------------------------------------------------
-- Fixtures (als Superuser), Kennungen …067xxx
-- L1, L2 Kohorte K1 (Programm P1), L3 Kohorte K2 (Programm P2), ADM AfCJ admin.
-- K1 mit Prüfungstrainer, K2 ohne.
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000067001', 'pt-l1@example.test'),
  ('00000000-0000-0000-0000-000000067002', 'pt-l2@example.test'),
  ('00000000-0000-0000-0000-000000067003', 'pt-l3@example.test'),
  ('00000000-0000-0000-0000-000000067006', 'pt-adm@example.test');

insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000067011', 'Betrieb A', 'employer', 'aktiv'),
  ('00000000-0000-0000-0000-000000067013', 'AfCJ', 'afcj', 'aktiv');

insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000067001', 'pt-l1@example.test', 'Lernende Eins', 'pt_l1', 'DE'),
  ('00000000-0000-0000-0000-000000067002', 'pt-l2@example.test', 'Lernende Zwei', 'pt_l2', 'DE'),
  ('00000000-0000-0000-0000-000000067003', 'pt-l3@example.test', 'Lernende Drei', 'pt_l3', 'DE'),
  ('00000000-0000-0000-0000-000000067006', 'pt-adm@example.test', 'Admin', 'pt_adm', 'DE');

insert into org_membership (person_id, organisation_id) values
  ('00000000-0000-0000-0000-000000067001', '00000000-0000-0000-0000-000000067011'),
  ('00000000-0000-0000-0000-000000067002', '00000000-0000-0000-0000-000000067011'),
  ('00000000-0000-0000-0000-000000067003', '00000000-0000-0000-0000-000000067011'),
  ('00000000-0000-0000-0000-000000067006', '00000000-0000-0000-0000-000000067013');

insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000067001', '00000000-0000-0000-0000-000000067011', 'learner'),
  ('00000000-0000-0000-0000-000000067002', '00000000-0000-0000-0000-000000067011', 'learner'),
  ('00000000-0000-0000-0000-000000067003', '00000000-0000-0000-0000-000000067011', 'learner'),
  ('00000000-0000-0000-0000-000000067006', '00000000-0000-0000-0000-000000067013', 'afcj_admin');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000067021', 'Programm 1', 'PT-P1', 'published'),
  ('00000000-0000-0000-0000-000000067022', 'Programm 2', 'PT-P2', 'published');

insert into cohort (id, programme_id, name, start_datum, pruefungstrainer_ab) values
  ('00000000-0000-0000-0000-000000067051', '00000000-0000-0000-0000-000000067021', 'K1', '2027-01-04', '2027-01-04'),
  ('00000000-0000-0000-0000-000000067052', '00000000-0000-0000-0000-000000067022', 'K2', '2027-01-04', null);

insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000067061', '00000000-0000-0000-0000-000000067011', '00000000-0000-0000-0000-000000067001', '00000000-0000-0000-0000-000000067051', 'aktiv'),
  ('00000000-0000-0000-0000-000000067062', '00000000-0000-0000-0000-000000067011', '00000000-0000-0000-0000-000000067002', '00000000-0000-0000-0000-000000067051', 'aktiv'),
  ('00000000-0000-0000-0000-000000067063', '00000000-0000-0000-0000-000000067011', '00000000-0000-0000-0000-000000067003', '00000000-0000-0000-0000-000000067052', 'aktiv');

-- ------------------------------------------------------------
-- L1 (K1, mit Prüfungstrainer)
-- ------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000067001', 'role', 'authenticated')::text, true);

select lives_ok($$select fn_lern_ereignis_pruefungstrainer('home')$$, 'Prüfungstrainer geöffnet: L1 meldet Einstieg Home');
select lives_ok($$select fn_lern_ereignis_pruefungstrainer('home')$$, 'Prüfungstrainer geöffnet: Doppelklick ist kein Fehler');
select lives_ok($$select fn_lern_ereignis_pruefungstrainer('abschlusstest')$$, 'Prüfungstrainer geöffnet: anderer Einstieg zählt');
select lives_ok($$select fn_lern_ereignis_pruefungstrainer('leiste')$$, 'Prüfungstrainer geöffnet: Einstieg Lernhilfen-Leiste (SR-107)');
select is_empty($$select 1 from lern_ereignis$$, 'Prüfungstrainer geöffnet: Lernende lesen keine Ereignisse');
select throws_ok($$select fn_lern_ereignis_pruefungstrainer('Startseite mit Text')$$,
  '22023', null, 'Prüfungstrainer geöffnet: unbekannter Einstieg wird abgelehnt');

-- L3 (K2 ohne Prüfungstrainer) und Team: kein Fehler, nichts gespeichert
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000067003', 'role', 'authenticated')::text, true);
select fn_lern_ereignis_pruefungstrainer('stundenplan');
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000067006', 'role', 'authenticated')::text, true);
select fn_lern_ereignis_pruefungstrainer('stundenplan');

reset role;
select results_eq(
  $$select learner_id::text, ziel from lern_ereignis
    where art = 'pruefungstrainer_geoeffnet' and learner_id::text like '00000000-0000-0000-0000-000000067%' order by ziel$$,
  $$values ('00000000-0000-0000-0000-000000067001', 'abschlusstest'), ('00000000-0000-0000-0000-000000067001', 'home'),
           ('00000000-0000-0000-0000-000000067001', 'leiste')$$,
  'Prüfungstrainer geöffnet: genau drei Zeilen von L1, keine ohne Prüfungstrainer, keine vom Team');

select throws_ok(
  $$insert into lern_ereignis (organisation_id, learner_id, art, ziel)
    values ('00000000-0000-0000-0000-000000067011', '00000000-0000-0000-0000-000000067001', 'pruefungstrainer_geoeffnet', 'chat')$$,
  '23514', null, 'Prüfungstrainer geöffnet: nur bekannte Einstiege erlaubt');

delete from person where id = '00000000-0000-0000-0000-000000067001';
select is_empty($$select 1 from lern_ereignis where learner_id = '00000000-0000-0000-0000-000000067001'$$,
  'Prüfungstrainer geöffnet: Löschweg entfernt die Ereignisse mit der Person');
select * from finish();
rollback;
