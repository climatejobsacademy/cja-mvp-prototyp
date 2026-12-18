-- 0108_praxis_zuweisung.sql
-- SR-121, SR-78, SR-64 (Karte „Trainer:innen weisen Praxisaufträge aus dem
-- Pool zu“, Schritt B). Trainer:innen eines Praxistags weisen Praxisaufgaben
-- aus dem Pool des Moduls zu, der ganzen Kohorte oder ausgewählten Personen.
--
--   - praxis_zuweisung: Protokoll jeder Zuweisung und Zurücknahme mit Person
--     und Zeitstempel. field_job_id wird leer, wenn der Auftrag gelöscht wird.
--   - fn_praxis_pool: veröffentlichte Praxisaufgaben des Moduls, ohne Labortage.
--   - fn_praxis_zuweisen: legt je Person und Aufgabe einen Praxisauftrag an
--     (field_job mit praxistag_id, Eintrag im Stundenplan am Ende des Tages).
--     Reihenfolge: die der Auswahl. „Alle“ = zum Zeitpunkt aktiv eingeschrieben.
--     Doppelklick: Sperre je Praxistag (advisory lock) und Prüfung auf eine
--     aktive Zuweisung; dazu ein eindeutiger Index als Rückfall.
--   - fn_praxis_zuweisungen: aktive Zuweisungen des Tages mit „begonnen“.
--   - fn_praxis_zuweisung_zuruecknehmen: löscht den Auftrag, solange er nicht
--     begonnen ist (Phase nach Informieren oder Datei hochgeladen; Öffnen
--     zählt nicht). Ereignisse eines nur geöffneten Auftrags fallen mit weg.
--
-- Zuweisen nur am oder vor dem Praxistag (Kalendertag Europe/Berlin), nur an
-- Praxistagen ohne Labor in Modulen mit modul.praxis_zuweisung (0107).
-- Berechtigt: Trainer:innen des Praxistags (praxistag_trainer) und AfCJ admin.
-- Sichtbarkeit für Lernende erst ab dem Praxistag regelt die Anzeige
-- (Schritt C); die RLS auf field_job bleibt unverändert.
--
-- Test: supabase/tests/database/072_praxis_zuweisung.test.sql

-- ============================================================
-- Tabelle praxis_zuweisung
-- ============================================================
create table praxis_zuweisung (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  organisation_id uuid not null references organisation (id) on delete cascade,
  praxistag_id uuid not null references praxistag (id) on delete cascade,
  learner_id uuid not null references person (id) on delete cascade,
  field_job_type_id uuid not null references field_job_type (id) on delete restrict,
  field_job_id uuid references field_job (id) on delete set null,

  zugewiesen_am timestamptz not null default now(),
  -- Wie 0105: Verweise auf Trainer:innen werden beim Löschen des Kontos leer
  -- (loeschweg.md), der Zeitpunkt bleibt.
  zugewiesen_von uuid references person (id) on delete set null,
  zurueckgenommen_am timestamptz,
  zurueckgenommen_von uuid references person (id) on delete set null,

  constraint praxis_zuweisung_zuruecknahme check (zurueckgenommen_von is null or zurueckgenommen_am is not null)
);

create trigger set_updated_at before update on praxis_zuweisung
  for each row execute function set_updated_at();

-- Je Praxistag, Person und Aufgabe höchstens eine aktive Zuweisung (SR-121, SR-08).
create unique index praxis_zuweisung_aktiv on praxis_zuweisung (praxistag_id, learner_id, field_job_type_id)
  where zurueckgenommen_am is null;
create index praxis_zuweisung_job_idx on praxis_zuweisung (field_job_id);

comment on table praxis_zuweisung is
  'SR-121: Protokoll der Zuweisungen aus dem Pool und ihrer Zurücknahme, mit Person und Zeitstempel. '
  'Schreiben nur über fn_praxis_zuweisen und fn_praxis_zuweisung_zuruecknehmen.';

