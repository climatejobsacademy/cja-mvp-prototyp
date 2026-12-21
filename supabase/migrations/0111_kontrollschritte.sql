-- 0111_kontrollschritte.sql
-- SR-123, SR-91, SR-65, SR-64 (Karte „Trainer:innen pflegen Praxisaufträge:
-- Auftragsblatt und Kontrollschritte“, PR 1): Kontrollschritte je Praxisaufgabe
-- mit Herkunft und Status; ein Praxisauftrag hält beim Eintritt in die
-- Messphase seine Fassung fest.
--
-- Neu:
--   - kontrollschritt: Kontrollschritte einer Praxisaufgabe (field_job_type).
--     Teil (spannungsfrei, unter_spannung), Titel, Anweisung, Unterpunkte,
--     Hinweis; Herkunft (vorlage, hand), Status (entwurf, geprueft),
--     ausgeblendet_am. Kennung je Aufgabe fest und eindeutig; auf sie zeigen
--     die Haken und Deutungen im Praxisauftrag (praxisflow.kontrolle, deutungen).
--   - kontrollschritt_protokoll: jede Änderung und jedes Prüfen mit Person
--     und Zeitstempel.
--   - pruefprotokoll.norm; Vorlage „Ohne Prüfung“ (Kennung ohne-pruefung,
--     ohne Punkte): kein Messen, keine Freigabe zum Zuschalten, kein Prüfprotokoll.
--   - field_job.kontrollschritte_fassung: die Kontrollschritte, mit denen der
--     Auftrag die Messphase begonnen hat (Version 2: Kontrollieren; bisheriger
--     Ablauf: Ausführen). Setzt der Trigger beim Phasenwechsel, nie die App.
--     Fällt der Auftrag vor die Messphase zurück (K.-o., Rücksprung), wird die
--     Fassung geleert und beim nächsten Eintritt neu festgehalten.
--   - Pflege nur über Funktionen (fn_kontrollschritt_*); „geprüft“ setzt nur
--     fn_kontrollschritt_pruefen. Berechtigt: Trainer:innen mit Praxistag in
--     einer Kohorte des Programms der Aufgabe (SR-78, SR-120) und AfCJ admin.
--   - fn_praxis_kontrollschritte(p_job): Anzeige der Liste eines Auftrags für
--     die lernende Person, Trainer:innen des Praxistags und AfCJ admin.
--
-- Welche Liste gilt (fn_praxis_pruefliste_job):
--   1. festgehaltene Fassung des Auftrags,
--   2. sonst „Ohne Prüfung“, wenn die Aufgabe diese Vorlage gewählt hat (leer),
--   3. sonst die geprüften, nicht ausgeblendeten Kontrollschritte der Aufgabe,
--   4. sonst, solange die Aufgabe noch gar keine Kontrollschritte hat, die
--      Punkte der Variante des Auftrags (Zuordnung durch AfCJ per Import wie
--      bisher, scripts/pruefprotokolle.mjs; gilt als geprüft),
--   5. sonst die Standardliste (fn_praxis_pruefliste, 0060) mit Freigabe zum
--      Zuschalten.
--
-- Bestand: Aufgaben mit Prüfprotokoll erhalten dessen Punkte als geprüfte
-- Kontrollschritte mit Herkunft „Vorlage“ und denselben Kennungen. Jeder
-- Auftrag, der die Messphase schon erreicht hat, erhält die Liste, nach der er
-- bisher lief (Variante des Auftrags oder Standardliste), als Fassung; er läuft
-- damit unverändert weiter.
--
-- Ersetzt (Fassungen aus 0067/0094): fn_praxis_pruefliste_job,
--   fn_praxis_pruefe_gate_zuschalten (lehnt ohne Schritt unter Spannung ab),
--   fn_praxis_pruefe_kontrollieren (kein Prüfprotokoll bei „Ohne Prüfung“).
-- Setzt voraus: 0107 (praxistag, praxistag_trainer).
-- Test: supabase/tests/database/074_kontrollschritte.test.sql

-- ============================================================
-- Vorlagen
-- ============================================================
alter table pruefprotokoll add column norm text check (norm is null or char_length(norm) <= 200);
comment on column pruefprotokoll.norm is 'SR-123: Norm der Vorlage für die Auswahlliste, z. B. DIN VDE 0100-600.';

