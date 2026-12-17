-- 059_praxisflow_zuschnitt.test.sql
-- SR-64, SR-89, SR-90, SR-91 (Migration 0094, 14.12.2026): Phasenzuschnitt
-- nach der vollständigen Handlung, nur für Praxisaufträge mit Version 2.
-- Geprüft: Start von Version 2 nur bei unberührten Aufträgen, Material- und
-- Arbeitsplan als Tabellen (Pflichtfelder, Bearbeiten in Entscheiden bis zur
-- Freigabe), alte Planlisten und Abhaken gesperrt, Durchführen ohne Abhaken,
-- Messen und Rückblick in Kontrollieren, Deuten in Bewerten, Reflexion als
-- eigene Phase (Trainer-Einschätzung seit 0105 im Trainer-Bereich, Test 069),
-- Abschluss ohne „nächstes Mal“. Die bisherigen Regeln prüfen 031–044 weiter.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(34);

-- ------------------------------------------------------------
-- Fixtures (als Superuser), Kennungen …059xxx
-- L1 Lernende (Kohorte K1), L2 Lernende ohne Trainer-Rolle, T1 Trainer:in.
-- J1 unberührt (wird Version 2), J2 nach altem Ablauf begonnen.
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000059001', 'zs-l1@example.test'),
  ('00000000-0000-0000-0000-000000059002', 'zs-l2@example.test'),
  ('00000000-0000-0000-0000-000000059005', 'zs-t1@example.test');

insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000059011', 'Betrieb', 'employer', 'aktiv');

insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000059001', 'zs-l1@example.test', 'Lernende 1', 'zs_l1', 'DE'),
  ('00000000-0000-0000-0000-000000059002', 'zs-l2@example.test', 'Lernende 2', 'zs_l2', 'DE'),
  ('00000000-0000-0000-0000-000000059005', 'zs-t1@example.test', 'Trainer 1', 'zs_t1', 'DE');

insert into org_membership (person_id, organisation_id) values
  ('00000000-0000-0000-0000-000000059001', '00000000-0000-0000-0000-000000059011'),
  ('00000000-0000-0000-0000-000000059002', '00000000-0000-0000-0000-000000059011'),
  ('00000000-0000-0000-0000-000000059005', '00000000-0000-0000-0000-000000059011');

insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000059001', '00000000-0000-0000-0000-000000059011', 'learner'),
  ('00000000-0000-0000-0000-000000059002', '00000000-0000-0000-0000-000000059011', 'learner'),
  ('00000000-0000-0000-0000-000000059005', '00000000-0000-0000-0000-000000059011', 'trainer');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000059021', 'Programm', 'ZS-P1', 'published');

insert into pruefprotokoll (id, kennung, titel, status) values
  ('00000000-0000-0000-0000-000000059031', 'zs-ohne-spannung', 'Ohne Spannung', 'published');
insert into pruefprotokoll_punkt (pruefprotokoll_id, kennung, nr, teil, titel) values
  ('00000000-0000-0000-0000-000000059031', 's1', 1, 'spannungsfrei', 'Besichtigen');

insert into field_job_type (id, titel, programme_id, reihenfolge, status, ablauf, pruefprotokoll_id) values
  ('00000000-0000-0000-0000-000000059041', 'Auftrag geführt', '00000000-0000-0000-0000-000000059021', 1, 'published', 'gefuehrt',
   '00000000-0000-0000-0000-000000059031');

insert into cohort (id, programme_id, name, start_datum) values
  ('00000000-0000-0000-0000-000000059051', '00000000-0000-0000-0000-000000059021', 'K1', '2027-01-04');
insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000059061', '00000000-0000-0000-0000-000000059011',
   '00000000-0000-0000-0000-000000059001', '00000000-0000-0000-0000-000000059051', 'aktiv');
