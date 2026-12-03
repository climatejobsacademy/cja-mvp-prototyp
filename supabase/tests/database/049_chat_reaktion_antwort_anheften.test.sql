-- 049_chat_reaktion_antwort_anheften.test.sql
-- SR-106 (0078): Reaktionen, Antworten und angeheftete Nachricht im
-- Kohorten-Chat (SR-83, 0050). Fixtures wie 024_kohorten_chat.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(44);

-- ------------------------------------------------------------
-- Fixtures (als Superuser), Aufbau wie 024: L1, L2 (K1 aktiv), L3 (K2 aktiv),
-- L4 (K1 abgeschlossen), A1 AfCJ admin, T1 Trainer:in in K1, T2 nur in K2
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000049001', 'cr-l1@example.test'),
  ('00000000-0000-0000-0000-000000049002', 'cr-l2@example.test'),
  ('00000000-0000-0000-0000-000000049003', 'cr-l3@example.test'),
  ('00000000-0000-0000-0000-000000049004', 'cr-l4@example.test'),
  ('00000000-0000-0000-0000-000000049005', 'cr-l5@example.test'),
  ('00000000-0000-0000-0000-000000049006', 'cr-l6@example.test'),
  ('00000000-0000-0000-0000-000000049007', 'cr-admin@example.test'),
  ('00000000-0000-0000-0000-000000049008', 'cr-t1@example.test'),
  ('00000000-0000-0000-0000-000000049009', 'cr-t2@example.test');

insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000049011', 'Betrieb A', 'employer', 'aktiv'),
  ('00000000-0000-0000-0000-000000049012', 'Betrieb B', 'employer', 'aktiv'),
  ('00000000-0000-0000-0000-000000049013', 'AfCJ', 'afcj', 'aktiv');

insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000049001', 'cr-l1@example.test', 'Lea Maria Muster', 'cr_l1', 'DE'),
  ('00000000-0000-0000-0000-000000049002', 'cr-l2@example.test', 'Bert Beispiel', 'cr_l2', 'DE'),
  ('00000000-0000-0000-0000-000000049003', 'cr-l3@example.test', 'Andere Kohorte', 'cr_l3', 'DE'),
  ('00000000-0000-0000-0000-000000049004', 'cr-l4@example.test', 'Fertig Absolviert', 'cr_l4', 'DE'),
  ('00000000-0000-0000-0000-000000049005', 'cr-l5@example.test', 'Abbruch Ex', 'cr_l5', 'DE'),
  ('00000000-0000-0000-0000-000000049006', 'cr-l6@example.test', 'Ohne Chat', 'cr_l6', 'DE'),
  ('00000000-0000-0000-0000-000000049007', 'cr-admin@example.test', 'Admin Team', 'cr_admin', 'DE'),
  ('00000000-0000-0000-0000-000000049008', 'cr-t1@example.test', 'Trainer Eins', 'cr_t1', 'DE'),
  ('00000000-0000-0000-0000-000000049009', 'cr-t2@example.test', 'Trainer Zwei', 'cr_t2', 'DE');

insert into org_membership (person_id, organisation_id) values
  ('00000000-0000-0000-0000-000000049001', '00000000-0000-0000-0000-000000049011'),
  ('00000000-0000-0000-0000-000000049002', '00000000-0000-0000-0000-000000049012'),
  ('00000000-0000-0000-0000-000000049003', '00000000-0000-0000-0000-000000049011'),
  ('00000000-0000-0000-0000-000000049004', '00000000-0000-0000-0000-000000049011'),
  ('00000000-0000-0000-0000-000000049005', '00000000-0000-0000-0000-000000049011'),
  ('00000000-0000-0000-0000-000000049006', '00000000-0000-0000-0000-000000049011'),
  ('00000000-0000-0000-0000-000000049007', '00000000-0000-0000-0000-000000049013'),
  ('00000000-0000-0000-0000-000000049008', '00000000-0000-0000-0000-000000049013'),
  ('00000000-0000-0000-0000-000000049009', '00000000-0000-0000-0000-000000049013');

insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000049001', '00000000-0000-0000-0000-000000049011', 'learner'),
  ('00000000-0000-0000-0000-000000049002', '00000000-0000-0000-0000-000000049012', 'learner'),
  ('00000000-0000-0000-0000-000000049003', '00000000-0000-0000-0000-000000049011', 'learner'),
  ('00000000-0000-0000-0000-000000049004', '00000000-0000-0000-0000-000000049011', 'learner'),
  ('00000000-0000-0000-0000-000000049005', '00000000-0000-0000-0000-000000049011', 'learner'),
  ('00000000-0000-0000-0000-000000049006', '00000000-0000-0000-0000-000000049011', 'learner'),
  ('00000000-0000-0000-0000-000000049007', '00000000-0000-0000-0000-000000049013', 'afcj_admin'),
  ('00000000-0000-0000-0000-000000049008', '00000000-0000-0000-0000-000000049013', 'trainer'),
  ('00000000-0000-0000-0000-000000049009', '00000000-0000-0000-0000-000000049013', 'trainer');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000049021', 'Programm', 'CR-P1', 'published');