insert into pruefprotokoll (kennung, titel, beschreibung, status)
values ('ohne-pruefung', 'Ohne Prüfung',
        'Für Aufgaben ohne Messung: kein Messen, keine Freigabe zum Zuschalten, kein Prüfprotokoll; nur der Rückblick (SR-123).',
        'published')
on conflict (kennung) do nothing;

-- ============================================================
-- Tabellen
-- ============================================================
create sequence kontrollschritt_kennung_seq;

create table kontrollschritt (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  field_job_type_id uuid not null references field_job_type (id) on delete cascade,
  kennung text not null check (kennung ~ '^[a-z0-9_-]{1,20}$'),
  nr integer not null check (nr > 0),
  teil text not null check (teil in ('spannungsfrei', 'unter_spannung')),
  titel text not null check (char_length(btrim(titel)) between 1 and 200),
  anweisung text check (anweisung is null or char_length(anweisung) <= 2000),
  unterpunkte text[] not null default '{}' check (cardinality(unterpunkte) <= 30),
  hinweis text check (hinweis is null or char_length(hinweis) <= 2000),
  herkunft text not null check (herkunft in ('vorlage', 'hand')),
  vorlage_id uuid references pruefprotokoll (id) on delete set null,
  status text not null default 'entwurf' check (status in ('entwurf', 'geprueft')),
  ausgeblendet_am timestamptz,
  erstellt_von uuid references person (id) on delete set null,
  geaendert_am timestamptz,
  geaendert_von uuid references person (id) on delete set null,
  geprueft_am timestamptz,
  geprueft_von uuid references person (id) on delete set null,
  unique (field_job_type_id, kennung),
  check ((status = 'geprueft') = (geprueft_am is not null))
);
create index kontrollschritt_aufgabe_idx on kontrollschritt (field_job_type_id, teil, nr);
create trigger set_updated_at before update on kontrollschritt
  for each row execute function set_updated_at();

comment on table kontrollschritt is
  'SR-123: Kontrollschritte einer Praxisaufgabe mit Herkunft und Status. Schreiben nur über '
  'fn_kontrollschritt_*; Lernende sehen nur geprüfte, und zwar über die Fassung ihres Auftrags.';

create table kontrollschritt_protokoll (
  id uuid primary key default gen_random_uuid(),
  am timestamptz not null default now(),
  field_job_type_id uuid not null references field_job_type (id) on delete cascade,
  kontrollschritt_id uuid references kontrollschritt (id) on delete cascade,
  aktion text not null check (aktion in (
    'angelegt', 'geaendert', 'geprueft', 'ausgeblendet', 'eingeblendet', 'sortiert', 'vorlage_gewaehlt', 'bestand'
  )),
  person_id uuid references person (id) on delete set null,
  daten jsonb
);
create index kontrollschritt_protokoll_aufgabe_idx on kontrollschritt_protokoll (field_job_type_id, am);

comment on table kontrollschritt_protokoll is
  'SR-123: Jede Änderung und jedes Prüfen eines Kontrollschritts mit Person und Zeitstempel.';

alter table field_job add column kontrollschritte_fassung jsonb;
comment on column field_job.kontrollschritte_fassung is
  'SR-123, SR-91: Kontrollschritte, mit denen der Auftrag die Messphase begonnen hat '
  '({art: standard|aufgabe|ohne_pruefung, schritte: [...]}). Setzt nur der Trigger.';

-- ============================================================
-- Zugriff
-- ============================================================
create or replace function privat.fn_darf_aufgabe_pflegen(p_aufgabe uuid)
returns boolean
language sql
stable
security definer
set search_path = public, privat
as $$
  select privat.fn_is_afcj_admin()
      or (privat.fn_ist_trainer() and exists (
            select 1
              from field_job_type t
              left join module m on m.id = t.module_id
              join cohort c on c.programme_id = coalesce(t.programme_id, m.programme_id)
              join praxistag p on p.cohort_id = c.id
              join praxistag_trainer pt on pt.praxistag_id = p.id
             where t.id = p_aufgabe and pt.person_id = auth.uid()
          ));
