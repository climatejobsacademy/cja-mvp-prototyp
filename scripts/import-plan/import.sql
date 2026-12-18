-- scripts/import-plan/import.sql
-- Schreibt einen Importplan (aus plan.mjs) in die Datenbank. Wird nur über
-- scripts/import-plan.mjs ausgeführt, das diese Datei zusammen mit dem Plan
-- und BEGIN ... ROLLBACK (Probelauf) bzw. COMMIT an psql gibt. Anleitung:
-- docs/import-plan.md.
--
-- Legt nur temporäre Objekte an (pg_temp), keine Schemaänderung. Idempotent:
-- Jede Zeile wird zuerst über ihren Schlüssel gesucht und nur angelegt oder
-- geändert, wenn sie fehlt oder abweicht. Schreibt nie in auth.users.
-- Gelöscht werden nur Zuordnungen, die nach einer Typänderung gegen die
-- Typ-Regel (SR-71) verstoßen würden.
--
-- Schlüssel (ohne eigene Kennungsspalte, keine Migration):
--   modul                 Programm EFK-EE + Reihenfolge (I = 1 … Abschluss = 6)
--   module (Woche)        Modul + Nummer im Modul (Rang nach Reihenfolge)
--   competency            modul_competency.kuerzel = Kennung (M02-K03); beim
--                         ersten Lauf: bisheriges Kürzel (M2.03) oder, für
--                         Modul I, über die Namen der Teilschritte
--   competency_step       Kennung (ab 0082), sonst Kompetenz + Name (normalisiert, ohne Klammern)
--   field_job_type        kategorie = Auftragsnummer (M02-A07); beim ersten
--                         Lauf Modul I: Reihenfolge = Auftragsnummer
--   course / lesson       Woche + Kursname; Lektion je Kurs und content_type
--   Begleitkurs           Programm + Name (Deutsch/Fachdeutsch, Softskills Coaching)
--   live_session          Kohorte (über schedule_entry) + Lektion bzw. Kurs + Datum
--   field_job             Lernende:r + Auftrag + Datum
--   sondertermin          Kohorte + Kennung aus der Excel (0087)
--   Trainer:in            Auth-Konto über die E-Mail aus --trainer-datei

create temp table import_bericht (
  nr serial,
  lauf integer not null,
  tabelle text not null,
  aktion text not null,
  anzahl integer not null default 0,
  primary key (lauf, tabelle, aktion)
) on commit drop;

create temp table import_meldung (
  nr serial,
  lauf integer not null,
  art text not null,
  text text not null
) on commit drop;

create function pg_temp.zaehle(p_lauf integer, p_tabelle text, p_aktion text, p_anzahl integer default 1)
returns void language sql as $$
  insert into import_bericht (lauf, tabelle, aktion, anzahl)
  values (p_lauf, p_tabelle, p_aktion, p_anzahl)
  on conflict (lauf, tabelle, aktion) do update set anzahl = import_bericht.anzahl + excluded.anzahl;
$$;

create function pg_temp.melde(p_lauf integer, p_art text, p_text text)
returns void language sql as $$
  insert into import_meldung (lauf, art, text) values (p_lauf, p_art, p_text);
$$;

-- "Lötstelle nach den „3 G’s“ (glänzend …)" -> "lötstelle nach den 3 gs"
create function pg_temp.norm(p text)
returns text language sql immutable as $$
  select btrim(regexp_replace(regexp_replace(lower(regexp_replace(p, '\([^()]*\)', '', 'g')), '[^[:alnum:] ]', '', 'g'), '\s+', ' ', 'g'));
$$;

-- Trainer:innen verknüpfen: person + Mitgliedschaft AfCJ + Rolle trainer an
-- einem vorhandenen Auth-Konto. Eigene Funktion, damit
-- `import-plan.mjs --nur-trainer` nur diesen Teil ausführen kann.
create function pg_temp.trainer_verknuepfen(p jsonb, p_lauf integer)
returns void
language plpgsql
as $fn$
declare
  v_afcj uuid;
  r jsonb;
  v_id uuid;
  v_n integer;
  v_name text;
begin
  if not exists (select 1 from pg_constraint where conname = 'role_assignment_rolle_check' and pg_get_constraintdef(oid) like '%trainer%') then
    raise exception 'Abbruch: Rolle trainer fehlt -- zuerst Migration 0030 anwenden.';
  end if;
  select id into strict v_afcj from organisation where typ = 'afcj';
  create temp table if not exists _trainer (kennung text, id uuid) on commit drop;
  truncate _trainer;

  -- ========== Trainer:innen (person + Rolle trainer an vorhandenem Auth-Konto) ==========
  -- Die Konten legt AfCJ im Supabase-Dashboard an (echte E-Mail). Zuordnung
  -- Kennung -> E-Mail aus --trainer-datei. Ohne Konto: Termine ohne Trainer:in.
  for r in select * from jsonb_array_elements(p->'trainer') loop
    v_id := null;
    select u.id into v_id
      from jsonb_array_elements(coalesce(p->'trainerKonten', '[]')) tk
      join auth.users u on lower(u.email) = lower(tk->>'email')
     where tk->>'kennung' = r->>'kennung';
    if v_id is null then
      perform pg_temp.melde(p_lauf, 'trainer', format('%s: kein Auth-Konto (Zuordnungsdatei oder Dashboard), Termine ohne Trainer:in.', r->>'kennung'));
      continue;
    end if;
    if exists (select 1 from role_assignment where person_id = v_id and rolle = 'learner') then
      perform pg_temp.melde(p_lauf, 'trainer', format('%s: Konto gehört einer lernenden Person, nicht verknüpft (eigenes Konto anlegen).', r->>'kennung'));
      continue;
    end if;
    if exists (select 1 from person where id = v_id) then
      -- Name und Rufname bleiben, wie sie sind (händisch änderbar). Angezeigt
      -- wird der Name der Person, nicht der aus der Excel.
      perform pg_temp.zaehle(p_lauf, 'person (Trainer:in)', 'unverändert');
    else
      -- Name: Spalte Anzeigename der Trainer-Datei, sonst Excel. Ein Team-Name
      -- ("Trainer:in A & Trainer:in C") wird nicht als Person angelegt (ein Trainer je Termin).
      select nullif(btrim(tk->>'anzeigename'), '') into v_name
        from jsonb_array_elements(coalesce(p->'trainerKonten', '[]')) tk
       where tk->>'kennung' = r->>'kennung';
      v_name := coalesce(v_name, r->>'anzeigename');
      if v_name ~ '[&,]' then
        perform pg_temp.melde(p_lauf, 'trainer', format('%s: Anzeigename „%s“ ist kein Personenname, nicht angelegt (Anzeigename in der Trainer-Datei angeben).', r->>'kennung', v_name));
        continue;
      end if;
      if exists (select 1 from person where username = 'trainer-' || lower(r->>'kennung')) then
        perform pg_temp.melde(p_lauf, 'trainer', format('%s: Benutzername trainer-%s gehört schon einer anderen Person, nicht verknüpft.', r->>'kennung', lower(r->>'kennung')));
        continue;
      end if;
      insert into person (id, email, name, username, rufname)
      select v_id, u.email, v_name, 'trainer-' || lower(r->>'kennung'), v_name
        from auth.users u where u.id = v_id;
      perform pg_temp.zaehle(p_lauf, 'person (Trainer:in)', 'neu');
    end if;
    insert into org_membership (person_id, organisation_id) values (v_id, v_afcj) on conflict do nothing;
    get diagnostics v_n = row_count;
    perform pg_temp.zaehle(p_lauf, 'org_membership', case when v_n > 0 then 'neu' else 'unverändert' end);
    insert into role_assignment (person_id, organisation_id, rolle) values (v_id, v_afcj, 'trainer') on conflict do nothing;
    get diagnostics v_n = row_count;
    perform pg_temp.zaehle(p_lauf, 'role_assignment (trainer)', case when v_n > 0 then 'neu' else 'unverändert' end);
    insert into _trainer values (r->>'kennung', v_id);
  end loop;