-- ============================================================
-- Berechtigung
-- ============================================================
create or replace function privat.fn_darf_praxistag_zuweisen(p_tag uuid)
returns boolean
language sql
stable
security definer
set search_path = public, privat
as $$
  select fn_is_afcj_admin() or privat.fn_trainer_des_praxistags(p_tag);
$$;

comment on function privat.fn_darf_praxistag_zuweisen(uuid) is
  'SR-121, SR-78: Trainer:in des Praxistags oder AfCJ admin. Ein anderer Termin in der Kohorte reicht nicht.';

revoke execute on function privat.fn_darf_praxistag_zuweisen(uuid) from public, anon;
grant execute on function privat.fn_darf_praxistag_zuweisen(uuid) to authenticated;

-- ============================================================
-- Pool
-- ============================================================
create or replace function fn_praxis_pool(p_tag uuid)
returns table (field_job_type_id uuid, titel text, reihenfolge integer)
language plpgsql
stable
security definer
set search_path = public, privat
as $$
declare
  v praxistag;
begin
  if not privat.fn_darf_praxistag_zuweisen(p_tag) then
    raise exception 'Nur Trainer:innen des Praxistags und AfCJ admin' using errcode = '42501';
  end if;
  select * into v from praxistag where id = p_tag;
  if v.labor or v.modul_id is null
     or not exists (select 1 from modul m where m.id = v.modul_id and m.praxis_zuweisung) then
    raise exception 'Dieser Praxistag hat keinen Pool (Labortag oder Modul mit festen Aufträgen)' using errcode = '23514';
  end if;
  return query
    select t.id, t.titel, row_number() over (order by w.reihenfolge, t.reihenfolge, t.titel)::integer
      from field_job_type t
      join module w on w.id = t.module_id
     where w.modul_id = v.modul_id
       and t.status = 'published'
       and t.ablauf <> 'labor'
     order by w.reihenfolge, t.reihenfolge, t.titel;
end;
$$;

comment on function fn_praxis_pool(uuid) is
  'SR-121: Pool des Praxistags = veröffentlichte Praxisaufgaben seines Moduls, ohne Labortage.';

revoke execute on function fn_praxis_pool(uuid) from public, anon;
grant execute on function fn_praxis_pool(uuid) to authenticated;

-- ============================================================
-- Zuweisen
-- ============================================================
create or replace function fn_praxis_zuweisen(p_tag uuid, p_aufgaben uuid[], p_personen uuid[] default null)
returns integer
language plpgsql
security definer
set search_path = public, privat
as $$
declare
  v praxistag;
  v_aufgaben uuid[];
  v_t1 uuid;
  v_t2 uuid;
  e record;
  a record;
  v_pos integer;
  v_job uuid;
  v_neu integer := 0;
