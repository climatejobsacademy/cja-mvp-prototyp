-- 0076_vokabelquelle_warmup.sql
-- SR-104: Eine Vokabelquelle je Programm. Fachwörter werden einmal gepflegt
-- (Tabelle vokabel, per Import mit stabiler Kennung) und Warm-ups des Tages
-- zugeordnet (warmup + warmup_vokabel). SR-84 (ergänzt 02.12.2026): Das
-- Warm-up ist ab Modul IV eine Folge von Flashcards; „erledigt“ je Person in
-- warmup_erledigt (wie fachsprache_erledigt aus 0074). Vokabelklick (SR-24)
-- und Glossar (SR-101) lesen später ebenfalls hieraus.
--
-- Additiv: fachsprache_einheit (0051/0053) und fachsprache_erledigt (0074)
-- bleiben unverändert und lesbar.
--
-- Entwurfsentscheidungen:
--   - vokabel, warmup, warmup_vokabel sind Curriculum (AfCJ-eigen) wie
--     fachsprache_einheit: keine organisation_id, Schreiben nur AfCJ admin.
--   - Kennung einer Vokabel eindeutig je Programm (aus der Excel), damit ein
--     erneuter Import ändert statt verdoppelt.
--   - Ein Warm-up je Lektion (lesson_id unique; im Import die Live-Lektion des
--     Tages). Veröffentlicht wird das Warm-up als Ganzes (status). Ändert sich
--     seine Wortliste oder eines seiner Wörter, fällt es per Trigger auf
--     'entwurf' (wie 0051/0053).
--   - Eine Vokabel darf nur in Warm-ups von Lektionen desselben Programms
--     stehen (Trigger).
--   - Lesen für Lernende: veröffentlichte Warm-ups lesbarer Lektionen
--     (fn_kann_lektion_lesen, 0023); Vokabeln nur, wenn sie in mindestens
--     einem solchen Warm-up stehen. Trainer:innen sehen nichts (SR-84).
--   - Bilder im bestehenden Bucket fachsprache-bilder unter
--     "vokabeln/<programme_id>/<dateiname>"; lesbar nur, wenn eine lesbare
--     Vokabel des Programms genau diese Datei nennt.
--   - warmup_erledigt: employer-owned (organisation_id), nur eigene Zeilen
--     lesen, schreiben nur über fn_warmup_erledigt_setzen. Kein
--     unit_progress, keine competency_evidence (CLAUDE.md Regel 6).
--   - Löschweg: warmup_erledigt hängt per cascade an person.

