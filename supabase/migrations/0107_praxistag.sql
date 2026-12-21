-- 0107_praxistag.sql
-- SR-120, SR-78 (Karte „Trainer:innen weisen Praxisaufträge aus dem Pool zu“,
-- Schritt A). Der Praxistag wird ein eigener Eintrag, unabhängig davon, ob ihm
-- Praxisaufträge zugewiesen sind.
--
--   - praxistag: Kohorte, Datum, Uhrzeit, Ort, Modul, Labortag ja/nein;
--     einer je Kohorte und Datum.
--   - praxistag_trainer: Trainer:innen des Praxistags, alle gleichrangig.
--   - field_job.praxistag_id: jeder Auftrag gehört zu seinem Praxistag.
--   - modul.praxis_zuweisung: feste Aufträge aus dem Plan (nein, Standard)
--     oder Zuweisung durch die Trainer:innen (ja, SR-121). Setzt der Planimport.
--
-- Richtung des Abgleichs (eine Richtung):
--   Planimport / AfCJ admin -> praxistag_trainer -> field_job_trainer.
--   Neue oder entfernte Trainer:innen eines Praxistags werden an allen
--   Aufträgen dieses Tags nachgetragen. Vom Auftrag zurück zum Praxistag geht
--   nie etwas. Die Spalten instructor_id und zweit_trainer_id gleicht
--   weiterhin der Trigger aus 0104 ab; eine Person, die dort steht, bleibt am
--   Auftrag, auch wenn sie vom Praxistag entfernt wird.
--
-- Übernimmt den Stand aus 0104 bis 0106: privat.fn_trainer_kohorten_ids,
-- fn_meine_trainer und privat.fn_field_job_trainer_abgleichen sind die
-- Fassungen aus 0104, jeweils nur um den Weg über den Praxistag ergänzt.
-- 0105 und 0106 bleiben unverändert (Freigaben über field_job_trainer).
--
-- Backfill: privat.fn_praxistag_backfill legt für bestehende Aufträge den
-- Praxistag an und verknüpft sie. An den Aufträgen ändert sich sonst nichts.
--
-- Test: supabase/tests/database/071_praxistag.test.sql

-- ============================================================
-- Modul: feste Aufträge oder Zuweisung
-- ============================================================
alter table modul add column praxis_zuweisung boolean not null default false;

comment on column modul.praxis_zuweisung is
  'SR-120, SR-121: true = Praxisaufträge entstehen durch Zuweisung der Trainer:innen aus dem Pool des Moduls; '
  'false = feste Aufträge aus dem Planimport. Gesetzt vom Planimport (--zuweisung).';

-- ============================================================
-- Tabelle praxistag
-- ============================================================
create table praxistag (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  organisation_id uuid not null references organisation (id) on delete cascade,
  cohort_id uuid not null references cohort (id) on delete cascade,
  datum date not null,
  start time,
  ende time,
  standort text,
  modul_id uuid references modul (id) on delete set null,
  labor boolean not null default false,

  constraint praxistag_einmal unique (cohort_id, datum),
  constraint praxistag_zeit check ((start is null) = (ende is null) and (ende is null or ende > start))
);

create trigger set_updated_at before update on praxistag
  for each row execute function set_updated_at();

create index praxistag_datum_idx on praxistag (datum);

comment on table praxistag is
  'SR-120: Praxistag einer Kohorte als eigener Eintrag, auch ohne Praxisauftrag. Angelegt vom Planimport '
  'oder AfCJ admin. labor = Labortag (SR-94, kein Pool). modul_id bestimmt den Pool (SR-121).';

-- ============================================================
-- Tabelle praxistag_trainer
-- ============================================================
create table praxistag_trainer (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  organisation_id uuid not null references organisation (id) on delete cascade,
  praxistag_id uuid not null references praxistag (id) on delete cascade,
  person_id uuid not null references person (id) on delete cascade,

  constraint praxistag_trainer_einmal unique (praxistag_id, person_id)
);

create trigger set_updated_at before update on praxistag_trainer
  for each row execute function set_updated_at();

create index praxistag_trainer_person_idx on praxistag_trainer (person_id);

comment on table praxistag_trainer is
  'SR-120, SR-78: Trainer:innen eines Praxistags, alle gleichrangig. Quelle für field_job_trainer '
  '(Abgleich nur in diese Richtung). Gesetzt vom Planimport oder AfCJ admin.';

