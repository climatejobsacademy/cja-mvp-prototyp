-- 070_nicht_freigeben.test.sql
-- SR-119, SR-92 (Karte „Freigaben im Backend statt Codewort“, Schritt C):
-- „Nicht freigeben“ mit optionalem Kommentar für Plan und Zuschalten. Danach
-- bleibt der Plan in Entscheiden bearbeitbar, die lernende Person fragt neu
-- an; jede Entscheidung bleibt mit Person, Zeitstempel und Kommentar erhalten
-- und ist nicht änderbar. Trainer:innen und AfCJ admin schreiben nicht in den
-- Plan. Anfragen und Entscheidungen erzeugen Ereignisse ohne Inhalte.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(32);

-- Fixtures wie 069 (Kennungen …070xxx): 70001 L1, 70002 L2, 70003 AfCJ admin,
-- 70004 T1 (J1–J3, J6), 70005 T2, 70006 T3 (nur Live-Termin), 70007 T4 (J4).
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000070001', 'nfg-1@example.test'),
  ('00000000-0000-0000-0000-000000070002', 'nfg-2@example.test'),
  ('00000000-0000-0000-0000-000000070003', 'nfg-3@example.test'),
  ('00000000-0000-0000-0000-000000070004', 'nfg-4@example.test'),
  ('00000000-0000-0000-0000-000000070005', 'nfg-5@example.test'),
  ('00000000-0000-0000-0000-000000070006', 'nfg-6@example.test'),
  ('00000000-0000-0000-0000-000000070007', 'nfg-7@example.test');

insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000070011', 'Betrieb', 'employer', 'aktiv'),
  ('00000000-0000-0000-0000-000000070012', 'AfCJ', 'afcj', 'aktiv');

insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000070001', 'nfg-1@example.test', 'Lernende 1', 'nfg_1', 'DE'),
  ('00000000-0000-0000-0000-000000070002', 'nfg-2@example.test', 'Lernende 2', 'nfg_2', 'DE'),
  ('00000000-0000-0000-0000-000000070003', 'nfg-3@example.test', 'Admin', 'nfg_3', 'DE'),
  ('00000000-0000-0000-0000-000000070004', 'nfg-4@example.test', 'Trainer 1', 'nfg_4', 'DE'),
  ('00000000-0000-0000-0000-000000070005', 'nfg-5@example.test', 'Trainer 2', 'nfg_5', 'DE'),
  ('00000000-0000-0000-0000-000000070006', 'nfg-6@example.test', 'Trainer 3', 'nfg_6', 'DE'),
  ('00000000-0000-0000-0000-000000070007', 'nfg-7@example.test', 'Trainer 4', 'nfg_7', 'DE');

insert into org_membership (person_id, organisation_id) values
  ('00000000-0000-0000-0000-000000070001', '00000000-0000-0000-0000-000000070011'),
  ('00000000-0000-0000-0000-000000070002', '00000000-0000-0000-0000-000000070011'),
  ('00000000-0000-0000-0000-000000070003', '00000000-0000-0000-0000-000000070012'),
  ('00000000-0000-0000-0000-000000070004', '00000000-0000-0000-0000-000000070012'),
  ('00000000-0000-0000-0000-000000070005', '00000000-0000-0000-0000-000000070012'),
  ('00000000-0000-0000-0000-000000070006', '00000000-0000-0000-0000-000000070012'),
  ('00000000-0000-0000-0000-000000070007', '00000000-0000-0000-0000-000000070012');

insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000070001', '00000000-0000-0000-0000-000000070011', 'learner'),
  ('00000000-0000-0000-0000-000000070002', '00000000-0000-0000-0000-000000070011', 'learner'),
  ('00000000-0000-0000-0000-000000070003', '00000000-0000-0000-0000-000000070012', 'afcj_admin'),
  ('00000000-0000-0000-0000-000000070004', '00000000-0000-0000-0000-000000070012', 'trainer'),
  ('00000000-0000-0000-0000-000000070005', '00000000-0000-0000-0000-000000070012', 'trainer'),
  ('00000000-0000-0000-0000-000000070006', '00000000-0000-0000-0000-000000070012', 'trainer'),
  ('00000000-0000-0000-0000-000000070007', '00000000-0000-0000-0000-000000070012', 'trainer');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000070021', 'Programm', 'NFG-70', 'published');
