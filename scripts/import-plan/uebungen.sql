-- scripts/import-plan/uebungen.sql
-- Schreibt Übungen mit Stationen (aus uebungen.mjs) in uebung und
-- uebung_station (Migration 0083, SR-114, SR-115). Wird nur über
-- scripts/import-plan.mjs --uebungen bzw. --nur-uebungen ausgeführt, hinter
-- import.sql (benutzt import_bericht, import_meldung, pg_temp.zaehle und
-- pg_temp.melde von dort), falls mit --pruefungen hinter pruefungen.sql,
-- innerhalb BEGIN ... ROLLBACK (Probelauf) bzw. COMMIT.
-- Anleitung: docs/import-plan.md, Abschnitt „Übungen“.
--
-- Legt nur temporäre Objekte an, keine Schemaänderung. Idempotent:
--   - Übung und Station: Schlüssel (programme_id, kennung); geändert wird nur,
--     was abweicht.
--   - Lektion: Selbstlern-Lektion des Kurses (wie pruefungen.sql: erste Lektion
--     mit content_type scorm/repository).
--   - Teilschritt einer Station: über competency_step.kennung (Plan-Import,
--     0082); theoretisch und im Programm, sonst Abbruch mit Liste.
--   - Übungen einer betroffenen Lektion und Stationen einer Übung, die nicht
--     mehr in der Datei stehen, werden inaktiv (aktiv = false), nie gelöscht:
--     Versuche verweisen auf sie.
--   - Hat eine Station schon Versuche, dürfen Aufgabe und Lösung nicht mehr
--     abweichen (Trigger aus 0083); der Import sammelt alle solchen Stationen
--     und bricht mit einer Liste ab.
--   - Bilder: Bucket uebung-bilder, Ordner <lesson_id>/. Fehlende Bilder: im
--     Probelauf Meldung, im echten Lauf Abbruch (außer --bilder-spaeter).
-- Veröffentlicht keine Lektion: Ist die Selbstlern-Lektion noch nicht
-- veröffentlicht, kommt eine Meldung.

-- Hilfsfunktionen (fn_teilschritt_im_programm, fn_lektion_programm) liegen ab
-- Migration 0096 im Schema privat; ohne 0096 wird privat einfach übergangen.
set local search_path = public, privat;

create function pg_temp.uebung_import(p jsonb, p_lauf integer, p_ausfuehren boolean, p_bilder_spaeter boolean)
returns void
language plpgsql
as $fn$
declare
  v_prog uuid;
  r jsonb;
  s jsonb;
  v_lesson uuid;
  v_alt record;
  v_uebung uuid;
  v_schritt uuid;
  v_schritt_fehlt text[] := '{}';
  v_fest text[] := '{}';
  v_bilder text[];
  v_fehlend text[];
  v_n integer;
  v_text text;
