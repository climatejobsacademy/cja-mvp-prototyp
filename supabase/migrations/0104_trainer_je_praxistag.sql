-- 0104_trainer_je_praxistag.sql
-- SR-78, SR-03, SR-88 (geändert 17.12.2026; Karte „Freigaben im Backend statt
-- Codewort“, Schritt A). Grundlage für Freigaben im Trainer-Bereich.
--
--   - field_job_trainer: alle Trainer:innen eines Praxistags, gleichrangig.
--     Gefüllt aus field_job.instructor_id und field_job.zweit_trainer_id; ein
--     Trigger hält die Tabelle mit beiden Spalten gleich, damit Import und
--     bisherige SQL-Wege unverändert funktionieren. Eine weitere Trainer:in
--     ordnet AfCJ admin direkt in der Tabelle zu.
--   - privat.fn_trainer_kohorten_ids: Kohorten über field_job_trainer statt nur
--     über instructor_id (die zweite Trainer:in hatte bisher keinen Zugriff).
--   - privat.fn_trainer_des_praxisauftrags: eingeloggte Trainer:in ist dem
--     Praxistag zugeordnet. Grundlage für Dateien hier und Freigaben (Schritt B).
--   - fn_meine_trainer: Anzeige für Lernende über field_job_trainer.
--   - fn_praxis_abschliessen: Verifizierung mit der Person, die eingeschätzt hat.
--   - Plan-Dateien und Prüfprotokoll lesbar für Trainer:innen des Praxistags und
--     AfCJ admin (Tabelle field_job_datei und Bucket praxis-dateien), nur lesen.
--
-- Test: supabase/tests/database/068_trainer_je_praxistag.test.sql

-- ============================================================
-- Tabelle field_job_trainer
-- ============================================================
create table field_job_trainer (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  organisation_id uuid not null references organisation (id) on delete cascade,
  field_job_id uuid not null references field_job (id) on delete cascade,
  person_id uuid not null references person (id) on delete cascade,

  constraint field_job_trainer_einmal unique (field_job_id, person_id)
);

create trigger set_updated_at before update on field_job_trainer
  for each row execute function set_updated_at();

create index field_job_trainer_person_idx on field_job_trainer (person_id);

comment on table field_job_trainer is
  'SR-78: Trainer:innen eines Praxis- oder Labortags, alle gleichrangig (Zugriff, Freigaben, Einschätzung). '
  'Abgeglichen mit field_job.instructor_id und field_job.zweit_trainer_id (Trigger), weitere direkt durch AfCJ admin. '
  'Erste und zweite Trainer:in ändert man über die beiden Spalten, nicht durch Löschen hier.';

-- Nur Personen mit Rolle trainer; organisation_id kommt immer vom Praxistag.
create or replace function privat.fn_field_job_trainer_pruefen()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  select fj.organisation_id into new.organisation_id from field_job fj where fj.id = new.field_job_id;
  if not exists (
    select 1 from role_assignment r where r.person_id = new.person_id and r.rolle = 'trainer'
  ) then
    raise exception 'Nur Personen mit Rolle trainer lassen sich einem Praxistag zuordnen' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke execute on function privat.fn_field_job_trainer_pruefen() from public, anon, authenticated;

create trigger field_job_trainer_pruefen before insert or update on field_job_trainer
  for each row execute function privat.fn_field_job_trainer_pruefen();

-- Abgleich mit den Spalten instructor_id und zweit_trainer_id.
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
       and t.person_id is distinct from new.zweit_trainer_id;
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

create trigger field_job_trainer_abgleichen
  after insert or update of instructor_id, zweit_trainer_id on field_job
  for each row execute function privat.fn_field_job_trainer_abgleichen();

-- Bestand übernehmen.
insert into field_job_trainer (organisation_id, field_job_id, person_id)
select organisation_id, id, instructor_id from field_job where instructor_id is not null
union
select organisation_id, id, zweit_trainer_id from field_job where zweit_trainer_id is not null
on conflict do nothing;

alter table field_job_trainer enable row level security;

revoke all on field_job_trainer from public, anon, authenticated;
grant select, insert, delete on field_job_trainer to authenticated;

create policy field_job_trainer_admin on field_job_trainer
  for all to authenticated
  using (privat.fn_is_afcj_admin())
  with check (privat.fn_is_afcj_admin());

create policy field_job_trainer_eigene_lesen on field_job_trainer
  for select to authenticated
  using (person_id = auth.uid() and privat.fn_ist_trainer());

