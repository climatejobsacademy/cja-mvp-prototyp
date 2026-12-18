-- 065_trigger_suchpfad.test.sql
-- Migration 0101: Keine Funktion in public ohne festen Suchpfad
-- (Security Advisor „Function Search Path Mutable“).
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(1);

select is(
  (select array_agg(p.proname::text order by p.proname)
     from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.prokind = 'f'
      and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')),
  null,
  'jede Funktion in public hat einen festen Suchpfad'
);

select * from finish();
rollback;