insert into course (id, programme_id, name, typ, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000049031', '00000000-0000-0000-0000-000000049021', 'Kurs', 'synchron', 1, 'published');

insert into cohort (id, programme_id, name, start_datum, chat_aktiv) values
  ('00000000-0000-0000-0000-000000049051', '00000000-0000-0000-0000-000000049021', 'K1', '2026-11-02', true),
  ('00000000-0000-0000-0000-000000049052', '00000000-0000-0000-0000-000000049021', 'K2', '2026-11-02', true),
  ('00000000-0000-0000-0000-000000049053', '00000000-0000-0000-0000-000000049021', 'K3', '2026-11-02', false);

insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000049061', '00000000-0000-0000-0000-000000049011', '00000000-0000-0000-0000-000000049001', '00000000-0000-0000-0000-000000049051', 'aktiv'),
  ('00000000-0000-0000-0000-000000049062', '00000000-0000-0000-0000-000000049012', '00000000-0000-0000-0000-000000049002', '00000000-0000-0000-0000-000000049051', 'aktiv'),
  ('00000000-0000-0000-0000-000000049063', '00000000-0000-0000-0000-000000049011', '00000000-0000-0000-0000-000000049003', '00000000-0000-0000-0000-000000049052', 'aktiv'),
  ('00000000-0000-0000-0000-000000049064', '00000000-0000-0000-0000-000000049011', '00000000-0000-0000-0000-000000049004', '00000000-0000-0000-0000-000000049051', 'abgeschlossen'),
  ('00000000-0000-0000-0000-000000049065', '00000000-0000-0000-0000-000000049011', '00000000-0000-0000-0000-000000049005', '00000000-0000-0000-0000-000000049051', 'abgebrochen'),
  ('00000000-0000-0000-0000-000000049066', '00000000-0000-0000-0000-000000049011', '00000000-0000-0000-0000-000000049006', '00000000-0000-0000-0000-000000049053', 'aktiv');

-- T1 hält einen Live-Termin in K1, T2 nur in K2.
insert into live_session (id, course_id, datum, start, ende, trainer_id) values
  ('00000000-0000-0000-0000-000000049071', '00000000-0000-0000-0000-000000049031', '2026-11-03', '09:00', '12:00', '00000000-0000-0000-0000-000000049008'),
  ('00000000-0000-0000-0000-000000049072', '00000000-0000-0000-0000-000000049031', '2026-11-03', '13:00', '16:00', '00000000-0000-0000-0000-000000049009');
insert into schedule_entry (organisation_id, datum, art, reihenfolge, cohort_id, enrolment_id, live_session_id, field_job_id) values
  ('00000000-0000-0000-0000-000000049011', '2026-11-03', 'live', 1, '00000000-0000-0000-0000-000000049051', null, '00000000-0000-0000-0000-000000049071', null),
  ('00000000-0000-0000-0000-000000049011', '2026-11-03', 'live', 2, '00000000-0000-0000-0000-000000049052', null, '00000000-0000-0000-0000-000000049072', null);


-- Nachrichten (als Superuser, person_id gesetzt)
insert into chat_nachricht (id, cohort_id, kanal, person_id, text) values
  ('00000000-0000-0000-0000-0000000490a1', '00000000-0000-0000-0000-000000049051', 'treffpunkt', '00000000-0000-0000-0000-000000049001', 'Wer lernt morgen mit?'),
  ('00000000-0000-0000-0000-0000000490a2', '00000000-0000-0000-0000-000000049051', 'treffpunkt', '00000000-0000-0000-0000-000000049002', 'Ich bin dabei'),
  ('00000000-0000-0000-0000-0000000490a4', '00000000-0000-0000-0000-000000049051', 'ankuendigungen', '00000000-0000-0000-0000-000000049008', 'Morgen 9 Uhr Live'),
  ('00000000-0000-0000-0000-0000000490a5', '00000000-0000-0000-0000-000000049052', 'treffpunkt', '00000000-0000-0000-0000-000000049003', 'Andere Kohorte');

-- ------------------------------------------------------------
-- Schema und Funktionsrechte
-- ------------------------------------------------------------
select has_table('public', 'chat_reaktion', 'chat_reaktion existiert');
select has_column('public', 'chat_nachricht', 'antwort_auf_id', 'chat_nachricht.antwort_auf_id existiert');
select has_column('public', 'chat_nachricht', 'angeheftet_am', 'chat_nachricht.angeheftet_am existiert');
select is(has_function_privilege('anon', 'fn_chat_reagieren(uuid, text)', 'execute'), false, 'anon darf fn_chat_reagieren nicht ausführen');
select is(has_function_privilege('anon', 'fn_chat_reaktionen(uuid[])', 'execute'), false, 'anon darf fn_chat_reaktionen nicht ausführen');
select is(has_function_privilege('anon', 'fn_chat_anheften(uuid, boolean)', 'execute'), false, 'anon darf fn_chat_anheften nicht ausführen');
select is(has_table_privilege('anon', 'chat_reaktion', 'select'), false, 'anon darf chat_reaktion nicht lesen');

-- ------------------------------------------------------------
-- Als L1 (K1 aktiv)
-- ------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000049001', 'role', 'authenticated')::text, true);
select is(fn_chat_reagieren('00000000-0000-0000-0000-0000000490a2', 'daumen'), true, 'Lernende reagieren auf eine Nachricht ihrer Kohorte');
select is(fn_chat_reagieren('00000000-0000-0000-0000-0000000490a2', 'daumen'), false, 'Erneutes Setzen nimmt die Reaktion zurück');
select is(fn_chat_reagieren('00000000-0000-0000-0000-0000000490a2', 'daumen'), true, 'Reaktion wieder gesetzt');
select is(fn_chat_reagieren('00000000-0000-0000-0000-0000000490a2', 'ich_auch'), true, 'Zweite Art an derselben Nachricht');
select is(fn_chat_reagieren('00000000-0000-0000-0000-0000000490a4', 'danke'), true, 'Lernende reagieren auch in Ankündigungen');
select throws_ok($$select fn_chat_reagieren('00000000-0000-0000-0000-0000000490a2', 'herz')$$, '22023', null, 'Unbekannte Reaktion wird abgelehnt');
select throws_ok($$select fn_chat_reagieren('00000000-0000-0000-0000-0000000490a5', 'daumen')$$, 'P0002', null, 'Keine Reaktion auf Nachrichten einer fremden Kohorte');
select throws_ok($$insert into chat_reaktion (nachricht_id, person_id, art) values ('00000000-0000-0000-0000-0000000490a1', '00000000-0000-0000-0000-000000049001', 'danke')$$, '42501', null, 'Reaktionen lassen sich nicht direkt schreiben');
select lives_ok(
  $$insert into chat_nachricht (id, cohort_id, kanal, text, antwort_auf_id)
    values ('00000000-0000-0000-0000-0000000490a3', '00000000-0000-0000-0000-000000049051', 'treffpunkt', 'Super, 14 Uhr?', '00000000-0000-0000-0000-0000000490a2')$$,
  'Antwort auf eine Nachricht im Treffpunkt');
select is((select antwort_auf_id::text from chat_nachricht where id = '00000000-0000-0000-0000-0000000490a3'), '00000000-0000-0000-0000-0000000490a2', 'Antwort verweist auf die Vorlage');
select throws_ok(
  $$insert into chat_nachricht (cohort_id, kanal, text, antwort_auf_id) values ('00000000-0000-0000-0000-000000049051', 'treffpunkt', 'x', '00000000-0000-0000-0000-0000000490a5')$$,
  'P0002', null, 'Keine Antwort auf eine Nachricht einer fremden Kohorte');
select throws_ok(
  $$insert into chat_nachricht (cohort_id, kanal, text, antwort_auf_id) values ('00000000-0000-0000-0000-000000049051', 'treffpunkt', 'x', '00000000-0000-0000-0000-0000000490a4')$$,
  'P0002', null, 'Keine Antwort im Treffpunkt auf eine Ankündigung');
select throws_ok($$select fn_chat_anheften('00000000-0000-0000-0000-0000000490a1', true)$$, '42501', null, 'Lernende können nicht anheften');
select throws_ok($$update chat_nachricht set angeheftet_am = now() where id = '00000000-0000-0000-0000-0000000490a1'$$, '42501', null, 'angeheftet_am lässt sich nicht direkt setzen');

-- ------------------------------------------------------------
-- Als L2 (K1 aktiv, Betrieb B)
-- ------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000049002', 'role', 'authenticated')::text, true);
select is(fn_chat_reagieren('00000000-0000-0000-0000-0000000490a2', 'daumen'), true, 'L2 reagiert auf dieselbe Nachricht');
select is((select count(*)::int from chat_reaktion), 1, 'L2 liest nur die eigenen Reaktionen');
select is(
  (select anzahl || ' ' || eigene from fn_chat_reaktionen(array['00000000-0000-0000-0000-0000000490a2'::uuid]) where art = 'daumen'),
  '2 true',
  'Summe je Art ohne Personen, eigene markiert');
select is(
  (select anzahl || ' ' || eigene from fn_chat_reaktionen(array['00000000-0000-0000-0000-0000000490a2'::uuid]) where art = 'ich_auch'),
  '1 false',
  'Fremde Reaktion zählt mit, ist nicht als eigene markiert');

-- ------------------------------------------------------------
-- Als L3 (K2, andere Kohorte)
-- ------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000049003', 'role', 'authenticated')::text, true);
select is((select count(*)::int from fn_chat_reaktionen(array['00000000-0000-0000-0000-0000000490a2'::uuid])), 0, 'Andere Kohorte sieht keine Summen');
select throws_ok($$select fn_chat_reagieren('00000000-0000-0000-0000-0000000490a2', 'daumen')$$, 'P0002', null, 'Andere Kohorte kann nicht reagieren');

-- ------------------------------------------------------------
-- Als L4 (K1 abgeschlossen)
-- ------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000049004', 'role', 'authenticated')::text, true);
select is((select count(*)::int from fn_chat_reaktionen(array['00000000-0000-0000-0000-0000000490a2'::uuid])), 2, 'Abgeschlossene lesen die Summen');
select throws_ok($$select fn_chat_reagieren('00000000-0000-0000-0000-0000000490a2', 'danke')$$, '42501', null, 'Abgeschlossene reagieren nicht mehr');

-- ------------------------------------------------------------
-- Als T2 (Trainer:in nur in K2)
-- ------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000049009', 'role', 'authenticated')::text, true);
select throws_ok($$select fn_chat_anheften('00000000-0000-0000-0000-0000000490a1', true)$$, '42501', null, 'Trainer:in ohne Termin in der Kohorte heftet nicht an');

-- ------------------------------------------------------------
-- Als T1 (Trainer:in in K1)
-- ------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000049008', 'role', 'authenticated')::text, true);
select lives_ok($$select fn_chat_anheften('00000000-0000-0000-0000-0000000490a1', true)$$, 'Trainer:in der Kohorte heftet eine Nachricht von Lernenden an');
select ok((select angeheftet_am is not null from chat_nachricht where id = '00000000-0000-0000-0000-0000000490a1'), 'Nachricht ist angeheftet');
select lives_ok($$select fn_chat_anheften('00000000-0000-0000-0000-0000000490a2', true)$$, 'Zweite Nachricht im selben Kanal anheften');
select is(
  (select string_agg(id::text, ',') from chat_nachricht where cohort_id = '00000000-0000-0000-0000-000000049051' and kanal = 'treffpunkt' and angeheftet_am is not null),
  '00000000-0000-0000-0000-0000000490a2',
  'Je Kanal höchstens eine angeheftete Nachricht, die neue ersetzt die alte');
select lives_ok($$select fn_chat_anheften('00000000-0000-0000-0000-0000000490a4', true)$$, 'Ankündigung im anderen Kanal zusätzlich anheften');
select is((select count(*)::int from chat_nachricht where cohort_id = '00000000-0000-0000-0000-000000049051' and angeheftet_am is not null), 2, 'Je Kanal eine: zwei angeheftet');
select lives_ok($$select fn_chat_nachricht_loeschen('00000000-0000-0000-0000-0000000490a2')$$, 'Trainer:in löscht die angeheftete Nachricht');
select ok((select angeheftet_am is null from chat_nachricht where id = '00000000-0000-0000-0000-0000000490a2'), 'Gelöschte Nachricht ist nicht mehr angeheftet');
select is((select text from chat_nachricht where id = '00000000-0000-0000-0000-0000000490a3'), 'Super, 14 Uhr?', 'Antwort bleibt stehen, wenn die Vorlage gelöscht ist');

reset role;
select is((select count(*)::int from chat_reaktion where nachricht_id = '00000000-0000-0000-0000-0000000490a2'), 0, 'Reaktionen einer gelöschten Nachricht sind entfernt');

-- ------------------------------------------------------------
-- Als A1 (AfCJ admin)
-- ------------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000049007', 'role', 'authenticated')::text, true);
select lives_ok($$select fn_chat_anheften('00000000-0000-0000-0000-0000000490a4', false)$$, 'Team löst eine angeheftete Nachricht');
select ok((select angeheftet_am is null from chat_nachricht where id = '00000000-0000-0000-0000-0000000490a4'), 'Ankündigung ist nicht mehr angeheftet');

reset role;
select lives_ok($$delete from auth.users where id = '00000000-0000-0000-0000-000000049001'$$, 'Account wird gelöscht');
select is((select count(*)::int from chat_reaktion where person_id = '00000000-0000-0000-0000-000000049001'), 0, 'Reaktionen der gelöschten Person sind weg');

select * from finish();
rollback;
