-- 0094_praxisflow_zuschnitt.sql
-- SR-64, SR-89, SR-90, SR-91 (geändert 14.12.2026): Phasenzuschnitt nach der
-- vollständigen Handlung, Rückmeldung des Trainers nach der ersten Praxiswoche.
--
-- Neu nur für Praxisaufträge mit praxisflow.version = 2 („Version 2“); alle
-- anderen laufen unverändert nach den bisherigen Regeln. Version 2 setzt
-- fn_praxis_version2_starten, nur bei einem noch nicht begonnenen Auftrag.
-- Ohne diesen Aufruf ändert die Migration am Verhalten nichts.
--
-- Version 2:
--   Informieren   Auftrag, Hilfen, Notizen (freiwillig)
--   Planen        Materialplan (Bezeichnung, Stückzahl Pflicht; Maße/Daten,
--                 Preis freiwillig), Arbeitsplan (Arbeitsschritt Pflicht;
--                 Werkzeug/Hilfsmittel/Vorschrift freiwillig)
--   Entscheiden   Plan prüfen und dort bearbeiten, bis er freigegeben ist
--   Durchführen   (Kennung ausfuehren) Plan nur lesen, ein Weiter
--   Kontrollieren Messen, Freigabe zum Zuschalten, Prüfprotokoll, Rückblick
--   Bewerten      Messwerte deuten (Freitexte mit Interpretation)
--   reflexion     neue Phase außerhalb der vollständigen Handlung:
--                 Selbst-, Peer- und Fremdbewertung; Codewort und Auswahl der
--                 Trainer:in vor den Punkten; „Was machst du beim nächsten Mal
--                 anders?“ entfällt.
--
-- Freigaben bleiben vorerst beim Codewort; fn_praxis_trainer_freischalten
-- kapselt die Fremdbewertung so, dass ein Trainer-Backend sie später ersetzen kann.

-- ============================================================
-- Phase reflexion
-- ============================================================
alter table field_job drop constraint field_job_phase_check;
alter table field_job add constraint field_job_phase_check check (phase in (
  'informieren', 'planen', 'entscheiden', 'ausfuehren',
  'kontrollieren', 'bewerten', 'reflexion', 'abgeschlossen'
));

alter table praxis_ereignis drop constraint praxis_ereignis_phase_check;
alter table praxis_ereignis add constraint praxis_ereignis_phase_check check (phase in (
  'informieren', 'planen', 'entscheiden', 'ausfuehren',
  'kontrollieren', 'bewerten', 'reflexion', 'abgeschlossen'
));

create or replace function fn_praxis_phase_nr(p_phase text)
returns int
language sql
immutable
set search_path = public
as $$
  select array_position(array[
    'informieren', 'planen', 'entscheiden', 'ausfuehren',
    'kontrollieren', 'bewerten', 'reflexion', 'abgeschlossen'
  ], p_phase);
$$;

create or replace function fn_praxis_v2(v field_job)
returns boolean
language sql
immutable
set search_path = public
as $$
  select coalesce(v.praxisflow ->> 'version', '') = '2';
$$;

revoke execute on function fn_praxis_v2(field_job) from public, anon, authenticated;