$$;
comment on function privat.fn_darf_aufgabe_pflegen(uuid) is
  'SR-123, SR-124: Kontrollschritte und Dateien einer Praxisaufgabe pflegen dürfen AfCJ admin und '
  'Trainer:innen, denen ein Praxistag einer Kohorte des Programms der Aufgabe zugeordnet ist.';
revoke execute on function privat.fn_darf_aufgabe_pflegen(uuid) from public, anon;
grant execute on function privat.fn_darf_aufgabe_pflegen(uuid) to authenticated;

alter table kontrollschritt enable row level security;
alter table kontrollschritt_protokoll enable row level security;
revoke all on kontrollschritt, kontrollschritt_protokoll from public, anon, authenticated;
grant select on kontrollschritt, kontrollschritt_protokoll to authenticated;
revoke all on sequence kontrollschritt_kennung_seq from public, anon, authenticated;

create policy kontrollschritt_pflege_lesen on kontrollschritt
  for select to authenticated
  using (privat.fn_darf_aufgabe_pflegen(field_job_type_id));
create policy kontrollschritt_protokoll_pflege_lesen on kontrollschritt_protokoll
  for select to authenticated
  using (privat.fn_darf_aufgabe_pflegen(field_job_type_id));

-- ============================================================
-- Liste einer Aufgabe und Fassung eines Auftrags
-- ============================================================
create or replace function privat.fn_kontrollschritte_live(p_aufgabe uuid, p_variante uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, privat
as $$
declare
  v_schritte jsonb;
begin
  if exists (
    select 1 from field_job_type t join pruefprotokoll p on p.id = t.pruefprotokoll_id
     where t.id = p_aufgabe and p.kennung = 'ohne-pruefung'
  ) then
    return jsonb_build_object('art', 'ohne_pruefung', 'schritte', '[]'::jsonb);
  end if;
  select jsonb_agg(jsonb_build_object(
           'id', k.kennung, 'teil', k.teil, 'nr', k.rang, 'titel', k.titel,
           'text', coalesce(k.anweisung, ''), 'hinweis', k.hinweis, 'punkte', to_jsonb(k.unterpunkte))
         order by k.rang)
    into v_schritte
    from (
      select s.*, row_number() over (
               order by case s.teil when 'spannungsfrei' then 0 else 1 end, s.nr, s.created_at, s.id
             )::int as rang
        from kontrollschritt s
       where s.field_job_type_id = p_aufgabe and s.status = 'geprueft' and s.ausgeblendet_am is null
    ) k;
  if v_schritte is not null then
    return jsonb_build_object('art', 'aufgabe', 'schritte', v_schritte);
  end if;
  if p_variante is not null and not exists (select 1 from kontrollschritt where field_job_type_id = p_aufgabe) then
    select jsonb_agg(jsonb_build_object(
             'id', p.kennung, 'teil', p.teil, 'nr', p.nr, 'titel', p.titel,
             'text', coalesce(p.text, ''), 'hinweis', p.hinweis, 'punkte', to_jsonb(p.punkte))
           order by p.nr)
      into v_schritte
      from pruefprotokoll_punkt p where p.pruefprotokoll_id = p_variante;
    if v_schritte is not null then
      return jsonb_build_object('art', 'aufgabe', 'schritte', v_schritte);
    end if;
  end if;
  select jsonb_agg(jsonb_build_object('id', s.id, 'teil', s.teil, 'nr', s.nr) order by s.nr)
    into v_schritte
    from fn_praxis_pruefliste() s;
  return jsonb_build_object('art', 'standard', 'schritte', v_schritte);
end;
$$;
comment on function privat.fn_kontrollschritte_live(uuid, uuid) is
  'SR-123: Aktuelle Liste einer Aufgabe: „Ohne Prüfung“, sonst die geprüften Kontrollschritte, sonst '
  '(Aufgabe ohne Kontrollschritte) die Variante des Auftrags, sonst die Standardliste (0060). '
  'Ein Auftrag hält sie beim Eintritt in die Messphase fest.';
revoke execute on function privat.fn_kontrollschritte_live(uuid, uuid) from public, anon, authenticated;

create or replace function privat.fn_praxis_messphase_nr(v field_job)
returns int
language sql
immutable
set search_path = public, privat
as $$
  select case when fn_praxis_v2(v) then fn_praxis_phase_nr('kontrollieren') else fn_praxis_phase_nr('ausfuehren') end;
$$;
revoke execute on function privat.fn_praxis_messphase_nr(field_job) from public, anon, authenticated;

create or replace function privat.fn_field_job_fassung()
returns trigger
language plpgsql
security definer
set search_path = public, privat
as $$
begin
  if not exists (select 1 from field_job_type t where t.id = new.field_job_type_id and t.ablauf = 'gefuehrt') then
    return new;
  end if;
  if coalesce(fn_praxis_phase_nr(new.phase), 0) < privat.fn_praxis_messphase_nr(new) then
    new.kontrollschritte_fassung := null;
  elsif new.kontrollschritte_fassung is null then
    -- Beim Anlegen läuft dieser Trigger vor pruefprotokoll_uebernehmen (0067):
    -- die Variante der Aufgabe direkt nehmen.
    new.kontrollschritte_fassung := privat.fn_kontrollschritte_live(
      new.field_job_type_id,
      coalesce(new.pruefprotokoll_id, (select t.pruefprotokoll_id from field_job_type t where t.id = new.field_job_type_id)));
  end if;
  return new;
end;
$$;
revoke execute on function privat.fn_field_job_fassung() from public, anon, authenticated;

create trigger kontrollschritte_fassung before insert or update of phase on field_job
  for each row execute function privat.fn_field_job_fassung();

-- ============================================================
-- Prüfliste des Auftrags (ersetzt 0067)
-- ============================================================
create or replace function fn_praxis_pruefliste_job(v field_job)
returns table (id text, teil text, nr int)
language sql
stable
security definer
set search_path = public, privat
as $$
  select x.id, x.teil, x.nr
    from jsonb_to_recordset(
           coalesce(v.kontrollschritte_fassung, privat.fn_kontrollschritte_live(v.field_job_type_id, v.pruefprotokoll_id)) -> 'schritte'
         ) as x(id text, teil text, nr int)
   order by x.nr;
$$;
revoke execute on function fn_praxis_pruefliste_job(field_job) from public, anon, authenticated;

create or replace function privat.fn_praxis_ohne_pruefung(v field_job)
returns boolean
language sql
stable
security definer
set search_path = public, privat
as $$
  select coalesce(v.kontrollschritte_fassung, privat.fn_kontrollschritte_live(v.field_job_type_id, v.pruefprotokoll_id)) ->> 'art' = 'ohne_pruefung';
$$;
revoke execute on function privat.fn_praxis_ohne_pruefung(field_job) from public, anon, authenticated;

-- Anzeige: lernende Person (eigener Auftrag), Trainer:innen des Praxistags, AfCJ admin.
create or replace function fn_praxis_kontrollschritte(p_job uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, privat
as $$
declare
  v field_job;
begin
  if auth.uid() is null then
    raise exception 'Nicht angemeldet' using errcode = '42501';
  end if;
  select * into v from field_job where id = p_job;
  if not found or not (
    v.learner_id = auth.uid() or privat.fn_is_afcj_admin() or privat.fn_trainer_des_praxisauftrags(p_job)
  ) then
    raise exception 'Praxisauftrag nicht gefunden' using errcode = 'P0002';
  end if;
  return coalesce(v.kontrollschritte_fassung, privat.fn_kontrollschritte_live(v.field_job_type_id, v.pruefprotokoll_id));
end;
$$;
comment on function fn_praxis_kontrollschritte(uuid) is
  'SR-91, SR-123: Kontrollschritte eines Praxisauftrags (Fassung oder aktuelle Liste der Aufgabe) mit Inhalt; '
  'bei art = standard nur ids, Texte aus der App.';
revoke execute on function fn_praxis_kontrollschritte(uuid) from public, anon;
grant execute on function fn_praxis_kontrollschritte(uuid) to authenticated;

-- ============================================================
-- Gate und Kontrollieren (ersetzt 0094)
-- ============================================================
create or replace function fn_praxis_pruefe_gate_zuschalten(v field_job)
returns void
language plpgsql
stable
set search_path = public
as $$
begin
  if not exists (select 1 from fn_praxis_pruefliste_job(v) p where p.teil = 'unter_spannung') then
    raise exception 'Bei diesem Praxisauftrag gibt es keine Freigabe zum Zuschalten' using errcode = '23514';
  end if;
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

create or replace function fn_praxis_pruefe_kontrollieren(v field_job)
returns void
language plpgsql
stable
set search_path = public, privat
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
    if not privat.fn_praxis_ohne_pruefung(v) and not exists (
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

-- ============================================================
-- Pflege (Trainer:innen mit Praxistag im Programm, AfCJ admin)
-- ============================================================
create or replace function privat.fn_kontrollschritt_pflegbar(p_id uuid)
returns kontrollschritt
language plpgsql
security definer
set search_path = public, privat
as $$
declare
  k kontrollschritt;
begin
  if auth.uid() is null then
    raise exception 'Nicht angemeldet' using errcode = '42501';
  end if;
  select * into k from kontrollschritt where id = p_id for update;
  if not found then
    raise exception 'Kontrollschritt nicht gefunden' using errcode = 'P0002';
  end if;
  if not privat.fn_darf_aufgabe_pflegen(k.field_job_type_id) then
    raise exception 'Nur Trainer:innen mit Praxistag im Programm oder AfCJ admin' using errcode = '42501';
  end if;
  return k;
end;
$$;
revoke execute on function privat.fn_kontrollschritt_pflegbar(uuid) from public, anon, authenticated;

create or replace function privat.fn_aufgabe_pflegbar(p_aufgabe uuid)
returns void
language plpgsql
security definer
set search_path = public, privat
as $$
begin
  if auth.uid() is null then
    raise exception 'Nicht angemeldet' using errcode = '42501';
  end if;
  if not exists (select 1 from field_job_type where id = p_aufgabe and ablauf = 'gefuehrt') then
    raise exception 'Praxisaufgabe nicht gefunden' using errcode = 'P0002';
  end if;
  if not privat.fn_darf_aufgabe_pflegen(p_aufgabe) then
    raise exception 'Nur Trainer:innen mit Praxistag im Programm oder AfCJ admin' using errcode = '42501';
  end if;
  -- Änderungen an derselben Aufgabe nacheinander (Reihenfolge, Vorlage).
  perform 1 from field_job_type where id = p_aufgabe for update;
end;
$$;
revoke execute on function privat.fn_aufgabe_pflegbar(uuid) from public, anon, authenticated;

create or replace function privat.fn_kontrollschritt_text(p text)
returns text
language sql
immutable
as $$
  select nullif(btrim(p), '');
$$;
revoke execute on function privat.fn_kontrollschritt_text(text) from public, anon, authenticated;

create or replace function privat.fn_kontrollschritt_punkte(p text[])
returns text[]
language sql
immutable
as $$
  select coalesce(array_agg(btrim(x) order by o), '{}')
    from unnest(coalesce(p, '{}')) with ordinality as u(x, o)
   where btrim(x) <> '';
$$;
revoke execute on function privat.fn_kontrollschritt_punkte(text[]) from public, anon, authenticated;

-- Vorlage wählen: blendet die bisherigen Schritte aus (löscht nichts) und legt die
-- Punkte der Vorlage als Entwurf mit Herkunft „Vorlage“ an. Dieselbe Vorlage noch
-- einmal ändert nichts. „Ohne Prüfung“ legt keine Schritte an.
create or replace function fn_kontrollschritt_vorlage_waehlen(p_aufgabe uuid, p_vorlage uuid)
returns int
language plpgsql
security definer
set search_path = public, privat
as $$
declare
  v_vorlage pruefprotokoll;
  v_anzahl int;
begin
  perform privat.fn_aufgabe_pflegbar(p_aufgabe);
  select * into v_vorlage from pruefprotokoll where id = p_vorlage and status = 'published';
  if not found then
    raise exception 'Vorlage nicht gefunden' using errcode = 'P0002';
  end if;
  if (select pruefprotokoll_id from field_job_type where id = p_aufgabe) = p_vorlage
     and (v_vorlage.kennung = 'ohne-pruefung' or exists (
       select 1 from kontrollschritt
        where field_job_type_id = p_aufgabe and vorlage_id = p_vorlage
          and herkunft = 'vorlage' and ausgeblendet_am is null)) then
    return 0;
  end if;
  insert into kontrollschritt_protokoll (field_job_type_id, kontrollschritt_id, aktion, person_id, daten)
  select p_aufgabe, k.id, 'ausgeblendet', auth.uid(), jsonb_build_object('grund', 'vorlage_gewaehlt')
    from kontrollschritt k where k.field_job_type_id = p_aufgabe and k.ausgeblendet_am is null;
  update kontrollschritt
     set ausgeblendet_am = now(), geaendert_am = now(), geaendert_von = auth.uid()
   where field_job_type_id = p_aufgabe and ausgeblendet_am is null;
  update field_job_type set pruefprotokoll_id = p_vorlage where id = p_aufgabe;
  with neu as (
    insert into kontrollschritt (field_job_type_id, kennung, nr, teil, titel, anweisung, unterpunkte, hinweis,
                                 herkunft, vorlage_id, status, erstellt_von)
    select p_aufgabe, 'k' || nextval('kontrollschritt_kennung_seq'), p.nr, p.teil, p.titel, p.text,
           p.punkte, p.hinweis, 'vorlage', p_vorlage, 'entwurf', auth.uid()
      from pruefprotokoll_punkt p
     where p.pruefprotokoll_id = p_vorlage
     order by p.nr
    returning id
  )
  insert into kontrollschritt_protokoll (field_job_type_id, kontrollschritt_id, aktion, person_id)
  select p_aufgabe, neu.id, 'angelegt', auth.uid() from neu;
  get diagnostics v_anzahl = row_count;
  insert into kontrollschritt_protokoll (field_job_type_id, aktion, person_id, daten)
  values (p_aufgabe, 'vorlage_gewaehlt', auth.uid(), jsonb_build_object('vorlage_id', p_vorlage, 'kennung', v_vorlage.kennung));
  return v_anzahl;
end;
$$;
comment on function fn_kontrollschritt_vorlage_waehlen(uuid, uuid) is
  'SR-123: Vorlage für eine Aufgabe wählen; bisherige Schritte werden ausgeblendet, die Punkte der Vorlage '
  'entstehen als Entwurf. Gibt die Zahl der neuen Schritte zurück; dieselbe Vorlage erneut ändert nichts.';

-- Anlegen von Hand. p_id kommt aus der App: ein wiederholter Aufruf mit derselben id ändert nichts.
create or replace function fn_kontrollschritt_anlegen(
  p_id uuid, p_aufgabe uuid, p_teil text, p_titel text,
  p_anweisung text default null, p_unterpunkte text[] default '{}', p_hinweis text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, privat
as $$
begin
  perform privat.fn_aufgabe_pflegbar(p_aufgabe);
  if exists (select 1 from kontrollschritt where id = p_id) then
    if not exists (select 1 from kontrollschritt where id = p_id and field_job_type_id = p_aufgabe) then
      raise exception 'Kontrollschritt gehört zu einer anderen Aufgabe' using errcode = '22023';
    end if;
    return p_id;
  end if;
  insert into kontrollschritt (id, field_job_type_id, kennung, nr, teil, titel, anweisung, unterpunkte, hinweis,
                               herkunft, status, erstellt_von)
  values (p_id, p_aufgabe, 'k' || nextval('kontrollschritt_kennung_seq'),
          coalesce((select max(nr) from kontrollschritt where field_job_type_id = p_aufgabe and teil = p_teil), 0) + 1,
          p_teil, btrim(p_titel), privat.fn_kontrollschritt_text(p_anweisung),
          privat.fn_kontrollschritt_punkte(p_unterpunkte), privat.fn_kontrollschritt_text(p_hinweis),
          'hand', 'entwurf', auth.uid());
  insert into kontrollschritt_protokoll (field_job_type_id, kontrollschritt_id, aktion, person_id)
  values (p_aufgabe, p_id, 'angelegt', auth.uid());
  return p_id;
end;
$$;

-- Speichern: ändert sich etwas, wird der Schritt wieder Entwurf (geprüft nur über fn_kontrollschritt_pruefen).
create or replace function fn_kontrollschritt_speichern(
  p_id uuid, p_teil text, p_titel text,
  p_anweisung text default null, p_unterpunkte text[] default '{}', p_hinweis text default null
)
returns text
language plpgsql
security definer
set search_path = public, privat
as $$
declare
  k kontrollschritt;
  v_anweisung text := privat.fn_kontrollschritt_text(p_anweisung);
  v_punkte text[] := privat.fn_kontrollschritt_punkte(p_unterpunkte);
  v_hinweis text := privat.fn_kontrollschritt_text(p_hinweis);
begin
  k := privat.fn_kontrollschritt_pflegbar(p_id);
  if k.teil = p_teil and k.titel = btrim(p_titel) and k.anweisung is not distinct from v_anweisung
     and k.unterpunkte = v_punkte and k.hinweis is not distinct from v_hinweis then
    return k.status;
  end if;
  update kontrollschritt
     set teil = p_teil, titel = btrim(p_titel), anweisung = v_anweisung, unterpunkte = v_punkte, hinweis = v_hinweis,
         nr = case when p_teil = k.teil then k.nr
                   else coalesce((select max(nr) from kontrollschritt
                                   where field_job_type_id = k.field_job_type_id and teil = p_teil), 0) + 1 end,
         status = 'entwurf', geprueft_am = null, geprueft_von = null,
         geaendert_am = now(), geaendert_von = auth.uid()
   where id = k.id;
  insert into kontrollschritt_protokoll (field_job_type_id, kontrollschritt_id, aktion, person_id, daten)
  values (k.field_job_type_id, k.id, 'geaendert', auth.uid(),
          jsonb_build_object('vorher', jsonb_build_object('teil', k.teil, 'titel', k.titel, 'anweisung', k.anweisung,
                                                          'unterpunkte', k.unterpunkte, 'hinweis', k.hinweis,
                                                          'status', k.status)));
  return 'entwurf';
end;
$$;

create or replace function fn_kontrollschritt_pruefen(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public, privat
as $$
declare
  k kontrollschritt;
begin
  k := privat.fn_kontrollschritt_pflegbar(p_id);
  if k.status = 'geprueft' then
    return;
  end if;
  if k.ausgeblendet_am is not null then
    raise exception 'Ausgeblendete Kontrollschritte lassen sich nicht prüfen' using errcode = '23514';
  end if;
  update kontrollschritt set status = 'geprueft', geprueft_am = now(), geprueft_von = auth.uid() where id = k.id;
  insert into kontrollschritt_protokoll (field_job_type_id, kontrollschritt_id, aktion, person_id)
  values (k.field_job_type_id, k.id, 'geprueft', auth.uid());
end;
$$;

create or replace function fn_kontrollschritt_ausblenden(p_id uuid, p_ausblenden boolean default true)
returns void
language plpgsql
security definer
set search_path = public, privat
as $$
declare
  k kontrollschritt;
begin
  k := privat.fn_kontrollschritt_pflegbar(p_id);
  if (k.ausgeblendet_am is not null) = p_ausblenden then
    return;
  end if;
  update kontrollschritt
     set ausgeblendet_am = case when p_ausblenden then now() end,
         geaendert_am = now(), geaendert_von = auth.uid()
   where id = k.id;
  insert into kontrollschritt_protokoll (field_job_type_id, kontrollschritt_id, aktion, person_id)
  values (k.field_job_type_id, k.id, case when p_ausblenden then 'ausgeblendet' else 'eingeblendet' end, auth.uid());
end;
$$;

-- Reihenfolge innerhalb eines Teils: p_ids enthält genau die sichtbaren Schritte dieses Teils.
create or replace function fn_kontrollschritt_sortieren(p_aufgabe uuid, p_teil text, p_ids uuid[])
returns void
language plpgsql
security definer
set search_path = public, privat
as $$
begin
  perform privat.fn_aufgabe_pflegbar(p_aufgabe);
  if p_teil not in ('spannungsfrei', 'unter_spannung') then
    raise exception 'Unbekannter Teil' using errcode = '22023';
  end if;
  if cardinality(p_ids) <> (select count(distinct x) from unnest(p_ids) x)
     or (select coalesce(array_agg(id order by id), '{}') from kontrollschritt
          where field_job_type_id = p_aufgabe and teil = p_teil and ausgeblendet_am is null)
        <> (select coalesce(array_agg(x order by x), '{}') from unnest(p_ids) x) then
    raise exception 'Die Liste muss genau die sichtbaren Schritte dieses Teils enthalten' using errcode = '22023';
  end if;
  if not exists (
    select 1 from kontrollschritt k join unnest(p_ids) with ordinality as u(id, o) on u.id = k.id
     where k.nr <> u.o
  ) then
    return;
  end if;
  update kontrollschritt k
     set nr = u.o, geaendert_am = now(), geaendert_von = auth.uid()
    from unnest(p_ids) with ordinality as u(id, o)
   where k.id = u.id;
  insert into kontrollschritt_protokoll (field_job_type_id, aktion, person_id, daten)
  values (p_aufgabe, 'sortiert', auth.uid(), jsonb_build_object('teil', p_teil, 'ids', to_jsonb(p_ids)));
end;
$$;

revoke execute on function fn_kontrollschritt_vorlage_waehlen(uuid, uuid) from public, anon;
revoke execute on function fn_kontrollschritt_anlegen(uuid, uuid, text, text, text, text[], text) from public, anon;
revoke execute on function fn_kontrollschritt_speichern(uuid, text, text, text, text[], text) from public, anon;
revoke execute on function fn_kontrollschritt_pruefen(uuid) from public, anon;
revoke execute on function fn_kontrollschritt_ausblenden(uuid, boolean) from public, anon;
revoke execute on function fn_kontrollschritt_sortieren(uuid, text, uuid[]) from public, anon;
grant execute on function fn_kontrollschritt_vorlage_waehlen(uuid, uuid) to authenticated;
grant execute on function fn_kontrollschritt_anlegen(uuid, uuid, text, text, text, text[], text) to authenticated;
grant execute on function fn_kontrollschritt_speichern(uuid, text, text, text, text[], text) to authenticated;
grant execute on function fn_kontrollschritt_pruefen(uuid) to authenticated;
grant execute on function fn_kontrollschritt_ausblenden(uuid, boolean) to authenticated;
grant execute on function fn_kontrollschritt_sortieren(uuid, text, uuid[]) to authenticated;

-- ============================================================
-- Bestand
-- ============================================================
-- 1. Aufgaben mit Prüfprotokoll: Punkte als geprüfte Kontrollschritte, gleiche Kennungen.
with neu as (
  insert into kontrollschritt (field_job_type_id, kennung, nr, teil, titel, anweisung, unterpunkte, hinweis,
                               herkunft, vorlage_id, status, geprueft_am)
  select t.id, p.kennung, p.nr, p.teil, p.titel, p.text, p.punkte, p.hinweis,
         'vorlage', p.pruefprotokoll_id, 'geprueft', now()
    from field_job_type t
    join pruefprotokoll_punkt p on p.pruefprotokoll_id = t.pruefprotokoll_id
  returning id, field_job_type_id
)
insert into kontrollschritt_protokoll (field_job_type_id, kontrollschritt_id, aktion)
select field_job_type_id, id, 'bestand' from neu;

-- 2. Aufträge, die die Messphase erreicht haben: die Liste, nach der sie bisher liefen.
alter table field_job disable trigger set_updated_at;
update field_job fj
   set kontrollschritte_fassung = case
     when fj.pruefprotokoll_id is not null then jsonb_build_object(
       'art', 'aufgabe',
       'schritte', coalesce((
         select jsonb_agg(jsonb_build_object(
                  'id', p.kennung, 'teil', p.teil, 'nr', p.nr, 'titel', p.titel,
                  'text', coalesce(p.text, ''), 'hinweis', p.hinweis, 'punkte', to_jsonb(p.punkte))
                order by p.nr)
           from pruefprotokoll_punkt p where p.pruefprotokoll_id = fj.pruefprotokoll_id), '[]'::jsonb))
     else jsonb_build_object(
       'art', 'standard',
       'schritte', (select jsonb_agg(jsonb_build_object('id', s.id, 'teil', s.teil, 'nr', s.nr) order by s.nr)
                      from fn_praxis_pruefliste() s))
   end
  from field_job_type t
 where t.id = fj.field_job_type_id
   and t.ablauf = 'gefuehrt'
   and fj.kontrollschritte_fassung is null
   and coalesce(fn_praxis_phase_nr(fj.phase), 0) >= privat.fn_praxis_messphase_nr(fj);
alter table field_job enable trigger set_updated_at;