insert into praxis_codewort (cohort_id, hash) values
  ('00000000-0000-0000-0000-000000059051', extensions.crypt('probewort', extensions.gen_salt('bf')));

insert into field_job (id, organisation_id, datum, field_job_type_id, learner_id, phase, praxisflow) values
  ('00000000-0000-0000-0000-000000059081', '00000000-0000-0000-0000-000000059011', '2027-01-18',
   '00000000-0000-0000-0000-000000059041', '00000000-0000-0000-0000-000000059001', 'informieren', '{}'::jsonb),
  ('00000000-0000-0000-0000-000000059082', '00000000-0000-0000-0000-000000059011', '2026-11-16',
   '00000000-0000-0000-0000-000000059041', '00000000-0000-0000-0000-000000059001', 'informieren',
   '{"schritte": [{"id": "w1", "text": "Aufbau"}]}'::jsonb);

insert into schedule_entry (organisation_id, datum, art, reihenfolge, cohort_id, enrolment_id, live_session_id, field_job_id) values
  ('00000000-0000-0000-0000-000000059011', '2027-01-18', 'feld', 1, null,
   '00000000-0000-0000-0000-000000059061', null, '00000000-0000-0000-0000-000000059081');

insert into field_job_datei (organisation_id, field_job_id, learner_id, art, storage_pfad, dateiname, mime_type, groesse) values
  ('00000000-0000-0000-0000-000000059011', '00000000-0000-0000-0000-000000059081', '00000000-0000-0000-0000-000000059001',
   'auftrag', '00000000-0000-0000-0000-000000059001/00000000-0000-0000-0000-000000059081/auftrag.pdf', 'auftrag.pdf', 'application/pdf', 1000);

-- 1–2: Rechte
select is(has_function_privilege('anon', 'fn_praxis_version2_starten(uuid)', 'execute'), false,
  'anon darf Version 2 nicht starten');
select is(has_function_privilege('authenticated', 'fn_praxis_plan_speichern_v1(uuid, text[], text[], text[])', 'execute'), false,
  'Die alte Planfunktion ist nur noch über die Hülle erreichbar');

set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000059001', 'role', 'authenticated')::text, true);

-- 3–5: Version 2 starten
select throws_ok($$select fn_praxis_version2_starten('00000000-0000-0000-0000-000000059082')$$,
  '23514', null, 'Ein nach altem Ablauf begonnener Auftrag bleibt im alten Ablauf');
select is((fn_praxis_version2_starten('00000000-0000-0000-0000-000000059081')) ->> 'version', '2',
  'Ein unberührter Auftrag startet in Version 2');
select is((fn_praxis_version2_starten('00000000-0000-0000-0000-000000059081')) ->> 'version', '2',
  'Wiederholter Start ändert nichts');

-- 6: Notizen
select is((fn_praxis_notizen_speichern('00000000-0000-0000-0000-000000059081', '  Sicherung prüfen  ')) ->> 'notizen',
  'Sicherung prüfen', 'Notizen werden gespeichert');

-- 7: Planen erst nach Informieren
select throws_ok($$select fn_praxis_plan2_speichern('00000000-0000-0000-0000-000000059081', '[]', '[{"schritt": "Aufbau"}]')$$,
  '23514', null, 'Der Plan lässt sich in Informieren nicht speichern');
select is(fn_praxis_weiter('00000000-0000-0000-0000-000000059081', 'informieren'), 'planen', 'Weiter nach Planen');

-- 9–13: Material- und Arbeitsplan
select throws_ok($$select fn_praxis_plan2_speichern('00000000-0000-0000-0000-000000059081',
    '[{"bezeichnung": "Leitung NYM 3x1,5"}]', '[{"schritt": "Aufbau"}]')$$,
  '23514', null, 'Materialplan: ohne Stückzahl abgelehnt');
