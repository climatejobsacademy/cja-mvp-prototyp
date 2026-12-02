-- 047_vokabelquelle_warmup.test.sql
-- SR-104 (Migration 0076): Vokabelquelle je Programm (vokabel, warmup,
-- warmup_vokabel) und SR-84 (ergänzt 02.12.2026): Warm-up als Flashcards mit
-- „erledigt“ je Person (warmup_erledigt, fn_warmup_erledigt_setzen).
-- Geprüft: Schema und RLS, Lesen nur veröffentlichter Warm-ups lesbarer
-- Lektionen, Vokabeln nur über solche Warm-ups, kein Schreiben für
-- Lernende, Programm-Prüfung, „Entwurf bei Änderung“, Bilder-Policy,
-- „erledigt“ nur für die eigene Person, kein unit_progress, Löschweg.
--
-- Nicht per pgTAP prüfbar: Ausliefern der Bilder per Signed URL.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(38);

-- ------------------------------------------------------------
-- Fixtures (als Superuser), Kennungen …047xxx
-- L1, L2 Kohorte K1 (Programm P1), L3 Kohorte K2 (Programm P2),
-- L4 ohne Einschreibung, TR Trainer:in, ADM AfCJ admin.
-- Lektionen (P1): LA (Warm-up WA veröffentlicht), LB (Warm-up WB Entwurf),
-- LC (Lektion unveröffentlicht, Warm-up WC veröffentlicht); (P2): LD (WD veröffentlicht).
-- Vokabeln: V1 (P1, in WA, mit Bild), V2 (P1, nur in WB, mit Bild),
-- V3 (P1, in keinem Warm-up), V4 (P2, in WD).
-- ------------------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000047001', 'vq-l1@example.test'),
  ('00000000-0000-0000-0000-000000047002', 'vq-l2@example.test'),
  ('00000000-0000-0000-0000-000000047003', 'vq-l3@example.test'),
  ('00000000-0000-0000-0000-000000047004', 'vq-l4@example.test'),
  ('00000000-0000-0000-0000-000000047005', 'vq-tr@example.test'),
  ('00000000-0000-0000-0000-000000047006', 'vq-adm@example.test');

insert into organisation (id, name, typ, status) values
  ('00000000-0000-0000-0000-000000047011', 'Betrieb A', 'employer', 'aktiv'),
  ('00000000-0000-0000-0000-000000047013', 'AfCJ', 'afcj', 'aktiv');

insert into person (id, email, name, username, sprache) values
  ('00000000-0000-0000-0000-000000047001', 'vq-l1@example.test', 'Lernende Eins', 'vq_l1', 'DE'),
  ('00000000-0000-0000-0000-000000047002', 'vq-l2@example.test', 'Lernende Zwei', 'vq_l2', 'DE'),
  ('00000000-0000-0000-0000-000000047003', 'vq-l3@example.test', 'Lernende Drei', 'vq_l3', 'DE'),
  ('00000000-0000-0000-0000-000000047004', 'vq-l4@example.test', 'Lernende Vier', 'vq_l4', 'DE'),
  ('00000000-0000-0000-0000-000000047005', 'vq-tr@example.test', 'Trainerin', 'vq_tr', 'DE'),
  ('00000000-0000-0000-0000-000000047006', 'vq-adm@example.test', 'Admin', 'vq_adm', 'DE');

insert into org_membership (person_id, organisation_id) values
  ('00000000-0000-0000-0000-000000047001', '00000000-0000-0000-0000-000000047011'),
  ('00000000-0000-0000-0000-000000047002', '00000000-0000-0000-0000-000000047011'),
  ('00000000-0000-0000-0000-000000047003', '00000000-0000-0000-0000-000000047011'),
  ('00000000-0000-0000-0000-000000047004', '00000000-0000-0000-0000-000000047011'),
  ('00000000-0000-0000-0000-000000047005', '00000000-0000-0000-0000-000000047011'),
  ('00000000-0000-0000-0000-000000047006', '00000000-0000-0000-0000-000000047013');