end;
$fn$;

create function pg_temp.import_plan(p jsonb, p_kohorten jsonb, p_lauf integer)
returns void
language plpgsql
as $fn$
declare
  v_prog uuid;
  v_afcj uuid;
  r jsonb;
  t jsonb;
  k jsonb;
  v_modul uuid;
  v_id uuid;
  v_id2 uuid;
  v_ids uuid[];
  v_ids2 uuid[];
  v_n integer;
  v_n2 integer;
  v_mit_kennung boolean := exists (select 1 from information_schema.columns
                                    where table_schema = 'public' and table_name = 'competency_step' and column_name = 'kennung');
  v_text text;
  v_alt record;
  v_kohorte record;
  v_org uuid;
  v_datum date;
  v_enr record;
  v_trainer uuid;
  v_trainer2 uuid;
  v_pos int;
  v_job uuid;
  v_tag uuid;
  v_mit_praxistag boolean := to_regclass('public.praxistag') is not null;
  a text;
begin
  -- ========== Voraussetzungen ==========
  if to_regclass('public.modul') is null
     or not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'lesson' and column_name = 'thema')
     or not exists (select 1 from pg_constraint where conname = 'role_assignment_rolle_check' and pg_get_constraintdef(oid) like '%trainer%') then
    raise exception 'Abbruch: Migrationen bis 0030 fehlen in dieser Datenbank.';
  end if;
  -- Labortag (0070) und zweite Trainer:in (0071) für Praxistermine
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'field_job' and column_name = 'zweit_trainer_id')
     or not exists (select 1 from pg_constraint where conname = 'field_job_type_ablauf_check' and pg_get_constraintdef(oid) like '%labor%') then
    raise exception 'Abbruch: Migrationen 0070 und 0071 fehlen in dieser Datenbank.';
  end if;

  select id into strict v_prog from programme where kuerzel = 'EFK-EE';
  select id into strict v_afcj from organisation where typ = 'afcj';

  create temp table if not exists _woche (modul text, nummer integer, id uuid) on commit drop;
  create temp table if not exists _trainer (kennung text, id uuid) on commit drop;
  create temp table if not exists _kompetenz (kennung text, id uuid) on commit drop;
  create temp table if not exists _schritt (kennung text, id uuid) on commit drop;
  create temp table if not exists _auftrag (kennung text, id uuid) on commit drop;
  create temp table if not exists _kurs (schluessel text, id uuid, live_id uuid, scorm_id uuid) on commit drop;
  create temp table if not exists _begleit (name text, id uuid) on commit drop;
  create temp table if not exists _modul (modul text, id uuid, reihenfolge integer) on commit drop;
  truncate _woche, _trainer, _kompetenz, _schritt, _auftrag, _kurs, _begleit, _modul;

  -- ========== modul ==========
  for r in select * from jsonb_array_elements(p->'module') loop
    select id into v_modul from modul where programme_id = v_prog and reihenfolge = (r->>'reihenfolge')::int;
    if v_modul is null then
      raise exception 'Abbruch: Modul % (Reihenfolge %) fehlt -- Migration 0028 legt die sechs Module an.', r->>'modul', r->>'reihenfolge';
    end if;
    insert into _modul values (r->>'modul', v_modul, (r->>'reihenfolge')::int);
    update modul set name = r->>'titel' where id = v_modul and name is distinct from r->>'titel';
    get diagnostics v_n = row_count;
    perform pg_temp.zaehle(p_lauf, 'modul', case when v_n > 0 then 'geändert' else 'unverändert' end);
  end loop;

  -- ========== module (Wochen) ==========
  for r in select * from jsonb_array_elements(p->'wochen') loop
    select id into v_modul from _modul where modul = r->>'modul';
    select w.id into v_id
      from (select id, row_number() over (order by reihenfolge, created_at) as nr from module where modul_id = v_modul) w
     where w.nr = (r->>'nummer')::int;
    if v_id is null then
      select count(*) into v_n from module where modul_id = v_modul;
      if v_n <> (r->>'nummer')::int - 1 then
        raise exception 'Abbruch: Modul % hat % Wochen, Woche % kann nicht angelegt werden (Lücke).', r->>'modul', v_n, r->>'nummer';
      end if;
      insert into module (programme_id, modul_id, name, reihenfolge, wochentyp, lage, status)
      values (
        v_prog, v_modul,
        format('Woche %s – %s (%s)', r->>'nummer',
               case r->>'wochentyp' when 'theorie' then 'Theorie' else 'Praxis' end,
               case r->>'lage' when 'online' then 'online' when 'praesenz' then 'Präsenz' else 'im Betrieb' end),
        (select reihenfolge from _modul where modul = r->>'modul') * 100 + (r->>'nummer')::int,
        r->>'wochentyp', r->>'lage', 'published')
      returning id into v_id;
      perform pg_temp.zaehle(p_lauf, 'module (Woche)', 'neu');
    else
      update module set wochentyp = r->>'wochentyp', lage = r->>'lage'
       where id = v_id and (wochentyp is distinct from r->>'wochentyp' or lage is distinct from r->>'lage');
      get diagnostics v_n = row_count;
      perform pg_temp.zaehle(p_lauf, 'module (Woche)', case when v_n > 0 then 'geändert' else 'unverändert' end);
    end if;
    insert into _woche values (r->>'modul', (r->>'nummer')::int, v_id);
  end loop;

  perform pg_temp.trainer_verknuepfen(p, p_lauf);

  -- ========== competency, competency_programme, modul_competency ==========
  for r in select * from jsonb_array_elements(p->'kompetenzen') loop
    select id into v_modul from _modul where modul = r->>'modul';
    v_id := null;
    select competency_id into v_id from modul_competency where modul_id = v_modul and kuerzel = r->>'kennung';
    if v_id is null and r->>'bisher' is not null then
      update modul_competency set kuerzel = r->>'kennung'
       where modul_id = v_modul and kuerzel = r->>'bisher'
      returning competency_id into v_id;
      if v_id is not null then
        perform pg_temp.zaehle(p_lauf, 'modul_competency', 'geändert');
        perform pg_temp.melde(p_lauf, 'kuerzel', format('%s: Kürzel %s umgestellt.', r->>'kennung', r->>'bisher'));
      end if;
    end if;
    if v_id is null then
      -- Erster Lauf ohne Kürzel: bestehende Kompetenz über die Namen ihrer Teilschritte finden.
      select array_agg(distinct ccs.competency_id) into v_ids
        from jsonb_array_elements(p->'teilschritte') s
        join competency_step cs on pg_temp.norm(cs.name) = pg_temp.norm(s->>'name')
        join competency_competency_step ccs on ccs.competency_step_id = cs.id
        join competency_programme cp on cp.competency_id = ccs.competency_id and cp.programme_id = v_prog
       where s->>'kompetenz' = r->>'kennung';
      if coalesce(array_length(v_ids, 1), 0) > 1 then
        raise exception 'Abbruch: Teilschritte von % gehören in der Datenbank zu mehreren Kompetenzen.', r->>'kennung';
      end if;
      v_id := v_ids[1];
      if v_id is not null and exists (select 1 from modul_competency where competency_id = v_id and modul_id = v_modul) then
        raise exception 'Abbruch: % passt zu einer Kompetenz, die im Modul schon ein anderes Kürzel hat.', r->>'kennung';
      end if;
    end if;
    if v_id is null then
      -- competency.quelle entfällt mit Migration 0075 (abgelöst durch
      -- competency_programme, 0020); solange die Spalte existiert, wird sie gesetzt.
      if exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'competency' and column_name = 'quelle') then
        execute 'insert into competency (name, kompetenzbereich, quelle) values ($1, $2, $3) returning id'
          into v_id using r->>'name', 'Modul ' || (r->>'modul'), 'EFK-EE';
      else
        insert into competency (name, kompetenzbereich)
        values (r->>'name', 'Modul ' || (r->>'modul'))
        returning id into v_id;
      end if;
      perform pg_temp.zaehle(p_lauf, 'competency', 'neu');
    else
      update competency set name = r->>'name' where id = v_id and name is distinct from r->>'name';
      get diagnostics v_n = row_count;
      perform pg_temp.zaehle(p_lauf, 'competency', case when v_n > 0 then 'geändert' else 'unverändert' end);
    end if;
    -- competency.kann_satz (Migration 0031), nur wenn die Spalte schon existiert
    if exists (select 1 from information_schema.columns
                where table_schema = 'public' and table_name = 'competency' and column_name = 'kann_satz') then
      execute 'update competency set kann_satz = $1 where id = $2 and kann_satz is distinct from $1'
        using r->>'kannSatz', v_id;
      get diagnostics v_n = row_count;
      perform pg_temp.zaehle(p_lauf, 'competency.kann_satz', case when v_n > 0 then 'geändert' else 'unverändert' end);
    elsif p_lauf = 1 and not exists (select 1 from import_meldung where art = 'kann-satz') then
      perform pg_temp.melde(p_lauf, 'kann-satz', 'Spalte competency.kann_satz fehlt (Migration 0031), Kann-Sätze nicht übernommen.');
    end if;
    insert into competency_programme (competency_id, programme_id) values (v_id, v_prog) on conflict do nothing;
    get diagnostics v_n = row_count;
    perform pg_temp.zaehle(p_lauf, 'competency_programme', case when v_n > 0 then 'neu' else 'unverändert' end);

    if exists (select 1 from modul_competency where modul_id = v_modul and competency_id = v_id) then
      update modul_competency set kuerzel = r->>'kennung', reihenfolge = (r->>'reihenfolge')::int
       where modul_id = v_modul and competency_id = v_id
         and (kuerzel is distinct from r->>'kennung' or reihenfolge <> (r->>'reihenfolge')::int);
      get diagnostics v_n = row_count;
      perform pg_temp.zaehle(p_lauf, 'modul_competency', case when v_n > 0 then 'geändert' else 'unverändert' end);
    else
      insert into modul_competency (modul_id, competency_id, kuerzel, reihenfolge)
      values (v_modul, v_id, r->>'kennung', (r->>'reihenfolge')::int);
      perform pg_temp.zaehle(p_lauf, 'modul_competency', 'neu');
    end if;
    insert into _kompetenz values (r->>'kennung', v_id);
  end loop;

  -- ========== competency_step, competency_competency_step ==========
  for r in select * from jsonb_array_elements(p->'teilschritte') loop
    select id into v_id2 from _kompetenz where kennung = r->>'kompetenz';
    v_id := null;
    -- Ab Migration 0082 zuerst über die feste Kennung (Umbenennen bricht nichts),
    -- sonst über den Namen innerhalb der Kompetenz, dann aber nur Teilschritte
    -- ohne Kennung (sonst pendelte die Kennung eines geteilten Teilschritts
    -- zwischen zwei Zeilen hin und her).
    if v_mit_kennung then
      execute 'select id from competency_step where kennung = $1' into v_id using r->>'kennung';
      if v_id is null then
        execute 'select cs.id from competency_step cs
                   join competency_competency_step ccs on ccs.competency_step_id = cs.id and ccs.competency_id = $1
                  where pg_temp.norm(cs.name) = pg_temp.norm($2) and cs.kennung is null
                  limit 1'
          into v_id using v_id2, r->>'name';
      end if;
    else
      select cs.id into v_id
        from competency_step cs
        join competency_competency_step ccs on ccs.competency_step_id = cs.id and ccs.competency_id = v_id2
       where pg_temp.norm(cs.name) = pg_temp.norm(r->>'name')
       limit 1;
    end if;
    if v_id is null then
      -- competency_step.competency_id entfällt mit Migration 0075 (abgelöst
      -- durch competency_competency_step); solange die Spalte existiert, wird sie gesetzt.
      if exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'competency_step' and column_name = 'competency_id') then
        execute 'insert into competency_step (competency_id, name, typ) values ($1, $2, $3) returning id'
          into v_id using v_id2, r->>'name', r->>'typ';
      else
        insert into competency_step (name, typ)
        values (r->>'name', r->>'typ')
        returning id into v_id;
      end if;
      if v_mit_kennung then
        execute 'update competency_step set kennung = $1 where id = $2' using r->>'kennung', v_id;
      end if;
      insert into competency_competency_step (competency_id, competency_step_id, reihenfolge)
      values (v_id2, v_id, (r->>'reihenfolge')::int);
      perform pg_temp.zaehle(p_lauf, 'competency_step', 'neu');
      perform pg_temp.zaehle(p_lauf, 'competency_competency_step', 'neu');
    else
      -- über die Kennung gefunden, aber noch nicht an dieser Kompetenz
      if not exists (select 1 from competency_competency_step where competency_id = v_id2 and competency_step_id = v_id) then
        insert into competency_competency_step (competency_id, competency_step_id, reihenfolge)
        values (v_id2, v_id, (r->>'reihenfolge')::int);
        perform pg_temp.zaehle(p_lauf, 'competency_competency_step', 'neu');
        perform pg_temp.melde(p_lauf, 'teilschritt verknüpft', format('%s hängt jetzt (auch) an Kompetenz %s.', r->>'kennung', r->>'kompetenz'));
      end if;
      select * into v_alt from competency_step where id = v_id;
      if v_alt.typ <> r->>'typ' then
        -- Typänderung: Zuordnungen, die danach gegen SR-71 verstoßen, entfernen.
        if r->>'typ' = 'praktisch' then
          -- Prüfungsfragen und Übungsstationen hängen nur an theoretischen
          -- Teilschritten (0082, 0083): dann Abbruch statt stiller Verweise.
          v_n2 := 0;
          if to_regclass('public.pruefungsfrage') is not null and v_mit_kennung then
            execute 'select count(*) from pruefungsfrage where teilschritt_id = $1' into v_n2 using v_id;
          end if;
          if to_regclass('public.uebung_station') is not null then
            execute 'select $2 + count(*) from uebung_station where teilschritt_id = $1' into v_n2 using v_id, v_n2;
          end if;
          if v_n2 > 0 then
            raise exception 'Abbruch: Teilschritt % soll praktisch werden, hat aber % Prüfungsfrage(n) bzw. Übungsstation(en). Erst diese auf einen anderen Teilschritt umhängen.',
              r->>'kennung', v_n2;
          end if;
          for v_text in
            delete from content_competency_mapping m using lesson l
             where m.competency_step_id = v_id and l.id = m.lesson_id
            returning coalesce(l.thema, l.name)
          loop
            perform pg_temp.zaehle(p_lauf, 'content_competency_mapping', 'gelöscht');
            perform pg_temp.melde(p_lauf, 'typänderung', format('%s wird praktisch: Zuordnung zur Lektion "%s" entfernt.', r->>'kennung', v_text));
          end loop;
        else
          for v_text in
            delete from field_job_type_competency_mapping m using field_job_type f
             where m.competency_step_id = v_id and f.id = m.field_job_type_id
            returning f.titel
          loop
            perform pg_temp.zaehle(p_lauf, 'field_job_type_competency_mapping', 'gelöscht');
            perform pg_temp.melde(p_lauf, 'typänderung', format('%s wird theoretisch: Zuordnung zum Auftrag "%s" entfernt.', r->>'kennung', v_text));
          end loop;
        end if;
        perform pg_temp.melde(p_lauf, 'typänderung', format('%s: Typ %s -> %s.', r->>'kennung', v_alt.typ, r->>'typ'));
      end if;
      update competency_step set name = r->>'name', typ = r->>'typ'
       where id = v_id and (name is distinct from r->>'name' or typ is distinct from r->>'typ');
      get diagnostics v_n = row_count;
      if v_mit_kennung then
        execute 'update competency_step set kennung = $1 where id = $2 and kennung is distinct from $1' using r->>'kennung', v_id;
        get diagnostics v_n2 = row_count;
        v_n := v_n + v_n2;
      end if;
      perform pg_temp.zaehle(p_lauf, 'competency_step', case when v_n > 0 then 'geändert' else 'unverändert' end);
      update competency_competency_step set reihenfolge = (r->>'reihenfolge')::int
       where competency_id = v_id2 and competency_step_id = v_id and reihenfolge <> (r->>'reihenfolge')::int;
      get diagnostics v_n = row_count;
      perform pg_temp.zaehle(p_lauf, 'competency_competency_step', case when v_n > 0 then 'geändert' else 'unverändert' end);
    end if;
    insert into _schritt values (r->>'kennung', v_id);
  end loop;

  -- Teilschritte der importierten Kompetenzen, die in der Excel fehlen (nicht gelöscht)
  for v_text in
    select format('%s: Teilschritt "%s" steht in der Datenbank, nicht in der Excel (bleibt).', k2.kennung, cs.name)
      from _kompetenz k2
      join competency_competency_step ccs on ccs.competency_id = k2.id
      join competency_step cs on cs.id = ccs.competency_step_id
     where not exists (select 1 from _schritt s where s.id = cs.id)
  loop
    perform pg_temp.melde(p_lauf, 'zusätzlich', v_text);
  end loop;

  -- ========== field_job_type (Aufträge) ==========
  for r in select * from jsonb_array_elements(p->'auftraege') loop
    v_id := null;
    select f.id into v_id
      from field_job_type f
      left join module w on w.id = f.module_id
     where f.kategorie = r->>'kennung' and coalesce(f.programme_id, w.programme_id) = v_prog;
    if v_id is null and r->>'modul' = 'I' then
      select f.id into v_id
        from field_job_type f
        left join module w on w.id = f.module_id
       where f.kategorie is null and f.reihenfolge = (r->>'reihenfolge')::int
         and (f.programme_id = v_prog or w.modul_id = (select id from _modul where modul = 'I'));
    end if;
    v_id2 := (select id from _woche where modul = r->>'modul' and nummer = (r->>'woche')::int);
    if v_id is null then
      if v_id2 is null then
        raise exception 'Abbruch: % hat keine Woche in diesem Lauf und fehlt in der Datenbank.', r->>'kennung';
      end if;
      insert into field_job_type (titel, kategorie, module_id, reihenfolge, status, ablauf)
      values (r->>'titel', r->>'kennung', v_id2, (r->>'reihenfolge')::int,
              case when (r->>'sichtbar')::boolean then 'published' else 'unpublished' end,
              case when coalesce((r->>'labor')::boolean, false) then 'labor' else 'gefuehrt' end)
      returning id into v_id;
      perform pg_temp.zaehle(p_lauf, 'field_job_type', 'neu');
    else
      update field_job_type
         set titel = r->>'titel',
             kategorie = r->>'kennung',
             reihenfolge = (r->>'reihenfolge')::int,
             status = case when (r->>'sichtbar')::boolean then 'published' else 'unpublished' end,
             module_id = coalesce(v_id2, module_id),
             programme_id = case when coalesce(v_id2, module_id) is null then programme_id end,
             -- Labortag (SR-94) oder Praxisflow; einfach wird nicht mehr vergeben (0068).
             ablauf = case when coalesce((r->>'labor')::boolean, false) then 'labor' else 'gefuehrt' end
       where id = v_id
         and (ablauf is distinct from case when coalesce((r->>'labor')::boolean, false) then 'labor' else 'gefuehrt' end
           or titel is distinct from r->>'titel'
           or kategorie is distinct from r->>'kennung'
           or reihenfolge <> (r->>'reihenfolge')::int
           or status <> case when (r->>'sichtbar')::boolean then 'published' else 'unpublished' end
           or (v_id2 is not null and module_id is distinct from v_id2));
      get diagnostics v_n = row_count;
      perform pg_temp.zaehle(p_lauf, 'field_job_type', case when v_n > 0 then 'geändert' else 'unverändert' end);
    end if;
    insert into _auftrag values (r->>'kennung', v_id);
  end loop;

  -- ========== course, lesson (Theorietage) ==========
  for r in select * from jsonb_array_elements(p->'kurse') loop
    v_id2 := (select id from _woche where modul = r->>'modul' and nummer = (r->>'woche')::int);
    v_id := null;
    select id into v_id from course where module_id = v_id2 and name = r->>'name';
    if v_id is null then
      insert into course (module_id, name, typ, reihenfolge, status)
      values (v_id2, r->>'name', 'synchron', (r->>'reihenfolge')::int, 'published')
      returning id into v_id;
      perform pg_temp.zaehle(p_lauf, 'course', 'neu');
    else
      perform pg_temp.zaehle(p_lauf, 'course', 'unverändert');
    end if;

    -- Live-Lektion (Reihenfolge 1, veröffentlicht)
    v_job := null;
    select id into v_job from lesson where course_id = v_id and content_type = 'live' order by reihenfolge limit 1;
    if v_job is null then
      insert into lesson (course_id, name, content_type, reihenfolge, status, thema)
      values (v_id, r->>'lektion', 'live', 1, 'published', r->>'thema')
      returning id into v_job;
      perform pg_temp.zaehle(p_lauf, 'lesson (live)', 'neu');
    else
      update lesson set name = r->>'lektion', thema = r->>'thema'
       where id = v_job and (name is distinct from r->>'lektion' or thema is distinct from r->>'thema');
      get diagnostics v_n = row_count;
      perform pg_temp.zaehle(p_lauf, 'lesson (live)', case when v_n > 0 then 'geändert' else 'unverändert' end);
    end if;

    -- Selbstlern-Lektion (Reihenfolge 2). SCORM-Paket folgt; bis dahin
    -- unveröffentlicht, damit Lernende keine leere Lektion sehen.
    v_id2 := null;
    select id into v_id2 from lesson where course_id = v_id and content_type in ('scorm', 'repository') order by reihenfolge limit 1;
    if v_id2 is null then
      insert into lesson (course_id, name, content_type, reihenfolge, status, thema)
      values (v_id, r->>'lektion', 'scorm', 2, 'unpublished', r->>'thema')
      returning id into v_id2;
      -- live_lektion_id erst nach dem Anlegen: fn_pruefe_live_lektion sucht das
      -- Programm über die id der Zeile, die beim Einfügen noch nicht existiert.
      update lesson set live_lektion_id = v_job where id = v_id2;
      perform pg_temp.zaehle(p_lauf, 'lesson (Selbstlernen)', 'neu');
    else
      update lesson set name = r->>'lektion', thema = r->>'thema'
       where id = v_id2 and (name is distinct from r->>'lektion' or thema is distinct from r->>'thema');
      get diagnostics v_n = row_count;
      perform pg_temp.zaehle(p_lauf, 'lesson (Selbstlernen)', case when v_n > 0 then 'geändert' else 'unverändert' end);
    end if;
    insert into _kurs values (r->>'schluessel', v_id, v_job, v_id2);
  end loop;

  -- ========== Begleitkurse am Programm (Deutsch/Fachdeutsch, Coaching) ==========
  v_n := 0;
  for a in select * from jsonb_array_elements_text(p->'begleitkurse') loop
    v_n := v_n + 1;
    v_id := null;
    select id into v_id from course where programme_id = v_prog and name = a;
    if v_id is null then
      insert into course (programme_id, name, typ, reihenfolge, status)
      values (v_prog, a, 'synchron', 900 + v_n, 'published')
      returning id into v_id;
      perform pg_temp.zaehle(p_lauf, 'course (Begleitkurs)', 'neu');
    else
      perform pg_temp.zaehle(p_lauf, 'course (Begleitkurs)', 'unverändert');
    end if;
    insert into _begleit values (a, v_id);
  end loop;

  -- ========== content_competency_mapping (nur theoretische Teilschritte) ==========
  -- Seit 09.12.2026 (Produkt-Lead): Jeder theoretische Teilschritt hängt an der
  -- Live-Lektion UND an ihrer Selbstlern-Lektion (lesson.live_lektion_id). Damit
  -- verlangt competency_fulfilment (0052, alle zugeordneten Lektionen erledigt)
  -- bestätigte Anwesenheit und erledigte Selbstlern-Lektion (mit Prüfung: erster
  -- bestandener Abschlusstest, 0077).
  for r in select * from jsonb_array_elements(p->'lektionZuordnungen') loop
    select id into v_id from _schritt where kennung = r->>'teilschritt';
    if r ? 'kurs' then
      v_ids := array(select live_id from _kurs where schluessel = r->>'kurs');
    else
      -- Modul I: Foliensatz -> bestehende Live-Lektion(en) mit diesem Thema in Modul I
      v_ids := array(
        select l.id from lesson l
          join course c on c.id = l.course_id
          join module w on w.id = c.module_id
         where w.modul_id = (select id from _modul where modul = 'I')
           and l.content_type = 'live'
           and l.thema in (select jsonb_array_elements_text(r->'themen')));
      if coalesce(array_length(v_ids, 1), 0) = 0 then
        perform pg_temp.melde(p_lauf, 'theorietag', format('%s: Foliensatz %s hat keine Live-Lektion in Modul I, nicht zugeordnet.', r->>'teilschritt', r->>'foliensatz'));
      end if;
      -- Prüfung gegen den Tab "Theorietage M1": Live-Lektionen in Modul I mit
      -- einem Live-Termin an einem der genannten Tage -- nur in Kohorten dieses
      -- Laufs ohne Versatz (die Daten im Tab sind die Originaldaten).
      if jsonb_array_length(coalesce(r->'daten', '[]')) > 0
         and exists (select 1 from jsonb_array_elements(p_kohorten) kh where coalesce((kh->>'versatz')::int, 0) = 0)
         and not exists (select 1 from import_meldung m where m.lauf = p_lauf and m.text like (r->>'foliensatz') || ':%') then
        v_ids2 := array(
          select distinct l.id from lesson l
            join course c on c.id = l.course_id
            join module w on w.id = c.module_id
            join live_session ls on ls.lesson_id = l.id
           where w.modul_id = (select id from _modul where modul = 'I')
             and l.content_type = 'live'
             and ls.datum in (select (jsonb_array_elements_text(r->'daten'))::date)
             and exists (
               select 1 from schedule_entry se join cohort co on co.id = se.cohort_id
                where se.live_session_id = ls.id
                  and co.name in (select kh->>'name' from jsonb_array_elements(p_kohorten) kh
                                   where coalesce((kh->>'versatz')::int, 0) = 0)));
        if not (v_ids <@ v_ids2 and v_ids2 <@ v_ids) then
          perform pg_temp.melde(p_lauf, 'theorietag', format('%s: Lektion laut Thema passt nicht zum Datum im Tab „Theorietage M1“ (%s) -- zugeordnet nach Thema, bitte prüfen.', r->>'foliensatz', (select string_agg(x, ', ') from jsonb_array_elements_text(r->'daten') x)));
        end if;
      end if;
    end if;
    v_ids := v_ids || array(select s.id from lesson s where s.live_lektion_id = any(v_ids));
    for v_id2 in select unnest(v_ids) loop
      insert into content_competency_mapping (lesson_id, competency_step_id) values (v_id2, v_id) on conflict do nothing;
      get diagnostics v_n = row_count;
      perform pg_temp.zaehle(p_lauf, 'content_competency_mapping', case when v_n > 0 then 'neu' else 'unverändert' end);
    end loop;
  end loop;

  -- ========== field_job_type_competency_mapping (nur praktische Teilschritte) ==========
  for r in select * from jsonb_array_elements(p->'auftragZuordnungen') loop
    insert into field_job_type_competency_mapping (field_job_type_id, competency_step_id)
    values ((select id from _auftrag where kennung = r->>'auftrag'), (select id from _schritt where kennung = r->>'teilschritt'))
    on conflict do nothing;
    get diagnostics v_n = row_count;
    perform pg_temp.zaehle(p_lauf, 'field_job_type_competency_mapping', case when v_n > 0 then 'neu' else 'unverändert' end);
  end loop;

  -- Zuordnungen in der Datenbank, die die Excel nicht nennt (bleiben)
  for v_text in
    select format('%s: zusätzlich an Lektion "%s" (bleibt).', s.kennung, coalesce(l.thema, l.name))
      from _schritt s
      join content_competency_mapping m on m.competency_step_id = s.id
      join lesson l on l.id = m.lesson_id
     where not exists (
       select 1 from jsonb_array_elements(p->'lektionZuordnungen') z
        where z->>'teilschritt' = s.kennung
          and ((z ? 'kurs' and coalesce(l.live_lektion_id, l.id) in (select live_id from _kurs where schluessel = z->>'kurs'))
            or (z ? 'themen' and (select lv.thema from lesson lv where lv.id = coalesce(l.live_lektion_id, l.id))
                                  in (select jsonb_array_elements_text(z->'themen')))))
    union all
    select format('%s: zusätzlich an Auftrag "%s" (bleibt).', s.kennung, f.titel)
      from _schritt s
      join field_job_type_competency_mapping m on m.competency_step_id = s.id
      join field_job_type f on f.id = m.field_job_type_id
     where not exists (
       select 1 from jsonb_array_elements(p->'auftragZuordnungen') z
        where z->>'teilschritt' = s.kennung and (select id from _auftrag where kennung = z->>'auftrag') = f.id)
  loop
    perform pg_temp.melde(p_lauf, 'zusätzlich', v_text);
  end loop;

  -- ========== Praxis: feste Aufträge oder Zuweisung (SR-120, 0107) ==========
  -- Der Import schaltet ein Modul nur auf Zuweisung, nie zurück (das macht AfCJ admin).
  if jsonb_array_length(coalesce(p->'zuweisung', '[]'::jsonb)) > 0 and not v_mit_praxistag then
    raise exception 'Abbruch: --zuweisung braucht Migration 0107 (Tabelle praxistag).';
  end if;
  if v_mit_praxistag then
    for r in select * from jsonb_array_elements(coalesce(p->'zuweisung', '[]'::jsonb)) loop
      update modul set praxis_zuweisung = true
       where id = (select id from _modul where modul = r #>> '{}') and not praxis_zuweisung;
      get diagnostics v_n = row_count;
      perform pg_temp.zaehle(p_lauf, 'modul (Zuweisung)', case when v_n > 0 then 'geändert' else 'unverändert' end);
    end loop;
    for r in select to_jsonb(m.modul) from _modul m join modul x on x.id = m.id
              where x.praxis_zuweisung
                and not coalesce(p->'zuweisung', '[]'::jsonb) ? m.modul loop
      perform pg_temp.melde(p_lauf, 'zuweisung', format('Modul %s steht in der Datenbank auf Zuweisung, im Lauf ohne --zuweisung: Praxistage ohne feste Aufträge.', r #>> '{}'));
    end loop;
  end if;

  -- ========== Termine je Kohorte ==========
  for k in select * from jsonb_array_elements(p_kohorten) loop
    select * into v_kohorte from cohort where name = k->>'name' and programme_id = v_prog;
    if not found then
      raise exception 'Abbruch: Kohorte "%" gibt es nicht.', k->>'name';
    end if;
    -- Organisation der kohortenweiten Einträge: wie bisherige Einträge, sonst die der Einschreibungen
    select array_agg(distinct organisation_id) into v_ids from schedule_entry where cohort_id = v_kohorte.id;
    if v_ids is null then
      select array_agg(distinct organisation_id) into v_ids from enrolment where cohort_id = v_kohorte.id;
    end if;
    if coalesce(array_length(v_ids, 1), 0) <> 1 then
      raise exception 'Abbruch: Kohorte "%" hat keine eindeutige Organisation.', k->>'name';
    end if;
    v_org := v_ids[1];

    for t in select * from jsonb_array_elements(p->'termine') loop
      v_datum := (t->>'datum')::date + coalesce((k->>'versatz')::int, 0);
      v_trainer := (select id from _trainer where kennung = t->>'trainer');
      -- Zweite Trainer:in an Praxis- und Labortagen, nur Anzeige (SR-78)
      v_trainer2 := (select id from _trainer where kennung = t->>'trainer2');

      if t->>'art' in ('kurs', 'begleit') then
        if t->>'art' = 'kurs' then
          select live_id, scorm_id into v_id, v_id2 from _kurs where schluessel = t->>'kurs';
        else
          v_id := null;
          v_id2 := (select id from _begleit where name = t->>'begleitkurs');
        end if;
        v_job := null;
        select ls.id into v_job
          from live_session ls
          join schedule_entry se on se.live_session_id = ls.id and se.cohort_id = v_kohorte.id
         where ls.datum = v_datum
           and ((v_id is not null and ls.lesson_id = v_id) or (v_id is null and ls.course_id = v_id2))
         limit 1;
        if v_job is null then
          insert into live_session (lesson_id, course_id, datum, start, ende, trainer_id)
          values (v_id, case when v_id is null then v_id2 end, v_datum, (t->>'start')::time, (t->>'ende')::time, v_trainer)
          returning id into v_job;
          insert into schedule_entry (organisation_id, datum, art, reihenfolge, cohort_id, live_session_id)
          values (v_org, v_datum, 'live', 1, v_kohorte.id, v_job);
          perform pg_temp.zaehle(p_lauf, 'live_session', 'neu');
          perform pg_temp.zaehle(p_lauf, 'schedule_entry (live)', 'neu');
        else
          -- Trainer:in nur setzen, solange keine eingetragen ist (händisch änderbar).
          update live_session
             set start = (t->>'start')::time, ende = (t->>'ende')::time, trainer_id = coalesce(trainer_id, v_trainer)
           where id = v_job
             and (start <> (t->>'start')::time or ende <> (t->>'ende')::time or (trainer_id is null and v_trainer is not null));
          get diagnostics v_n = row_count;
          perform pg_temp.zaehle(p_lauf, 'live_session', case when v_n > 0 then 'geändert' else 'unverändert' end);
        end if;

        if t->>'art' = 'kurs' then
          if exists (select 1 from schedule_entry where cohort_id = v_kohorte.id and lesson_id = v_id2 and datum = v_datum) then
            perform pg_temp.zaehle(p_lauf, 'schedule_entry (Selbstlernen)', 'unverändert');
          else
            insert into schedule_entry (organisation_id, datum, art, reihenfolge, cohort_id, lesson_id)
            values (v_org, v_datum, 'asynchron', 1, v_kohorte.id, v_id2);
            perform pg_temp.zaehle(p_lauf, 'schedule_entry (Selbstlernen)', 'neu');
          end if;
        end if;

      elsif t->>'art' = 'praxis' then
        -- Praxistag der Kohorte (SR-120): einer je Kohorte und Datum. Trainer:innen
        -- kommen nur dazu, der Import entfernt keine (Richtung des Abgleichs: 0107).
        v_tag := null;
        if not v_mit_praxistag then
          raise exception 'Abbruch: Praxistermine brauchen Migration 0107 (Tabelle praxistag).';
        end if;
        if v_mit_praxistag then
          select id into v_tag from praxistag where cohort_id = v_kohorte.id and datum = v_datum;
          if v_tag is null then
            insert into praxistag (organisation_id, cohort_id, datum, start, ende, standort, modul_id, labor)
            values (v_org, v_kohorte.id, v_datum, (t->>'start')::time, (t->>'ende')::time, t->>'ort',
                    (select id from _modul where modul = t->>'modul'), coalesce((t->>'labor')::boolean, false))
            returning id into v_tag;
            perform pg_temp.zaehle(p_lauf, 'praxistag', 'neu');
          else
            update praxistag
               set start = (t->>'start')::time, ende = (t->>'ende')::time,
                   standort = coalesce(t->>'ort', standort),
                   modul_id = coalesce((select id from _modul where modul = t->>'modul'), modul_id),
                   labor = coalesce((t->>'labor')::boolean, false)
             where id = v_tag
               and (start is distinct from (t->>'start')::time or ende is distinct from (t->>'ende')::time
                 or (t->>'ort' is not null and standort is distinct from t->>'ort')
                 or modul_id is distinct from coalesce((select id from _modul where modul = t->>'modul'), modul_id)
                 or labor is distinct from coalesce((t->>'labor')::boolean, false));
            get diagnostics v_n = row_count;
            perform pg_temp.zaehle(p_lauf, 'praxistag', case when v_n > 0 then 'geändert' else 'unverändert' end);
          end if;
          insert into praxistag_trainer (organisation_id, praxistag_id, person_id)
          select v_org, v_tag, x.p from unnest(array[v_trainer, v_trainer2]) as x(p) where x.p is not null
          on conflict do nothing;
          get diagnostics v_n = row_count;
          perform pg_temp.zaehle(p_lauf, 'praxistag_trainer', case when v_n > 0 then 'neu' else 'unverändert' end);
        end if;

        -- Module mit Zuweisung: keine festen Aufträge (die Liste ist leer, siehe plan.mjs).
        for v_enr in select * from enrolment where cohort_id = v_kohorte.id and status = 'aktiv' loop
          -- Feste Reihenfolge der Aufträge eines Tages (SR-64): Position in der Spalte Auftragsnummer
          for a, v_pos in select x.a, x.nr::int from jsonb_array_elements_text(t->'auftraege') with ordinality as x(a, nr) loop
            v_id := (select id from _auftrag where kennung = a);
            v_job := null;
            select id into v_job from field_job where learner_id = v_enr.learner_id and field_job_type_id = v_id and datum = v_datum;
            if v_job is null then
              insert into field_job (organisation_id, datum, standort, field_job_type_id, learner_id, instructor_id, zweit_trainer_id, start, ende, praxistag_id)
              values (v_enr.organisation_id, v_datum, t->>'ort', v_id, v_enr.learner_id, v_trainer, v_trainer2, (t->>'start')::time, (t->>'ende')::time, v_tag)
              returning id into v_job;
              perform pg_temp.zaehle(p_lauf, 'field_job', 'neu');
            else
              update field_job
                 set start = (t->>'start')::time, ende = (t->>'ende')::time,
                     instructor_id = coalesce(instructor_id, v_trainer),
                     zweit_trainer_id = coalesce(v_trainer2, zweit_trainer_id),
                     standort = coalesce(standort, t->>'ort'),
                     praxistag_id = coalesce(praxistag_id, v_tag)
               where id = v_job
                 and (start is distinct from (t->>'start')::time or ende is distinct from (t->>'ende')::time
                   or (praxistag_id is null and v_tag is not null)
                   or (instructor_id is null and v_trainer is not null)
                   or (v_trainer2 is not null and zweit_trainer_id is distinct from v_trainer2)
                   or (standort is null and t->>'ort' is not null));
              get diagnostics v_n = row_count;
              perform pg_temp.zaehle(p_lauf, 'field_job', case when v_n > 0 then 'geändert' else 'unverändert' end);
            end if;
            if exists (select 1 from schedule_entry where field_job_id = v_job) then
              update schedule_entry set reihenfolge = v_pos where field_job_id = v_job and reihenfolge <> v_pos;
              get diagnostics v_n = row_count;
              perform pg_temp.zaehle(p_lauf, 'schedule_entry (Praxis)', case when v_n > 0 then 'geändert' else 'unverändert' end);
            else
              insert into schedule_entry (organisation_id, datum, art, reihenfolge, enrolment_id, field_job_id)
              values (v_enr.organisation_id, v_datum, 'feld', v_pos, v_enr.id, v_job);
              perform pg_temp.zaehle(p_lauf, 'schedule_entry (Praxis)', 'neu');
            end if;
          end loop;
        end loop;
      end if;
    end loop;

    -- Sondertermine (0087): Prüfung, Feiertag, Puffertag, Veranstaltung. Feiertage
    -- gelten nach dem Kalender und werden nicht mit der Kohorte verschoben.
    if to_regclass('public.sondertermin') is null and jsonb_array_length(coalesce(p->'sondertermine', '[]'::jsonb)) > 0 then
      perform pg_temp.melde(p_lauf, 'sondertermin', 'Sondertermine übersprungen: Migration 0087 fehlt im Ziel.');
    end if;
    for t in select * from jsonb_array_elements(coalesce(p->'sondertermine', '[]'::jsonb))
              where to_regclass('public.sondertermin') is not null loop
      v_datum := (t->>'datum')::date
        + case when t->>'art' = 'feiertag' then 0 else coalesce((k->>'versatz')::int, 0) end;
      if exists (select 1 from sondertermin where cohort_id = v_kohorte.id and kennung = t->>'kennung') then
        update sondertermin
           set datum = v_datum, art = t->>'art', titel = t->>'titel', thema = t->>'thema',
               start = (t->>'start')::time, ende = (t->>'ende')::time, ort = t->>'ort'
         where cohort_id = v_kohorte.id and kennung = t->>'kennung'
           and (datum, art, titel, thema, start, ende, ort)
               is distinct from (v_datum, t->>'art', t->>'titel', t->>'thema', (t->>'start')::time, (t->>'ende')::time, t->>'ort');
        get diagnostics v_n = row_count;
        perform pg_temp.zaehle(p_lauf, 'sondertermin', case when v_n > 0 then 'geändert' else 'unverändert' end);
      else
        insert into sondertermin (organisation_id, cohort_id, kennung, datum, art, titel, thema, start, ende, ort)
        values (v_org, v_kohorte.id, t->>'kennung', v_datum, t->>'art', t->>'titel', t->>'thema',
                (t->>'start')::time, (t->>'ende')::time, t->>'ort');
        perform pg_temp.zaehle(p_lauf, 'sondertermin', 'neu');
      end if;
    end loop;
  end loop;
end;
$fn$;
