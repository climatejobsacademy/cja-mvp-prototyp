-- scripts/import-plan/vokabeln.sql
-- Schreibt Vokabeln und Warm-ups (aus vokabeln.mjs) in vokabel, warmup und
-- warmup_vokabel (Migration 0076, SR-104, SR-84; Bildquelle ab 0079, die
-- Zieldatenbank braucht deshalb 0079). Wird nur über
-- scripts/import-plan.mjs --vokabeln bzw. --nur-vokabeln ausgeführt, hinter
-- import.sql (benutzt import_bericht, import_meldung, pg_temp.zaehle und
-- pg_temp.melde von dort), innerhalb BEGIN ... ROLLBACK (Probelauf) bzw.
-- COMMIT. Anleitung: docs/import-plan.md, Abschnitt „Vokabelquelle und
-- Warm-ups“.
--
-- Legt nur temporäre Objekte an, keine Schemaänderung. Idempotent:
--   - Vokabel: Schlüssel (programme_id, kennung); geändert wird nur, was
--     abweicht.
--   - Warm-up: Schlüssel lesson_id (erste Live-Lektion des Kurses, wie
--     fachsprache.sql). Weicht die Kartenliste ab, wird sie als Ganzes ersetzt.
-- Löscht nie eine Vokabel; Vokabeln, die nicht mehr in der Datei stehen,
-- bleiben (Meldung).
--
-- Schreibt nie status: neue Warm-ups starten als 'entwurf', Änderungen an
-- der Liste oder an einem Wort setzen per Trigger aus 0076 auf 'entwurf'. Der
-- Import meldet das vorher ("Status fällt auf entwurf").
-- Bilder werden nie hochgeladen; geprüft wird nur, ob die Datei im Bucket
-- fachsprache-bilder unter "vokabeln/<programme_id>/<dateiname>" liegt.

create function pg_temp.vokabel_import(p jsonb, p_lauf integer, p_ausfuehren boolean, p_bilder_spaeter boolean)
returns void
language plpgsql
as $fn$
declare
  v_prog uuid;
  r jsonb;
  v_kenn text;
  v_alt record;
  v_vid uuid;
  v_woche uuid;
  v_kurs uuid;
  v_lesson uuid;
  v_warmup record;
  v_soll uuid[];
  v_ist uuid[];
  v_fehlend text[];
  v_betroffen text;
  v_text text;