begin
  if not privat.fn_darf_praxistag_zuweisen(p_tag) then
    raise exception 'Nur Trainer:innen des Praxistags und AfCJ admin weisen zu' using errcode = '42501';
  end if;

  -- Gleichzeitige Aufrufe für denselben Praxistag laufen nacheinander (Doppelklick).
  perform pg_advisory_xact_lock(hashtextextended('praxis_zuweisen:' || p_tag::text, 0));

  select * into v from praxistag where id = p_tag;
  if v.labor or v.modul_id is null
     or not exists (select 1 from modul m where m.id = v.modul_id and m.praxis_zuweisung) then
    raise exception 'An diesem Praxistag wird nicht zugewiesen (Labortag oder Modul mit festen Aufträgen)' using errcode = '23514';
  end if;
  if v.datum < (now() at time zone 'Europe/Berlin')::date then
    raise exception 'Zuweisen geht nur bis zum Praxistag' using errcode = '23514';
  end if;

  -- Aufgaben: Reihenfolge der Auswahl, doppelte nur einmal, alle aus dem Pool.
  select array_agg(x.id order by x.nr) into v_aufgaben
    from (select u.id, min(u.nr) as nr from unnest(p_aufgaben) with ordinality as u(id, nr) group by u.id) x;
  if v_aufgaben is null then
    raise exception 'Keine Aufgabe ausgewählt' using errcode = '22023';
  end if;
  if exists (
    select 1 from unnest(v_aufgaben) as u(id)
     where not exists (select 1 from fn_praxis_pool(p_tag) p where p.field_job_type_id = u.id)
  ) then
    raise exception 'Aufgabe gehört nicht zum Pool dieses Praxistags' using errcode = '22023';
  end if;

  -- Personen: null = alle, die jetzt aktiv in der Kohorte eingeschrieben sind.
  if p_personen is not null and exists (
    select 1 from unnest(p_personen) as u(id)
     where not exists (
       select 1 from enrolment en
        where en.learner_id = u.id and en.cohort_id = v.cohort_id and en.status = 'aktiv'
     )
  ) then
    raise exception 'Person ist nicht aktiv in der Kohorte dieses Praxistags' using errcode = '22023';
  end if;

  -- Erste und zweite Trainer:in des Tages für die bisherigen Spalten; alle
  -- Trainer:innen kommen per Trigger (0107) in field_job_trainer.
  select pt.person_id into v_t1 from praxistag_trainer pt
   where pt.praxistag_id = p_tag order by pt.created_at, pt.person_id limit 1;
  select pt.person_id into v_t2 from praxistag_trainer pt
   where pt.praxistag_id = p_tag and pt.person_id is distinct from v_t1 order by pt.created_at, pt.person_id limit 1;

  for e in
    select en.* from enrolment en
     where en.cohort_id = v.cohort_id and en.status = 'aktiv'
       and (p_personen is null or en.learner_id = any (p_personen))
     order by en.created_at, en.id
  loop
    for a in select u.id from unnest(v_aufgaben) with ordinality as u(id, nr) order by u.nr loop
      -- Schon zugewiesen oder als fester Auftrag am selben Tag vorhanden: nichts tun.
      continue when exists (
        select 1 from praxis_zuweisung z
         where z.praxistag_id = p_tag and z.learner_id = e.learner_id
           and z.field_job_type_id = a.id and z.zurueckgenommen_am is null
      );
      continue when exists (
        select 1 from field_job fj
         where fj.learner_id = e.learner_id and fj.field_job_type_id = a.id and fj.datum = v.datum
      );

      select coalesce(max(se.reihenfolge), 0) + 1 into v_pos
        from schedule_entry se
       where se.enrolment_id = e.id and se.datum = v.datum and se.art = 'feld';

      insert into field_job (organisation_id, datum, standort, start, ende, field_job_type_id, learner_id,
                             instructor_id, zweit_trainer_id, praxistag_id)
      values (e.organisation_id, v.datum, v.standort, v.start, v.ende, a.id, e.learner_id, v_t1, v_t2, p_tag)
      returning id into v_job;

      insert into schedule_entry (organisation_id, datum, art, reihenfolge, enrolment_id, field_job_id)
      values (e.organisation_id, v.datum, 'feld', v_pos, e.id, v_job);

      insert into praxis_zuweisung (organisation_id, praxistag_id, learner_id, field_job_type_id, field_job_id, zugewiesen_von)
      values (e.organisation_id, p_tag, e.learner_id, a.id, v_job, auth.uid());

      v_neu := v_neu + 1;
    end loop;
  end loop;

  return v_neu;
end;
$$;

comment on function fn_praxis_zuweisen(uuid, uuid[], uuid[]) is
  'SR-121: Aufgaben aus dem Pool dem Praxistag zuweisen, p_personen = null für alle aktiv Eingeschriebenen. '
  'Gibt die Zahl neuer Praxisaufträge zurück; ein wiederholter Aufruf ergibt 0.';

revoke execute on function fn_praxis_zuweisen(uuid, uuid[], uuid[]) from public, anon;
grant execute on function fn_praxis_zuweisen(uuid, uuid[], uuid[]) to authenticated;

