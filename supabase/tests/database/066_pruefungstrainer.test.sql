-- 066_pruefungstrainer.test.sql
-- Prüfungstrainer (SR-118). Migration 0102.
-- Pool nur aus Lektionen bis heute und nur mit Kohorten-Schalter; zuerst Fragen
-- zum Wiederholen; Abschlusstest zählt mit; eigene Daten, unveränderlich.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(24);

-- ------------------------------------------------------------
-- Fixtures (als Superuser)
-- 66001 Lernende A (K1, Schalter an), 66002 Lernende B (K2, Schalter aus)
-- L1 gestern geplant (F1–F3), L2 übermorgen geplant (F4). Abstände von einem
-- Tag, damit der Test auch läuft, wenn das Datum in Berlin schon weiter ist als in UTC.
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000066001', 'tap66-a@example.test'),
  ('00000000-0000-0000-0000-000000066002', 'tap66-b@example.test');

insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000066011', 'Betrieb', 'employer', 'aktiv');

insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000066001', 'tap66-a@example.test', 'Anna Lernend', 'tap66_a', 'DE'),
  ('00000000-0000-0000-0000-000000066002', 'tap66-b@example.test', 'Ben Lernend', 'tap66_b', 'DE');

insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000066001', '00000000-0000-0000-0000-000000066011', 'learner'),
  ('00000000-0000-0000-0000-000000066002', '00000000-0000-0000-0000-000000066011', 'learner');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000066021', 'Programm', 'TAP-66', 'published');

