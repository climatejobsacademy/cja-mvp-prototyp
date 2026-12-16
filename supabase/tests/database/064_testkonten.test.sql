-- 064_testkonten.test.sql
-- Migration 0100: Testkonten zählen in Kohorten mit echten Lernenden nicht
-- mit (Trainer-Bereich, „Mit wem du lernst“, Chat). In einer reinen
-- Testkohorte bleibt alles sichtbar; die eigene Ansicht ändert sich nie.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(16);

-- ------------------------------------------------------------
-- Fixtures (als Superuser)
-- 64001 Lernende A (K1, echt), 64002 Testkonto X (K1), 64003 Testkonto Y
-- (K2, reine Testkohorte), 64004 Trainer:in T (Termine in K1 und K2)
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000064001', 'tap64-a@example.test'),
  ('00000000-0000-0000-0000-000000064002', 'tap64-x@example.test'),
  ('00000000-0000-0000-0000-000000064003', 'tap64-y@example.test'),
  ('00000000-0000-0000-0000-000000064004', 'tap64-t@example.test');

insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000064011', 'Betrieb', 'employer', 'aktiv'),
  ('00000000-0000-0000-0000-000000064012', 'AfCJ', 'afcj', 'aktiv');

insert into person (id, email, name, username, sprache, testkonto) values
  ('00000000-0000-0000-0000-000000064001', 'tap64-a@example.test', 'Anna Lernend', 'tap64_a', 'DE', false),
  ('00000000-0000-0000-0000-000000064002', 'tap64-x@example.test', 'Xaver Test', 'tap64_x', 'DE', true),
  ('00000000-0000-0000-0000-000000064003', 'tap64-y@example.test', 'Yvonne Test', 'tap64_y', 'DE', true),
  ('00000000-0000-0000-0000-000000064004', 'tap64-t@example.test', 'Tina Trainer', 'tap64_t', 'DE', false);

insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000064001', '00000000-0000-0000-0000-000000064011', 'learner'),
  ('00000000-0000-0000-0000-000000064002', '00000000-0000-0000-0000-000000064011', 'learner'),
  ('00000000-0000-0000-0000-000000064003', '00000000-0000-0000-0000-000000064011', 'learner'),
  ('00000000-0000-0000-0000-000000064004', '00000000-0000-0000-0000-000000064012', 'trainer');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000064021', 'Programm', 'TAP-64', 'published');