-- ============================================================
-- Version 2 starten
-- ============================================================
create or replace function fn_praxis_version2_starten(p_job uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v field_job;
  v_flow jsonb;
begin
  v := fn_praxis_eigener_job(p_job);
  if fn_praxis_v2(v) then
    return v.praxisflow;
  end if;
  if v.phase <> 'informieren'
     or v.praxisflow ?| array['schritte', 'werkzeuge', 'materialien', 'erledigt', 'kontrolle',
                              'deutungen', 'einschaetzung', 'durchlaeufe', 'plan_freigegeben_am'] then
    raise exception 'Dieser Praxisauftrag läuft nach dem bisherigen Ablauf' using errcode = '23514';
  end if;
  v_flow := v.praxisflow || jsonb_build_object('version', 2);
  update field_job set praxisflow = v_flow where id = v.id;
  return v_flow;
end;
$$;

-- ============================================================
-- Informieren: Notizen
-- ============================================================
create or replace function fn_praxis_notizen_speichern(p_job uuid, p_text text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v field_job;
  v_text text;
  v_flow jsonb;
begin
  v := fn_praxis_eigener_job(p_job);
  if not fn_praxis_v2(v) then
    raise exception 'Notizen gibt es nur im neuen Ablauf' using errcode = '23514';
  end if;
  if v.phase = 'abgeschlossen' then
    raise exception 'Der Praxisauftrag ist abgeschlossen' using errcode = '23514';
  end if;
  v_text := nullif(btrim(coalesce(p_text, '')), '');
  if char_length(coalesce(v_text, '')) > 4000 then
    raise exception 'Höchstens 4000 Zeichen' using errcode = '23514';
  end if;
  v_flow := case when v_text is null then v.praxisflow - 'notizen'
                 else v.praxisflow || jsonb_build_object('notizen', v_text) end;
  update field_job set praxisflow = v_flow where id = v.id;
  return v_flow;
end;
$$;

-- ============================================================
-- Planen: Materialplan und Arbeitsplan als Tabellen
-- ============================================================
-- Feld als Text: null, wenn leer; Fehler, wenn zu lang.
create or replace function fn_praxis_zelle(p_zeile jsonb, p_feld text, p_max int)
returns text
language plpgsql
immutable
set search_path = public
as $$
declare
  v text;
begin
  if p_zeile -> p_feld is not null and jsonb_typeof(p_zeile -> p_feld) not in ('string', 'number', 'null') then
    raise exception 'Ungültiger Wert in der Spalte %', p_feld using errcode = '22023';
  end if;
  v := nullif(btrim(coalesce(p_zeile ->> p_feld, '')), '');
  if char_length(coalesce(v, '')) > p_max then
    raise exception 'Höchstens % Zeichen je Feld', p_max using errcode = '23514';
  end if;
  return v;
end;
$$;

-- Zahl aus einem Feld (Komma oder Punkt); null, wenn leer.
create or replace function fn_praxis_zahl(p_text text)
returns numeric
language plpgsql
immutable
set search_path = public
as $$
begin
  if p_text is null then
    return null;
  end if;
  if replace(p_text, ',', '.') !~ '^[0-9]{1,7}(\.[0-9]{1,2})?$' then
    raise exception 'Bitte eine Zahl eintragen (z. B. 2 oder 12,50)' using errcode = '23514';
  end if;
  return replace(p_text, ',', '.')::numeric;
end;
$$;

revoke execute on function fn_praxis_zelle(jsonb, text, int) from public, anon, authenticated;
revoke execute on function fn_praxis_zahl(text) from public, anon, authenticated;

create or replace function fn_praxis_plan2_speichern(p_job uuid, p_materialplan jsonb, p_arbeitsplan jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v field_job;
  v_material jsonb := '[]'::jsonb;
  v_arbeit jsonb := '[]'::jsonb;
  v_zeile jsonb;
  v_bez text;
  v_stueck text;
  v_masse text;
  v_preis text;
  v_schritt text;
  v_hilfe text;
  v_flow jsonb;
begin
  v := fn_praxis_eigener_job(p_job);
  if not fn_praxis_v2(v) then
    raise exception 'Diese Tabellen gibt es nur im neuen Ablauf' using errcode = '23514';
  end if;
  if not (v.phase = 'planen' or (v.phase = 'entscheiden' and not (v.praxisflow ? 'plan_freigegeben_am'))) then
    raise exception 'Der Plan lässt sich nur in Planen und in Entscheiden vor der Freigabe ändern' using errcode = '23514';
  end if;
  if jsonb_typeof(coalesce(p_materialplan, '[]'::jsonb)) <> 'array'
     or jsonb_typeof(coalesce(p_arbeitsplan, '[]'::jsonb)) <> 'array' then
    raise exception 'Material- und Arbeitsplan müssen Listen sein' using errcode = '22023';
  end if;
  if jsonb_array_length(coalesce(p_materialplan, '[]'::jsonb)) > 50
     or jsonb_array_length(coalesce(p_arbeitsplan, '[]'::jsonb)) > 50 then
    raise exception 'Höchstens 50 Zeilen je Tabelle' using errcode = '23514';
  end if;

  for v_zeile in select z from jsonb_array_elements(coalesce(p_materialplan, '[]'::jsonb)) z loop
    if jsonb_typeof(v_zeile) <> 'object' then
      raise exception 'Ungültige Zeile im Materialplan' using errcode = '22023';
    end if;
    v_bez := fn_praxis_zelle(v_zeile, 'bezeichnung', 200);
    v_stueck := fn_praxis_zelle(v_zeile, 'stueck', 12);
    v_masse := fn_praxis_zelle(v_zeile, 'masse', 200);
    v_preis := fn_praxis_zelle(v_zeile, 'preis', 12);
    -- Ganz leere Zeilen fallen weg.
    continue when v_bez is null and v_stueck is null and v_masse is null and v_preis is null;
    if v_bez is null or v_stueck is null then
      raise exception 'Im Materialplan braucht jede Zeile Bezeichnung und Stückzahl' using errcode = '23514';
    end if;
    if fn_praxis_zahl(v_stueck) <= 0 then
      raise exception 'Die Stückzahl muss größer als 0 sein' using errcode = '23514';
    end if;
    perform fn_praxis_zahl(v_preis);
    v_material := v_material || jsonb_build_array(jsonb_build_object(
      'id', gen_random_uuid()::text,
      'pos', jsonb_array_length(v_material) + 1,
      'bezeichnung', v_bez,
      'stueck', fn_praxis_zahl(v_stueck),
      'masse', v_masse,
      'preis', fn_praxis_zahl(v_preis)
    ));
  end loop;

  for v_zeile in select z from jsonb_array_elements(coalesce(p_arbeitsplan, '[]'::jsonb)) z loop
    if jsonb_typeof(v_zeile) <> 'object' then
      raise exception 'Ungültige Zeile im Arbeitsplan' using errcode = '22023';
    end if;
    v_schritt := fn_praxis_zelle(v_zeile, 'schritt', 300);
    v_hilfe := fn_praxis_zelle(v_zeile, 'hilfsmittel', 300);
    continue when v_schritt is null and v_hilfe is null;
    if v_schritt is null then
      raise exception 'Im Arbeitsplan braucht jede Zeile einen Arbeitsschritt' using errcode = '23514';
    end if;
    v_arbeit := v_arbeit || jsonb_build_array(jsonb_build_object(
      'id', gen_random_uuid()::text,
      'schritt', v_schritt,
      'hilfsmittel', v_hilfe
    ));
  end loop;

  v_flow := v.praxisflow || jsonb_build_object('materialplan', v_material, 'arbeitsplan', v_arbeit);
  update field_job set praxisflow = v_flow where id = v.id;
  return v_flow;
end;
$$;

-- Alte Planlisten und Abhaken gibt es in Version 2 nicht.
alter function fn_praxis_plan_speichern(uuid, text[], text[], text[]) rename to fn_praxis_plan_speichern_v1;
revoke execute on function fn_praxis_plan_speichern_v1(uuid, text[], text[], text[]) from public, anon, authenticated;
create or replace function fn_praxis_plan_speichern(p_job uuid, p_werkzeuge text[], p_materialien text[], p_schritte text[])
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if fn_praxis_v2(fn_praxis_eigener_job(p_job)) then
    raise exception 'Im neuen Ablauf über Material- und Arbeitsplan speichern' using errcode = '23514';
  end if;
  return fn_praxis_plan_speichern_v1(p_job, p_werkzeuge, p_materialien, p_schritte);
end;
$$;

alter function fn_praxis_schritt_abhaken(uuid, text) rename to fn_praxis_schritt_abhaken_v1;
revoke execute on function fn_praxis_schritt_abhaken_v1(uuid, text) from public, anon, authenticated;
create or replace function fn_praxis_schritt_abhaken(p_job uuid, p_schritt text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if fn_praxis_v2(fn_praxis_eigener_job(p_job)) then
    raise exception 'Im neuen Ablauf werden keine einzelnen Arbeitsschritte abgehakt' using errcode = '23514';
  end if;
  return fn_praxis_schritt_abhaken_v1(p_job, p_schritt);
end;
$$;

alter function fn_praxis_trainer_einschaetzen(uuid, jsonb, text) rename to fn_praxis_trainer_einschaetzen_v1;
revoke execute on function fn_praxis_trainer_einschaetzen_v1(uuid, jsonb, text) from public, anon, authenticated;
create or replace function fn_praxis_trainer_einschaetzen(p_job uuid, p_werte jsonb, p_codewort text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if fn_praxis_v2(fn_praxis_eigener_job(p_job)) then
    raise exception 'Im neuen Ablauf zuerst die Trainer-Einschätzung freischalten' using errcode = '23514';
  end if;
  return fn_praxis_trainer_einschaetzen_v1(p_job, p_werte, p_codewort);
end;
$$;

-- ============================================================
-- Phasenwechsel: Bedingungen je Phase
-- ============================================================
create or replace function fn_praxis_pruefe_planen(v field_job)
returns void
language plpgsql
stable
set search_path = public
as $$
begin
  if fn_praxis_v2(v) then
    if jsonb_array_length(coalesce(v.praxisflow -> 'arbeitsplan', '[]'::jsonb)) < 1 then
      raise exception 'Der Arbeitsplan braucht mindestens einen Arbeitsschritt' using errcode = '23514';
    end if;
    return;
  end if;
  if jsonb_array_length(coalesce(v.praxisflow -> 'schritte', '[]'::jsonb)) < 1 then
    raise exception 'Der Plan braucht mindestens einen Arbeitsschritt' using errcode = '23514';
  end if;
end;
$$;

create or replace function fn_praxis_pruefe_gate_plan(v field_job)
returns void
language plpgsql
stable
set search_path = public
as $$
begin
  if v.phase <> 'entscheiden' then
    raise exception 'Plan-Freigabe nur in Entscheiden' using errcode = '23514';
  end if;
  if jsonb_array_length(coalesce(v.praxisflow -> (case when fn_praxis_v2(v) then 'arbeitsplan' else 'schritte' end), '[]'::jsonb)) < 1 then
    raise exception 'Der Plan braucht mindestens einen Arbeitsschritt' using errcode = '23514';
  end if;
end;
$$;

-- Durchführen: in Version 2 nur Weiter (Plan nur lesen).
create or replace function fn_praxis_pruefe_ausfuehren(v field_job)
returns void
language plpgsql
stable
set search_path = public
as $$
begin
  if fn_praxis_v2(v) then
    return;
  end if;
  if not fn_praxis_schritte_erledigt(v) then
    raise exception 'Noch nicht alle Arbeitsschritte erledigt' using errcode = '23514';
  end if;
  if exists (
    select 1 from fn_praxis_pruefliste_job(v) p
    where not exists (
      select 1 from jsonb_array_elements(coalesce(v.praxisflow -> 'kontrolle', '[]'::jsonb)) k
      where k ->> 'id' = p.id
    )
  ) then
    raise exception 'Noch nicht alle Messungen erledigt' using errcode = '23514';
  end if;
  if not exists (
    select 1 from field_job_datei d
    where d.field_job_id = v.id and d.art = 'protokoll'
  ) then
    raise exception 'Erst das Prüfprotokoll hochladen' using errcode = '23514';
  end if;
end;
$$;

-- Kontrollieren: Version 2 = Messen, Prüfprotokoll, Rückblick; bisher = Deuten.
create or replace function fn_praxis_pruefe_kontrollieren(v field_job)
returns void
language plpgsql
stable
set search_path = public
as $$
begin
  if fn_praxis_v2(v) then
    if exists (
      select 1 from fn_praxis_pruefliste_job(v) p
      where not exists (
        select 1 from jsonb_array_elements(coalesce(v.praxisflow -> 'kontrolle', '[]'::jsonb)) k
        where k ->> 'id' = p.id
      )
    ) then
      raise exception 'Noch nicht alle Messungen erledigt' using errcode = '23514';
    end if;
    if not exists (
      select 1 from field_job_datei d
      where d.field_job_id = v.id and d.art = 'protokoll'
    ) then
      raise exception 'Erst das Prüfprotokoll hochladen' using errcode = '23514';
    end if;
    if v.praxisflow ->> 'rueckblick_am' is null then
      raise exception 'Erst der Rückblick auf deine Arbeit' using errcode = '23514';
    end if;
    return;
  end if;
  if exists (
    select 1 from fn_praxis_pruefliste_job(v) p
    where not exists (
      select 1 from jsonb_array_elements(coalesce(v.praxisflow -> 'deutungen', '[]'::jsonb)) d
      where d ->> 'id' = p.id and char_length(btrim(coalesce(d ->> 'text', ''))) > 0
    )
  ) then
    raise exception 'Erst zu jedem Prüfpunkt deinen Messwert deuten' using errcode = '23514';
  end if;
end;
$$;

-- Bewerten: Version 2 = alle Messwerte gedeutet, danach die Reflexion;
-- bisher endet Bewerten über den Abschluss.
create or replace function fn_praxis_pruefe_bewerten(v field_job)
returns void
language plpgsql
stable
set search_path = public
as $$
begin
  if not fn_praxis_v2(v) then
    raise exception 'Bewerten endet über den Abschluss' using errcode = '0A000';
  end if;
  if exists (
    select 1 from fn_praxis_pruefliste_job(v) p
    where not exists (
      select 1 from jsonb_array_elements(coalesce(v.praxisflow -> 'deutungen', '[]'::jsonb)) d
      where d ->> 'id' = p.id and char_length(btrim(coalesce(d ->> 'text', ''))) > 0
    )
  ) then
    raise exception 'Erst zu jedem Prüfpunkt deinen Messwert deuten' using errcode = '23514';
  end if;
end;
$$;

create or replace function fn_praxis_weiter(p_job uuid, p_von text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v field_job;
  v_nach text;
  v_flow jsonb;
begin
  v := fn_praxis_eigener_job(p_job);
  if fn_praxis_phase_nr(p_von) is null then
    raise exception 'Unbekannte Phase' using errcode = '22023';
  end if;
  if v.phase <> p_von then
    if fn_praxis_phase_nr(v.phase) > fn_praxis_phase_nr(p_von) then
      return v.phase;
    end if;
    raise exception 'Der Praxisauftrag steht in einer früheren Phase' using errcode = '23514';
  end if;
  case p_von
    when 'informieren' then perform fn_praxis_pruefe_informieren(v); v_nach := 'planen';
    when 'planen' then perform fn_praxis_pruefe_planen(v); v_nach := 'entscheiden';
    when 'entscheiden' then perform fn_praxis_pruefe_entscheiden(v); v_nach := 'ausfuehren';
    when 'ausfuehren' then perform fn_praxis_pruefe_ausfuehren(v); v_nach := 'kontrollieren';
    when 'kontrollieren' then perform fn_praxis_pruefe_kontrollieren(v); v_nach := 'bewerten';
    when 'bewerten' then perform fn_praxis_pruefe_bewerten(v); v_nach := 'reflexion';
    when 'reflexion' then raise exception 'Die Reflexion endet über den Abschluss' using errcode = '0A000';
    else raise exception 'Der Praxisauftrag ist abgeschlossen' using errcode = '23514';
  end case;
  v_flow := fn_praxis_mit_verlauf(v.praxisflow, 'phase:' || v_nach);
  if p_von = 'entscheiden' then
    v_flow := v_flow || jsonb_build_object('plan_bestaetigt_am', now());
  end if;
  update field_job
  set phase = v_nach,
      phase_seit = now(),
      praxisflow = v_flow,
      durchgefuehrt_bestaetigt_am = case
        when p_von = 'ausfuehren' then coalesce(durchgefuehrt_bestaetigt_am, now())
        else durchgefuehrt_bestaetigt_am
      end
  where id = v.id;
  return v_nach;
end;
$$;

-- ============================================================
-- Kontrollieren: Messen und Freigabe zum Zuschalten
-- ============================================================
create or replace function fn_praxis_pruefe_gate_zuschalten(v field_job)
returns void
language plpgsql
stable
set search_path = public
as $$
begin
  if fn_praxis_v2(v) then
    if v.phase <> 'kontrollieren' then
      raise exception 'Freigabe zum Zuschalten nur in Kontrollieren' using errcode = '23514';
    end if;
  else
    if v.phase <> 'ausfuehren' then
      raise exception 'Freigabe zum Zuschalten nur in Ausführen' using errcode = '23514';
    end if;
    if not fn_praxis_schritte_erledigt(v) then
      raise exception 'Erst alle Arbeitsschritte abhaken' using errcode = '23514';
    end if;
  end if;
  if exists (
    select 1 from fn_praxis_pruefliste_job(v) p
    where p.teil = 'spannungsfrei'
      and not exists (
        select 1 from jsonb_array_elements(coalesce(v.praxisflow -> 'kontrolle', '[]'::jsonb)) k
        where k ->> 'id' = p.id
      )
  ) then
    raise exception 'Erst alle Prüfungen ohne Spannung abhaken' using errcode = '23514';
  end if;
end;
$$;

create or replace function fn_praxis_kontrolle_abhaken(p_job uuid, p_punkt text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v field_job;
  v_punkt record;
  v_kontrolle jsonb;
  v_flow jsonb;
begin
  v := fn_praxis_eigener_job(p_job);
  if fn_praxis_v2(v) then
    if v.phase <> 'kontrollieren' then
      raise exception 'Messen geht nur in der Phase Kontrollieren' using errcode = '23514';
    end if;
  else
    if v.phase <> 'ausfuehren' then
      raise exception 'Messen geht nur in der Phase Ausführen' using errcode = '23514';
    end if;
    if not fn_praxis_schritte_erledigt(v) then
      raise exception 'Erst alle Arbeitsschritte abhaken' using errcode = '23514';
    end if;
  end if;
  select * into v_punkt from fn_praxis_pruefliste_job(v) p where p.id = p_punkt;
  if not found then
    raise exception 'Prüfpunkt nicht gefunden' using errcode = 'P0002';
  end if;
  v_kontrolle := coalesce(v.praxisflow -> 'kontrolle', '[]'::jsonb);
  if exists (select 1 from jsonb_array_elements(v_kontrolle) k where k ->> 'id' = p_punkt) then
    return v.praxisflow;
  end if;
  if v_punkt.teil = 'unter_spannung' and not (v.praxisflow ? 'zuschalten_freigegeben_am') then
    raise exception 'Prüfungen unter Spannung erst nach der Freigabe zum Zuschalten' using errcode = '23514';
  end if;
  if exists (
    select 1 from fn_praxis_pruefliste_job(v) p
    where p.nr < v_punkt.nr
      and not exists (select 1 from jsonb_array_elements(v_kontrolle) k where k ->> 'id' = p.id)
  ) then
    raise exception 'Erst die früheren Prüfpunkte abhaken' using errcode = '23514';
  end if;
  v_flow := jsonb_set(
    v.praxisflow, '{kontrolle}',
    v_kontrolle || jsonb_build_array(jsonb_build_object('id', p_punkt, 'am', now()))
  );
  update field_job set praxisflow = v_flow where id = v.id;
  return v_flow;
end;
$$;

-- Rückblick: Version 2 am Ende von Kontrollieren, bisher in Bewerten.
create or replace function fn_praxis_rueckblick_speichern(p_job uuid, p_phasen text[])
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v field_job;
  v_flow jsonb;
begin
  v := fn_praxis_eigener_job(p_job);
  if fn_praxis_v2(v) then
    if v.phase <> 'kontrollieren' then
      raise exception 'Der Rückblick geht nur in der Phase Kontrollieren' using errcode = '23514';
    end if;
  elsif v.phase <> 'bewerten' then
    raise exception 'Der Rückblick geht nur in der Phase Bewerten' using errcode = '23514';
  end if;
  if p_phasen is null
     or (select array_agg(distinct x order by x) from unnest(p_phasen) x)
        <> array['ausfuehren', 'entscheiden', 'informieren', 'kontrollieren', 'planen'] then
    raise exception 'Bitte jede Phase von Informieren bis Kontrollieren bestätigen' using errcode = '23514';
  end if;
  -- Wiederholter Aufruf ändert nichts (SR-08).
  if v.praxisflow ? 'rueckblick_am' then
    return v.praxisflow;
  end if;
  v_flow := fn_praxis_mit_verlauf(v.praxisflow || jsonb_build_object('rueckblick_am', now()), 'rueckblick');
  update field_job set praxisflow = v_flow where id = v.id;
  return v_flow;
end;
$$;

-- ============================================================
-- Bewerten: Messwerte deuten (Version 2), bisher in Kontrollieren
-- ============================================================
create or replace function fn_praxis_deutung_speichern(p_job uuid, p_punkt text, p_text text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v field_job;
  v_text text;
  v_flow jsonb;
begin
  v := fn_praxis_eigener_job(p_job);
  if fn_praxis_v2(v) then
    if v.phase <> 'bewerten' then
      raise exception 'Deuten geht nur in der Phase Bewerten' using errcode = '23514';
    end if;
  elsif v.phase <> 'kontrollieren' then
    raise exception 'Deuten geht nur in der Phase Kontrollieren' using errcode = '23514';
  end if;
  if not exists (select 1 from fn_praxis_pruefliste_job(v) p where p.id = p_punkt) then
    raise exception 'Prüfpunkt nicht gefunden' using errcode = 'P0002';
  end if;
  v_text := btrim(coalesce(p_text, ''));
  if char_length(v_text) < 1 or char_length(v_text) > 1000 then
    raise exception 'Bitte 1 bis 1000 Zeichen' using errcode = '23514';
  end if;
  v_flow := jsonb_set(
    v.praxisflow, '{deutungen}',
    coalesce((
      select jsonb_agg(d) from jsonb_array_elements(coalesce(v.praxisflow -> 'deutungen', '[]'::jsonb)) d
      where d ->> 'id' <> p_punkt
    ), '[]'::jsonb) || jsonb_build_array(jsonb_build_object('id', p_punkt, 'text', v_text, 'am', now()))
  );
  update field_job set praxisflow = v_flow where id = v.id;
  return v_flow;
end;
$$;

-- ============================================================
-- Reflexion: Selbst- und Peer-Einschätzung (Version 2 in reflexion)
-- ============================================================
create or replace function fn_praxis_einschaetzen(p_job uuid, p_rolle text, p_werte jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v field_job;
  v_flow jsonb;
begin
  if p_rolle not in ('selbst', 'peer') then
    raise exception 'Unbekannte Rolle' using errcode = '22023';
  end if;
  v := fn_praxis_eigener_job(p_job);
  if fn_praxis_v2(v) then
    if v.phase <> 'reflexion' then
      raise exception 'Einschätzen geht nur in der Reflexion' using errcode = '23514';
    end if;
  elsif v.phase <> 'bewerten' then
    raise exception 'Einschätzen geht nur in der Phase Bewerten' using errcode = '23514';
  end if;
  if v.praxisflow #> '{einschaetzung,trainer}' is not null then
    raise exception 'Nach der Trainer-Einschätzung sind Selbst- und Peer-Einschätzung fest' using errcode = '23514';
  end if;
  if not coalesce(fn_praxis_einschaetzung_gueltig(p_werte), false) then
    raise exception 'Einschätzung unvollständig oder außerhalb der Skala' using errcode = '23514';
  end if;
  v_flow := jsonb_set(
    v.praxisflow || jsonb_build_object('einschaetzung', coalesce(v.praxisflow -> 'einschaetzung', '{}'::jsonb)),
    array['einschaetzung', p_rolle],
    p_werte
  );
  v_flow := fn_praxis_mit_verlauf(v_flow, 'einschaetzung:' || p_rolle);
  update field_job set praxisflow = v_flow where id = v.id;
  return v_flow;
end;
$$;

-- ============================================================
-- Reflexion: Fremdbewertung, erst freischalten, dann Punkte
-- ============================================================
-- Wer darf als Trainer:in gewählt werden: die Trainer:in oder Zweittrainer:in
-- des Auftrags; ist keine eingetragen, jede Person mit Rolle trainer.
create or replace function fn_praxis_trainer_waehlbar(v field_job, p_trainer uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when v.instructor_id is null and v.zweit_trainer_id is null then
      exists (select 1 from role_assignment r where r.person_id = p_trainer and r.rolle = 'trainer')
    else p_trainer in (v.instructor_id, v.zweit_trainer_id)
  end;
$$;

revoke execute on function fn_praxis_trainer_waehlbar(field_job, uuid) from public, anon, authenticated;

create or replace function fn_praxis_trainer_freischalten(p_job uuid, p_codewort text, p_trainer uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v field_job;
begin
  v := fn_praxis_eigener_job(p_job);
  if not fn_praxis_v2(v) then
    raise exception 'Freischalten gibt es nur im neuen Ablauf' using errcode = '23514';
  end if;
  if v.phase <> 'reflexion' then
    raise exception 'Die Fremdbewertung geht nur in der Reflexion' using errcode = '23514';
  end if;
  if v.praxisflow #> '{einschaetzung,trainer}' is not null then
    raise exception 'Die Trainer-Einschätzung ist schon gespeichert' using errcode = '23514';
  end if;
  if p_trainer is null or not fn_praxis_trainer_waehlbar(v, p_trainer) then
    raise exception 'Bitte die Trainer:in auswählen, die bewertet' using errcode = '23514';
  end if;
  if not fn_praxis_codewort_ok(v, 'bewertung', p_codewort) then
    return false;
  end if;
  update field_job
  set praxisflow = v.praxisflow || jsonb_build_object(
        'bewertung_freigeschaltet', jsonb_build_object('am', now(), 'von', p_trainer))
  where id = v.id;
  return true;
end;
$$;

create or replace function fn_praxis_trainer_punkte(p_job uuid, p_werte jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v field_job;
  v_frei jsonb;
  v_flow jsonb;
begin
  v := fn_praxis_eigener_job(p_job);
  if not fn_praxis_v2(v) then
    raise exception 'Nur im neuen Ablauf' using errcode = '23514';
  end if;
  if v.phase <> 'reflexion' then
    raise exception 'Die Fremdbewertung geht nur in der Reflexion' using errcode = '23514';
  end if;
  if v.praxisflow #> '{einschaetzung,trainer}' is not null then
    raise exception 'Die Trainer-Einschätzung ist schon gespeichert' using errcode = '23514';
  end if;
  v_frei := v.praxisflow -> 'bewertung_freigeschaltet';
  -- Nach dem Codewort 30 Minuten Zeit für die Punkte.
  if v_frei is null or (v_frei ->> 'am')::timestamptz < now() - interval '30 minutes' then
    raise exception 'Erst die Trainer-Einschätzung mit dem Codewort freischalten' using errcode = '23514';
  end if;
  if not coalesce(fn_praxis_einschaetzung_gueltig(p_werte), false) then
    raise exception 'Einschätzung unvollständig oder außerhalb der Skala' using errcode = '23514';
  end if;
  v_flow := jsonb_set(
    v.praxisflow || jsonb_build_object('einschaetzung', coalesce(v.praxisflow -> 'einschaetzung', '{}'::jsonb)),
    '{einschaetzung,trainer}',
    p_werte
  ) || jsonb_build_object('bewertung_freigegeben_am', now(), 'bewertet_von', v_frei -> 'von');
  v_flow := fn_praxis_mit_verlauf(v_flow, 'einschaetzung:trainer');
  update field_job set praxisflow = v_flow where id = v.id;
  return v_flow;
end;
$$;

-- ============================================================
-- Abschluss: Version 2 aus der Reflexion, ohne „nächstes Mal“
-- ============================================================
create or replace function fn_praxis_abschliessen(p_job uuid, p_naechstes_mal text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v field_job;
  v_v2 boolean;
  v_ko boolean;
  v_ergebnis text;
  v_capture uuid;
  v_text text;
  v_durchlaeufe jsonb;
begin
  v := fn_praxis_eigener_job(p_job);
  v_v2 := fn_praxis_v2(v);
  if v.phase = 'abgeschlossen' then
    return v.praxisflow ->> 'ergebnis';
  end if;
  -- Wiederholter Aufruf direkt nach einem K.-o.-Rücksprung (SR-08).
  if v.phase = 'informieren' and v.praxisflow -> 'verlauf' -> -1 ->> 'ereignis' = 'ko:informieren' then
    return 'ko';
  end if;
  if v_v2 then
    if v.phase <> 'reflexion' then
      raise exception 'Abschließen geht nur aus der Reflexion' using errcode = '23514';
    end if;
  else
    if v.phase <> 'bewerten' then
      raise exception 'Abschließen geht nur aus Bewerten' using errcode = '23514';
    end if;
    -- Rückblick in Bewerten ist Pflicht (SR-64, geändert 13.11.2026).
    if v.praxisflow ->> 'rueckblick_am' is null then
      raise exception 'Erst der Rückblick auf die vollständige Handlung' using errcode = '23514';
    end if;
  end if;
  if v.praxisflow #> '{einschaetzung,trainer}' is null then
    raise exception 'Erst die Trainer-Einschätzung' using errcode = '23514';
  end if;
  if v_v2 then
    -- „Was machst du beim nächsten Mal anders?“ entfällt (SR-90, geändert 14.12.2026).
    v_text := null;
  else
    v_text := nullif(btrim(coalesce(p_naechstes_mal, '')), '');
    -- Reflexion ist Pflicht (SR-90, 09.11.2026), auch nach einem K.-o.
    if v_text is null or char_length(v_text) < 3 then
      raise exception 'Schreib kurz auf, was du beim nächsten Mal anders machst' using errcode = '23514';
    end if;
    if char_length(v_text) > 2000 then
      raise exception 'Höchstens 2000 Zeichen' using errcode = '23514';
    end if;
  end if;
  select exists (
    select 1 from fn_praxis_bewertungsbogen() b
    where b.ko and (v.praxisflow #>> array['einschaetzung', 'trainer', b.id])::int = 0
  ) into v_ko;
  if v_ko then
    v_durchlaeufe := coalesce(v.praxisflow -> 'durchlaeufe', '[]'::jsonb);
    -- Neu bei Informieren; der Plan bleibt stehen und lässt sich überarbeiten.
    update field_job
    set phase = 'informieren',
        phase_seit = now(),
        praxisflow = fn_praxis_mit_verlauf(
          (v.praxisflow
            - 'erledigt' - 'plan_bestaetigt_am' - 'plan_freigegeben_am' - 'kontrolle'
            - 'zuschalten_freigegeben_am' - 'bewertung_freigegeben_am' - 'einschaetzung' - 'deutungen'
            - 'rueckblick_am' - 'bewertung_freigeschaltet' - 'bewertet_von')
          || jsonb_build_object('durchlaeufe', v_durchlaeufe || jsonb_build_array(
               jsonb_strip_nulls(jsonb_build_object(
                 'nr', jsonb_array_length(v_durchlaeufe) + 1,
                 'ergebnis', 'ko',
                 'einschaetzung', v.praxisflow -> 'einschaetzung',
                 'bewertet_von', v.praxisflow -> 'bewertet_von',
                 'naechstes_mal', v_text,
                 'am', now())))),
          'ko:informieren')
    where id = v.id;
    return 'ko';
  end if;
  if exists (select 1 from field_capture c where c.field_job_id = v.id and c.phase = 'abschluss') then
    raise exception 'Zu diesem Praxisauftrag gibt es schon einen Abschluss' using errcode = '23505';
  end if;
  v_ergebnis := case when v.instructor_id is null then 'ohne_trainer' else 'angerechnet' end;
  -- Abschluss-Selbstauskunft; der Trigger aus 0018 leitet die Teilschritte ab.
  insert into field_capture (organisation_id, learner_id, field_job_id, phase, text)
  values (v.organisation_id, v.learner_id, v.id, 'abschluss', v_text)
  returning id into v_capture;
  if v_ergebnis = 'angerechnet' then
    insert into verification (organisation_id, field_capture_id, verifiziert_von, entscheidung, kommentar)
    values (v.organisation_id, v_capture, v.instructor_id, 'verified', 'automatisch, Praxisflow (SR-03)');
  end if;
  update field_job
  set phase = 'abgeschlossen',
      phase_seit = now(),
      praxisflow = fn_praxis_mit_verlauf(
        v.praxisflow
          || jsonb_build_object('abgeschlossen_am', now(), 'ergebnis', v_ergebnis)
          || case when v_text is null then '{}'::jsonb else jsonb_build_object('naechstes_mal', v_text) end,
        'abgeschlossen:' || v_ergebnis)
  where id = v.id;
  return v_ergebnis;
end;
$$;

-- ============================================================
-- Ereignisse (SR-92): Änderung an Material- und Arbeitsplan
-- ============================================================
create or replace function fn_praxis_ereignis_job()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_neu text;
  v_art text;
begin
  if new.praxisflow -> 'werkzeuge' is distinct from old.praxisflow -> 'werkzeuge'
     or new.praxisflow -> 'materialien' is distinct from old.praxisflow -> 'materialien'
     or new.praxisflow -> 'schritte' is distinct from old.praxisflow -> 'schritte'
     or new.praxisflow -> 'materialplan' is distinct from old.praxisflow -> 'materialplan'
     or new.praxisflow -> 'arbeitsplan' is distinct from old.praxisflow -> 'arbeitsplan' then
    insert into praxis_ereignis (organisation_id, field_job_id, learner_id, phase, schritt, art)
    values (new.organisation_id, new.id, new.learner_id, new.phase, 'plan', 'plan_geaendert');
  end if;
  for v_neu in
    select e ->> 'ereignis'
    from jsonb_array_elements(coalesce(new.praxisflow -> 'verlauf', '[]'::jsonb)) with ordinality as x(e, nr)
    where x.nr > jsonb_array_length(coalesce(old.praxisflow -> 'verlauf', '[]'::jsonb))
  loop
    v_art := case split_part(v_neu, ':', 1)
      when 'phase' then 'phase_gewechselt'
      when 'zurueck' then 'ruecksprung'
      when 'ko' then 'ruecksprung'
      when 'abgeschlossen' then 'abschluss'
      else null
    end;
    if v_art is not null then
      insert into praxis_ereignis (organisation_id, field_job_id, learner_id, phase, schritt, art)
      values (new.organisation_id, new.id, new.learner_id, new.phase,
              lower(regexp_replace(v_neu, '[^a-zA-Z0-9:_-]', '', 'g')), v_art);
    end if;
  end loop;
  return null;
end;
$$;

-- ============================================================
-- Rechte
-- ============================================================
revoke execute on function fn_praxis_version2_starten(uuid) from public, anon;
grant execute on function fn_praxis_version2_starten(uuid) to authenticated;
revoke execute on function fn_praxis_notizen_speichern(uuid, text) from public, anon;
grant execute on function fn_praxis_notizen_speichern(uuid, text) to authenticated;
revoke execute on function fn_praxis_plan2_speichern(uuid, jsonb, jsonb) from public, anon;
grant execute on function fn_praxis_plan2_speichern(uuid, jsonb, jsonb) to authenticated;
revoke execute on function fn_praxis_trainer_freischalten(uuid, text, uuid) from public, anon;
grant execute on function fn_praxis_trainer_freischalten(uuid, text, uuid) to authenticated;
revoke execute on function fn_praxis_trainer_punkte(uuid, jsonb) from public, anon;
grant execute on function fn_praxis_trainer_punkte(uuid, jsonb) to authenticated;
-- Ersetzte Hüllen: gleiche Rechte wie vorher.
revoke execute on function fn_praxis_plan_speichern(uuid, text[], text[], text[]) from public, anon;
grant execute on function fn_praxis_plan_speichern(uuid, text[], text[], text[]) to authenticated;
revoke execute on function fn_praxis_schritt_abhaken(uuid, text) from public, anon;
grant execute on function fn_praxis_schritt_abhaken(uuid, text) to authenticated;
revoke execute on function fn_praxis_trainer_einschaetzen(uuid, jsonb, text) from public, anon;
grant execute on function fn_praxis_trainer_einschaetzen(uuid, jsonb, text) to authenticated;
