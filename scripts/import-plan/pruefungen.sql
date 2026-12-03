-- scripts/import-plan/pruefungen.sql
-- Schreibt Lernziele und Fragenpools (aus pruefungen.mjs) in lernziel,
-- pruefung und pruefungsfrage (Migration 0077, SR-105). Wird nur über
-- scripts/import-plan.mjs --pruefungen bzw. --nur-pruefungen ausgeführt, hinter
-- import.sql (benutzt import_bericht, import_meldung, pg_temp.zaehle und
-- pg_temp.melde von dort), innerhalb BEGIN ... ROLLBACK (Probelauf) bzw.
-- COMMIT. Anleitung: docs/import-plan.md, Abschnitt „Prüfungsfragen“.
--
-- Legt nur temporäre Objekte an, keine Schemaänderung. Idempotent:
--   - Lernziel und Frage: Schlüssel (programme_id, kennung); geändert wird
--     nur, was abweicht.
--   - Pool (pruefung): Schlüssel lesson_id = Selbstlern-Lektion des Kurses
--     (wie import.sql: erste Lektion mit content_type scorm/repository).
--   - Fragen eines Pools, die nicht mehr in der Datei stehen, werden
--     inaktiv (aktiv = false), nie gelöscht: Antworten verweisen auf sie.
--     Lernziele, die nicht mehr in der Datei stehen, bleiben (Meldung).
--   - Ist eine Frage schon beantwortet, dürfen Fragetext, Optionen,
--     richtige Option und Bild nicht mehr abweichen (Trigger aus 0077/0080);
--     der Import sammelt alle solchen Fragen und bricht mit einer Liste ab.
--     Bildbeschreibung und Bildquelle bleiben änderbar. Ebenso die Bilder der
--     Antwortoptionen (0081).
-- Bilder zur Frage (0080) und zu den Optionen (0081) werden nie hochgeladen; geprüft wird nur, ob die
-- Datei im Bucket fachsprache-bilder unter "pruefungen/<programme_id>/<datei>"
-- liegt. Fehlt eine, bricht der echte Lauf ab (außer mit --bilder-spaeter).
-- Veröffentlicht die Selbstlern-Lektion eines Pools (status 'published'),
-- damit Lernende die Prüfung sehen. Voraussetzung: Die App mit der
-- Prüfungsansicht läuft in dieser Umgebung (siehe Kopf von 0077).

create function pg_temp.pruefung_import(p jsonb, p_lauf integer, p_ausfuehren boolean, p_bilder_spaeter boolean)
returns void
language plpgsql
as $fn$
declare
  v_prog uuid;
  r jsonb;
  f jsonb;
  v_kenn text;
  v_lesson uuid;
  v_alt record;
  v_pruefung uuid;
  v_lernziel uuid;
  v_optionen text[];
  v_erkl text[];
  v_fest text[] := '{}';
  v_n integer;
  v_text text;
  v_fehlend text[];
  v_obild text[];
  v_oalt text[];
  v_oquelle text[];