begin
  if to_regclass('public.vokabel') is null or to_regclass('public.warmup') is null then
    raise exception 'Abbruch: Tabellen vokabel und warmup fehlen (Migration 0076 ist in dieser Datenbank nicht angewendet).';
  end if;
  select id into strict v_prog from programme where kuerzel = 'EFK-EE';

  -- ---------- Bilder im Bucket ----------
  select coalesce(array_agg(b order by b), '{}') into v_fehlend
    from (select distinct x->>'bild' as b from jsonb_array_elements(p->'vokabeln') x where x->>'bild' is not null) t
   where not exists (select 1 from storage.objects o
                      where o.bucket_id = 'fachsprache-bilder' and o.name = 'vokabeln/' || v_prog || '/' || t.b);
  if exists (select 1 from jsonb_array_elements(p->'vokabeln') x where x->>'bild' is not null) then
    perform pg_temp.melde(p_lauf, 'bilder', format('Vokabel-Bilder gehören in den Bucket fachsprache-bilder, Ordner vokabeln/%s/.', v_prog));
  end if;
  if cardinality(v_fehlend) > 0 then
    if p_ausfuehren and not p_bilder_spaeter then
      raise exception 'Abbruch: fehlende Vokabel-Bilder im Bucket fachsprache-bilder (Ordner vokabeln/%/): %. Bilder zuerst hochladen, oder bewusst mit --bilder-spaeter importieren.',
        v_prog, array_to_string(v_fehlend, ', ');
    end if;
    perform pg_temp.melde(p_lauf, 'bild fehlt', format('Bild %s fehlt im Bucket fachsprache-bilder (Ordner vokabeln/%s/)%s.',
      array_to_string(v_fehlend, ', '), v_prog,
      case when p_ausfuehren then ', bewusst übergangen (--bilder-spaeter)' else '; der echte Lauf bricht dann ab (außer mit --bilder-spaeter)' end));
  end if;

  -- ---------- Vokabeln anlegen oder ändern ----------
  for r in select * from jsonb_array_elements(p->'vokabeln') loop
    v_kenn := r->>'kennung';
    select * into v_alt from vokabel where programme_id = v_prog and kennung = v_kenn;
    if not found then
      insert into vokabel (programme_id, kennung, wort, erklaerung, beispiel, formen, bild, bild_alt, bild_quelle)
      values (v_prog, v_kenn, r->>'wort', r->>'erklaerung', r->>'beispiel',
              array(select jsonb_array_elements_text(r->'formen')), r->>'bild', r->>'bild_alt', r->>'bild_quelle');
      perform pg_temp.zaehle(p_lauf, 'vokabel', 'neu');
    elsif (v_alt.wort, v_alt.erklaerung, v_alt.beispiel, v_alt.formen, v_alt.bild, v_alt.bild_alt, v_alt.bild_quelle)
          is distinct from
          (r->>'wort', r->>'erklaerung', r->>'beispiel', array(select jsonb_array_elements_text(r->'formen')), r->>'bild', r->>'bild_alt', r->>'bild_quelle') then
      select string_agg(distinct coalesce(c.name, '?'), ', ') into v_betroffen
        from warmup_vokabel wv
        join warmup w on w.id = wv.warmup_id and w.status = 'veroeffentlicht'
        join lesson l on l.id = w.lesson_id
        left join course c on c.id = l.course_id
       where wv.vokabel_id = v_alt.id;
      if v_betroffen is not null then
        perform pg_temp.melde(p_lauf, 'status', format('Vokabel %s geändert: Warm-up(s) %s fallen auf entwurf.', v_kenn, v_betroffen));
      end if;
      update vokabel
         set wort = r->>'wort', erklaerung = r->>'erklaerung', beispiel = r->>'beispiel',
             formen = array(select jsonb_array_elements_text(r->'formen')), bild = r->>'bild', bild_alt = r->>'bild_alt',
             bild_quelle = r->>'bild_quelle'
       where id = v_alt.id;
      perform pg_temp.zaehle(p_lauf, 'vokabel', 'geändert');
    else
      perform pg_temp.zaehle(p_lauf, 'vokabel', 'unverändert');
    end if;
  end loop;

  for v_text in
    select v.kennung from vokabel v
     where v.programme_id = v_prog
       and not exists (select 1 from jsonb_array_elements(p->'vokabeln') x where x->>'kennung' = v.kennung)
     order by v.kennung
  loop
    perform pg_temp.melde(p_lauf, 'vokabel nicht in datei', format('Vokabel %s steht in der Datenbank, aber nicht in der Datei; sie bleibt unverändert.', v_text));
  end loop;

  -- ---------- Warm-ups ----------
  for r in select * from jsonb_array_elements(p->'warmups') loop
    v_kenn := (select string_agg(x, ' und ') from jsonb_array_elements_text(r->'kennungen') x);

    -- Kennung -> Kurs -> erste Live-Lektion (wie fachsprache.sql)
    select w.id into v_woche
      from (select id, row_number() over (order by reihenfolge, created_at) as nr
              from module
             where modul_id = (select id from modul where programme_id = v_prog and reihenfolge = (r->>'modulReihenfolge')::int)) w
     where w.nr = (r->>'woche')::int;
    if v_woche is null then
      raise exception 'Abbruch: Warm-up %: Woche % von Modul % fehlt in der Datenbank (erst den Plan importieren, nicht nur --nur-vokabeln).',
        v_kenn, r->>'woche', r->>'modul';
    end if;
    select id into v_kurs from course where module_id = v_woche and name = r->>'kursName';
    if v_kurs is null then
      raise exception 'Abbruch: Warm-up %: Kurs "%" fehlt in der Datenbank (erst den Plan importieren, nicht nur --nur-vokabeln).',
        v_kenn, r->>'kursName';
    end if;
    select id into v_lesson from lesson where course_id = v_kurs and content_type = 'live' order by reihenfolge limit 1;
    if v_lesson is null then
      raise exception 'Abbruch: Warm-up %: Kurs "%" hat keine Live-Lektion.', v_kenn, r->>'kursName';
    end if;

    if exists (select 1 from fachsprache_einheit where lesson_id = v_lesson) then
      perform pg_temp.melde(p_lauf, 'alte einheit', format('%s: Die Lektion hat noch eine Fachsprache-Einheit (altes Format); gezeigt wird das Warm-up (SR-84).', v_kenn));
    end if;

    select array_agg(v.id order by o.nr) into strict v_soll
      from jsonb_array_elements_text(r->'vokabeln') with ordinality o(kennung, nr)
      join vokabel v on v.programme_id = v_prog and v.kennung = o.kennung;
    if cardinality(v_soll) <> jsonb_array_length(r->'vokabeln') then
      raise exception 'Abbruch: Warm-up %: nicht alle Vokabeln gefunden.', v_kenn;
    end if;

    select * into v_warmup from warmup where lesson_id = v_lesson;
    if not found then
      insert into warmup (lesson_id) values (v_lesson) returning * into v_warmup;
      insert into warmup_vokabel (warmup_id, vokabel_id, reihenfolge)
      select v_warmup.id, x, n from unnest(v_soll) with ordinality u(x, n);
      perform pg_temp.zaehle(p_lauf, 'warmup', 'neu');
      perform pg_temp.melde(p_lauf, 'warm-up', format('%s: neu angelegt mit %s Karten, Status entwurf (Lektion "%s").',
        v_kenn, cardinality(v_soll), r->>'kursName'));
    else
      select coalesce(array_agg(vokabel_id order by reihenfolge), '{}') into v_ist
        from warmup_vokabel where warmup_id = v_warmup.id;
      if v_ist is distinct from v_soll then
        if v_warmup.status = 'veroeffentlicht' then
          perform pg_temp.melde(p_lauf, 'status', format('%s: Kartenliste geändert, Status fällt auf entwurf.', v_kenn));
        end if;
        delete from warmup_vokabel where warmup_id = v_warmup.id;
        insert into warmup_vokabel (warmup_id, vokabel_id, reihenfolge)
        select v_warmup.id, x, n from unnest(v_soll) with ordinality u(x, n);
        if (select status from warmup where id = v_warmup.id) <> 'entwurf' then
          raise exception 'Abbruch: Warm-up %: Der Trigger aus 0076 hat den Status nach der Listenänderung nicht auf entwurf gesetzt.', v_kenn;
        end if;
        perform pg_temp.zaehle(p_lauf, 'warmup', 'geändert');
      else
        perform pg_temp.zaehle(p_lauf, 'warmup', 'unverändert');
      end if;
    end if;
  end loop;
end;
$fn$;
