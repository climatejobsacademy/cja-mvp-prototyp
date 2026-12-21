-- 069_freigaben_trainer_bereich.test.sql
-- SR-65, SR-67, SR-89 (Karte „Freigaben im Backend statt Codewort“, Schritt B):
-- Lernende fragen Plan-Freigabe, Zuschalten und Trainer-Einschätzung an
-- (praxis_freigabe); Trainer:innen des Praxistags oder AfCJ admin geben im
-- Trainer-Bereich frei bzw. schätzen ein, mit Person und Zeitstempel.
-- Trainer:innen ohne Zuordnung zum Praxistag können nichts, auch nicht mit
-- anderen Terminen in der Kohorte. Die erste Trainer-Einschätzung gilt.
-- Im neuen Ablauf (Version 2) gibt es kein Codewort mehr.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(49);

-- ------------------------------------------------------------
-- Fixtures (als Superuser), Kennungen …069xxx
-- 69001 Lernende 1 (K1), 69002 Lernende 2 (K2), 69003 AfCJ admin,
-- 69004 Trainer:in 1 (J1–J3, J6), 69005 Trainer:in 2 (zweite an J1),
-- 69006 Trainer:in 3 (Live-Termin in K1, keinem Praxistag zugeordnet),
-- 69007 Trainer:in 4 (J4 in K2).
-- J1 Entscheiden, J2 Kontrollieren (Zuschalten), J3 Reflexion, J4 (L2)
-- Entscheiden, J5 bisheriger Ablauf, J6 Reflexion (Rücksprung).
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000069001', 'ftb-1@example.test'),
  ('00000000-0000-0000-0000-000000069002', 'ftb-2@example.test'),
  ('00000000-0000-0000-0000-000000069003', 'ftb-3@example.test'),
  ('00000000-0000-0000-0000-000000069004', 'ftb-4@example.test'),
  ('00000000-0000-0000-0000-000000069005', 'ftb-5@example.test'),
  ('00000000-0000-0000-0000-000000069006', 'ftb-6@example.test'),
  ('00000000-0000-0000-0000-000000069007', 'ftb-7@example.test');

insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000069011', 'Betrieb', 'employer', 'aktiv'),
  ('00000000-0000-0000-0000-000000069012', 'AfCJ', 'afcj', 'aktiv');

insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000069001', 'ftb-1@example.test', 'Lernende 1', 'ftb_1', 'DE'),
  ('00000000-0000-0000-0000-000000069002', 'ftb-2@example.test', 'Lernende 2', 'ftb_2', 'DE'),
  ('00000000-0000-0000-0000-000000069003', 'ftb-3@example.test', 'Admin', 'ftb_3', 'DE'),
  ('00000000-0000-0000-0000-000000069004', 'ftb-4@example.test', 'Trainer 1', 'ftb_4', 'DE'),
  ('00000000-0000-0000-0000-000000069005', 'ftb-5@example.test', 'Trainer 2', 'ftb_5', 'DE'),
  ('00000000-0000-0000-0000-000000069006', 'ftb-6@example.test', 'Trainer 3', 'ftb_6', 'DE'),
  ('00000000-0000-0000-0000-000000069007', 'ftb-7@example.test', 'Trainer 4', 'ftb_7', 'DE');

insert into org_membership (person_id, organisation_id) values
  ('00000000-0000-0000-0000-000000069001', '00000000-0000-0000-0000-000000069011'),
  ('00000000-0000-0000-0000-000000069002', '00000000-0000-0000-0000-000000069011'),
  ('00000000-0000-0000-0000-000000069003', '00000000-0000-0000-0000-000000069012'),
  ('00000000-0000-0000-0000-000000069004', '00000000-0000-0000-0000-000000069012'),
  ('00000000-0000-0000-0000-000000069005', '00000000-0000-0000-0000-000000069012'),
  ('00000000-0000-0000-0000-000000069006', '00000000-0000-0000-0000-000000069012'),
  ('00000000-0000-0000-0000-000000069007', '00000000-0000-0000-0000-000000069012');

insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000069001', '00000000-0000-0000-0000-000000069011', 'learner'),
  ('00000000-0000-0000-0000-000000069002', '00000000-0000-0000-0000-000000069011', 'learner'),
  ('00000000-0000-0000-0000-000000069003', '00000000-0000-0000-0000-000000069012', 'afcj_admin'),
  ('00000000-0000-0000-0000-000000069004', '00000000-0000-0000-0000-000000069012', 'trainer'),
  ('00000000-0000-0000-0000-000000069005', '00000000-0000-0000-0000-000000069012', 'trainer'),
  ('00000000-0000-0000-0000-000000069006', '00000000-0000-0000-0000-000000069012', 'trainer'),
  ('00000000-0000-0000-0000-000000069007', '00000000-0000-0000-0000-000000069012', 'trainer');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000069021', 'Programm', 'FTB-69', 'published');
insert into course (id, programme_id, name, typ, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000069031', '00000000-0000-0000-0000-000000069021', 'Kurs', 'synchron', 1, 'published');
insert into pruefprotokoll (id, kennung, titel, status) values
  ('00000000-0000-0000-0000-000000069035', 'ftb-protokoll', 'Prüfprotokoll', 'published');
insert into pruefprotokoll_punkt (pruefprotokoll_id, kennung, nr, teil, titel) values
  ('00000000-0000-0000-0000-000000069035', 's1', 1, 'spannungsfrei', 'Besichtigen'),
  ('00000000-0000-0000-0000-000000069035', 'c1', 2, 'unter_spannung', 'Funktion prüfen');
insert into field_job_type (id, titel, programme_id, reihenfolge, status, ablauf, pruefprotokoll_id) values
  ('00000000-0000-0000-0000-000000069041', 'Praxisaufgabe', '00000000-0000-0000-0000-000000069021', 1, 'published', 'gefuehrt',
   '00000000-0000-0000-0000-000000069035');
insert into cohort (id, programme_id, name, start_datum) values
  ('00000000-0000-0000-0000-000000069051', '00000000-0000-0000-0000-000000069021', 'K1', '2027-01-04'),
  ('00000000-0000-0000-0000-000000069052', '00000000-0000-0000-0000-000000069021', 'K2', '2027-01-04');
insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000069061', '00000000-0000-0000-0000-000000069011', '00000000-0000-0000-0000-000000069001', '00000000-0000-0000-0000-000000069051', 'aktiv'),
  ('00000000-0000-0000-0000-000000069062', '00000000-0000-0000-0000-000000069011', '00000000-0000-0000-0000-000000069002', '00000000-0000-0000-0000-000000069052', 'aktiv');
insert into live_session (id, course_id, datum, start, ende, trainer_id) values
  ('00000000-0000-0000-0000-000000069071', '00000000-0000-0000-0000-000000069031', '2027-01-11', '13:00', '17:00', '00000000-0000-0000-0000-000000069006');

insert into field_job (id, organisation_id, datum, field_job_type_id, learner_id, instructor_id, zweit_trainer_id, phase, praxisflow) values
  ('00000000-0000-0000-0000-000000069081', '00000000-0000-0000-0000-000000069011', '2027-01-18', '00000000-0000-0000-0000-000000069041',
   '00000000-0000-0000-0000-000000069001', '00000000-0000-0000-0000-000000069004', '00000000-0000-0000-0000-000000069005', 'entscheiden',
   '{"version": "2", "materialplan": [{"bezeichnung": "Leitung", "stueck": "10 m"}], "arbeitsplan": [{"schritt": "Aufbau"}]}'),
  ('00000000-0000-0000-0000-000000069082', '00000000-0000-0000-0000-000000069011', '2027-01-18', '00000000-0000-0000-0000-000000069041',
   '00000000-0000-0000-0000-000000069001', '00000000-0000-0000-0000-000000069004', null, 'kontrollieren',
   '{"version": "2", "arbeitsplan": [{"schritt": "Aufbau"}], "plan_freigegeben_am": "2027-01-18T09:00:00Z", "kontrolle": [{"id": "s1"}]}'),
  ('00000000-0000-0000-0000-000000069083', '00000000-0000-0000-0000-000000069011', '2027-01-18', '00000000-0000-0000-0000-000000069041',
   '00000000-0000-0000-0000-000000069001', '00000000-0000-0000-0000-000000069004', null, 'reflexion',
   '{"version": "2", "einschaetzung": {"selbst": {"funktion": 10, "ausfuehrung": 9, "schutz": 10, "protokoll": 7, "unterlagen": 10}}}'),
  ('00000000-0000-0000-0000-000000069084', '00000000-0000-0000-0000-000000069011', '2027-01-18', '00000000-0000-0000-0000-000000069041',
   '00000000-0000-0000-0000-000000069002', '00000000-0000-0000-0000-000000069007', null, 'entscheiden',
   '{"version": "2", "arbeitsplan": [{"schritt": "Aufbau"}]}'),
  ('00000000-0000-0000-0000-000000069085', '00000000-0000-0000-0000-000000069011', '2027-01-18', '00000000-0000-0000-0000-000000069041',
   '00000000-0000-0000-0000-000000069001', '00000000-0000-0000-0000-000000069004', null, 'entscheiden',
   '{"schritte": [{"id": "w1", "text": "Aufbau"}]}'),
  ('00000000-0000-0000-0000-000000069086', '00000000-0000-0000-0000-000000069011', '2027-01-18', '00000000-0000-0000-0000-000000069041',
   '00000000-0000-0000-0000-000000069001', '00000000-0000-0000-0000-000000069004', null, 'reflexion',
   '{"version": "2"}');

insert into schedule_entry (organisation_id, datum, art, reihenfolge, cohort_id, enrolment_id, live_session_id, field_job_id) values
  ('00000000-0000-0000-0000-000000069011', '2027-01-11', 'live', 1, '00000000-0000-0000-0000-000000069051', null, '00000000-0000-0000-0000-000000069071', null),
  ('00000000-0000-0000-0000-000000069011', '2027-01-18', 'feld', 1, null, '00000000-0000-0000-0000-000000069061', null, '00000000-0000-0000-0000-000000069081'),
  ('00000000-0000-0000-0000-000000069011', '2027-01-18', 'feld', 2, null, '00000000-0000-0000-0000-000000069061', null, '00000000-0000-0000-0000-000000069082'),
  ('00000000-0000-0000-0000-000000069011', '2027-01-18', 'feld', 3, null, '00000000-0000-0000-0000-000000069061', null, '00000000-0000-0000-0000-000000069083'),
  ('00000000-0000-0000-0000-000000069011', '2027-01-18', 'feld', 1, null, '00000000-0000-0000-0000-000000069062', null, '00000000-0000-0000-0000-000000069084'),
  ('00000000-0000-0000-0000-000000069011', '2027-01-18', 'feld', 4, null, '00000000-0000-0000-0000-000000069061', null, '00000000-0000-0000-0000-000000069085'),
  ('00000000-0000-0000-0000-000000069011', '2027-01-18', 'feld', 5, null, '00000000-0000-0000-0000-000000069061', null, '00000000-0000-0000-0000-000000069086');

-- Kennung einer Anfrage (als Superuser gelesen, RLS spielt dafür keine Rolle)
create function pg_temp.anfrage(p_job text, p_gate text) returns uuid language sql security definer as $$
  select id from praxis_freigabe
  where field_job_id = ('00000000-0000-0000-0000-0000000690' || p_job)::uuid and gate = p_gate
  order by angefragt_am desc, created_at desc limit 1
$$;
grant execute on function pg_temp.anfrage(text, text) to authenticated;

-- 1–5: Tabelle, RLS, Rechte, kein Codewort im neuen Ablauf
select has_table('public', 'praxis_freigabe', 'Tabelle praxis_freigabe existiert');
select is((select relrowsecurity from pg_class where oid = 'public.praxis_freigabe'::regclass), true,
  'RLS ist auf praxis_freigabe eingeschaltet');
select is(has_function_privilege('anon', 'fn_praxis_freigabe_anfragen(uuid, text)', 'execute'), false,
  'anon darf keine Freigabe anfragen');
select hasnt_function('public', 'fn_praxis_trainer_freischalten', 'Das Codewort für die Trainer-Einschätzung gibt es nicht mehr');
select hasnt_function('public', 'fn_praxis_trainer_punkte', 'Trainer-Punkte auf dem Gerät der Lernenden gibt es nicht mehr');

-- 6–19: Lernende 1 fragt an
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000069001', 'role', 'authenticated')::text, true);

select is(fn_praxis_freigabe_anfragen('00000000-0000-0000-0000-000000069081', 'plan'), 'angefragt',
  'Plan-Freigabe angefragt');
select is(fn_praxis_freigabe_anfragen('00000000-0000-0000-0000-000000069081', 'plan'), 'angefragt',
  'Erneutes Anfragen ändert nichts');
select is((select count(*)::int from praxis_freigabe where field_job_id = '00000000-0000-0000-0000-000000069081'), 1,
  'Je Gate höchstens eine offene Anfrage; Lernende lesen die eigene');
select throws_ok($$select fn_praxis_freigabe_anfragen('00000000-0000-0000-0000-000000069085', 'plan')$$,
  '23514', null, 'Im bisherigen Ablauf gibt es keine Anfrage');
select throws_ok($$select fn_praxis_freigabe_anfragen('00000000-0000-0000-0000-000000069084', 'plan')$$,
  'P0002', null, 'Fremder Praxisauftrag: keine Anfrage');
select throws_ok($$select fn_praxis_freigabe_anfragen('00000000-0000-0000-0000-000000069081', 'egal')$$,
  '22023', null, 'Unbekanntes Gate wird abgelehnt');
select throws_ok($$select fn_praxis_freigabe_anfragen('00000000-0000-0000-0000-000000069083', 'plan')$$,
  '23514', null, 'Plan-Freigabe nur in Entscheiden');
select throws_ok($$insert into praxis_freigabe (organisation_id, field_job_id, learner_id, gate)
    values ('00000000-0000-0000-0000-000000069011', '00000000-0000-0000-0000-000000069082', '00000000-0000-0000-0000-000000069001', 'zuschalten')$$,
  '42501', null, 'Lernende legen keine Anfrage direkt an');
select throws_ok($$update praxis_freigabe set ergebnis = 'freigegeben', entschieden_am = now()$$,
  '42501', null, 'Lernende entscheiden nicht direkt');
select throws_ok(format('select fn_praxis_freigeben(%L)', pg_temp.anfrage('81', 'plan')),
  '42501', null, 'Lernende geben nicht frei');
select throws_ok($$select fn_praxis_trainer_bewerten('00000000-0000-0000-0000-000000069083',
    '{"funktion": 10, "ausfuehrung": 9, "schutz": 10, "protokoll": 7, "unterlagen": 10}')$$,
  '42501', null, 'Lernende schätzen nicht als Trainer:in ein');
select throws_ok($$select fn_praxis_gate('00000000-0000-0000-0000-000000069081', 'plan', 'probewort')$$,
  '23514', null, 'Im neuen Ablauf gibt es kein Codewort');
select is(fn_praxis_freigabe_anfragen('00000000-0000-0000-0000-000000069082', 'zuschalten'), 'angefragt',
  'Freigabe zum Zuschalten angefragt');
select is(fn_praxis_freigabe_anfragen('00000000-0000-0000-0000-000000069083', 'bewertung'), 'angefragt',
  'Trainer-Einschätzung angefragt');

-- 20–22: Lernende 2: ein geänderter Plan zieht die Anfrage zurück
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000069002', 'role', 'authenticated')::text, true);
select is(fn_praxis_freigabe_anfragen('00000000-0000-0000-0000-000000069084', 'plan'), 'angefragt',
  'Lernende 2 fragt die Plan-Freigabe an');
select fn_praxis_plan2_speichern('00000000-0000-0000-0000-000000069084', '[]', '[{"schritt": "Aufbau"}, {"schritt": "Prüfen"}]');
select is((select count(*)::int from praxis_freigabe where field_job_id = '00000000-0000-0000-0000-000000069084' and entschieden_am is null), 0,
  'Wer den Plan ändert, zieht die offene Anfrage zurück');
select is(fn_praxis_freigabe_anfragen('00000000-0000-0000-0000-000000069084', 'plan'), 'angefragt',
  'Der geänderte Plan wird neu angefragt');

-- 23–25: Trainer:in 3 (nur Live-Termin in der Kohorte)
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000069006', 'role', 'authenticated')::text, true);
select is((select count(*)::int from praxis_freigabe), 0, 'Trainer:in ohne Zuordnung sieht keine Anfragen');
select throws_ok(format('select fn_praxis_freigeben(%L)', pg_temp.anfrage('81', 'plan')),
  '42501', null, 'Trainer:in ohne Zuordnung gibt nicht frei, auch mit Termin in der Kohorte');
select throws_ok($$select fn_praxis_trainer_bewerten('00000000-0000-0000-0000-000000069083',
    '{"funktion": 10, "ausfuehrung": 9, "schutz": 10, "protokoll": 7, "unterlagen": 10}')$$,
  '42501', null, 'Trainer:in ohne Zuordnung schätzt nicht ein');

-- 26–27: Trainer:in 4 (andere Kohorte)
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000069007', 'role', 'authenticated')::text, true);
select set_eq($$select field_job_id from praxis_freigabe$$,
  $$values ('00000000-0000-0000-0000-000000069084'::uuid)$$,
  'Trainer:in 4 sieht nur die Anfragen ihres Praxistags');
select throws_ok(format('select fn_praxis_freigeben(%L)', pg_temp.anfrage('81', 'plan')),
  '42501', null, 'Trainer:in einer anderen Kohorte gibt nicht frei');

-- 28–31: Trainer:in 2 (zweite an J1) gibt den Plan frei
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000069005', 'role', 'authenticated')::text, true);
select set_eq($$select field_job_id from praxis_freigabe$$,
  $$values ('00000000-0000-0000-0000-000000069081'::uuid)$$,
  'Die zweite Trainer:in sieht die Anfrage ihres Praxistags');
select lives_ok(format('select fn_praxis_freigeben(%L)', pg_temp.anfrage('81', 'plan')),
  'Die zweite Trainer:in gibt den Plan frei');
select is(
  (select praxisflow ->> 'plan_freigegeben_von' from field_job where id = '00000000-0000-0000-0000-000000069081'),
  '00000000-0000-0000-0000-000000069005', 'Die Plan-Freigabe speichert die Person');
select is(
  (select row(ergebnis, entschieden_von, entschieden_am is not null)::text from praxis_freigabe where id = pg_temp.anfrage('81', 'plan')),
  row('freigegeben', '00000000-0000-0000-0000-000000069005'::uuid, true)::text,
  'Die Anfrage ist mit Person und Zeitstempel entschieden');

-- 32–40: Trainer:in 1
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000069004', 'role', 'authenticated')::text, true);
select throws_ok(format('select fn_praxis_freigeben(%L)', pg_temp.anfrage('81', 'plan')),
  '23514', null, 'Eine entschiedene Anfrage lässt sich nicht noch einmal entscheiden');
select set_eq($$select field_job_id from praxis_freigabe where entschieden_am is null$$,
  $$values ('00000000-0000-0000-0000-000000069082'::uuid), ('00000000-0000-0000-0000-000000069083'::uuid)$$,
  'Nach der Freigabe ist der Fall für alle Trainer:innen des Praxistags erledigt');
select lives_ok(format('select fn_praxis_freigeben(%L)', pg_temp.anfrage('82', 'zuschalten')),
  'Trainer:in 1 gibt das Zuschalten frei');
select ok(
  (select praxisflow ? 'zuschalten_freigegeben_am' from field_job where id = '00000000-0000-0000-0000-000000069082'),
  'Die Freigabe zum Zuschalten ist gespeichert');
select throws_ok(format('select fn_praxis_freigeben(%L)', pg_temp.anfrage('83', 'bewertung')),
  '22023', null, 'Die Trainer-Einschätzung geht nicht über Freigeben');
select throws_ok($$select fn_praxis_trainer_bewerten('00000000-0000-0000-0000-000000069083',
    '{"funktion": 8, "ausfuehrung": 9, "schutz": 10, "protokoll": 7, "unterlagen": 10}')$$,
  '23514', null, 'Punkte außerhalb der Skala werden abgelehnt');
select lives_ok($$select fn_praxis_trainer_bewerten('00000000-0000-0000-0000-000000069083',
    '{"funktion": 10, "ausfuehrung": 9, "schutz": 10, "protokoll": 7, "unterlagen": 10}')$$,
  'Trainer:in 1 schätzt im Trainer-Bereich ein');
select is(
  (select praxisflow ->> 'bewertet_von' from field_job where id = '00000000-0000-0000-0000-000000069083'),
  '00000000-0000-0000-0000-000000069004', 'Die Einschätzung speichert, wer eingeschätzt hat');
select is((select ergebnis from praxis_freigabe where id = pg_temp.anfrage('83', 'bewertung')), 'freigegeben',
  'Die Anfrage zur Einschätzung ist erledigt');

-- 41–43: AfCJ admin
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000069003', 'role', 'authenticated')::text, true);
select throws_ok($$select fn_praxis_trainer_bewerten('00000000-0000-0000-0000-000000069083',
    '{"funktion": 0, "ausfuehrung": 0, "schutz": 0, "protokoll": 0, "unterlagen": 0}')$$,
  '23514', null, 'Die erste Einschätzung gilt, eine zweite wird abgelehnt');
select is((select count(*)::int from praxis_freigabe), 4, 'AfCJ admin sieht alle Anfragen');
select lives_ok(format('select fn_praxis_freigeben(%L)', pg_temp.anfrage('84', 'plan')),
  'AfCJ admin gibt frei, wenn keine Trainer:in kann');

-- 44–45: keine direkten Schreibrechte für Trainer:innen
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000069004', 'role', 'authenticated')::text, true);
select throws_ok($$update praxis_freigabe set kommentar = 'geändert'$$,
  '42501', null, 'Trainer:innen ändern Entscheidungen nicht direkt');
select throws_ok($$delete from praxis_freigabe$$,
  '42501', null, 'Trainer:innen löschen keine Anfragen');

-- 46–48: Lernende 1 sieht nur eigene, Stand nach der Freigabe
select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-000000069001', 'role', 'authenticated')::text, true);
select set_eq($$select field_job_id from praxis_freigabe$$,
  $$values ('00000000-0000-0000-0000-000000069081'::uuid), ('00000000-0000-0000-0000-000000069082'::uuid), ('00000000-0000-0000-0000-000000069083'::uuid)$$,
  'Lernende lesen nur eigene Anfragen');
select is(fn_praxis_freigabe_anfragen('00000000-0000-0000-0000-000000069081', 'plan'), 'freigegeben',
  'Nach der Freigabe meldet die Anfrage den Stand');
select is(fn_praxis_freigabe_anfragen('00000000-0000-0000-0000-000000069086', 'bewertung'), 'angefragt',
  'Einschätzung für J6 angefragt');

-- 49: Rücksprung zieht offene Anfragen zurück
reset role;
update field_job set phase = 'informieren' where id = '00000000-0000-0000-0000-000000069086';
select is((select count(*)::int from praxis_freigabe where field_job_id = '00000000-0000-0000-0000-000000069086' and entschieden_am is null), 0,
  'Ein Rücksprung zieht die offene Anfrage zurück');

select * from finish();
rollback;