begin
  if to_regclass('public.pruefungsfrage') is null then
    raise exception 'Abbruch: Tabellen lernziel, pruefung und pruefungsfrage fehlen (Migration 0077 ist in dieser Datenbank nicht angewendet).';
  end if;
  if not exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'pruefungsfrage' and column_name = 'optionen_bild') then
    raise exception 'Abbruch: Spalten pruefungsfrage.bild/optionen_bild fehlen (Migrationen 0080 und 0081 sind in dieser Datenbank nicht angewendet).';
  end if;
  select id into strict v_prog from programme where kuerzel = 'EFK-EE';

  -- ---------- Bilder im Bucket ----------
  select coalesce(array_agg(b order by b), '{}') into v_fehlend
    from (select x->>'bild' as b
            from jsonb_array_elements(p->'pruefungen') pp, jsonb_array_elements(pp->'fragen') x
           where x->>'bild' is not null
          union
          select ob
            from jsonb_array_elements(p->'pruefungen') pp, jsonb_array_elements(pp->'fragen') x,
                 jsonb_array_elements_text(case when jsonb_typeof(x->'optionen_bild') = 'array' then x->'optionen_bild' else '[]'::jsonb end) ob
           where ob is not null) t
   where not exists (select 1 from storage.objects o
                      where o.bucket_id = 'fachsprache-bilder' and o.name = 'pruefungen/' || v_prog || '/' || t.b);
  if p_lauf = 1 and exists (select 1 from jsonb_array_elements(p->'pruefungen') pp, jsonb_array_elements(pp->'fragen') x
                             where x->>'bild' is not null or jsonb_typeof(x->'optionen_bild') = 'array') then
    perform pg_temp.melde(p_lauf, 'bilder', format('Bilder zu Prüfungsfragen gehören in den Bucket fachsprache-bilder, Ordner pruefungen/%s/.', v_prog));
  end if;
  if cardinality(v_fehlend) > 0 then
    if p_ausfuehren and not p_bilder_spaeter then
      raise exception 'Abbruch: fehlende Bilder zu Prüfungsfragen im Bucket fachsprache-bilder (Ordner pruefungen/%/): %. Bilder zuerst hochladen, oder bewusst mit --bilder-spaeter importieren.',
        v_prog, array_to_string(v_fehlend, ', ');
    end if;
    if p_lauf = 1 then
      perform pg_temp.melde(p_lauf, 'bild fehlt', format('Bild %s fehlt im Bucket fachsprache-bilder (Ordner pruefungen/%s/)%s.',
        array_to_string(v_fehlend, ', '), v_prog,
        case when p_ausfuehren then ', bewusst übergangen (--bilder-spaeter)' else '; der echte Lauf bricht dann ab (außer mit --bilder-spaeter)' end));
    end if;
  end if;

  create temp table if not exists _pruefung_lektion (kurs text primary key, lesson_id uuid) on commit drop;
  truncate _pruefung_lektion;

  -- ---------- Kurs -> Selbstlern-Lektion ----------
  for r in
    select x from jsonb_array_elements(p->'lernziele') x
    union all
    select x from jsonb_array_elements(p->'pruefungen') x
  loop
    continue when exists (select 1 from _pruefung_lektion where kurs = r->>'kurs');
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
    insert into _pruefung_lektion values (r->>'kurs', v_lesson);
  end loop;

  -- ---------- Lernziele ----------
  for r in select * from jsonb_array_elements(p->'lernziele') loop
    v_kenn := r->>'kennung';
    select lesson_id into strict v_lesson from _pruefung_lektion where kurs = r->>'kurs';
    select * into v_alt from lernziel where programme_id = v_prog and kennung = v_kenn;
    if not found then
      insert into lernziel (programme_id, kennung, lesson_id, text, video_url, video_start_s, video_ende_s, tabellenbuch_seite)
      values (v_prog, v_kenn, v_lesson, r->>'text', r->>'video_url', (r->>'video_start_s')::int, (r->>'video_ende_s')::int, r->>'tabellenbuch_seite');
      perform pg_temp.zaehle(p_lauf, 'lernziel', 'neu');
    elsif (v_alt.lesson_id, v_alt.text, v_alt.video_url, v_alt.video_start_s, v_alt.video_ende_s, v_alt.tabellenbuch_seite)
          is distinct from
          (v_lesson, r->>'text', r->>'video_url', (r->>'video_start_s')::int, (r->>'video_ende_s')::int, r->>'tabellenbuch_seite') then
      update lernziel
         set lesson_id = v_lesson, text = r->>'text', video_url = r->>'video_url',
             video_start_s = (r->>'video_start_s')::int, video_ende_s = (r->>'video_ende_s')::int,
             tabellenbuch_seite = r->>'tabellenbuch_seite'
       where id = v_alt.id;
      perform pg_temp.zaehle(p_lauf, 'lernziel', 'geändert');
    else
      perform pg_temp.zaehle(p_lauf, 'lernziel', 'unverändert');
    end if;
  end loop;

  if p_lauf = 1 then
    select string_agg(l.kennung, ', ' order by l.kennung) into v_text
      from lernziel l
     where l.programme_id = v_prog
       and l.lesson_id in (select lesson_id from _pruefung_lektion)
       and not exists (select 1 from jsonb_array_elements(p->'lernziele') x where x->>'kennung' = l.kennung);
    if v_text is not null then
      perform pg_temp.melde(p_lauf, 'lernziel nicht in datei', format('Lernziel(e) %s stehen in der Datenbank, aber nicht in der Datei; sie bleiben unverändert.', v_text));
    end if;
  end if;

  -- ---------- Pools und Fragen ----------
  for r in select * from jsonb_array_elements(p->'pruefungen') loop
    v_kenn := (select string_agg(x, ' und ') from jsonb_array_elements_text(r->'kennungen') x);
    select lesson_id into strict v_lesson from _pruefung_lektion where kurs = r->>'kurs';

    select * into v_alt from pruefung where lesson_id = v_lesson;
    if not found then
      insert into pruefung (lesson_id, ziehgroesse) values (v_lesson, (r->>'ziehgroesse')::int) returning id into v_pruefung;
      perform pg_temp.zaehle(p_lauf, 'pruefung', 'neu');
    else
      v_pruefung := v_alt.id;
      if v_alt.ziehgroesse <> (r->>'ziehgroesse')::int then
        update pruefung set ziehgroesse = (r->>'ziehgroesse')::int where id = v_pruefung;
        perform pg_temp.zaehle(p_lauf, 'pruefung', 'geändert');
      else
        perform pg_temp.zaehle(p_lauf, 'pruefung', 'unverändert');
      end if;
    end if;

    for f in select * from jsonb_array_elements(r->'fragen') loop
      v_optionen := array(select jsonb_array_elements_text(f->'optionen'));
      v_erkl := array(select jsonb_array_elements_text(f->'erklaerungen'));
      -- Optionsbilder: null, wenn keine Option ein Bild hat; sonst Listen mit null-Einträgen.
      if jsonb_typeof(f->'optionen_bild') = 'array' then
        v_obild := array(select e #>> '{}' from jsonb_array_elements(f->'optionen_bild') with ordinality t(e, i) order by i);
        v_oalt := array(select e #>> '{}' from jsonb_array_elements(f->'optionen_bild_alt') with ordinality t(e, i) order by i);
        v_oquelle := array(select e #>> '{}' from jsonb_array_elements(f->'optionen_bild_quelle') with ordinality t(e, i) order by i);
      else
        v_obild := null; v_oalt := null; v_oquelle := null;
      end if;
      v_lernziel := null;
      if f->>'lernziel' is not null then
        select id into strict v_lernziel from lernziel where programme_id = v_prog and kennung = f->>'lernziel';
      end if;

      select * into v_alt from pruefungsfrage where programme_id = v_prog and kennung = f->>'kennung';
      if not found then
        insert into pruefungsfrage (programme_id, kennung, pruefung_id, lernziel_id, fragetyp, fragetext, optionen,
                                    richtige_option, erklaerungen, loesungsweg, quelle, bild, bild_alt, bild_quelle,
                                    optionen_bild, optionen_bild_alt, optionen_bild_quelle)
        values (v_prog, f->>'kennung', v_pruefung, v_lernziel, f->>'fragetyp', f->>'fragetext', v_optionen,
                (f->>'richtige_option')::smallint, v_erkl, f->>'loesungsweg', f->>'quelle',
                f->>'bild', f->>'bild_alt', f->>'bild_quelle', v_obild, v_oalt, v_oquelle);
        perform pg_temp.zaehle(p_lauf, 'pruefungsfrage', 'neu');
        continue;
      end if;

      if (v_alt.fragetext, v_alt.optionen, v_alt.richtige_option, v_alt.bild, v_alt.optionen_bild)
         is distinct from (f->>'fragetext', v_optionen, (f->>'richtige_option')::smallint, f->>'bild', v_obild)
         and exists (select 1 from pruefung_antwort a where a.frage_id = v_alt.id) then
        v_fest := v_fest || (f->>'kennung');
        continue;
      end if;

      if (v_alt.pruefung_id, v_alt.lernziel_id, v_alt.fragetyp, v_alt.fragetext, v_alt.optionen, v_alt.richtige_option,
          v_alt.erklaerungen, v_alt.loesungsweg, v_alt.quelle, v_alt.bild, v_alt.bild_alt, v_alt.bild_quelle,
          v_alt.optionen_bild, v_alt.optionen_bild_alt, v_alt.optionen_bild_quelle, v_alt.aktiv)
         is distinct from
         (v_pruefung, v_lernziel, f->>'fragetyp', f->>'fragetext', v_optionen, (f->>'richtige_option')::smallint,
          v_erkl, f->>'loesungsweg', f->>'quelle', f->>'bild', f->>'bild_alt', f->>'bild_quelle',
          v_obild, v_oalt, v_oquelle, true) then
        if v_alt.pruefung_id <> v_pruefung then
          perform pg_temp.melde(p_lauf, 'frage verschoben', format('Frage %s wechselt in den Pool von %s.', f->>'kennung', v_kenn));
        end if;
        if not v_alt.aktiv then
          perform pg_temp.melde(p_lauf, 'frage wieder aktiv', format('Frage %s steht wieder in der Datei und ist wieder im Pool.', f->>'kennung'));
        end if;
        update pruefungsfrage
           set pruefung_id = v_pruefung, lernziel_id = v_lernziel, fragetyp = f->>'fragetyp', fragetext = f->>'fragetext',
               optionen = v_optionen, richtige_option = (f->>'richtige_option')::smallint, erklaerungen = v_erkl,
               loesungsweg = f->>'loesungsweg', quelle = f->>'quelle',
               bild = f->>'bild', bild_alt = f->>'bild_alt', bild_quelle = f->>'bild_quelle',
               optionen_bild = v_obild, optionen_bild_alt = v_oalt, optionen_bild_quelle = v_oquelle, aktiv = true
         where id = v_alt.id;
        perform pg_temp.zaehle(p_lauf, 'pruefungsfrage', 'geändert');
      else
        perform pg_temp.zaehle(p_lauf, 'pruefungsfrage', 'unverändert');
      end if;
    end loop;

    -- Fragen dieses Pools, die nicht mehr in der Datei stehen: inaktiv
    with weg as (
      update pruefungsfrage q set aktiv = false
       where q.pruefung_id = v_pruefung and q.aktiv
         and not exists (select 1 from jsonb_array_elements(p->'pruefungen') pp, jsonb_array_elements(pp->'fragen') x
                          where x->>'kennung' = q.kennung)
      returning q.kennung
    )
    select count(*), string_agg(kennung, ', ' order by kennung) into v_n, v_text from weg;
    if v_n > 0 then
      perform pg_temp.zaehle(p_lauf, 'pruefungsfrage', 'geändert', v_n);
      perform pg_temp.melde(p_lauf, 'frage inaktiv', format('%s: Frage(n) %s nicht mehr in der Datei, werden nicht mehr gezogen (bleiben für die Auswertung).', v_kenn, v_text));
    end if;

    select count(*) into v_n from pruefungsfrage where pruefung_id = v_pruefung and aktiv;
    if p_lauf = 1 and v_n < (r->>'ziehgroesse')::int then
      perform pg_temp.melde(p_lauf, 'pool klein', format('%s: %s aktive Fragen im Pool, ein Durchgang zieht %s statt %s.', v_kenn, v_n, v_n, r->>'ziehgroesse'));
    end if;

    -- Selbstlern-Lektion veröffentlichen
    update lesson set status = 'published' where id = v_lesson and status <> 'published';
    get diagnostics v_n = row_count;
    if v_n > 0 then
      perform pg_temp.zaehle(p_lauf, 'lesson (Prüfung)', 'geändert');
      perform pg_temp.melde(p_lauf, 'veröffentlicht', format('%s: Selbstlern-Lektion von Kurs "%s" veröffentlicht, Lernende sehen die Prüfung.', v_kenn, r->>'kursName'));
    else
      perform pg_temp.zaehle(p_lauf, 'lesson (Prüfung)', 'unverändert');
    end if;
  end loop;

  -- Pools ohne aktive Frage (z. B. alle Fragen in einen anderen Kurs verschoben)
  if p_lauf = 1 then
    for v_text in
      select coalesce(c.name, '?')
        from pruefung pr
        join lesson l on l.id = pr.lesson_id
        left join course c on c.id = l.course_id
       where fn_lektion_programm(pr.lesson_id) = v_prog
         and not exists (select 1 from pruefungsfrage q where q.pruefung_id = pr.id and q.aktiv)
       order by 1
    loop
      perform pg_temp.melde(p_lauf, 'pool leer', format('Kurs "%s": Der Fragenpool hat keine aktive Frage mehr; Lernende können die Prüfung nicht starten.', v_text));
    end loop;
  end if;

  if cardinality(v_fest) > 0 then
    raise exception 'Abbruch: Frage(n) % sind schon beantwortet; Fragetext, Optionen, richtige Option und Bilder lassen sich nicht mehr ändern. Für eine geänderte Frage eine neue Fragen-ID vergeben (die alte Zeile aus der Datei nehmen, sie wird inaktiv).',
      array_to_string(v_fest, ', ');
  end if;
end;
$fn$;