-- ============================================================
-- Hilfsfunktionen für den Trainer-Zugriff
-- ============================================================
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
  ) k
  where fn_ist_trainer();
$$;

comment on function privat.fn_trainer_kohorten_ids() is
  'Kohorten, in denen die eingeloggte Trainer:in mindestens einen Termin hat '
  '(live_session.trainer_id oder Zuordnung zum Praxistag in field_job_trainer, SR-78, 0104). Entscheidung E3, 2026-10-13.';

create or replace function privat.fn_trainer_des_praxisauftrags(p_job uuid)
returns boolean
language sql
stable
security definer
set search_path = public, privat
as $$
  select fn_ist_trainer()
     and exists (
       select 1 from field_job_trainer t
        where t.field_job_id = p_job and t.person_id = auth.uid()
     );
$$;

comment on function privat.fn_trainer_des_praxisauftrags(uuid) is
  'SR-78, SR-65: Die eingeloggte Trainer:in ist dem Praxistag zugeordnet (field_job_trainer). '
  'Ein anderer Termin in derselben Kohorte reicht nicht. AfCJ admin wird getrennt geprüft.';

revoke execute on function privat.fn_trainer_des_praxisauftrags(uuid) from public, anon;
grant execute on function privat.fn_trainer_des_praxisauftrags(uuid) to authenticated;

-- ============================================================
-- Anzeige für Lernende (SR-78)
-- ============================================================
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
    );
$$;

comment on function fn_meine_trainer() is
  'Name, Rufname und Fotopfad der Trainer:innen im eigenen Plan (Rolle trainer), '
  'auch aller Trainer:innen eines Praxis- oder Labortags (SR-78, 0104). '
  'Öffnet die Tabelle person nicht für Lernende (SR-78, Entscheidung 2026-10-13).';

-- ============================================================
-- Abschluss: Verifizierung mit der Person, die eingeschätzt hat (SR-03)
-- Ersetzt die Fassung aus 0094; nur Anrechnung und Prüfer:in ändern sich.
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
  -- SR-78: angerechnet wird, wenn dem Praxistag mindestens eine Trainer:in zugeordnet ist.
  v_ergebnis := case
    when exists (select 1 from field_job_trainer t where t.field_job_id = v.id) then 'angerechnet'
    else 'ohne_trainer'
  end;
  -- Abschluss-Selbstauskunft; der Trigger aus 0018 leitet die Teilschritte ab.
  insert into field_capture (organisation_id, learner_id, field_job_id, phase, text)
  values (v.organisation_id, v.learner_id, v.id, 'abschluss', v_text)
  returning id into v_capture;
  if v_ergebnis = 'angerechnet' then
    insert into verification (organisation_id, field_capture_id, verifiziert_von, entscheidung, kommentar)
    -- SR-03: Prüfer:in ist, wer eingeschätzt hat (bewertet_von; auch AfCJ admin).
    -- Im bisherigen Ablauf (Version 1) gibt es keine gespeicherte Person, dann
    -- wie bisher die erste Trainer:in.
    values (v.organisation_id, v_capture,
            coalesce((v.praxisflow ->> 'bewertet_von')::uuid, v.instructor_id,
                     (select t.person_id from field_job_trainer t where t.field_job_id = v.id order by t.created_at, t.id limit 1)),
            'verified', 'automatisch, Praxisflow (SR-03)');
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
-- Plan-Dateien und Prüfprotokoll für Trainer:innen und AfCJ admin (SR-88)
-- ============================================================
create policy field_job_datei_trainer_lesen on field_job_datei
  for select to authenticated
  using (
    art in ('plan', 'protokoll')
    and (privat.fn_is_afcj_admin() or privat.fn_trainer_des_praxisauftrags(field_job_id))
  );

create policy praxis_dateien_trainer_lesen on storage.objects
  for select to authenticated
  using (
    bucket_id = 'praxis-dateien'
    and exists (
      select 1 from public.field_job_datei d
       where d.storage_pfad = objects.name
         and d.art in ('plan', 'protokoll')
         and (privat.fn_is_afcj_admin() or privat.fn_trainer_des_praxisauftrags(d.field_job_id))
    )
  );

comment on table field_job_datei is
  'SR-88: Dateien der Lernenden im Praxisflow. Die lernende Person liest, legt an und löscht (bis zum Abschluss); '
  'Plan-Dateien und Prüfprotokoll lesen auch die Trainer:innen des Praxistags und AfCJ admin (0104).';