-- Nur Personen mit Rolle trainer; organisation_id kommt immer vom Praxistag (wie 0104).
create or replace function privat.fn_praxistag_trainer_pruefen()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  select p.organisation_id into new.organisation_id from praxistag p where p.id = new.praxistag_id;
  if not exists (
    select 1 from role_assignment r where r.person_id = new.person_id and r.rolle = 'trainer'
  ) then
    raise exception 'Nur Personen mit Rolle trainer lassen sich einem Praxistag zuordnen' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke execute on function privat.fn_praxistag_trainer_pruefen() from public, anon, authenticated;

create trigger praxistag_trainer_pruefen before insert or update on praxistag_trainer
  for each row execute function privat.fn_praxistag_trainer_pruefen();

-- ============================================================
-- Auftrag gehört zu seinem Praxistag
-- ============================================================
alter table field_job add column praxistag_id uuid references praxistag (id) on delete restrict;

create index field_job_praxistag_idx on field_job (praxistag_id);

comment on column field_job.praxistag_id is
  'SR-120: Praxistag dieses Auftrags (Backfill 0107; neue Aufträge aus Planimport oder Zuweisung, SR-121).';

-- ============================================================
-- Abgleich Praxistag -> Auftrag
-- ============================================================

-- Neue Trainer:in am Praxistag: an alle Aufträge dieses Tags.
create or replace function privat.fn_praxistag_trainer_nachtragen()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into field_job_trainer (organisation_id, field_job_id, person_id)
  select fj.organisation_id, fj.id, new.person_id
    from field_job fj
   where fj.praxistag_id = new.praxistag_id
  on conflict do nothing;
  return new;
end;
$$;

revoke execute on function privat.fn_praxistag_trainer_nachtragen() from public, anon, authenticated;

create trigger praxistag_trainer_nachtragen after insert on praxistag_trainer
  for each row execute function privat.fn_praxistag_trainer_nachtragen();

-- Entfernte Trainer:in: von den Aufträgen dieses Tags, außer sie steht dort
-- in instructor_id oder zweit_trainer_id (das gleicht der Trigger aus 0104 ab).
create or replace function privat.fn_praxistag_trainer_entfernen()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from field_job_trainer t
   using field_job fj
   where fj.id = t.field_job_id
     and fj.praxistag_id = old.praxistag_id
     and t.person_id = old.person_id
     and old.person_id is distinct from fj.instructor_id
     and old.person_id is distinct from fj.zweit_trainer_id;
  return old;
end;
$$;

revoke execute on function privat.fn_praxistag_trainer_entfernen() from public, anon, authenticated;

create trigger praxistag_trainer_entfernen after delete on praxistag_trainer
  for each row execute function privat.fn_praxistag_trainer_entfernen();

-- Auftrag bekommt einen Praxistag: dessen Trainer:innen an den Auftrag.
create or replace function privat.fn_field_job_praxistag_trainer()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.praxistag_id is not null then
    insert into field_job_trainer (organisation_id, field_job_id, person_id)
    select new.organisation_id, new.id, pt.person_id
      from praxistag_trainer pt
     where pt.praxistag_id = new.praxistag_id
    on conflict do nothing;
  end if;
  return new;
end;
$$;

revoke execute on function privat.fn_field_job_praxistag_trainer() from public, anon, authenticated;

create trigger field_job_praxistag_trainer
  after insert or update of praxistag_id on field_job
  for each row execute function privat.fn_field_job_praxistag_trainer();

-- Fassung aus 0104, ergänzt: eine Person, die Trainer:in des Praxistags ist,
-- bleibt am Auftrag, wenn sie aus instructor_id oder zweit_trainer_id fällt.
create or replace function privat.fn_field_job_trainer_abgleichen()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'UPDATE' then
    delete from field_job_trainer t
     where t.field_job_id = new.id
       and t.person_id in (old.instructor_id, old.zweit_trainer_id)
       and t.person_id is distinct from new.instructor_id
       and t.person_id is distinct from new.zweit_trainer_id
       and not exists (
         select 1 from praxistag_trainer pt
          where pt.praxistag_id = new.praxistag_id and pt.person_id = t.person_id
       );
  end if;
  insert into field_job_trainer (organisation_id, field_job_id, person_id)
  select new.organisation_id, new.id, x.p
    from unnest(array[new.instructor_id, new.zweit_trainer_id]) as x(p)
   where x.p is not null
  on conflict do nothing;
  return new;