-- ============================================================
-- vokabel
-- ============================================================
create table vokabel (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  programme_id uuid not null references programme (id) on delete cascade,
  kennung text not null check (kennung ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$'),
  wort text not null check (btrim(wort) <> ''),
  erklaerung text not null check (btrim(erklaerung) <> ''),
  beispiel text not null check (btrim(beispiel) <> ''),
  -- weitere Schreibweisen im Lektionstext (Vokabelklick, SR-24)
  formen text[] not null default '{}',
  bild text check (bild is null or (bild ~* '^[a-z0-9][a-z0-9._-]{0,99}\.(png|jpe?g|webp)$' and bild not like '%..%')),
  bild_alt text,
  constraint vokabel_bild_mit_alt check (
    (bild is null and bild_alt is null)
    or (bild is not null and bild_alt is not null and btrim(bild_alt) <> '')
  ),

  unique (programme_id, kennung)
);

comment on table vokabel is
  'SR-104: Fachwort eines Programms, einmal gepflegt (Import, Kennung eindeutig je Programm). '
  'Quelle für Warm-up (SR-84), Vokabelklick (SR-24) und Glossar (SR-101). Kein Lernstand.';

create trigger set_updated_at before update on vokabel
  for each row execute function set_updated_at();

-- ============================================================
-- warmup
-- ============================================================
create table warmup (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  lesson_id uuid not null unique references lesson (id) on delete cascade,
  status text not null default 'entwurf' check (status in ('entwurf', 'veroeffentlicht')),
  inhalt_version integer not null default 1
);

comment on table warmup is
  'SR-84/SR-104: Fachsprache-Warm-up eines Tages (Flashcards), genau eines je Lektion. '
  'Veröffentlicht als Ganzes; ändert sich der Inhalt, fällt es auf entwurf.';

create trigger set_updated_at before update on warmup
  for each row execute function set_updated_at();

-- ============================================================
-- warmup_vokabel
-- ============================================================
create table warmup_vokabel (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  warmup_id uuid not null references warmup (id) on delete cascade,
  vokabel_id uuid not null references vokabel (id) on delete restrict,
  reihenfolge integer not null check (reihenfolge >= 1),

  unique (warmup_id, vokabel_id),
  unique (warmup_id, reihenfolge)
);

comment on table warmup_vokabel is
  'SR-104: Welche Vokabeln in welcher Reihenfolge in einem Warm-up stehen.';

create index warmup_vokabel_vokabel_idx on warmup_vokabel (vokabel_id);

create trigger set_updated_at before update on warmup_vokabel
  for each row execute function set_updated_at();

-- Eine Vokabel nur in Warm-ups von Lektionen ihres Programms.
create or replace function fn_warmup_vokabel_programm_pruefen()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_prog_lektion uuid;
  v_prog_vokabel uuid;
begin
  select coalesce(c.programme_id, m.programme_id) into v_prog_lektion
  from warmup w
  join lesson l on l.id = w.lesson_id
  join course c on c.id = l.course_id
  left join module m on m.id = c.module_id
  where w.id = new.warmup_id;

  select programme_id into v_prog_vokabel from vokabel where id = new.vokabel_id;

  if v_prog_lektion is distinct from v_prog_vokabel then
    raise exception 'Vokabel gehört zu einem anderen Programm als die Lektion des Warm-ups'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger warmup_vokabel_programm before insert or update on warmup_vokabel
  for each row execute function fn_warmup_vokabel_programm_pruefen();

-- ============================================================
-- Inhalt geändert -> Warm-up wieder Entwurf
-- ============================================================

-- Wortliste eines Warm-ups geändert (neu, umsortiert, entfernt).
create or replace function fn_warmup_liste_geaendert()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'UPDATE'
     and new.warmup_id = old.warmup_id
     and new.vokabel_id = old.vokabel_id
     and new.reihenfolge = old.reihenfolge then
    return new;
  end if;
  update warmup
     set status = 'entwurf', inhalt_version = inhalt_version + 1
   where id in (
     select x from (values (case when tg_op <> 'DELETE' then new.warmup_id end),
                           (case when tg_op <> 'INSERT' then old.warmup_id end)) t(x)
     where x is not null
   );
  return coalesce(new, old);
end;
$$;

create trigger warmup_vokabel_geaendert after insert or update or delete on warmup_vokabel
  for each row execute function fn_warmup_liste_geaendert();

-- Inhalt einer Vokabel geändert: alle Warm-ups, in denen sie steht.
create or replace function fn_vokabel_inhalt_geaendert()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if (new.wort, new.erklaerung, new.beispiel, new.formen, new.bild, new.bild_alt)
     is distinct from
     (old.wort, old.erklaerung, old.beispiel, old.formen, old.bild, old.bild_alt) then
    update warmup
       set status = 'entwurf', inhalt_version = inhalt_version + 1
     where id in (select warmup_id from warmup_vokabel where vokabel_id = new.id);
  end if;
  return new;
end;
$$;

create trigger vokabel_inhalt_geaendert after update on vokabel
  for each row execute function fn_vokabel_inhalt_geaendert();

-- ============================================================
-- Lesehilfen (security definer, damit die Policies einander nicht rekursiv
-- abfragen)
-- ============================================================
create or replace function fn_kann_warmup_lesen(p_warmup uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from warmup w
    where w.id = p_warmup
      and w.status = 'veroeffentlicht'
      and fn_kann_lektion_lesen(w.lesson_id)
  );
$$;

comment on function fn_kann_warmup_lesen(uuid) is
  'SR-84/SR-104: true, wenn das Warm-up veröffentlicht ist und die Person seine Lektion lesen darf.';

create or replace function fn_kann_vokabel_lesen(p_vokabel uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from warmup_vokabel wv
    where wv.vokabel_id = p_vokabel
      and fn_kann_warmup_lesen(wv.warmup_id)
  );
$$;

comment on function fn_kann_vokabel_lesen(uuid) is
  'SR-104: true, wenn die Vokabel in mindestens einem für die Person lesbaren, veröffentlichten Warm-up steht.';

revoke execute on function fn_kann_warmup_lesen(uuid) from public, anon;
grant execute on function fn_kann_warmup_lesen(uuid) to authenticated;
revoke execute on function fn_kann_vokabel_lesen(uuid) from public, anon;
grant execute on function fn_kann_vokabel_lesen(uuid) to authenticated;

-- ============================================================
-- Zeilenrechte: Curriculum-Tabellen
-- ============================================================
alter table vokabel enable row level security;
alter table warmup enable row level security;
alter table warmup_vokabel enable row level security;

revoke all on vokabel, warmup, warmup_vokabel from public, anon, authenticated;
grant select, insert, update, delete on vokabel, warmup, warmup_vokabel to authenticated;

create policy vokabel_lesen on vokabel
  for select to authenticated
  using (fn_kann_vokabel_lesen(id));

create policy vokabel_admin_all on vokabel
  for all to authenticated
  using (fn_is_afcj_admin())
  with check (fn_is_afcj_admin());

create policy warmup_lesen on warmup
  for select to authenticated
  using (status = 'veroeffentlicht' and fn_kann_lektion_lesen(lesson_id));

create policy warmup_admin_all on warmup
  for all to authenticated
  using (fn_is_afcj_admin())
  with check (fn_is_afcj_admin());

create policy warmup_vokabel_lesen on warmup_vokabel
  for select to authenticated
  using (fn_kann_warmup_lesen(warmup_id));

create policy warmup_vokabel_admin_all on warmup_vokabel
  for all to authenticated
  using (fn_is_afcj_admin())
  with check (fn_is_afcj_admin());

-- ============================================================
-- Bilder: Bucket fachsprache-bilder, Pfad "vokabeln/<programme_id>/<datei>"
-- (Admin-Policy fachsprache_bilder_admin aus 0051 gilt für den ganzen Bucket)
-- ============================================================
create policy vokabel_bilder_lesen on storage.objects
  for select to authenticated
  using (
    bucket_id = 'fachsprache-bilder'
    and (storage.foldername(storage.objects.name))[1] = 'vokabeln'
    and exists (
      select 1
      from vokabel v
      where v.programme_id::text = (storage.foldername(storage.objects.name))[2]
        and v.bild = storage.filename(storage.objects.name)
        and fn_kann_vokabel_lesen(v.id)
    )
  );

-- ============================================================
-- warmup_erledigt (wie fachsprache_erledigt, 0074)
-- ============================================================
create table warmup_erledigt (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  organisation_id uuid not null references organisation (id) on delete cascade,
  learner_id uuid not null references person (id) on delete cascade,
  warmup_id uuid not null references warmup (id) on delete cascade,
  erledigt_am timestamptz not null default now(),

  unique (learner_id, warmup_id)
);

comment on table warmup_erledigt is
  'SR-84: Warm-up von einer Person bis zur letzten Karte durchgeblättert. Kein Lektionsabschluss, kein Nachweis.';

create index warmup_erledigt_warmup_idx on warmup_erledigt (warmup_id);

create trigger set_updated_at before update on warmup_erledigt
  for each row execute function set_updated_at();

alter table warmup_erledigt enable row level security;
revoke all on warmup_erledigt from public, anon, authenticated;
grant select, insert, update, delete on warmup_erledigt to authenticated;

create policy warmup_erledigt_learner_select on warmup_erledigt
  for select to authenticated
  using (learner_id = auth.uid());

create policy warmup_erledigt_admin_all on warmup_erledigt
  for all to authenticated
  using (fn_is_afcj_admin())
  with check (fn_is_afcj_admin());

-- Warm-up für die angemeldete Person als erledigt speichern. true, wenn eine
-- neue Zeile entstand, false bei Wiederholung.
create or replace function fn_warmup_erledigt_setzen(p_warmup uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lesson uuid;
  v_org uuid;
  v_neu int;
begin
  if auth.uid() is null then
    raise exception 'Nicht angemeldet' using errcode = '42501';
  end if;

  select w.lesson_id into v_lesson
  from warmup w
  where w.id = p_warmup and w.status = 'veroeffentlicht';
  if v_lesson is null or not fn_kann_lektion_lesen(v_lesson) then
    raise exception 'Warm-up nicht gefunden' using errcode = 'P0002';
  end if;

  -- Organisation der Einschreibung, über die die Person die Lektion liest
  -- (wie fn_fachsprache_erledigt_setzen, 0074); aktive vor abgeschlossenen.
  select e.organisation_id into v_org
  from lesson l
  join course c on c.id = l.course_id
  left join module m on m.id = c.module_id
  join cohort co on co.programme_id = coalesce(c.programme_id, m.programme_id)
  join enrolment e on e.cohort_id = co.id
  where l.id = v_lesson
    and e.learner_id = auth.uid()
    and e.status in ('aktiv', 'abgeschlossen')
  order by (e.status = 'aktiv') desc, e.created_at
  limit 1;

  insert into warmup_erledigt (organisation_id, learner_id, warmup_id)
  values (v_org, auth.uid(), p_warmup)
  on conflict (learner_id, warmup_id) do nothing;
  get diagnostics v_neu = row_count;
  return v_neu > 0;
end;
$$;

comment on function fn_warmup_erledigt_setzen(uuid) is
  'SR-84: Warm-up für die angemeldete Person als erledigt speichern (nur lesbare, veröffentlichte Warm-ups; idempotent).';

revoke execute on function fn_warmup_erledigt_setzen(uuid) from public, anon;
grant execute on function fn_warmup_erledigt_setzen(uuid) to authenticated;
