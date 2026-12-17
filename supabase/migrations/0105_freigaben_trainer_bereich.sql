-- 0105_freigaben_trainer_bereich.sql
-- SR-65, SR-67, SR-89 (geändert 11.12. und 17.12.2026; Karte „Freigaben im
-- Backend statt Codewort“, Schritt B). Im neuen Ablauf (Version 2) ersetzt der
-- Trainer-Bereich das Codewort.
--
--   - praxis_freigabe: Anfragen der Lernenden (Plan, Zuschalten,
--     Trainer-Einschätzung) und die Entscheidung mit Person und Zeitstempel.
--     Je Praxisauftrag und Gate höchstens eine offene Anfrage. Ändert die
--     lernende Person den Plan oder verlässt sie die Phase (Rücksprung, K.-o.),
--     wird die offene Anfrage zurückgezogen.
--   - fn_praxis_freigabe_anfragen: nur Lernende, eigener Praxisauftrag.
--   - fn_praxis_freigeben: Plan und Zuschalten; nur Trainer:innen des
--     Praxistags (field_job_trainer, 0104) oder AfCJ admin.
--   - fn_praxis_trainer_bewerten: Trainer-Einschätzung im Trainer-Bereich;
--     dieselben Personen; die erste Einschätzung gilt.
--   - Codewort im neuen Ablauf abgeschaltet: fn_praxis_gate lehnt Version 2
--     ab; Freischalten und Punkte auf dem Gerät der Lernenden entfallen.
--     Der bisherige Ablauf (offene Aufträge aus Modul II) behält das Codewort;
--     dessen Tabellen bleiben, bis diese Aufträge abgeschlossen sind.
--
-- Test: supabase/tests/database/069_freigaben_trainer_bereich.test.sql

-- ============================================================
-- Tabelle
-- ============================================================
create table praxis_freigabe (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  organisation_id uuid not null references organisation (id) on delete cascade,
  field_job_id uuid not null references field_job (id) on delete cascade,
  learner_id uuid not null references person (id) on delete cascade,
  gate text not null check (gate in ('plan', 'zuschalten', 'bewertung')),
  angefragt_am timestamptz not null default now(),
  entschieden_am timestamptz,
  entschieden_von uuid references person (id) on delete set null,
  ergebnis text check (ergebnis in ('freigegeben', 'nicht_freigegeben')),
  kommentar text check (char_length(kommentar) <= 1000),

  constraint praxis_freigabe_entschieden check ((entschieden_am is null) = (ergebnis is null))
);

create unique index praxis_freigabe_offen on praxis_freigabe (field_job_id, gate) where entschieden_am is null;
create index praxis_freigabe_job on praxis_freigabe (field_job_id);
create index praxis_freigabe_learner on praxis_freigabe (learner_id);

create trigger set_updated_at before update on praxis_freigabe
  for each row execute function set_updated_at();

comment on table praxis_freigabe is
  'SR-65, SR-67, SR-89: Freigabe-Anfragen im Praxisflow (Version 2) und die Entscheidung '
  'mit Person und Zeitstempel. Anlegen nur über fn_praxis_freigabe_anfragen, entscheiden nur '
  'über fn_praxis_freigeben bzw. fn_praxis_trainer_bewerten.';

alter table praxis_freigabe enable row level security;
revoke all on praxis_freigabe from anon, authenticated;
grant select on praxis_freigabe to authenticated;

create policy praxis_freigabe_eigene_lesen on praxis_freigabe
  for select to authenticated
  using (learner_id = auth.uid());

create policy praxis_freigabe_trainer_lesen on praxis_freigabe
  for select to authenticated
  using (privat.fn_is_afcj_admin() or privat.fn_trainer_des_praxisauftrags(field_job_id));

-- ============================================================
-- Offene Anfragen zurückziehen, wenn ihr Stand nicht mehr gilt
-- ============================================================
create or replace function privat.fn_praxis_freigabe_zurueckziehen()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from praxis_freigabe f
  where f.field_job_id = new.id
    and f.entschieden_am is null
    and (
      (f.gate = 'plan' and (
         new.phase is distinct from 'entscheiden'
         or new.praxisflow -> 'materialplan' is distinct from old.praxisflow -> 'materialplan'
         or new.praxisflow -> 'arbeitsplan' is distinct from old.praxisflow -> 'arbeitsplan'))
      or (f.gate = 'zuschalten' and new.phase is distinct from 'kontrollieren')
      or (f.gate = 'bewertung' and new.phase is distinct from 'reflexion')
    );
  return null;