end;
$$;

revoke execute on function privat.fn_field_job_trainer_abgleichen() from public, anon, authenticated;

-- ============================================================
-- Backfill
-- ============================================================
create or replace function privat.fn_praxistag_backfill()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_neu integer;
begin
  -- Aufträge ohne Praxistag mit ihrer Kohorte (über die Einschreibung im Stundenplan).
  create temp table _ohne_tag as
    select fj.id, fj.organisation_id, fj.datum, fj.start, fj.ende, fj.standort, fj.field_job_type_id, e.cohort_id
      from field_job fj
      join schedule_entry se on se.field_job_id = fj.id
      join enrolment e on e.id = se.enrolment_id
     where fj.praxistag_id is null;

  insert into praxistag (organisation_id, cohort_id, datum, start, ende, standort, modul_id, labor)
  select g.org, g.cohort_id, g.datum, z.start, z.ende, z.standort, g.modul_id, g.labor
    from (
      select o.cohort_id, o.datum,
             mode() within group (order by o.organisation_id) as org,
             mode() within group (order by w.modul_id) as modul_id,
             bool_and(t.ablauf = 'labor') as labor
        from _ohne_tag o
        join field_job_type t on t.id = o.field_job_type_id
        left join module w on w.id = t.module_id
       group by o.cohort_id, o.datum
    ) g
    cross join lateral (
      select o.start, o.ende, o.standort
        from _ohne_tag o
       where o.cohort_id = g.cohort_id and o.datum = g.datum
       group by o.start, o.ende, o.standort
       order by count(*) desc, o.start nulls last, o.standort nulls last
       limit 1
    ) z
  on conflict (cohort_id, datum) do nothing;
  get diagnostics v_neu = row_count;

  update field_job fj
     set praxistag_id = p.id
    from _ohne_tag o
    join praxistag p on p.cohort_id = o.cohort_id and p.datum = o.datum
   where fj.id = o.id;

  -- Trainer:innen des Praxistags aus den Aufträgen; der Trigger trägt sie an
  -- alle Aufträge dieses Tags nach.
  insert into praxistag_trainer (organisation_id, praxistag_id, person_id)
  select distinct p.organisation_id, p.id, t.person_id
    from _ohne_tag o
    join praxistag p on p.cohort_id = o.cohort_id and p.datum = o.datum
    join field_job_trainer t on t.field_job_id = o.id
  on conflict do nothing;

  drop table _ohne_tag;
  return v_neu;
end;
$$;

revoke execute on function privat.fn_praxistag_backfill() from public, anon, authenticated;

comment on function privat.fn_praxistag_backfill() is
  'SR-120: Praxistage für Aufträge ohne Praxistag anlegen und verknüpfen (einer je Kohorte und Datum); '
  'Trainer:innen aus field_job_trainer. Ändert an den Aufträgen nur praxistag_id. Gibt die Zahl neuer Praxistage zurück.';

select privat.fn_praxistag_backfill();

-- ============================================================
-- Zugriff
-- ============================================================

-- Eingeloggte Trainer:in ist dem Praxistag zugeordnet (Grundlage auch für SR-121).
create or replace function privat.fn_trainer_des_praxistags(p_tag uuid)
returns boolean
language sql
stable
security definer
set search_path = public, privat
as $$
  select fn_ist_trainer()
     and exists (
       select 1 from praxistag_trainer pt
        where pt.praxistag_id = p_tag and pt.person_id = auth.uid()
     );
$$;

comment on function privat.fn_trainer_des_praxistags(uuid) is
  'SR-120, SR-78: Die eingeloggte Trainer:in ist dem Praxistag zugeordnet (praxistag_trainer). '
  'Ein anderer Termin in derselben Kohorte reicht nicht. AfCJ admin wird getrennt geprüft.';

revoke execute on function privat.fn_trainer_des_praxistags(uuid) from public, anon;
grant execute on function privat.fn_trainer_des_praxistags(uuid) to authenticated;