-- ============================================================
-- Übersicht des Tages
-- ============================================================
create or replace function fn_praxis_zuweisungen(p_tag uuid)
returns table (
  zuweisung_id uuid,
  learner_id uuid,
  field_job_type_id uuid,
  field_job_id uuid,
  reihenfolge integer,
  begonnen boolean,
  zugewiesen_am timestamptz
)
language plpgsql
stable
security definer
set search_path = public, privat
as $$
begin
  if not privat.fn_darf_praxistag_zuweisen(p_tag) then
    raise exception 'Nur Trainer:innen des Praxistags und AfCJ admin' using errcode = '42501';
  end if;
  return query
    select z.id, z.learner_id, z.field_job_type_id, z.field_job_id, se.reihenfolge,
           (fj.phase <> 'informieren' or exists (select 1 from field_job_datei d where d.field_job_id = fj.id)),
           z.zugewiesen_am
      from praxis_zuweisung z
      join field_job fj on fj.id = z.field_job_id
      left join schedule_entry se on se.field_job_id = fj.id
     where z.praxistag_id = p_tag and z.zurueckgenommen_am is null
     order by z.learner_id, se.reihenfolge;
end;
$$;

comment on function fn_praxis_zuweisungen(uuid) is
  'SR-121: Aktive Zuweisungen eines Praxistags. begonnen = Phase nach Informieren erreicht oder Datei hochgeladen.';

revoke execute on function fn_praxis_zuweisungen(uuid) from public, anon;
grant execute on function fn_praxis_zuweisungen(uuid) to authenticated;

-- ============================================================
-- Zurücknehmen
-- ============================================================
create or replace function fn_praxis_zuweisung_zuruecknehmen(p_zuweisung uuid)
returns boolean
language plpgsql
security definer
set search_path = public, privat
as $$
declare
  z praxis_zuweisung;
  fj field_job;
begin
  select * into z from praxis_zuweisung where id = p_zuweisung;
  if not found or not privat.fn_darf_praxistag_zuweisen(z.praxistag_id) then
    raise exception 'Nur Trainer:innen des Praxistags und AfCJ admin nehmen zurück' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('praxis_zuweisen:' || z.praxistag_id::text, 0));
  select * into z from praxis_zuweisung where id = p_zuweisung;
  if z.zurueckgenommen_am is not null then
    return false;
  end if;

  if z.field_job_id is not null then
    select * into fj from field_job where id = z.field_job_id;
    if fj.phase <> 'informieren'
       or exists (select 1 from field_job_datei d where d.field_job_id = fj.id) then
      raise exception 'Der Praxisauftrag ist begonnen und lässt sich nicht zurücknehmen' using errcode = '23514';
    end if;
    -- Löscht auch Stundenplan-Eintrag, Trainer-Zuordnung und Ereignisse (on delete cascade);
    -- im Protokoll wird field_job_id leer.
    delete from field_job where id = z.field_job_id;
  end if;

  update praxis_zuweisung
     set zurueckgenommen_am = now(), zurueckgenommen_von = auth.uid()
   where id = p_zuweisung;
  return true;
end;
$$;

comment on function fn_praxis_zuweisung_zuruecknehmen(uuid) is
  'SR-121: Zuweisung zurücknehmen, solange der Auftrag nicht begonnen ist. Gibt false zurück, wenn schon zurückgenommen.';

revoke execute on function fn_praxis_zuweisung_zuruecknehmen(uuid) from public, anon;
grant execute on function fn_praxis_zuweisung_zuruecknehmen(uuid) to authenticated;

-- ============================================================
-- Zugriff auf das Protokoll: lesen Trainer:innen des Tags und AfCJ admin,
-- schreiben nur die Funktionen.
-- ============================================================
alter table praxis_zuweisung enable row level security;

revoke all on praxis_zuweisung from public, anon, authenticated;
grant select on praxis_zuweisung to authenticated;

create policy praxis_zuweisung_admin_lesen on praxis_zuweisung
  for select to authenticated
  using (privat.fn_is_afcj_admin());

create policy praxis_zuweisung_trainer_lesen on praxis_zuweisung
  for select to authenticated
  using (privat.fn_trainer_des_praxistags(praxistag_id));