select throws_ok($$select fn_praxis_plan2_speichern('00000000-0000-0000-0000-000000059081',
    '[{"bezeichnung": "Leitung", "stueck": "01234567890123456789012345678901"}]', '[{"schritt": "Aufbau"}]')$$,
  '23514', null, 'Materialplan: Menge höchstens 30 Zeichen');
select throws_ok($$select fn_praxis_plan2_speichern('00000000-0000-0000-0000-000000059081',
    '[]', '[{"hilfsmittel": "Spannungsprüfer"}]')$$,
  '23514', null, 'Arbeitsplan: ohne Arbeitsschritt abgelehnt');
select is(
  jsonb_array_length((fn_praxis_plan2_speichern('00000000-0000-0000-0000-000000059081',
    '[{"bezeichnung": "Leitung NYM 3x1,5", "stueck": "12,5 m", "masse": "NYM-J", "preis": "ca. 0,80 €"}, {"bezeichnung": "", "stueck": ""}]',
    '[{"schritt": "Freischalten", "hilfsmittel": "zweipoliger Spannungsprüfer, DGUV V3"}, {"schritt": "Aufbau"}]')) -> 'materialplan'),
  1, 'Ganz leere Zeilen fallen weg');
select is(
  (select praxisflow -> 'materialplan' -> 0 ->> 'stueck' from field_job where id = '00000000-0000-0000-0000-000000059081'),
  '12,5 m', 'Die Menge darf eine Einheit enthalten');

-- 14–15: alte Planlisten und Abhaken gesperrt
select throws_ok($$select fn_praxis_plan_speichern('00000000-0000-0000-0000-000000059081', array['Zange'], array[]::text[], array['Aufbau'])$$,
  '23514', null, 'Alte Planlisten gibt es in Version 2 nicht');
select is(fn_praxis_weiter('00000000-0000-0000-0000-000000059081', 'planen'), 'entscheiden', 'Weiter nach Entscheiden');

-- 16–18: Entscheiden: Plan bearbeiten bis zur Freigabe
select lives_ok($$select fn_praxis_plan2_speichern('00000000-0000-0000-0000-000000059081',
    '[{"bezeichnung": "Leitung", "stueck": 10}]', '[{"schritt": "Aufbau"}, {"schritt": "Messen vorbereiten"}]')$$,
  'In Entscheiden lässt sich der Plan vor der Freigabe ändern');
reset role;
update field_job set praxisflow = praxisflow || '{"plan_freigegeben_am": "2027-01-18T09:00:00Z"}'::jsonb
  where id = '00000000-0000-0000-0000-000000059081';
set local role authenticated;
select throws_ok($$select fn_praxis_plan2_speichern('00000000-0000-0000-0000-000000059081',
    '[]', '[{"schritt": "Anders"}]')$$,
  '23514', null, 'Nach der Freigabe ist der Plan fest');
select is(fn_praxis_weiter('00000000-0000-0000-0000-000000059081', 'entscheiden'), 'ausfuehren', 'Weiter nach Durchführen');

-- 19–20: Durchführen ohne Abhaken
select throws_ok($$select fn_praxis_schritt_abhaken('00000000-0000-0000-0000-000000059081', 'x')$$,
  '23514', null, 'In Version 2 werden keine Arbeitsschritte abgehakt');
select is(fn_praxis_weiter('00000000-0000-0000-0000-000000059081', 'ausfuehren'), 'kontrollieren',
  'Durchführen endet mit einem Weiter, Messen kommt in Kontrollieren');

-- 21–25: Kontrollieren: Messen, Protokoll, Rückblick
select throws_ok($$select fn_praxis_deutung_speichern('00000000-0000-0000-0000-000000059081', 's1', 'Sichtprüfung in Ordnung')$$,
  '23514', null, 'Deuten gehört nicht zu Kontrollieren');
select ok((fn_praxis_kontrolle_abhaken('00000000-0000-0000-0000-000000059081', 's1')) -> 'kontrolle' @> '[{"id": "s1"}]',
  'Messen geht in Kontrollieren');
