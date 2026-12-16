-- 0096_hilfsfunktionen_privat.sql
-- Hilfsfunktionen der Zugriffsregeln aus der API nehmen (Asana „Hilfsfunktionen
-- der Zugriffsregeln aus der API nehmen“, decisions.md 2026-11-04 „Warnungen des
-- Supabase Security Advisors bewusst akzeptiert“). Umbau ohne neues Verhalten.
--
-- Die 29 SECURITY-DEFINER-Hilfsfunktionen, die nur Zugriffsregeln (RLS, auch
-- Storage) und andere Funktionen brauchen, ziehen in das Schema `privat`. Die
-- Supabase-API (PostgREST) bietet nur `public` und `graphql_public` an
-- (config.toml, api.schemas), damit sind sie per `rpc` nicht mehr aufrufbar.
-- Funktionen, die die App per `rpc` aufruft, bleiben in `public`.
--
-- Was mitzieht:
-- * Zugriffsregeln verweisen intern auf die Funktion (OID), nicht auf ihren
--   Namen; sie greifen nach dem Umzug unverändert.
-- * Rechte bleiben an der Funktion (authenticated darf ausführen, anon nicht).
-- * Funktionen, die eine Hilfsfunktion in ihrem Text beim Namen aufrufen,
--   bekommen den Suchpfad „public, privat“ (Abschnitt 3). Neue oder ersetzte
--   Funktionen, die eine Hilfsfunktion aufrufen, brauchen ab jetzt
--   `set search_path = public, privat`; Test 060 prüft das.

-- 1. Schema
create schema if not exists privat;
revoke all on schema privat from public;
grant usage on schema privat to authenticated, service_role;

-- 2. Hilfsfunktionen verschieben
do $$
declare
  v_namen text[] := array[
    'fn_current_cohort_ids',
    'fn_current_enrolment_ids',
    'fn_darf_foto_sehen',
    'fn_is_afcj_admin',
    'fn_ist_trainer',
    'fn_kann_lektion_lesen',
    'fn_kann_praxisaufgabe_lesen',
    'fn_kann_pruefungsbild_lesen',
    'fn_kann_vokabel_lesen',
    'fn_kann_warmup_lesen',
    'fn_lektion_einschreibung_org',
    'fn_lektion_hat_pruefung',
    'fn_lektion_programm',
    'fn_moderiert_kohorte',
    'fn_praxis_codewort_entsperren',
    'fn_praxis_codewort_setzen',
    'fn_praxis_datei_offen',
    'fn_programm_von_kohorte',
    'fn_programm_von_lektion',
    'fn_teilschritt_im_programm',
    'fn_trainer_darf_anwesenheit',
    'fn_trainer_darf_capture',
    'fn_trainer_darf_field_job',
    'fn_trainer_darf_session',
    'fn_trainer_enrolment_ids',
    'fn_trainer_kohorten_ids',
    'fn_trainer_sieht_pruefung',
    'fn_trainer_sieht_uebung',
    'fn_uebung_bild_sichtbar'
  ];
  v_name text;
  r record;
  v_anzahl int := 0;
begin
  foreach v_name in array v_namen loop
    if not exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace and proname = v_name) then
      raise exception 'Abbruch: Funktion public.% gibt es nicht.', v_name;
    end if;
  end loop;

  for r in
    select p.oid::regprocedure as sig
      from pg_proc p
     where p.pronamespace = 'public'::regnamespace
       and p.proname = any (v_namen)
  loop
    execute format('alter function %s set schema privat', r.sig);
    v_anzahl := v_anzahl + 1;
  end loop;

  if v_anzahl <> array_length(v_namen, 1) then
    raise exception 'Abbruch: % Funktionen verschoben, erwartet %.', v_anzahl, array_length(v_namen, 1);
  end if;
end;
$$;

-- 3. Suchpfad aller Funktionen, die eine Hilfsfunktion beim Namen aufrufen
do $$
declare
  v_muster text;
  r record;
begin
  select '\m(' || string_agg(proname, '|') || ')\s*\('
    into v_muster
    from pg_proc
   where pronamespace = 'privat'::regnamespace;

  for r in
    select p.oid::regprocedure as sig
      from pg_proc p
     where p.pronamespace in ('public'::regnamespace, 'privat'::regnamespace)
       and p.prokind in ('f', 'p')
       and p.prosrc ~ v_muster
  loop
    execute format('alter function %s set search_path = public, privat', r.sig);
  end loop;
end;
$$;