end;
$$;

revoke execute on function privat.fn_praxis_freigabe_zurueckziehen() from public, anon, authenticated;

create trigger praxis_freigabe_zurueckziehen
  after update of phase, praxisflow on field_job
  for each row execute function privat.fn_praxis_freigabe_zurueckziehen();

-- ============================================================
-- Lernende: Freigabe anfragen
-- ============================================================
create or replace function fn_praxis_freigabe_anfragen(p_job uuid, p_gate text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v field_job;
begin
  if p_gate not in ('plan', 'zuschalten', 'bewertung') then
    raise exception 'Unbekanntes Gate' using errcode = '22023';
  end if;
  v := fn_praxis_eigener_job(p_job);
  if not fn_praxis_v2(v) then
    raise exception 'Freigaben im Trainer-Bereich gibt es nur im neuen Ablauf' using errcode = '23514';
  end if;
  if p_gate = 'plan' then
    if v.praxisflow ? 'plan_freigegeben_am' then
      return 'freigegeben';
    end if;
    perform fn_praxis_pruefe_gate_plan(v);
  elsif p_gate = 'zuschalten' then
    if v.praxisflow ? 'zuschalten_freigegeben_am' then
      return 'freigegeben';
    end if;
    perform fn_praxis_pruefe_gate_zuschalten(v);
  else
    if v.praxisflow #> '{einschaetzung,trainer}' is not null then
      return 'freigegeben';
    end if;
    if v.phase <> 'reflexion' then
      raise exception 'Die Trainer-Einschätzung gibt es in der Reflexion' using errcode = '23514';
    end if;
  end if;
  insert into praxis_freigabe (organisation_id, field_job_id, learner_id, gate)
  values (v.organisation_id, v.id, v.learner_id, p_gate)
  on conflict (field_job_id, gate) where entschieden_am is null do nothing;
  return 'angefragt';
end;
$$;

-- ============================================================
-- Trainer:innen des Praxistags oder AfCJ admin: freigeben
-- ============================================================
create or replace function fn_praxis_freigeben(p_freigabe uuid)
returns void
language plpgsql
security definer
set search_path = public, privat
as $$
declare
  f praxis_freigabe;
  v field_job;
begin
  if auth.uid() is null then
    raise exception 'Nicht angemeldet' using errcode = '42501';
  end if;
  -- Sperren in derselben Reihenfolge wie beim Speichern des Plans (erst
  -- field_job, dann die Anfrage im Trigger), damit sich nichts verklemmt.
  select * into f from praxis_freigabe where id = p_freigabe;
  if not found then
    raise exception 'Anfrage nicht gefunden' using errcode = 'P0002';
  end if;
  select * into v from field_job where id = f.field_job_id for update;
  select * into f from praxis_freigabe where id = p_freigabe for update;
  if not found then
    raise exception 'Die Anfrage wurde zurückgezogen' using errcode = '23514';
  end if;
  if not (privat.fn_is_afcj_admin() or privat.fn_trainer_des_praxisauftrags(f.field_job_id)) then
    raise exception 'Nur Trainer:innen des Praxistags oder AfCJ admin geben frei' using errcode = '42501';
  end if;
  if f.gate = 'bewertung' then
    raise exception 'Die Trainer-Einschätzung wird mit den Punkten gespeichert' using errcode = '22023';
  end if;
  if f.entschieden_am is not null then
    raise exception 'Darüber ist schon entschieden' using errcode = '23514';
  end if;
  if f.gate = 'plan' then
    perform fn_praxis_pruefe_gate_plan(v);
  else
    perform fn_praxis_pruefe_gate_zuschalten(v);
  end if;
  update field_job
  set praxisflow = fn_praxis_mit_verlauf(
        v.praxisflow || jsonb_build_object(f.gate || '_freigegeben_am', now(), f.gate || '_freigegeben_von', auth.uid()),
        'gate:' || f.gate)
  where id = v.id;
  update praxis_freigabe
  set entschieden_am = now(), entschieden_von = auth.uid(), ergebnis = 'freigegeben'
  where id = f.id;
end;
$$;

-- ============================================================
-- Trainer:innen des Praxistags oder AfCJ admin: einschätzen
-- ============================================================
create or replace function fn_praxis_trainer_bewerten(p_job uuid, p_werte jsonb)
returns void
language plpgsql
security definer
set search_path = public, privat
as $$
declare
  v field_job;
  v_flow jsonb;
begin
  if auth.uid() is null then
    raise exception 'Nicht angemeldet' using errcode = '42501';
  end if;
  if not (privat.fn_is_afcj_admin() or privat.fn_trainer_des_praxisauftrags(p_job)) then
    raise exception 'Nur Trainer:innen des Praxistags oder AfCJ admin schätzen ein' using errcode = '42501';
  end if;
  select * into v from field_job where id = p_job for update;
  if not found then
    raise exception 'Praxisauftrag nicht gefunden' using errcode = 'P0002';
  end if;
  if not fn_praxis_v2(v) then
    raise exception 'Im Trainer-Bereich nur für den neuen Ablauf' using errcode = '23514';
  end if;
  if v.phase <> 'reflexion' then
    raise exception 'Die Trainer-Einschätzung gibt es in der Reflexion' using errcode = '23514';
  end if;
  if v.praxisflow #> '{einschaetzung,trainer}' is not null then
    raise exception 'Die Trainer-Einschätzung ist schon gespeichert' using errcode = '23514';
  end if;
  if not coalesce(fn_praxis_einschaetzung_gueltig(p_werte), false) then
    raise exception 'Einschätzung unvollständig oder außerhalb der Skala' using errcode = '23514';
  end if;
  v_flow := jsonb_set(
    v.praxisflow || jsonb_build_object('einschaetzung', coalesce(v.praxisflow -> 'einschaetzung', '{}'::jsonb)),
    '{einschaetzung,trainer}',
    p_werte
  ) || jsonb_build_object('bewertung_freigegeben_am', now(), 'bewertet_von', auth.uid());
  v_flow := fn_praxis_mit_verlauf(v_flow, 'einschaetzung:trainer');
  update field_job set praxisflow = v_flow where id = v.id;
  update praxis_freigabe
  set entschieden_am = now(), entschieden_von = auth.uid(), ergebnis = 'freigegeben'
  where field_job_id = v.id and gate = 'bewertung' and entschieden_am is null;
end;
$$;

-- ============================================================
-- Codewort im neuen Ablauf abschalten
-- ============================================================
-- fn_praxis_gate wie in 0062, ergänzt um die Ablehnung von Version 2.
create or replace function fn_praxis_gate(p_job uuid, p_gate text, p_codewort text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v field_job;
  v_schluessel text;
begin
  if p_gate not in ('plan', 'zuschalten') then
    raise exception 'Unbekanntes Gate' using errcode = '22023';
  end if;
  v_schluessel := p_gate || '_freigegeben_am';
  v := fn_praxis_eigener_job(p_job);
  if fn_praxis_v2(v) then
    raise exception 'Im neuen Ablauf gibt die Trainer:in im Trainer-Bereich frei' using errcode = '23514';
  end if;
  if v.praxisflow ? v_schluessel then
    return true;
  end if;
  if p_gate = 'plan' then
    perform fn_praxis_pruefe_gate_plan(v);
  else
    perform fn_praxis_pruefe_gate_zuschalten(v);
  end if;
  if not fn_praxis_codewort_ok(v, p_gate, p_codewort) then
    return false;
  end if;
  update field_job
  set praxisflow = fn_praxis_mit_verlauf(
        v.praxisflow || jsonb_build_object(v_schluessel, now()),
        'gate:' || p_gate)
  where id = v.id;
  return true;
end;
$$;

drop function fn_praxis_trainer_freischalten(uuid, text, uuid);
drop function fn_praxis_trainer_punkte(uuid, jsonb);
drop function fn_praxis_trainer_waehlbar(field_job, uuid);

-- ============================================================
-- Rechte
-- ============================================================
revoke execute on function fn_praxis_freigabe_anfragen(uuid, text) from public, anon;
grant execute on function fn_praxis_freigabe_anfragen(uuid, text) to authenticated;
revoke execute on function fn_praxis_freigeben(uuid) from public, anon;
grant execute on function fn_praxis_freigeben(uuid) to authenticated;
revoke execute on function fn_praxis_trainer_bewerten(uuid, jsonb) from public, anon;
grant execute on function fn_praxis_trainer_bewerten(uuid, jsonb) to authenticated;