reset role;
insert into field_job_datei (organisation_id, field_job_id, learner_id, art, storage_pfad, dateiname, mime_type, groesse) values
  ('00000000-0000-0000-0000-000000059011', '00000000-0000-0000-0000-000000059081', '00000000-0000-0000-0000-000000059001',
   'protokoll', '00000000-0000-0000-0000-000000059001/00000000-0000-0000-0000-000000059081/protokoll.pdf', 'protokoll.pdf', 'application/pdf', 1000);
set local role authenticated;
select throws_ok($$select fn_praxis_weiter('00000000-0000-0000-0000-000000059081', 'kontrollieren')$$,
  '23514', null, 'Ohne Rückblick geht es nicht nach Bewerten');
select ok((fn_praxis_rueckblick_speichern('00000000-0000-0000-0000-000000059081',
    array['informieren', 'planen', 'entscheiden', 'ausfuehren', 'kontrollieren'])) ? 'rueckblick_am',
  'Der Rückblick steht am Ende von Kontrollieren');
select is(fn_praxis_weiter('00000000-0000-0000-0000-000000059081', 'kontrollieren'), 'bewerten', 'Weiter nach Bewerten');

-- 26–28: Bewerten: Deuten; Einschätzungen erst in der Reflexion
select throws_ok($$select fn_praxis_einschaetzen('00000000-0000-0000-0000-000000059081', 'selbst',
    '{"funktion": 10, "ausfuehrung": 9, "schutz": 10, "protokoll": 7, "unterlagen": 10}')$$,
  '23514', null, 'Einschätzungen gehören nicht zu Bewerten');
select lives_ok($$select fn_praxis_deutung_speichern('00000000-0000-0000-0000-000000059081', 's1', 'Keine Schäden, Abdeckungen fest')$$,
  'Deuten geht in Bewerten');
select is(fn_praxis_weiter('00000000-0000-0000-0000-000000059081', 'bewerten'), 'reflexion',
  'Nach Bewerten folgt die Reflexion als eigene Phase');

-- 29–33: Reflexion: kein Codewort mehr (0105), Einschätzung im Trainer-Bereich
select hasnt_function('public', 'fn_praxis_trainer_punkte', 'Keine Trainer-Punkte auf dem Gerät der Lernenden');
select hasnt_function('public', 'fn_praxis_trainer_freischalten', 'Kein Freischalten mit Codewort');
select throws_ok($$select fn_praxis_gate('00000000-0000-0000-0000-000000059081', 'zuschalten', 'probewort')$$,
  '23514', null, 'Im neuen Ablauf gibt es kein Codewort');
select is(fn_praxis_freigabe_anfragen('00000000-0000-0000-0000-000000059081', 'bewertung'), 'angefragt',
  'In der Reflexion fragt die lernende Person die Trainer-Einschätzung an');
select throws_ok($$select fn_praxis_trainer_bewerten('00000000-0000-0000-0000-000000059081',
    '{"funktion": 10, "ausfuehrung": 9, "schutz": 10, "protokoll": 7, "unterlagen": 10}')$$,
  '42501', null, 'Die lernende Person schätzt nicht als Trainer:in ein');
reset role;
update field_job set praxisflow = jsonb_set(praxisflow, '{einschaetzung}',
    coalesce(praxisflow -> 'einschaetzung', '{}'::jsonb) || '{"trainer": {"funktion": 10, "ausfuehrung": 9, "schutz": 10, "protokoll": 7, "unterlagen": 10}}'::jsonb)
  where id = '00000000-0000-0000-0000-000000059081';
set local role authenticated;

-- 34: Abschluss ohne „nächstes Mal“
select is(fn_praxis_abschliessen('00000000-0000-0000-0000-000000059081', null), 'ohne_trainer',
  'Abschluss aus der Reflexion ohne Freitext');

select * from finish();
rollback;