-- Fassung aus 0104, ergänzt um Praxistage ohne Auftrag (praxistag_trainer).
create or replace function privat.fn_trainer_kohorten_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public, privat
as $$
  select k.cohort_id
  from (
    select se.cohort_id
      from live_session ls
      join schedule_entry se on se.live_session_id = ls.id
     where ls.trainer_id = auth.uid() and se.cohort_id is not null
    union
    select e.cohort_id
      from live_session ls
      join schedule_entry se on se.live_session_id = ls.id
      join enrolment e on e.id = se.enrolment_id
     where ls.trainer_id = auth.uid()
    union
    select e.cohort_id
      from field_job_trainer t
      join schedule_entry se on se.field_job_id = t.field_job_id
      join enrolment e on e.id = se.enrolment_id
     where t.person_id = auth.uid()
    union
    select p.cohort_id
      from praxistag_trainer pt
      join praxistag p on p.id = pt.praxistag_id
     where pt.person_id = auth.uid()
  ) k
  where fn_ist_trainer();
$$;

comment on function privat.fn_trainer_kohorten_ids() is
  'Kohorten, in denen die eingeloggte Trainer:in mindestens einen Termin hat '
  '(live_session.trainer_id, Zuordnung zum Praxisauftrag in field_job_trainer, SR-78, 0104, '
  'oder Zuordnung zum Praxistag in praxistag_trainer, SR-120, 0107). Entscheidung E3, 2026-10-13.';

-- Fassung aus 0104, ergänzt um Trainer:innen von Praxistagen der eigenen Kohorte.
create or replace function fn_meine_trainer()
returns table (person_id uuid, name text, rufname text, foto_pfad text)
language sql
stable
security definer
set search_path = public, privat
as $$
  select p.id, p.name, p.rufname, p.foto_pfad
  from person p
  where exists (
      select 1 from role_assignment ra
      where ra.person_id = p.id and ra.rolle = 'trainer'
    )
    and p.id in (
      select ls.trainer_id
      from live_session ls
      join schedule_entry se on se.live_session_id = ls.id
      where se.cohort_id in (select fn_current_cohort_ids())
         or se.enrolment_id in (select fn_current_enrolment_ids())
      union
      select t.person_id
      from field_job_trainer t
      join field_job fj on fj.id = t.field_job_id
      where fj.learner_id = auth.uid()
      union
      select pt.person_id
      from praxistag_trainer pt
      join praxistag pg on pg.id = pt.praxistag_id
      where pg.cohort_id in (select fn_current_cohort_ids())
    );
$$;

comment on function fn_meine_trainer() is
  'Name, Rufname und Fotopfad der Trainer:innen im eigenen Plan (Rolle trainer), '
  'auch aller Trainer:innen eines Praxis- oder Labortags (SR-78, 0104) und eines Praxistags '
  'der eigenen Kohorte ohne Auftrag (SR-120, 0107). '
  'Öffnet die Tabelle person nicht für Lernende (SR-78, Entscheidung 2026-10-13).';

-- praxistag: Lernende der Kohorte lesen, Trainer:innen nur zugeordnete Tage,
-- schreiben nur AfCJ admin (und der Planimport als Datenbank-Rolle).
alter table praxistag enable row level security;

revoke all on praxistag from public, anon, authenticated;
grant select, insert, update, delete on praxistag to authenticated;

create policy praxistag_admin on praxistag
  for all to authenticated
  using (privat.fn_is_afcj_admin())
  with check (privat.fn_is_afcj_admin());

create policy praxistag_kohorte_lesen on praxistag
  for select to authenticated
  using (cohort_id in (select privat.fn_current_cohort_ids()));

create policy praxistag_trainer_lesen on praxistag
  for select to authenticated
  using (privat.fn_trainer_des_praxistags(id));

-- praxistag_trainer: Trainer:innen lesen ihre eigenen Zuordnungen, Lernende
-- nichts (Anzeige über fn_meine_trainer), schreiben nur AfCJ admin.
alter table praxistag_trainer enable row level security;

revoke all on praxistag_trainer from public, anon, authenticated;
grant select, insert, delete on praxistag_trainer to authenticated;

create policy praxistag_trainer_admin on praxistag_trainer
  for all to authenticated
  using (privat.fn_is_afcj_admin())
  with check (privat.fn_is_afcj_admin());

create policy praxistag_trainer_eigene_lesen on praxistag_trainer
  for select to authenticated
  using (person_id = auth.uid() and privat.fn_ist_trainer());