insert into course (id, programme_id, name, typ, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000070031', '00000000-0000-0000-0000-000000070021', 'Kurs', 'synchron', 1, 'published');
insert into pruefprotokoll (id, kennung, titel, status) values
  ('00000000-0000-0000-0000-000000070035', 'nfg-protokoll', 'Prüfprotokoll', 'published');
insert into pruefprotokoll_punkt (pruefprotokoll_id, kennung, nr, teil, titel) values
  ('00000000-0000-0000-0000-000000070035', 's1', 1, 'spannungsfrei', 'Besichtigen'),
  ('00000000-0000-0000-0000-000000070035', 'c1', 2, 'unter_spannung', 'Funktion prüfen');
insert into field_job_type (id, titel, programme_id, reihenfolge, status, ablauf, pruefprotokoll_id) values
  ('00000000-0000-0000-0000-000000070041', 'Praxisaufgabe', '00000000-0000-0000-0000-000000070021', 1, 'published', 'gefuehrt',
   '00000000-0000-0000-0000-000000070035');
insert into cohort (id, programme_id, name, start_datum) values
  ('00000000-0000-0000-0000-000000070051', '00000000-0000-0000-0000-000000070021', 'K1', '2027-01-04'),
  ('00000000-0000-0000-0000-000000070052', '00000000-0000-0000-0000-000000070021', 'K2', '2027-01-04');
insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000070061', '00000000-0000-0000-0000-000000070011', '00000000-0000-0000-0000-000000070001', '00000000-0000-0000-0000-000000070051', 'aktiv'),
  ('00000000-0000-0000-0000-000000070062', '00000000-0000-0000-0000-000000070011', '00000000-0000-0000-0000-000000070002', '00000000-0000-0000-0000-000000070052', 'aktiv');
insert into live_session (id, course_id, datum, start, ende, trainer_id) values
  ('00000000-0000-0000-0000-000000070071', '00000000-0000-0000-0000-000000070031', '2027-01-11', '13:00', '17:00', '00000000-0000-0000-0000-000000070006');

insert into field_job (id, organisation_id, datum, field_job_type_id, learner_id, instructor_id, zweit_trainer_id, phase, praxisflow) values
  ('00000000-0000-0000-0000-000000070081', '00000000-0000-0000-0000-000000070011', '2027-01-18', '00000000-0000-0000-0000-000000070041',
   '00000000-0000-0000-0000-000000070001', '00000000-0000-0000-0000-000000070004', '00000000-0000-0000-0000-000000070005', 'entscheiden',
   '{"version": "2", "materialplan": [{"bezeichnung": "Leitung", "stueck": "10 m"}], "arbeitsplan": [{"schritt": "Aufbau"}]}'),
  ('00000000-0000-0000-0000-000000070082', '00000000-0000-0000-0000-000000070011', '2027-01-18', '00000000-0000-0000-0000-000000070041',
   '00000000-0000-0000-0000-000000070001', '00000000-0000-0000-0000-000000070004', null, 'kontrollieren',
   '{"version": "2", "arbeitsplan": [{"schritt": "Aufbau"}], "plan_freigegeben_am": "2027-01-18T09:00:00Z", "kontrolle": [{"id": "s1"}]}'),
  ('00000000-0000-0000-0000-000000070083', '00000000-0000-0000-0000-000000070011', '2027-01-18', '00000000-0000-0000-0000-000000070041',
   '00000000-0000-0000-0000-000000070001', '00000000-0000-0000-0000-000000070004', null, 'reflexion',
   '{"version": "2", "einschaetzung": {"selbst": {"funktion": 10, "ausfuehrung": 9, "schutz": 10, "protokoll": 7, "unterlagen": 10}}}'),
  ('00000000-0000-0000-0000-000000070084', '00000000-0000-0000-0000-000000070011', '2027-01-18', '00000000-0000-0000-0000-000000070041',
   '00000000-0000-0000-0000-000000070002', '00000000-0000-0000-0000-000000070007', null, 'entscheiden',
   '{"version": "2", "arbeitsplan": [{"schritt": "Aufbau"}]}'),
  ('00000000-0000-0000-0000-000000070085', '00000000-0000-0000-0000-000000070011', '2027-01-18', '00000000-0000-0000-0000-000000070041',
   '00000000-0000-0000-0000-000000070001', '00000000-0000-0000-0000-000000070004', null, 'entscheiden',
   '{"schritte": [{"id": "w1", "text": "Aufbau"}]}'),
  ('00000000-0000-0000-0000-000000070086', '00000000-0000-0000-0000-000000070011', '2027-01-18', '00000000-0000-0000-0000-000000070041',
   '00000000-0000-0000-0000-000000070001', '00000000-0000-0000-0000-000000070004', null, 'reflexion',
   '{"version": "2"}');

insert into schedule_entry (organisation_id, datum, art, reihenfolge, cohort_id, enrolment_id, live_session_id, field_job_id) values
  ('00000000-0000-0000-0000-000000070011', '2027-01-11', 'live', 1, '00000000-0000-0000-0000-000000070051', null, '00000000-0000-0000-0000-000000070071', null),
  ('00000000-0000-0000-0000-000000070011', '2027-01-18', 'feld', 1, null, '00000000-0000-0000-0000-000000070061', null, '00000000-0000-0000-0000-000000070081'),
  ('00000000-0000-0000-0000-000000070011', '2027-01-18', 'feld', 2, null, '00000000-0000-0000-0000-000000070061', null, '00000000-0000-0000-0000-000000070082'),
  ('00000000-0000-0000-0000-000000070011', '2027-01-18', 'feld', 3, null, '00000000-0000-0000-0000-000000070061', null, '00000000-0000-0000-0000-000000070083'),
  ('00000000-0000-0000-0000-000000070011', '2027-01-18', 'feld', 1, null, '00000000-0000-0000-0000-000000070062', null, '00000000-0000-0000-0000-000000070084'),
  ('00000000-0000-0000-0000-000000070011', '2027-01-18', 'feld', 4, null, '00000000-0000-0000-0000-000000070061', null, '00000000-0000-0000-0000-000000070085'),
  ('00000000-0000-0000-0000-000000070011', '2027-01-18', 'feld', 5, null, '00000000-0000-0000-0000-000000070061', null, '00000000-0000-0000-0000-000000070086');

-- Kennung einer Anfrage (als Superuser gelesen, RLS spielt dafür keine Rolle)
create function pg_temp.anfrage(p_job text, p_gate text) returns uuid language sql security definer as $$
  select id from praxis_freigabe
  where field_job_id = ('00000000-0000-0000-0000-0000000700' || p_job)::uuid and gate = p_gate
  order by (entschieden_am is null) desc, entschieden_am desc limit 1  -- offene zuerst
$$;
grant execute on function pg_temp.anfrage(text, text) to authenticated;


-- 1: Rechte
select is(has_function_privilege('anon', 'fn_praxis_nicht_freigeben(uuid, text)', 'execute'), false,
  'anon darf nicht entscheiden');

-- 2–4: Lernende 1 fragt an, entscheidet aber nicht
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000070001', 'role', 'authenticated')::text, true);
select is(fn_praxis_freigabe_anfragen('00000000-0000-0000-0000-000000070081', 'plan'), 'angefragt', 'Plan angefragt');
select is(fn_praxis_freigabe_anfragen('00000000-0000-0000-0000-000000070082', 'zuschalten'), 'angefragt', 'Zuschalten angefragt');
select is(fn_praxis_freigabe_anfragen('00000000-0000-0000-0000-000000070083', 'bewertung'), 'angefragt', 'Einschätzung angefragt');
select throws_ok(format('select fn_praxis_nicht_freigeben(%L, null)', pg_temp.anfrage('81', 'plan')),
  '42501', null, 'Lernende entscheiden nicht');

-- 6: Trainer:in ohne Zuordnung
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000070006', 'role', 'authenticated')::text, true);
select throws_ok(format('select fn_praxis_nicht_freigeben(%L, null)', pg_temp.anfrage('81', 'plan')),
  '42501', null, 'Trainer:in ohne Zuordnung entscheidet nicht, auch mit Termin in der Kohorte');

-- 7–17: Trainer:in 1
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000070004', 'role', 'authenticated')::text, true);
select lives_ok(format('select fn_praxis_nicht_freigeben(%L, %L)', pg_temp.anfrage('81', 'plan'), '  Material fehlt  '),
  'Trainer:in 1 gibt den Plan nicht frei, mit Kommentar');
select is(
  (select row(ergebnis, kommentar, entschieden_von, entschieden_am is not null)::text from praxis_freigabe where id = pg_temp.anfrage('81', 'plan')),
  row('nicht_freigegeben', 'Material fehlt', '00000000-0000-0000-0000-000000070004'::uuid, true)::text,
  'Gespeichert mit Person, Zeitstempel und Kommentar');
select ok(
  not (select praxisflow ? 'plan_freigegeben_am' from field_job where id = '00000000-0000-0000-0000-000000070081'),
  'Der Plan ist nicht freigegeben');
select set_eq($$select field_job_id from praxis_freigabe where entschieden_am is null$$,
  $$values ('00000000-0000-0000-0000-000000070082'::uuid), ('00000000-0000-0000-0000-000000070083'::uuid)$$,
  'Der Fall verschwindet aus den offenen Anfragen');
select lives_ok(format('select fn_praxis_nicht_freigeben(%L, %L)', pg_temp.anfrage('82', 'zuschalten'), '   '),
  'Zuschalten nicht freigegeben, ohne Kommentar');
select is((select kommentar from praxis_freigabe where id = pg_temp.anfrage('82', 'zuschalten')), null,
  'Ein leerer Kommentar wird nicht gespeichert');
select ok(
  not (select praxisflow ? 'zuschalten_freigegeben_am' from field_job where id = '00000000-0000-0000-0000-000000070082'),
  'Zuschalten ist nicht freigegeben');
select throws_ok(format('select fn_praxis_nicht_freigeben(%L, null)', pg_temp.anfrage('82', 'zuschalten')),
  '23514', null, 'Eine Entscheidung lässt sich nicht noch einmal treffen');
select throws_ok(format('select fn_praxis_nicht_freigeben(%L, null)', pg_temp.anfrage('83', 'bewertung')),
  '22023', null, 'Die Einschätzung kennt kein „Nicht freigeben“');
select throws_ok($$update field_job set praxisflow = praxisflow || '{"arbeitsplan": []}' where id = '00000000-0000-0000-0000-000000070081'$$,
  '42501', null, 'Trainer:innen schreiben nicht in den Plan');
select throws_ok($$select fn_praxis_plan2_speichern('00000000-0000-0000-0000-000000070081', '[]', '[{"schritt": "Anders"}]')$$,
  'P0002', null, 'Trainer:innen speichern keinen Plan der lernenden Person');

-- 18: AfCJ admin schreibt nicht in den Plan
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000070003', 'role', 'authenticated')::text, true);
select throws_ok($$update field_job set praxisflow = praxisflow || '{"arbeitsplan": []}' where id = '00000000-0000-0000-0000-000000070081'$$,
  '42501', null, 'AfCJ admin schreibt nicht in den Plan');

-- 19–23: Lernende 1 überarbeitet und fragt neu an
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000070001', 'role', 'authenticated')::text, true);
select is(
  (select row(ergebnis, kommentar)::text from praxis_freigabe where id = pg_temp.anfrage('81', 'plan')),
  row('nicht_freigegeben', 'Material fehlt')::text,
  'Die lernende Person liest Entscheidung und Kommentar');
select lives_ok($$select fn_praxis_plan2_speichern('00000000-0000-0000-0000-000000070081',
    '[{"bezeichnung": "Leitung", "stueck": "10 m"}, {"bezeichnung": "Klemme", "stueck": "4"}]', '[{"schritt": "Aufbau"}]')$$,
  'Nach „Nicht freigeben“ ist der Plan in Entscheiden bearbeitbar');
select is(fn_praxis_freigabe_anfragen('00000000-0000-0000-0000-000000070081', 'plan'), 'angefragt', 'Der überarbeitete Plan wird neu angefragt');
select is((select count(*)::int from praxis_freigabe where field_job_id = '00000000-0000-0000-0000-000000070081'), 2,
  'Die frühere Entscheidung bleibt erhalten');
select is(fn_praxis_freigabe_anfragen('00000000-0000-0000-0000-000000070082', 'zuschalten'), 'angefragt',
  'Nach „Nicht freigeben“ beim Zuschalten fragt die lernende Person erneut an');

-- 24–26: Kommentar begrenzt, dann Freigabe; AfCJ admin entscheidet auch
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000070004', 'role', 'authenticated')::text, true);
select throws_ok(format('select fn_praxis_nicht_freigeben(%L, %L)', pg_temp.anfrage('81', 'plan'), repeat('x', 1001)),
  '23514', null, 'Kommentar höchstens 1000 Zeichen');
select lives_ok(format('select fn_praxis_freigeben(%L)', pg_temp.anfrage('81', 'plan')), 'Der überarbeitete Plan wird freigegeben');
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000070003', 'role', 'authenticated')::text, true);
select lives_ok(format('select fn_praxis_nicht_freigeben(%L, %L)', pg_temp.anfrage('82', 'zuschalten'), 'Bitte mit Trainer:in vor Ort'),
  'AfCJ admin gibt nicht frei, wenn keine Trainer:in kann');

-- 27: Entscheidungen sind unveränderlich, auch für den Superuser
reset role;
select throws_ok(format($$update praxis_freigabe set kommentar = 'geändert' where id = %L$$, pg_temp.anfrage('82', 'zuschalten')),
  '23514', null, 'Eine Entscheidung lässt sich nachträglich nicht ändern');

-- 28–32: Ereignisse ohne Inhalte (SR-92)
select is((select count(*)::int from praxis_ereignis where field_job_id in ('00000000-0000-0000-0000-000000070081', '00000000-0000-0000-0000-000000070082', '00000000-0000-0000-0000-000000070083') and art = 'freigabe_angefragt'), 5,
  'Jede Anfrage erzeugt ein Ereignis');
select is((select count(*)::int from praxis_ereignis where field_job_id in ('00000000-0000-0000-0000-000000070081', '00000000-0000-0000-0000-000000070082') and art = 'freigabe_nicht_erteilt'), 3,
  'Jedes „Nicht freigeben“ erzeugt ein Ereignis');
select is((select count(*)::int from praxis_ereignis where field_job_id = '00000000-0000-0000-0000-000000070081' and art = 'freigabe_erteilt'), 1,
  'Die Freigabe erzeugt ein Ereignis');
select set_eq($$select distinct schritt from praxis_ereignis where art like 'freigabe\_%' and field_job_id in ('00000000-0000-0000-0000-000000070081', '00000000-0000-0000-0000-000000070082', '00000000-0000-0000-0000-000000070083')$$,
  $$values ('plan'), ('zuschalten'), ('bewertung')$$,
  'Das Ereignis nennt nur das Gate, keinen Kommentar');
select is((select phase from praxis_ereignis where field_job_id = '00000000-0000-0000-0000-000000070081' and art = 'freigabe_erteilt'), 'entscheiden',
  'Das Ereignis nennt die Phase');

select * from finish();
rollback;