insert into modul (id, programme_id, ueberzeile, name, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000066024', '00000000-0000-0000-0000-000000066021', 'Modul IV', 'Schützsteuerungen', 4, 'published');
insert into module (id, programme_id, modul_id, name, reihenfolge, wochentyp, lage) values
  ('00000000-0000-0000-0000-000000066025', '00000000-0000-0000-0000-000000066021', '00000000-0000-0000-0000-000000066024', 'Woche 1', 1, 'theorie', 'online');

insert into course (id, module_id, name, typ, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000066032', '00000000-0000-0000-0000-000000066025', 'Selbstlernen', 'asynchron', 1, 'published');

insert into lesson (id, course_id, name, content_type, reihenfolge, status) values
  ('00000000-0000-0000-0000-0000000660a1', '00000000-0000-0000-0000-000000066032', 'L1', 'repository', 1, 'published'),
  ('00000000-0000-0000-0000-0000000660a2', '00000000-0000-0000-0000-000000066032', 'L2 morgen', 'repository', 2, 'published');

insert into pruefung (id, lesson_id, ziehgroesse) values
  ('00000000-0000-0000-0000-000000066071', '00000000-0000-0000-0000-0000000660a1', 3),
  ('00000000-0000-0000-0000-000000066072', '00000000-0000-0000-0000-0000000660a2', 1);

insert into pruefungsfrage (id, programme_id, kennung, pruefung_id, fragetyp, fragetext, optionen, richtige_option, erklaerungen) values
  ('00000000-0000-0000-0000-000000066081', '00000000-0000-0000-0000-000000066021', 'PT-F1', '00000000-0000-0000-0000-000000066071', 'wissen_begriffe', 'F1', '{a,b,c}', 1, '{x,y,z}'),
  ('00000000-0000-0000-0000-000000066082', '00000000-0000-0000-0000-000000066021', 'PT-F2', '00000000-0000-0000-0000-000000066071', 'wissen_begriffe', 'F2', '{a,b,c}', 1, '{x,y,z}'),
  ('00000000-0000-0000-0000-000000066083', '00000000-0000-0000-0000-000000066021', 'PT-F3', '00000000-0000-0000-0000-000000066071', 'wissen_begriffe', 'F3', '{a,b,c}', 1, '{x,y,z}'),
  ('00000000-0000-0000-0000-000000066084', '00000000-0000-0000-0000-000000066021', 'PT-F4', '00000000-0000-0000-0000-000000066072', 'wissen_begriffe', 'F4', '{a,b,c}', 1, '{x,y,z}');

insert into cohort (id, programme_id, name, start_datum, pruefungstrainer_ab) values
  ('00000000-0000-0000-0000-000000066051', '00000000-0000-0000-0000-000000066021', 'K1', current_date - 10, current_date - 5),
  ('00000000-0000-0000-0000-000000066052', '00000000-0000-0000-0000-000000066021', 'K2', current_date - 10, null);

insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000066061', '00000000-0000-0000-0000-000000066011', '00000000-0000-0000-0000-000000066001', '00000000-0000-0000-0000-000000066051', 'aktiv'),
  ('00000000-0000-0000-0000-000000066062', '00000000-0000-0000-0000-000000066011', '00000000-0000-0000-0000-000000066002', '00000000-0000-0000-0000-000000066052', 'aktiv');

insert into schedule_entry (organisation_id, datum, art, reihenfolge, cohort_id, live_session_id, lesson_id) values
  ('00000000-0000-0000-0000-000000066011', current_date - 1, 'asynchron', 1, '00000000-0000-0000-0000-000000066051', null, '00000000-0000-0000-0000-0000000660a1'),
  ('00000000-0000-0000-0000-000000066011', current_date + 2, 'asynchron', 1, '00000000-0000-0000-0000-000000066051', null, '00000000-0000-0000-0000-0000000660a2'),
  ('00000000-0000-0000-0000-000000066011', current_date - 1, 'asynchron', 1, '00000000-0000-0000-0000-000000066052', null, '00000000-0000-0000-0000-0000000660a1');

-- A hat F2 im Abschlusstest gestern falsch beantwortet.
insert into pruefung_durchgang (id, organisation_id, learner_id, pruefung_id, nummer, anzahl_fragen, abgeschlossen_am, richtig, gewertet, bestanden) values
  ('00000000-0000-0000-0000-000000066091', '00000000-0000-0000-0000-000000066011', '00000000-0000-0000-0000-000000066001', '00000000-0000-0000-0000-000000066071', 1, 1, now() - interval '1 day', 0, true, false);
insert into pruefung_antwort (organisation_id, learner_id, durchgang_id, frage_id, gewaehlte_option, richtig, created_at) values
  ('00000000-0000-0000-0000-000000066011', '00000000-0000-0000-0000-000000066001', '00000000-0000-0000-0000-000000066091', '00000000-0000-0000-0000-000000066082', 2, false, now() - interval '1 day');

-- ------------------------------------------------------------
-- Als Lernende A
-- ------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000066001', 'role', 'authenticated')::text, true);

select ok((fn_pruefungstrainer_stand() ->> 'sichtbar')::boolean, 'A: Prüfungstrainer ist sichtbar');
select is((fn_pruefungstrainer_stand() ->> 'gesamt')::int, 3, 'A: drei Fragen im Pool, die Lektion von morgen fehlt');
select is((fn_pruefungstrainer_stand() ->> 'wiederholen')::int, 1, 'A: F2 aus dem Abschlusstest ist zum Wiederholen');
select is((fn_pruefungstrainer_stand() ->> 'aktuelles_modul')::uuid,
  '00000000-0000-0000-0000-000000066024'::uuid, 'A: aktuelles Modul ist Modul IV (nicht die Woche)');

-- Wunschdatum ohne Testschalter wird ignoriert: die Lektion von übermorgen bleibt draußen.
select is((fn_pruefungstrainer_stand(null, current_date + 3) ->> 'gesamt')::int, 3,
  'ohne Testschalter zählt das echte Datum');

create temp table r1 as select fn_pruefungstrainer_runde_starten() as r;
select is((select jsonb_array_length(r -> 'fragen') from r1), 3, 'Runde 1 hat drei Fragen');
select is((select (r -> 'fragen' -> 0 ->> 'frage_id')::uuid from r1),
  '00000000-0000-0000-0000-000000066082'::uuid, 'Runde 1 beginnt mit der Frage zum Wiederholen');
select ok((select not (r -> 'fragen' -> 0 ? 'richtige_option') from r1), 'Fragen kommen ohne Lösung');

select is((fn_pruefungstrainer_antworten((select (r ->> 'runde_id')::uuid from r1),
  '00000000-0000-0000-0000-000000066082', 1::smallint) ->> 'richtig')::boolean, true, 'F2 richtig beantwortet');
select is((fn_pruefungstrainer_stand() ->> 'wiederholen')::int, 1,
  'nach einer richtigen Antwort ist F2 noch nicht wieder sicher');

select throws_ok(
  format('select fn_pruefungstrainer_antworten(%L, %L, 1::smallint)',
    (select r ->> 'runde_id' from r1), '00000000-0000-0000-0000-000000066082'),
  '23505', null, 'dieselbe Frage zweimal in einer Runde geht nicht');
select throws_ok(
  format('select fn_pruefungstrainer_antworten(%L, %L, 1::smallint)',
    (select r ->> 'runde_id' from r1), '00000000-0000-0000-0000-000000066084'),
  'P0002', null, 'eine Frage außerhalb der Runde geht nicht');

select is((fn_pruefungstrainer_antworten((select (r ->> 'runde_id')::uuid from r1),
  '00000000-0000-0000-0000-000000066081', 1::smallint) ->> 'runde_fertig')::boolean, false, 'Runde nach zwei von drei offen');
select is((fn_pruefungstrainer_antworten((select (r ->> 'runde_id')::uuid from r1),
  '00000000-0000-0000-0000-000000066083', 2::smallint) ->> 'richtig_gesamt')::int, 2, 'Runde fertig mit 2 von 3 richtig');
select ok((fn_pruefungstrainer_stand() ->> 'runde_heute')::boolean, 'Runde heute ist erledigt');
select is((select count(*)::int from fn_pruefungstrainer_tage(current_date - 1, current_date + 2)), 1,
  'ein Tag mit Runde für den Stundenplan');

-- Runde 2: F2 und F3 sind zum Wiederholen und stehen vorn; F2 wieder richtig -> sicher
create temp table r2 as select fn_pruefungstrainer_runde_starten() as r;
select ok((select (r -> 'fragen' -> 0 ->> 'frage_id')::uuid from r2) in
  ('00000000-0000-0000-0000-000000066082'::uuid, '00000000-0000-0000-0000-000000066083'::uuid),
  'Runde 2 beginnt mit einer Frage zum Wiederholen (F2 oder F3)');
do $$ begin
  perform fn_pruefungstrainer_antworten((select (r ->> 'runde_id')::uuid from r2), '00000000-0000-0000-0000-000000066082', 1::smallint);
end $$;
select is((fn_pruefungstrainer_stand() ->> 'sicher')::int, 1, 'F2 ist nach zwei richtigen Antworten sicher');

select throws_ok(
  $$insert into pruefungstraining_antwort (organisation_id, learner_id, runde_id, frage_id, gewaehlte_option, richtig)
    select '00000000-0000-0000-0000-000000066011', '00000000-0000-0000-0000-000000066001', (r ->> 'runde_id')::uuid,
           '00000000-0000-0000-0000-000000066081', 1, true from r2$$,
  '42501', null, 'A schreibt nicht direkt in die Tabelle');

-- ------------------------------------------------------------
-- Als Lernende B (Kohorte ohne Schalter)
-- ------------------------------------------------------------
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000066002', 'role', 'authenticated')::text, true);

select ok(not (fn_pruefungstrainer_stand() ->> 'sichtbar')::boolean, 'B: ohne Schalter nicht sichtbar');
select is((select count(*)::int from pruefungstraining_runde), 0, 'B sieht die Runden von A nicht');
select throws_ok(
  format('select fn_pruefungstrainer_antworten(%L, %L, 1::smallint)',
    (select r ->> 'runde_id' from r2), '00000000-0000-0000-0000-000000066081'),
  'P0002', null, 'B kann nicht in der Runde von A antworten');

-- ------------------------------------------------------------
-- Testschalter (nur Staging): Wunschdatum gilt
-- ------------------------------------------------------------
reset role;
insert into privat.schalter (name, an) values ('pruefungstrainer_testdatum', true);
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000066001', 'role', 'authenticated')::text, true);
select is((fn_pruefungstrainer_stand(null, current_date + 3) ->> 'gesamt')::int, 4,
  'mit Testschalter zählt das Wunschdatum (Lektion von übermorgen ist dabei)');

-- ------------------------------------------------------------
-- Rechte
-- ------------------------------------------------------------
reset role;
select ok(not has_function_privilege('anon', 'public.fn_pruefungstrainer_runde_starten(uuid, date)', 'execute')
  and not has_function_privilege('authenticated', 'privat.fn_pruefungstrainer_pool(uuid, date)', 'execute'),
  'anon startet keine Runde, authenticated ruft den Pool nicht direkt auf');

select * from finish();
rollback;