insert into course (id, programme_id, name, typ, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000064031', '00000000-0000-0000-0000-000000064021', 'Live', 'synchron', 1, 'published');

insert into lesson (id, course_id, name, content_type, reihenfolge, status, chat_aktiv) values
  ('00000000-0000-0000-0000-0000000640b1', '00000000-0000-0000-0000-000000064031', 'L1', 'live', 1, 'published', true);

insert into cohort (id, programme_id, name, start_datum, chat_aktiv) values
  ('00000000-0000-0000-0000-000000064051', '00000000-0000-0000-0000-000000064021', 'K1', '2027-01-04', true),
  ('00000000-0000-0000-0000-000000064052', '00000000-0000-0000-0000-000000064021', 'K2 Test', '2027-01-04', true);

insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000064061', '00000000-0000-0000-0000-000000064011', '00000000-0000-0000-0000-000000064001', '00000000-0000-0000-0000-000000064051', 'aktiv'),
  ('00000000-0000-0000-0000-000000064062', '00000000-0000-0000-0000-000000064011', '00000000-0000-0000-0000-000000064002', '00000000-0000-0000-0000-000000064051', 'aktiv'),
  ('00000000-0000-0000-0000-000000064063', '00000000-0000-0000-0000-000000064011', '00000000-0000-0000-0000-000000064003', '00000000-0000-0000-0000-000000064052', 'aktiv');

insert into live_session (id, course_id, datum, start, ende, trainer_id) values
  ('00000000-0000-0000-0000-000000064071', '00000000-0000-0000-0000-000000064031', '2027-01-04', '08:00', '12:00', '00000000-0000-0000-0000-000000064004'),
  ('00000000-0000-0000-0000-000000064072', '00000000-0000-0000-0000-000000064031', '2027-01-04', '13:00', '16:00', '00000000-0000-0000-0000-000000064004');

insert into schedule_entry (organisation_id, datum, art, reihenfolge, cohort_id, live_session_id) values
  ('00000000-0000-0000-0000-000000064011', '2027-01-04', 'live', 1, '00000000-0000-0000-0000-000000064051', '00000000-0000-0000-0000-000000064071'),
  ('00000000-0000-0000-0000-000000064011', '2027-01-04', 'live', 2, '00000000-0000-0000-0000-000000064052', '00000000-0000-0000-0000-000000064072');

-- Fragen-Thread: A und X fragen unter L1 in K1.
insert into lektion_beitrag (id, lesson_id, cohort_id, person_id, text) values
  ('00000000-0000-0000-0000-0000000640c1', '00000000-0000-0000-0000-0000000640b1', '00000000-0000-0000-0000-000000064051', '00000000-0000-0000-0000-000000064001', 'Frage von A'),
  ('00000000-0000-0000-0000-0000000640c2', '00000000-0000-0000-0000-0000000640b1', '00000000-0000-0000-0000-000000064051', '00000000-0000-0000-0000-000000064002', 'Frage von X');

-- Chat: A und X schreiben im Treffpunkt von K1, X reagiert auf A.
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000064001', 'role', 'authenticated')::text, true);
insert into chat_nachricht (id, cohort_id, kanal, text)
  values ('00000000-0000-0000-0000-0000000640a1', '00000000-0000-0000-0000-000000064051', 'treffpunkt', 'Hallo von A');

select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000064002', 'role', 'authenticated')::text, true);
insert into chat_nachricht (id, cohort_id, kanal, text)
  values ('00000000-0000-0000-0000-0000000640a2', '00000000-0000-0000-0000-000000064051', 'treffpunkt', 'Test von X');
select fn_chat_reagieren('00000000-0000-0000-0000-0000000640a1', 'daumen');

-- ------------------------------------------------------------
-- Testkonto X selbst: sieht alles wie Lernende
-- ------------------------------------------------------------
select is((select count(*)::int from chat_nachricht where cohort_id = '00000000-0000-0000-0000-000000064051'), 2,
  'X sieht beide Nachrichten (eigene Ansicht unverändert)');
select is((select array_agg(person_id) from fn_meine_kohorte()),
  array['00000000-0000-0000-0000-000000064001'::uuid], 'X sieht A in „Mit wem du lernst“');
select is((select anzahl from fn_chat_reaktionen(array['00000000-0000-0000-0000-0000000640a1'::uuid])), 1,
  'X sieht die eigene Reaktion');
select is((select count(*)::int from lektion_beitrag where cohort_id = '00000000-0000-0000-0000-000000064051'), 2,
  'X sieht beide Fragen im Thread');

-- ------------------------------------------------------------
-- Echte Lernende A: Testkonto ist unsichtbar
-- ------------------------------------------------------------
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000064001', 'role', 'authenticated')::text, true);
select is((select array_agg(id) from chat_nachricht where cohort_id = '00000000-0000-0000-0000-000000064051'),
  array['00000000-0000-0000-0000-0000000640a1'::uuid], 'A sieht die Nachricht von X nicht');
select is((select anzahl from fn_chat_ungelesen('00000000-0000-0000-0000-000000064051') where kanal = 'treffpunkt'), 0,
  'die Nachricht von X zählt für A nicht als ungelesen');
select is((select count(*)::int from fn_meine_kohorte()), 0, 'A sieht X nicht in „Mit wem du lernst“');
select is((select count(*)::int from fn_chat_reaktionen(array['00000000-0000-0000-0000-0000000640a1'::uuid])), 0,
  'die Reaktion von X zählt für A nicht');
select is((select array_agg(id) from lektion_beitrag where cohort_id = '00000000-0000-0000-0000-000000064051'),
  array['00000000-0000-0000-0000-0000000640c1'::uuid], 'A sieht die Frage von X im Thread nicht');

-- ------------------------------------------------------------
-- Trainer:in T
-- ------------------------------------------------------------
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000064004', 'role', 'authenticated')::text, true);
select is((select array_agg(person_id) from fn_trainer_teilnehmende() where cohort_id = '00000000-0000-0000-0000-000000064051'),
  array['00000000-0000-0000-0000-000000064001'::uuid], 'T sieht in K1 nur A (Anwesenheit, Nachtrag, Lernende)');
select is((select array_agg(person_id) from fn_trainer_teilnehmende() where cohort_id = '00000000-0000-0000-0000-000000064052'),
  array['00000000-0000-0000-0000-000000064003'::uuid], 'T sieht Y in der reinen Testkohorte K2');
select is((select array_agg(learner_id order by learner_id) from fn_trainer_selbstlernen('2027-01-10')),
  array['00000000-0000-0000-0000-000000064001'::uuid, '00000000-0000-0000-0000-000000064003'::uuid],
  'Kennzahlen: A und Y, nicht X');
select is((select count(*)::int from chat_nachricht where cohort_id = '00000000-0000-0000-0000-000000064051'), 1,
  'T sieht die Nachricht von X nicht');

-- ------------------------------------------------------------
-- Rechte
-- ------------------------------------------------------------
reset role;
select ok(not has_column_privilege('authenticated', 'public.person', 'testkonto', 'update'),
  'niemand kann sich per API selbst zum Testkonto machen');
select ok(not has_function_privilege('anon', 'privat.fn_testkonto_ausblenden(uuid, uuid)', 'execute'),
  'anon darf die Hilfsfunktion nicht ausführen');
select is((select provolatile::text || prosecdef::text from pg_proc where proname = 'fn_testkonto_ausblenden'),
  'strue', 'stable und security definer');

select * from finish();
rollback;
