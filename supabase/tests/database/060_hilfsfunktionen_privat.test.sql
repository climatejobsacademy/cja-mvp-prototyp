-- 060_hilfsfunktionen_privat.test.sql
-- Migration 0096: Hilfsfunktionen der Zugriffsregeln liegen im Schema privat,
-- das die API nicht anbietet. Geprüft: Anzahl und Ort, Rechte, Suchpfad aller
-- Aufrufer, und dass eine Zugriffsregel über die verschobene Funktion greift.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(9);

select is(
  (select count(*)::int from pg_proc where pronamespace = 'privat'::regnamespace),
  62, '62 Hilfsfunktionen im Schema privat (0096: 29, 0097: +2, 0100: +2, 0102: +3, 0104: +3, 0105: +1, 0106: +2, 0107: +6, 0108: +1, 0111: +9, 0112: +4)');

select is(
  (select count(*)::int from pg_proc where pronamespace = 'public'::regnamespace
     and proname in (select proname from pg_proc where pronamespace = 'privat'::regnamespace)),
  0, 'keine Hilfsfunktion mehr in public');

select ok(has_schema_privilege('authenticated', 'privat', 'usage'), 'authenticated darf privat benutzen');
select ok(not has_schema_privilege('anon', 'privat', 'usage'), 'anon darf privat nicht benutzen');

select ok(has_function_privilege('authenticated', 'privat.fn_is_afcj_admin()', 'execute'),
  'authenticated darf fn_is_afcj_admin weiter ausführen (für Zugriffsregeln)');
select ok(not has_function_privilege('anon', 'privat.fn_is_afcj_admin()', 'execute'),
  'anon darf fn_is_afcj_admin weiter nicht ausführen');

-- Jede Funktion, die eine Hilfsfunktion beim Namen aufruft, findet sie über den Suchpfad.
select is(
  (select coalesce(string_agg(p.oid::regprocedure::text, ', '), '')
     from pg_proc p
    where p.pronamespace in ('public'::regnamespace, 'privat'::regnamespace)
      and p.prokind in ('f', 'p')
      and p.prosrc ~ ('\m(' || (select string_agg(proname, '|') from pg_proc where pronamespace = 'privat'::regnamespace) || ')\s*\(')
      and not coalesce(p.proconfig, '{}') && array['search_path=public, privat']),
  '', 'alle Aufrufer von Hilfsfunktionen haben den Suchpfad public, privat');

-- Zugriffsregeln verweisen weiter auf die verschobenen Funktionen.
select ok(
  exists (select 1 from pg_policies where schemaname = 'public' and qual like '%privat.fn_is_afcj_admin()%'),
  'Zugriffsregeln nutzen privat.fn_is_afcj_admin');

-- Ohne Anmeldung (keine Admin-Rolle) liefert die Hilfsfunktion false statt eines Fehlers.
set local role authenticated;
select is(privat.fn_is_afcj_admin(), false, 'fn_is_afcj_admin läuft für authenticated ohne Fehler');
reset role;

select * from finish();
rollback;
