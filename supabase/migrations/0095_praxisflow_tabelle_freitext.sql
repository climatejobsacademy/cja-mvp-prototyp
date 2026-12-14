-- 0095_praxisflow_tabelle_freitext.sql
-- SR-64 (Rückmeldung 14.12.2026): Menge und Preis im Materialplan sind Freitext
-- (höchstens 30 Zeichen), damit Einheiten möglich sind („5 m“, „3 Stück“, „12,50 €“).
-- Die Menge bleibt Pflicht, der Preis freiwillig. Bereits gespeicherte Zahlen
-- bleiben gültig. Sonst unverändert gegenüber 0094.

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
    v_stueck := fn_praxis_zelle(v_zeile, 'stueck', 30);
    v_masse := fn_praxis_zelle(v_zeile, 'masse', 200);
    v_preis := fn_praxis_zelle(v_zeile, 'preis', 30);
    -- Ganz leere Zeilen fallen weg.
    continue when v_bez is null and v_stueck is null and v_masse is null and v_preis is null;
    if v_bez is null or v_stueck is null then
      raise exception 'Im Materialplan braucht jede Zeile Bezeichnung und Menge' using errcode = '23514';
    end if;
    v_material := v_material || jsonb_build_array(jsonb_build_object(
      'id', gen_random_uuid()::text,
      'pos', jsonb_array_length(v_material) + 1,
      'bezeichnung', v_bez,
      'stueck', v_stueck,
      'masse', v_masse,
      'preis', v_preis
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

drop function if exists fn_praxis_zahl(text);

revoke execute on function fn_praxis_plan2_speichern(uuid, jsonb, jsonb) from public, anon;
grant execute on function fn_praxis_plan2_speichern(uuid, jsonb, jsonb) to authenticated;