begin
  if to_regclass('public.uebung_station') is null
     or not exists (select 1 from storage.buckets where id = 'uebung-bilder') then
    raise exception 'Abbruch: Tabellen uebung und uebung_station oder der Bucket uebung-bilder fehlen (Migration 0083 ist in dieser Datenbank nicht angewendet).';
  end if;
  select id into strict v_prog from programme where kuerzel = 'EFK-EE';

  create temp table if not exists _uebung_lektion (kurs text primary key, lesson_id uuid) on commit drop;
  truncate _uebung_lektion;

  -- ---------- Kurs -> Selbstlern-Lektion ----------
  for r in select * from jsonb_array_elements(p->'uebungen') loop
    continue when exists (select 1 from _uebung_lektion where kurs = r->>'kurs');
    select l.id into v_lesson
      from (select id, row_number() over (order by reihenfolge, created_at) as nr
              from module
             where modul_id = (select id from modul where programme_id = v_prog and reihenfolge = (r->>'modulReihenfolge')::int)) w
      join course c on c.module_id = w.id and c.name = r->>'kursName'
      join lesson l on l.course_id = c.id and l.content_type in ('scorm', 'repository')
     where w.nr = (r->>'woche')::int
     order by l.reihenfolge
     limit 1;
    if v_lesson is null then
      raise exception 'Abbruch: Kurs "%" (Modul %, Woche %) oder seine Selbstlern-Lektion fehlt in der Datenbank (erst den Plan importieren).',
        r->>'kursName', r->>'modul', r->>'woche';
    end if;
    insert into _uebung_lektion values (r->>'kurs', v_lesson);
  end loop;

  -- ---------- Teilschritte vorab prüfen (alle Fehler auf einmal) ----------
  for v_text in
    select distinct st->>'teilschritt'
      from jsonb_array_elements(p->'uebungen') uu, jsonb_array_elements(uu->'stationen') st
     order by 1
  loop
    select id into v_schritt from competency_step where kennung = v_text and typ = 'theoretisch';
    if v_schritt is null or not fn_teilschritt_im_programm(v_schritt, v_prog) then
      v_schritt_fehlt := v_schritt_fehlt || v_text;
    end if;
  end loop;
  if cardinality(v_schritt_fehlt) > 0 then
    raise exception 'Abbruch: Teilschritt(e) % stehen nicht als theoretische Teilschritte dieses Programms in der Datenbank. Kennung prüfen oder zuerst den Plan mit Tab Teilschritte importieren.',
      array_to_string(v_schritt_fehlt, ', ');
  end if;

  -- ---------- Bilder im Bucket, je Lektion ----------
  for r in select * from jsonb_array_elements(p->'bilder') loop
    select lesson_id into strict v_lesson from _uebung_lektion where kurs = r->>'kurs';
    v_bilder := array(select jsonb_array_elements_text(r->'dateien'));
    select coalesce(array_agg(b order by b), '{}') into v_fehlend
      from unnest(v_bilder) b
     where not exists (select 1 from storage.objects o
                        where o.bucket_id = 'uebung-bilder' and o.name = v_lesson::text || '/' || b);
    if p_lauf = 1 and cardinality(v_bilder) > 0 then
      perform pg_temp.melde(p_lauf, 'bilder', format('Kurs "%s": Bilder gehören in den Bucket uebung-bilder, Ordner %s/.', r->>'kursName', v_lesson));
    end if;
    if cardinality(v_fehlend) > 0 then
      if p_ausfuehren and not p_bilder_spaeter then
        raise exception 'Abbruch: Kurs "%": fehlende Bilder im Bucket uebung-bilder (Ordner %/): %. Bilder zuerst hochladen, oder bewusst mit --bilder-spaeter importieren.',
          r->>'kursName', v_lesson, array_to_string(v_fehlend, ', ');
      end if;
      if p_lauf = 1 then
        perform pg_temp.melde(p_lauf, 'bild fehlt', format('Kurs "%s": Bild %s fehlt im Bucket uebung-bilder (Ordner %s/)%s.',
          r->>'kursName', array_to_string(v_fehlend, ', '), v_lesson,
          case when p_ausfuehren then ', bewusst übergangen (--bilder-spaeter)' else '; der echte Lauf bricht dann ab (außer mit --bilder-spaeter)' end));
      end if;
    end if;
    if p_lauf = 1 then
      for v_text in
        select o.name from storage.objects o
         where o.bucket_id = 'uebung-bilder' and starts_with(o.name, v_lesson::text || '/')
           and not (storage.filename(o.name) = any (v_bilder))
         order by o.name
      loop
        perform pg_temp.melde(p_lauf, 'bild ungenutzt', format('Kurs "%s": Datei %s liegt im Bucket, steht aber in keiner Zeile (für Lernende unsichtbar).',
          r->>'kursName', storage.filename(v_text)));
      end loop;
    end if;
  end loop;

  -- ---------- Übungen und Stationen ----------
  for r in select * from jsonb_array_elements(p->'uebungen') loop
    select lesson_id into strict v_lesson from _uebung_lektion where kurs = r->>'kurs';

    select * into v_alt from uebung where programme_id = v_prog and kennung = r->>'kennung';
    if not found then
      insert into uebung (programme_id, kennung, lesson_id, position, format, titel, anleitung, bild, bild_alt, bild_quelle, lueckentext, optionen)
      values (v_prog, r->>'kennung', v_lesson, (r->>'position')::int, r->>'format', r->>'titel', r->>'anleitung',
              r->>'bild', r->>'bild_alt', r->>'bild_quelle', r->>'lueckentext', nullif(r->'optionen', 'null'::jsonb))
      returning id into v_uebung;
      perform pg_temp.zaehle(p_lauf, 'uebung', 'neu');
    else
      v_uebung := v_alt.id;
      if (v_alt.lesson_id, v_alt.position, v_alt.format, v_alt.titel, v_alt.anleitung, v_alt.bild, v_alt.bild_alt,
          v_alt.bild_quelle, v_alt.lueckentext, v_alt.optionen, v_alt.aktiv)
         is distinct from
         (v_lesson, (r->>'position')::int, r->>'format', r->>'titel', r->>'anleitung', r->>'bild', r->>'bild_alt',
          r->>'bild_quelle', r->>'lueckentext', nullif(r->'optionen', 'null'::jsonb), true) then
        if v_alt.format <> r->>'format' and exists (
             select 1 from uebung_versuch v join uebung_station st on st.id = v.station_id where st.uebung_id = v_alt.id) then
          v_fest := v_fest || format('%s (Format)', r->>'kennung');
          continue;
        end if;
        if v_alt.lesson_id <> v_lesson then
          perform pg_temp.melde(p_lauf, 'übung verschoben', format('Übung %s wechselt in die Selbstlern-Lektion von Kurs "%s".', r->>'kennung', r->>'kursName'));
        end if;
        if not v_alt.aktiv then
          perform pg_temp.melde(p_lauf, 'übung wieder aktiv', format('Übung %s steht wieder in der Datei und ist wieder sichtbar.', r->>'kennung'));
        end if;
        update uebung
           set lesson_id = v_lesson, position = (r->>'position')::int, format = r->>'format', titel = r->>'titel',
               anleitung = r->>'anleitung', bild = r->>'bild', bild_alt = r->>'bild_alt', bild_quelle = r->>'bild_quelle',
               lueckentext = r->>'lueckentext', optionen = nullif(r->'optionen', 'null'::jsonb), aktiv = true
         where id = v_uebung;
        perform pg_temp.zaehle(p_lauf, 'uebung', 'geändert');
      else
        perform pg_temp.zaehle(p_lauf, 'uebung', 'unverändert');
      end if;
    end if;

    for s in select * from jsonb_array_elements(r->'stationen') loop
      select id into strict v_schritt from competency_step where kennung = s->>'teilschritt';
      select * into v_alt from uebung_station where programme_id = v_prog and kennung = s->>'kennung';
      if not found then
        insert into uebung_station (programme_id, kennung, uebung_id, teilschritt_id, position, aufgabe, loesung, erklaerung)
        values (v_prog, s->>'kennung', v_uebung, v_schritt, (s->>'position')::int, s->'aufgabe', s->'loesung', s->>'erklaerung');
        perform pg_temp.zaehle(p_lauf, 'uebung_station', 'neu');
        continue;
      end if;

      if (v_alt.aufgabe, v_alt.loesung, v_alt.uebung_id) is distinct from (s->'aufgabe', s->'loesung', v_uebung)
         and exists (select 1 from uebung_versuch v where v.station_id = v_alt.id) then
        v_fest := v_fest || (s->>'kennung');
        continue;
      end if;

      if (v_alt.uebung_id, v_alt.teilschritt_id, v_alt.position, v_alt.aufgabe, v_alt.loesung, v_alt.erklaerung, v_alt.aktiv)
         is distinct from
         (v_uebung, v_schritt, (s->>'position')::int, s->'aufgabe', s->'loesung', s->>'erklaerung', true) then
        if v_alt.uebung_id <> v_uebung then
          perform pg_temp.melde(p_lauf, 'station verschoben', format('Station %s wechselt in Übung %s.', s->>'kennung', r->>'kennung'));
        end if;
        if not v_alt.aktiv then
          perform pg_temp.melde(p_lauf, 'station wieder aktiv', format('Station %s steht wieder in der Datei und ist wieder sichtbar.', s->>'kennung'));
        end if;
        update uebung_station
           set uebung_id = v_uebung, teilschritt_id = v_schritt, position = (s->>'position')::int,
               aufgabe = s->'aufgabe', loesung = s->'loesung', erklaerung = s->>'erklaerung', aktiv = true
         where id = v_alt.id;
        perform pg_temp.zaehle(p_lauf, 'uebung_station', 'geändert');
      else
        perform pg_temp.zaehle(p_lauf, 'uebung_station', 'unverändert');
      end if;
    end loop;

    -- Stationen dieser Übung, die nicht mehr in der Datei stehen: inaktiv
    with weg as (
      update uebung_station st set aktiv = false
       where st.uebung_id = v_uebung and st.aktiv
         and not exists (select 1 from jsonb_array_elements(p->'uebungen') uu, jsonb_array_elements(uu->'stationen') x
                          where x->>'kennung' = st.kennung)
      returning st.kennung
    )
    select count(*), string_agg(kennung, ', ' order by kennung) into v_n, v_text from weg;
    if v_n > 0 then
      perform pg_temp.zaehle(p_lauf, 'uebung_station', 'geändert', v_n);
      perform pg_temp.melde(p_lauf, 'station inaktiv', format('Übung %s: Station(en) %s nicht mehr in der Datei, nicht mehr sichtbar (Versuche bleiben für die Auswertung).', r->>'kennung', v_text));
    end if;
  end loop;

  -- Übungen betroffener Lektionen, die nicht mehr in der Datei stehen: inaktiv
  with weg as (
    update uebung u set aktiv = false
     where u.programme_id = v_prog and u.aktiv
       and u.lesson_id in (select lesson_id from _uebung_lektion)
       and not exists (select 1 from jsonb_array_elements(p->'uebungen') x where x->>'kennung' = u.kennung)
    returning u.kennung
  )
  select count(*), string_agg(kennung, ', ' order by kennung) into v_n, v_text from weg;
  if v_n > 0 then
    perform pg_temp.zaehle(p_lauf, 'uebung', 'geändert', v_n);
    perform pg_temp.melde(p_lauf, 'übung inaktiv', format('Übung(en) %s nicht mehr in der Datei, nicht mehr sichtbar (Versuche bleiben für die Auswertung).', v_text));
  end if;

  if p_lauf = 1 then
    -- Gleiche Position zweimal in einer Lektion (z. B. eine Übung aus einer
    -- anderen Datei hängt schon dort)
    for v_text in
      select format('Kurs "%s": Position %s doppelt (Übungen %s)', coalesce(c.name, '?'), u.position, string_agg(u.kennung, ', ' order by u.kennung))
        from uebung u
        join lesson l on l.id = u.lesson_id
        left join course c on c.id = l.course_id
       where u.programme_id = v_prog and u.aktiv and u.lesson_id in (select lesson_id from _uebung_lektion)
       group by c.name, u.lesson_id, u.position
      having count(*) > 1
    loop
      perform pg_temp.melde(p_lauf, 'position doppelt', v_text || '; Reihenfolge in der Lektion dann nach Übungs-ID.');
    end loop;

    -- Lektion noch nicht veröffentlicht: Lernende sehen die Übungen nicht
    for v_text in
      select coalesce(c.name, '?')
        from _uebung_lektion ul
        join lesson l on l.id = ul.lesson_id
        left join course c on c.id = l.course_id
       where l.status <> 'published'
       order by 1
    loop
      perform pg_temp.melde(p_lauf, 'nicht veröffentlicht', format('Kurs "%s": Die Selbstlern-Lektion ist nicht veröffentlicht; Lernende sehen die Übungen erst danach.', v_text));
    end loop;
  end if;

  if cardinality(v_fest) > 0 then
    raise exception 'Abbruch: Station(en) bzw. Übung(en) % haben schon Versuche; Aufgabe, Lösung, Übung und Format lassen sich nicht mehr ändern. Für eine geänderte Station eine neue Stations-ID vergeben (die alte Zeile aus der Datei nehmen, sie wird inaktiv).',
      array_to_string(v_fest, ', ');
  end if;
end;
$fn$;