insert into role_assignment (person_id, organisation_id, rolle) values
  ('00000000-0000-0000-0000-000000047001', '00000000-0000-0000-0000-000000047011', 'learner'),
  ('00000000-0000-0000-0000-000000047002', '00000000-0000-0000-0000-000000047011', 'learner'),
  ('00000000-0000-0000-0000-000000047003', '00000000-0000-0000-0000-000000047011', 'learner'),
  ('00000000-0000-0000-0000-000000047004', '00000000-0000-0000-0000-000000047011', 'learner'),
  ('00000000-0000-0000-0000-000000047005', '00000000-0000-0000-0000-000000047011', 'trainer'),
  ('00000000-0000-0000-0000-000000047006', '00000000-0000-0000-0000-000000047013', 'afcj_admin');

insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000047021', 'Programm 1', 'VQ-P1', 'published'),
  ('00000000-0000-0000-0000-000000047022', 'Programm 2', 'VQ-P2', 'published');

insert into course (id, programme_id, name, typ, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000047031', '00000000-0000-0000-0000-000000047021', 'Kurs 1', 'synchron', 1, 'published'),
  ('00000000-0000-0000-0000-000000047032', '00000000-0000-0000-0000-000000047022', 'Kurs 2', 'synchron', 1, 'published');

insert into lesson (id, course_id, name, content_type, reihenfolge, status) values
  ('00000000-0000-0000-0000-0000000470a1', '00000000-0000-0000-0000-000000047031', 'LA', 'live', 1, 'published'),
  ('00000000-0000-0000-0000-0000000470a2', '00000000-0000-0000-0000-000000047031', 'LB', 'live', 2, 'published'),
  ('00000000-0000-0000-0000-0000000470a3', '00000000-0000-0000-0000-000000047031', 'LC', 'live', 3, 'unpublished'),
  ('00000000-0000-0000-0000-0000000470a4', '00000000-0000-0000-0000-000000047032', 'LD', 'live', 1, 'published');

insert into cohort (id, programme_id, name, start_datum) values
  ('00000000-0000-0000-0000-000000047051', '00000000-0000-0000-0000-000000047021', 'K1', '2027-01-04'),
  ('00000000-0000-0000-0000-000000047052', '00000000-0000-0000-0000-000000047022', 'K2', '2027-01-04');

insert into enrolment (id, organisation_id, learner_id, cohort_id, status) values
  ('00000000-0000-0000-0000-000000047061', '00000000-0000-0000-0000-000000047011', '00000000-0000-0000-0000-000000047001', '00000000-0000-0000-0000-000000047051', 'aktiv'),
  ('00000000-0000-0000-0000-000000047062', '00000000-0000-0000-0000-000000047011', '00000000-0000-0000-0000-000000047002', '00000000-0000-0000-0000-000000047051', 'aktiv'),
  ('00000000-0000-0000-0000-000000047063', '00000000-0000-0000-0000-000000047011', '00000000-0000-0000-0000-000000047003', '00000000-0000-0000-0000-000000047052', 'aktiv');

insert into vokabel (id, programme_id, kennung, wort, erklaerung, beispiel, formen, bild, bild_alt) values
  ('00000000-0000-0000-0000-0000000470c1', '00000000-0000-0000-0000-000000047021', 'V-1', 'die Diode', 'Ein Bauteil.', 'Ich prüfe die Diode.', '{Dioden}', 'v1.png', 'Schaltzeichen der Diode'),
  ('00000000-0000-0000-0000-0000000470c2', '00000000-0000-0000-0000-000000047021', 'V-2', 'der Leiter', 'Leitet Strom.', 'Der Leiter ist aus Kupfer.', '{}', 'v2.png', 'Ein Kupferleiter'),
  ('00000000-0000-0000-0000-0000000470c3', '00000000-0000-0000-0000-000000047021', 'V-3', 'die Klemme', 'Verbindet Leiter.', 'Ich ziehe die Klemme fest.', '{}', null, null),
  ('00000000-0000-0000-0000-0000000470c4', '00000000-0000-0000-0000-000000047022', 'V-1', 'der Akku', 'Speichert Strom.', 'Der Akku ist voll.', '{}', null, null);

insert into warmup (id, lesson_id) values
  ('00000000-0000-0000-0000-0000000470d1', '00000000-0000-0000-0000-0000000470a1'),
  ('00000000-0000-0000-0000-0000000470d2', '00000000-0000-0000-0000-0000000470a2'),
  ('00000000-0000-0000-0000-0000000470d3', '00000000-0000-0000-0000-0000000470a3'),
  ('00000000-0000-0000-0000-0000000470d4', '00000000-0000-0000-0000-0000000470a4');

insert into warmup_vokabel (warmup_id, vokabel_id, reihenfolge) values
  ('00000000-0000-0000-0000-0000000470d1', '00000000-0000-0000-0000-0000000470c1', 1),
  ('00000000-0000-0000-0000-0000000470d2', '00000000-0000-0000-0000-0000000470c2', 1),
  ('00000000-0000-0000-0000-0000000470d3', '00000000-0000-0000-0000-0000000470c2', 1),
  ('00000000-0000-0000-0000-0000000470d4', '00000000-0000-0000-0000-0000000470c4', 1);

-- Veröffentlichen nach dem Befüllen (das Befüllen setzt auf Entwurf)
update warmup set status = 'veroeffentlicht'
 where id in ('00000000-0000-0000-0000-0000000470d1', '00000000-0000-0000-0000-0000000470d3', '00000000-0000-0000-0000-0000000470d4');

insert into storage.objects (bucket_id, name) values
  ('fachsprache-bilder', 'vokabeln/00000000-0000-0000-0000-000000047021/v1.png'),
  ('fachsprache-bilder', 'vokabeln/00000000-0000-0000-0000-000000047021/v2.png'),
  ('fachsprache-bilder', 'vokabeln/00000000-0000-0000-0000-000000047021/verwaist.png');

create function pg_temp.zeilen(p_sql text) returns integer
language plpgsql as $$
declare n integer;
begin
  execute p_sql;
  get diagnostics n = row_count;
  return n;
end;
$$;
grant execute on function pg_temp.zeilen(text) to public;

-- ------------------------------------------------------------
-- Schema und RLS
-- ------------------------------------------------------------
select has_table('public', 'vokabel', 'SR-104: Tabelle vokabel existiert');
select has_table('public', 'warmup', 'SR-104: Tabelle warmup existiert');
select has_table('public', 'warmup_vokabel', 'SR-104: Tabelle warmup_vokabel existiert');
select has_table('public', 'warmup_erledigt', 'SR-84: Tabelle warmup_erledigt existiert');
select is(
  (select bool_and(relrowsecurity) from pg_class
    where oid in ('public.vokabel'::regclass, 'public.warmup'::regclass,
                  'public.warmup_vokabel'::regclass, 'public.warmup_erledigt'::regclass)),
  true, 'SR-104: RLS ist auf allen vier Tabellen eingeschaltet');
select is(has_table_privilege('anon', 'public.vokabel', 'select'), false,
  'SR-104: anon hat keinen Zugriff auf vokabel');

-- ------------------------------------------------------------
-- Datenregeln (als Superuser)
-- ------------------------------------------------------------
select throws_ok(
  $$insert into vokabel (programme_id, kennung, wort, erklaerung, beispiel)
    values ('00000000-0000-0000-0000-000000047021', 'V-1', 'doppelt', 'x', 'x')$$,
  '23505', null, 'SR-104: Kennung ist je Programm eindeutig');
select lives_ok(
  $$insert into vokabel (id, programme_id, kennung, wort, erklaerung, beispiel)
    values ('00000000-0000-0000-0000-0000000470c9', '00000000-0000-0000-0000-000000047022', 'V-2', 'gleiche Kennung', 'x', 'x')$$,
  'SR-104: dieselbe Kennung in einem anderen Programm ist erlaubt');
select throws_ok(
  $$insert into vokabel (programme_id, kennung, wort, erklaerung, beispiel, bild)
    values ('00000000-0000-0000-0000-000000047021', 'V-8', 'Bild', 'x', 'x', 'b.png')$$,
  '23514', null, 'SR-104: Bild ohne Bildbeschreibung wird abgelehnt');
select throws_ok(
  $$insert into vokabel (programme_id, kennung, wort, erklaerung, beispiel, bild, bild_alt)
    values ('00000000-0000-0000-0000-000000047021', 'V-8', 'Bild', 'x', 'x', 'x.svg', 'Text')$$,
  '23514', null, 'SR-104: nur PNG/JPG/WebP als Bild');
select throws_ok(
  $$insert into vokabel (programme_id, kennung, wort, erklaerung, beispiel)
    values ('00000000-0000-0000-0000-000000047021', 'V-8', 'Wort', ' ', 'x')$$,
  '23514', null, 'SR-104: Erklärung darf nicht leer sein');
select throws_ok(
  $$insert into warmup_vokabel (warmup_id, vokabel_id, reihenfolge)
    values ('00000000-0000-0000-0000-0000000470d1', '00000000-0000-0000-0000-0000000470c4', 2)$$,
  '23514', null, 'SR-104: Vokabel eines anderen Programms passt nicht in das Warm-up');

-- Entwurf bei Änderung: Wort ändern
update vokabel set erklaerung = 'Ein Halbleiter-Bauteil.' where id = '00000000-0000-0000-0000-0000000470c1';
select is((select status from warmup where id = '00000000-0000-0000-0000-0000000470d1'), 'entwurf',
  'SR-84: geändertes Wort setzt das Warm-up, in dem es steht, auf Entwurf');
update warmup set status = 'veroeffentlicht' where id = '00000000-0000-0000-0000-0000000470d1';

-- Wort ohne inhaltliche Änderung (gleicher Wert): bleibt veröffentlicht
update vokabel set erklaerung = 'Ein Halbleiter-Bauteil.' where id = '00000000-0000-0000-0000-0000000470c1';
select is((select status from warmup where id = '00000000-0000-0000-0000-0000000470d1'), 'veroeffentlicht',
  'SR-84: unveränderter Inhalt lässt das Warm-up veröffentlicht');

-- Entwurf bei Änderung: Wortliste ändern
insert into warmup_vokabel (warmup_id, vokabel_id, reihenfolge)
values ('00000000-0000-0000-0000-0000000470d1', '00000000-0000-0000-0000-0000000470c3', 2);
select is((select status from warmup where id = '00000000-0000-0000-0000-0000000470d1'), 'entwurf',
  'SR-84: neue Karte im Warm-up setzt es auf Entwurf');
delete from warmup_vokabel
 where warmup_id = '00000000-0000-0000-0000-0000000470d1' and vokabel_id = '00000000-0000-0000-0000-0000000470c3';
update warmup set status = 'veroeffentlicht' where id = '00000000-0000-0000-0000-0000000470d1';

select throws_ok(
  $$delete from vokabel where id = '00000000-0000-0000-0000-0000000470c1'$$,
  '23503', null, 'SR-104: eine Vokabel in einem Warm-up lässt sich nicht löschen');

-- ------------------------------------------------------------
-- Lesen als L1 (Programm P1)
-- ------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000047001', 'role', 'authenticated')::text, true);

select results_eq(
  $$select id from warmup order by id$$,
  $$values ('00000000-0000-0000-0000-0000000470d1'::uuid)$$,
  'SR-84: L1 sieht nur das veröffentlichte Warm-up einer lesbaren Lektion (nicht Entwurf, nicht unveröffentlichte Lektion, nicht anderes Programm)');
select results_eq(
  $$select vokabel_id from warmup_vokabel order by vokabel_id$$,
  $$values ('00000000-0000-0000-0000-0000000470c1'::uuid)$$,
  'SR-104: L1 sieht nur die Wortliste des lesbaren Warm-ups');
select results_eq(
  $$select kennung from vokabel order by kennung$$,
  $$values ('V-1')$$,
  'SR-104: L1 sieht nur Vokabeln aus lesbaren, veröffentlichten Warm-ups');
select results_eq(
  $$select storage.filename(name) from storage.objects where bucket_id = 'fachsprache-bilder' and name like 'vokabeln/%' order by name$$,
  $$values ('v1.png')$$,
  'SR-104: L1 liest nur Bilder lesbarer Vokabeln (nicht aus Entwürfen, keine verwaisten Dateien)');

select throws_ok(
  $$insert into vokabel (programme_id, kennung, wort, erklaerung, beispiel)
    values ('00000000-0000-0000-0000-000000047021', 'V-7', 'Wort', 'x', 'x')$$,
  '42501', null, 'SR-104: Lernende legen keine Vokabeln an');
select is(pg_temp.zeilen($$update warmup set status = 'veroeffentlicht' where id = '00000000-0000-0000-0000-0000000470d2'$$), 0,
  'SR-84: Lernende veröffentlichen kein Warm-up');
select is(pg_temp.zeilen($$delete from warmup_vokabel$$), 0,
  'SR-104: Lernende ändern keine Wortlisten');

-- erledigt
select is(fn_warmup_erledigt_setzen('00000000-0000-0000-0000-0000000470d1'), true,
  'SR-84: veröffentlichtes, lesbares Warm-up wird als erledigt gespeichert');
select is(fn_warmup_erledigt_setzen('00000000-0000-0000-0000-0000000470d1'), false,
  'SR-84: zweiter Aufruf ändert nichts (einmal je Person und Warm-up)');
select is((select count(*)::int from warmup_erledigt), 1,
  'SR-84: Lernende sehen die eigene Zeile');
select throws_ok(
  $$select fn_warmup_erledigt_setzen('00000000-0000-0000-0000-0000000470d2')$$,
  'P0002', null, 'SR-84: Warm-up im Entwurf lässt sich nicht als erledigt speichern');
select throws_ok(
  $$insert into warmup_erledigt (organisation_id, learner_id, warmup_id)
    values ('00000000-0000-0000-0000-000000047011', '00000000-0000-0000-0000-000000047001', '00000000-0000-0000-0000-0000000470d2')$$,
  '42501', null, 'SR-84: Lernende schreiben nicht direkt in warmup_erledigt');

-- ------------------------------------------------------------
-- Andere Personen
-- ------------------------------------------------------------
select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000047002', 'role', 'authenticated')::text, true);
select is_empty($$select 1 from warmup_erledigt$$,
  'SR-84: andere Lernende derselben Kohorte sehen den Stand nicht');

select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000047003', 'role', 'authenticated')::text, true);
select results_eq(
  $$select kennung from vokabel order by kennung$$,
  $$values ('V-1')$$,
  'SR-104: L3 (Programm P2) sieht nur die Vokabeln seines Programms');
select throws_ok(
  $$select fn_warmup_erledigt_setzen('00000000-0000-0000-0000-0000000470d1')$$,
  'P0002', null, 'SR-84: ohne Zugang zur Lektion kein Speichern');

select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000047004', 'role', 'authenticated')::text, true);
select is_empty($$select 1 from warmup union all select 1 from vokabel$$,
  'SR-104: ohne Einschreibung keine Warm-ups und keine Vokabeln');

select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000047005', 'role', 'authenticated')::text, true);
select is_empty($$select 1 from warmup_erledigt$$,
  'SR-84: Trainer:innen sehen den Stand nicht');

select set_config('request.jwt.claims',
  json_build_object('sub', '00000000-0000-0000-0000-000000047006', 'role', 'authenticated')::text, true);
select is((select count(*)::int from vokabel where programme_id = '00000000-0000-0000-0000-000000047021'), 3,
  'SR-104: AfCJ admin liest alle Vokabeln, auch ohne Warm-up');
select is((select count(*)::int from warmup_erledigt), 1,
  'SR-84: AfCJ admin liest alle erledigt-Zeilen');

reset role;

select is(
  (select organisation_id from warmup_erledigt where learner_id = '00000000-0000-0000-0000-000000047001'),
  '00000000-0000-0000-0000-000000047011'::uuid,
  'SR-84: Organisation kommt aus der Einschreibung');
select is_empty(
  $$select 1 from unit_progress where learner_id = '00000000-0000-0000-0000-000000047001'
    union all select 1 from competency_evidence where learner_id = '00000000-0000-0000-0000-000000047001'$$,
  'SR-84: weder unit_progress noch competency_evidence entstehen');

delete from person where id = '00000000-0000-0000-0000-000000047001';
select is_empty(
  $$select 1 from warmup_erledigt where learner_id = '00000000-0000-0000-0000-000000047001'$$,
  'SR-84: Löschweg entfernt den Stand mit der Person');

select * from finish();
rollback;
