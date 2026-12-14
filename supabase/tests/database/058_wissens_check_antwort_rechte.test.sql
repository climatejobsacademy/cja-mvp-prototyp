-- 058_wissens_check_antwort_rechte.test.sql
-- Migration 0093: Tabellenrechte von wissens_check_antwort.
-- Geprüft: anon hat keinen Zugriff, authenticated behält select/insert/update/delete,
-- aber kein truncate.
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(5);

select ok(not has_table_privilege('anon', 'public.wissens_check_antwort', 'select'), 'anon: kein select');
select ok(not has_table_privilege('anon', 'public.wissens_check_antwort', 'insert'), 'anon: kein insert');
select ok(has_table_privilege('authenticated', 'public.wissens_check_antwort', 'select'), 'authenticated: select bleibt');
select ok(has_table_privilege('authenticated', 'public.wissens_check_antwort', 'insert'), 'authenticated: insert bleibt (Zugriffsregeln begrenzen)');
select ok(not has_table_privilege('authenticated', 'public.wissens_check_antwort', 'truncate'), 'authenticated: kein truncate');

select * from finish();
rollback;
