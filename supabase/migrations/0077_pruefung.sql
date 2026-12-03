-- 0077_pruefung.sql
-- SR-105: Prüfungsfragen schließen eine Selbstlern-Lektion ab. Je Lektion ein
-- Fragenpool (pruefung + pruefungsfrage), Lernziele (lernziel) werden mit
-- importiert, aber noch nicht angezeigt. Ein Durchgang zieht beim Start
-- zufällig Fragen aus dem Pool und mischt die Antwortoptionen
-- (pruefung_durchgang + pruefung_durchgang_frage). SR-100: jede Antwort ist
-- eine unveränderliche Zeile (pruefung_antwort).
--
-- Entwurfsentscheidungen:
--   - lernziel, pruefung, pruefungsfrage sind Curriculum (AfCJ-eigen) wie
--     vokabel (0076): keine organisation_id, Schreiben nur AfCJ admin.
--     Kennung (Lernziel-ID, Fragen-ID aus der Excel) eindeutig je Programm.
--   - Lernende lesen pruefungsfrage NICHT direkt, sonst stünde die richtige
--     Option in der API. Fragen kommen nur über fn_pruefung_durchgang_fragen
--     (ohne Lösung, Rückmeldung erst nach der Antwort), Antworten nur über
--     fn_pruefung_antworten. Lesbar ist nur, ob eine Lektion eine Prüfung hat
--     (pruefung, für lesbare Lektionen).
--   - Antwortoptionen 3 bis 4, genau eine richtig (Index ab 1), je Option eine
--     Erklärung. Ist eine Frage schon beantwortet, lassen sich Fragetext,
--     Optionen und richtige Option nicht mehr ändern (neue Fragen-ID nötig);
--     Erklärungen, Lösungsweg und Quelle bleiben korrigierbar.
--   - Bestehen: richtig * 10 >= 7 * Fragenzahl (70 %, aufgerundet auf ganze
--     Fragen). Gewertet werden höchstens drei Durchgänge, bis einschließlich
--     des ersten bestandenen; danach Übung. Ein Durchgang zählt erst, wenn
--     alle Fragen beantwortet sind; bis dahin wird er fortgesetzt.
--   - Abschluss: Der erste bestandene gewertete Durchgang setzt unit_progress
--     auf 'abgeschlossen' (CLAUDE.md Regel 6, nur darüber bewegt sich der
--     Kompetenzfortschritt). Lernende dürfen unit_progress einer Lektion mit
--     Prüfung nicht mehr selbst auf 'abgeschlossen' setzen (Policies unten).
--   - Durchgänge und Antworten sind employer-owned (organisation_id der
--     Einschreibung). Lesen: eigene Zeilen; Trainer:innen die Zeilen von
--     Lernenden ihrer Kohorten im Programm der Prüfung (fn_trainer_sieht_pruefung
--     auf fn_trainer_kohorten_ids, 0032; SR-100).
--     Schreiben nur über die Funktionen. Löschweg: cascade an person.
--
-- Nicht rein additiv: Die Policies unit_progress_learner_write/_update (0009)
-- werden mit einer zusätzlichen Bedingung neu angelegt. Ohne pruefung-Zeilen
-- ändert sich nichts. Reihenfolge je Umgebung: Migration, dann die App mit der
-- Prüfungsansicht (ohne „Als erledigt markieren“ bei Lektionen mit Prüfung),
-- erst danach Fragen importieren.

-- ============================================================
-- Programm einer Lektion (Hilfsfunktion für die Prüf-Trigger)
-- ============================================================
create or replace function fn_lektion_programm(p_lesson uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(c.programme_id, m.programme_id)
  from lesson l
  join course c on c.id = l.course_id
  left join module m on m.id = c.module_id
  where l.id = p_lesson;
$$;

revoke execute on function fn_lektion_programm(uuid) from public, anon;
grant execute on function fn_lektion_programm(uuid) to authenticated;

-- ============================================================
-- lernziel
-- ============================================================
create table lernziel (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  programme_id uuid not null references programme (id) on delete cascade,
  kennung text not null check (kennung ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$'),
  lesson_id uuid not null references lesson (id) on delete cascade,
  text text not null check (btrim(text) <> ''),
  video_url text check (video_url is null or video_url ~ '^https://'),
  video_start_s integer check (video_start_s is null or video_start_s >= 0),
  video_ende_s integer check (video_ende_s is null or video_ende_s > 0),
  tabellenbuch_seite text,
  constraint lernziel_video_zeiten check (
    (video_start_s is null and video_ende_s is null) or video_url is not null
  ),

  unique (programme_id, kennung)
);

comment on table lernziel is
  'SR-105: Lernziel eines Tages (Import), mit Verweisen zum Nacharbeiten. Wird noch nicht angezeigt.';

create index lernziel_lesson_idx on lernziel (lesson_id);

create trigger set_updated_at before update on lernziel
  for each row execute function set_updated_at();

-- ============================================================
-- pruefung (Fragenpool einer Lektion)
-- ============================================================
create table pruefung (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  lesson_id uuid not null unique references lesson (id) on delete cascade,
  ziehgroesse integer not null default 10 check (ziehgroesse between 1 and 100)
);

comment on table pruefung is
  'SR-105: Fragenpool einer Selbstlern-Lektion; ein Durchgang zieht ziehgroesse Fragen (höchstens die Poolgröße).';

create trigger set_updated_at before update on pruefung
  for each row execute function set_updated_at();

-- Texte einer Liste: keine Lücken, keine leeren Einträge (für Check-Constraints).
create or replace function fn_texte_gefuellt(p text[])
returns boolean
language sql
immutable
set search_path = public
as $$
  select array_ndims(p) = 1
     and array_position(p, null) is null
     and not exists (select 1 from unnest(p) t where btrim(t) = '');
$$;

-- ============================================================
-- pruefungsfrage
-- ============================================================
create table pruefungsfrage (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  programme_id uuid not null references programme (id) on delete cascade,
  kennung text not null check (kennung ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$'),
  pruefung_id uuid not null references pruefung (id) on delete cascade,
  lernziel_id uuid references lernziel (id) on delete restrict,
  fragetyp text not null check (fragetyp in ('wissen_begriffe', 'rechnen', 'verstaendnis_ablauf', 'anwendung')),
  fragetext text not null check (btrim(fragetext) <> ''),
  optionen text[] not null,
  richtige_option smallint not null,
  erklaerungen text[] not null,
  loesungsweg text,
  quelle text,
  -- Nicht mehr im Pool (z. B. aus der Excel entfernt); bleibt für die Auswertung.
  aktiv boolean not null default true,

  constraint pruefungsfrage_optionen check (
    fn_texte_gefuellt(optionen) and array_length(optionen, 1) between 3 and 4
  ),
  constraint pruefungsfrage_richtig check (richtige_option between 1 and array_length(optionen, 1)),
  constraint pruefungsfrage_erklaerungen check (
    fn_texte_gefuellt(erklaerungen) and array_length(erklaerungen, 1) = array_length(optionen, 1)
  ),

  unique (programme_id, kennung)
);

comment on table pruefungsfrage is
  'SR-105: Multiple-Choice-Frage eines Fragenpools (Import, Kennung = Fragen-ID). '
  'Für Lernende nicht direkt lesbar; Zugriff nur über fn_pruefung_durchgang_fragen und fn_pruefung_antworten.';

create index pruefungsfrage_pruefung_idx on pruefungsfrage (pruefung_id);
create index pruefungsfrage_lernziel_idx on pruefungsfrage (lernziel_id);

create trigger set_updated_at before update on pruefungsfrage
  for each row execute function set_updated_at();

-- Lernziel, Prüfung und Frage gehören zum selben Programm.
create or replace function fn_pruefungsfrage_pruefen()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if fn_lektion_programm((select lesson_id from pruefung where id = new.pruefung_id))
     is distinct from new.programme_id then
    raise exception 'Frage gehört zu einem anderen Programm als die Lektion ihrer Prüfung'
      using errcode = '23514';
  end if;
  if new.lernziel_id is not null
     and (select programme_id from lernziel where id = new.lernziel_id) is distinct from new.programme_id then
    raise exception 'Lernziel gehört zu einem anderen Programm als die Frage'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger pruefungsfrage_pruefen before insert or update on pruefungsfrage
  for each row execute function fn_pruefungsfrage_pruefen();

create or replace function fn_lernziel_pruefen()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if fn_lektion_programm(new.lesson_id) is distinct from new.programme_id then
    raise exception 'Lernziel gehört zu einem anderen Programm als seine Lektion'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger lernziel_pruefen before insert or update on lernziel
  for each row execute function fn_lernziel_pruefen();

-- ============================================================
-- pruefung_durchgang, pruefung_durchgang_frage, pruefung_antwort
-- ============================================================
create table pruefung_durchgang (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  organisation_id uuid not null references organisation (id) on delete cascade,
  learner_id uuid not null references person (id) on delete cascade,
  pruefung_id uuid not null references pruefung (id) on delete cascade,
  nummer integer not null check (nummer >= 1),
  anzahl_fragen integer not null check (anzahl_fragen >= 1),
  -- gesetzt, sobald alle Fragen beantwortet sind
  abgeschlossen_am timestamptz,
  richtig integer check (richtig is null or richtig between 0 and anzahl_fragen),
  gewertet boolean,
  bestanden boolean,
  constraint pruefung_durchgang_ergebnis check (
    (abgeschlossen_am is null and richtig is null and gewertet is null and bestanden is null)
    or (abgeschlossen_am is not null and richtig is not null and gewertet is not null and bestanden is not null)
  ),

  unique (learner_id, pruefung_id, nummer)
);

comment on table pruefung_durchgang is
  'SR-105: Ein Durchgang einer Person durch eine Prüfung. Ergebnis erst, wenn alle Fragen beantwortet sind; '
  'gewertet höchstens drei, bis einschließlich des ersten bestandenen.';

-- Höchstens ein offener Durchgang je Person und Prüfung.
create unique index pruefung_durchgang_offen_idx on pruefung_durchgang (learner_id, pruefung_id)
  where abgeschlossen_am is null;
create index pruefung_durchgang_pruefung_idx on pruefung_durchgang (pruefung_id);

create trigger set_updated_at before update on pruefung_durchgang
  for each row execute function set_updated_at();

create table pruefung_durchgang_frage (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  organisation_id uuid not null references organisation (id) on delete cascade,
  durchgang_id uuid not null references pruefung_durchgang (id) on delete cascade,
  position integer not null check (position >= 1),
  frage_id uuid not null references pruefungsfrage (id) on delete restrict,
  -- angezeigte Reihenfolge der Optionen als Indizes der Frage (ab 1)
  optionen_reihenfolge smallint[] not null,

  unique (durchgang_id, position),
  unique (durchgang_id, frage_id)
);

comment on table pruefung_durchgang_frage is
  'SR-105: Beim Start gezogene Fragen eines Durchgangs mit gemischter Reihenfolge der Optionen; stehen ab dem Start fest.';

create index pruefung_durchgang_frage_frage_idx on pruefung_durchgang_frage (frage_id);

create trigger set_updated_at before update on pruefung_durchgang_frage
  for each row execute function set_updated_at();

create table pruefung_antwort (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  organisation_id uuid not null references organisation (id) on delete cascade,
  learner_id uuid not null references person (id) on delete cascade,
  durchgang_id uuid not null references pruefung_durchgang (id) on delete cascade,
  frage_id uuid not null references pruefungsfrage (id) on delete restrict,
  -- Index der gewählten Option in der Frage (ab 1), nicht die angezeigte Position
  gewaehlte_option smallint not null check (gewaehlte_option >= 1),
  richtig boolean not null,

  unique (durchgang_id, frage_id)
);

comment on table pruefung_antwort is
  'SR-100/SR-105: Eine Antwort auf eine Prüfungsfrage in einem Durchgang; unveränderlich. '
  'Erzeugt selbst keinen Kompetenznachweis.';

create index pruefung_antwort_frage_idx on pruefung_antwort (frage_id);
create index pruefung_antwort_learner_idx on pruefung_antwort (learner_id);

create or replace function fn_pruefung_antwort_unveraenderlich()
returns trigger
language plpgsql
as $$
begin
  raise exception 'SR-100: pruefung_antwort ist unveränderlich -- ein neuer Durchgang ist eine neue Zeile'
    using errcode = 'insufficient_privilege';
end;
$$;

create trigger unveraenderlich before update on pruefung_antwort
  for each row execute function fn_pruefung_antwort_unveraenderlich();

-- Beantwortete Frage: Fragetext, Optionen und richtige Option bleiben fest.
create or replace function fn_pruefungsfrage_inhalt_fest()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if (new.fragetext, new.optionen, new.richtige_option)
     is distinct from (old.fragetext, old.optionen, old.richtige_option)
     and exists (select 1 from pruefung_antwort a where a.frage_id = old.id) then
    raise exception 'SR-105: Frage % ist schon beantwortet; inhaltliche Änderung nur mit neuer Fragen-ID', old.kennung
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger pruefungsfrage_inhalt_fest before update on pruefungsfrage
  for each row execute function fn_pruefungsfrage_inhalt_fest();

-- ============================================================
-- Hilfen
-- ============================================================
create or replace function fn_lektion_hat_pruefung(p_lesson uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from pruefung where lesson_id = p_lesson);
$$;

comment on function fn_lektion_hat_pruefung(uuid) is
  'SR-105: true, wenn die Lektion einen Fragenpool hat; dann schließt nur ein bestandener Durchgang sie ab.';

-- Durchgänge einer Person in einer Prüfung: sichtbar für Trainer:innen, die
-- einen eigenen Termin in einer Kohorte haben, in der die Person eingeschrieben
-- ist und deren Programm das der Prüfungslektion ist.
create or replace function fn_trainer_sieht_pruefung(p_learner uuid, p_pruefung uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from pruefung p
    join enrolment e on e.learner_id = p_learner
    join cohort co on co.id = e.cohort_id
    where p.id = p_pruefung
      and co.programme_id = fn_lektion_programm(p.lesson_id)
      and e.cohort_id in (select fn_trainer_kohorten_ids())
  );
$$;

comment on function fn_trainer_sieht_pruefung(uuid, uuid) is
  'SR-100: true, wenn die eingeloggte Trainer:in einen eigenen Termin in einer Kohorte hat, in der die Person '
  'eingeschrieben ist und die zum Programm der Prüfung gehört.';

revoke execute on function fn_lektion_hat_pruefung(uuid), fn_trainer_sieht_pruefung(uuid, uuid) from public, anon;
grant execute on function fn_lektion_hat_pruefung(uuid), fn_trainer_sieht_pruefung(uuid, uuid) to authenticated;

-- ============================================================
-- Zeilenrechte
-- ============================================================
alter table lernziel enable row level security;
alter table pruefung enable row level security;
alter table pruefungsfrage enable row level security;
alter table pruefung_durchgang enable row level security;
alter table pruefung_durchgang_frage enable row level security;
alter table pruefung_antwort enable row level security;

revoke all on lernziel, pruefung, pruefungsfrage, pruefung_durchgang, pruefung_durchgang_frage, pruefung_antwort
  from public, anon, authenticated;
grant select, insert, update, delete
  on lernziel, pruefung, pruefungsfrage, pruefung_durchgang, pruefung_durchgang_frage, pruefung_antwort
  to authenticated;

-- Curriculum: nur AfCJ admin; Lernende sehen nur, ob eine lesbare Lektion eine Prüfung hat.
create policy lernziel_admin_all on lernziel
  for all to authenticated
  using (fn_is_afcj_admin())
  with check (fn_is_afcj_admin());

create policy pruefung_lesen on pruefung
  for select to authenticated
  using (fn_kann_lektion_lesen(lesson_id));

create policy pruefung_admin_all on pruefung
  for all to authenticated
  using (fn_is_afcj_admin())
  with check (fn_is_afcj_admin());

create policy pruefungsfrage_admin_all on pruefungsfrage
  for all to authenticated
  using (fn_is_afcj_admin())
  with check (fn_is_afcj_admin());

-- Durchgänge und Antworten: eigene; Trainer:innen ihrer Kohorten; AfCJ admin.
-- Kein Schreiben für Lernende und Trainer:innen (nur über die Funktionen unten).
create policy pruefung_durchgang_eigene on pruefung_durchgang
  for select to authenticated
  using (learner_id = auth.uid());

create policy pruefung_durchgang_trainer on pruefung_durchgang
  for select to authenticated
  using (fn_trainer_sieht_pruefung(learner_id, pruefung_id));

create policy pruefung_durchgang_admin_all on pruefung_durchgang
  for all to authenticated
  using (fn_is_afcj_admin())
  with check (fn_is_afcj_admin());

create policy pruefung_durchgang_frage_eigene on pruefung_durchgang_frage
  for select to authenticated
  using (exists (select 1 from pruefung_durchgang d where d.id = durchgang_id and d.learner_id = auth.uid()));

create policy pruefung_durchgang_frage_trainer on pruefung_durchgang_frage
  for select to authenticated
  using (exists (select 1 from pruefung_durchgang d where d.id = durchgang_id and fn_trainer_sieht_pruefung(d.learner_id, d.pruefung_id)));

create policy pruefung_durchgang_frage_admin_all on pruefung_durchgang_frage
  for all to authenticated
  using (fn_is_afcj_admin())
  with check (fn_is_afcj_admin());

create policy pruefung_antwort_eigene on pruefung_antwort
  for select to authenticated
  using (learner_id = auth.uid());

create policy pruefung_antwort_trainer on pruefung_antwort
  for select to authenticated
  using (exists (select 1 from pruefung_durchgang d where d.id = durchgang_id and fn_trainer_sieht_pruefung(d.learner_id, d.pruefung_id)));

create policy pruefung_antwort_admin_all on pruefung_antwort
  for all to authenticated
  using (fn_is_afcj_admin())
  with check (fn_is_afcj_admin());

-- unit_progress: Lektionen mit Prüfung setzen Lernende nicht selbst auf
-- 'abgeschlossen' (Abschluss nur über fn_pruefung_antworten). 'in Bearbeitung'
-- beim ersten Öffnen bleibt erlaubt.
drop policy unit_progress_learner_write on unit_progress;
create policy unit_progress_learner_write on unit_progress
  for insert to authenticated
  with check (
    learner_id = auth.uid()
    and exists (
      select 1 from org_membership om
      where om.person_id = auth.uid() and om.organisation_id = unit_progress.organisation_id
    )
    and (status <> 'abgeschlossen' or not fn_lektion_hat_pruefung(lesson_id))
  );

drop policy unit_progress_learner_update on unit_progress;
create policy unit_progress_learner_update on unit_progress
  for update to authenticated
  using (learner_id = auth.uid())
  with check (
    learner_id = auth.uid()
    and exists (
      select 1 from org_membership om
      where om.person_id = auth.uid() and om.organisation_id = unit_progress.organisation_id
    )
    and (status <> 'abgeschlossen' or not fn_lektion_hat_pruefung(lesson_id))
  );

-- ============================================================
-- Funktionen für Lernende
-- ============================================================

-- Durchgang starten oder den offenen fortsetzen. Gibt die id des Durchgangs zurück.
create or replace function fn_pruefung_starten(p_lesson uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pruefung pruefung%rowtype;
  v_offen uuid;
  v_org uuid;
  v_pool int;
  v_anzahl int;
  v_nummer int;
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Nicht angemeldet' using errcode = '42501';
  end if;

  select * into v_pruefung from pruefung where lesson_id = p_lesson;
  if v_pruefung.id is null or not fn_kann_lektion_lesen(p_lesson) then
    raise exception 'Prüfung nicht gefunden' using errcode = 'P0002';
  end if;

  -- gleichzeitige Starts derselben Person nacheinander
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || v_pruefung.id::text, 0));

  select id into v_offen from pruefung_durchgang
  where learner_id = auth.uid() and pruefung_id = v_pruefung.id and abgeschlossen_am is null;
  if v_offen is not null then
    return v_offen;
  end if;

  select count(*) into v_pool from pruefungsfrage where pruefung_id = v_pruefung.id and aktiv;
  if v_pool = 0 then
    raise exception 'Prüfung ohne Fragen' using errcode = 'P0002';
  end if;
  v_anzahl := least(v_pruefung.ziehgroesse, v_pool);

  -- Organisation der Einschreibung, über die die Person die Lektion liest
  -- (wie fn_warmup_erledigt_setzen, 0076); aktive vor abgeschlossenen.
  select e.organisation_id into v_org
  from lesson l
  join course c on c.id = l.course_id
  left join module m on m.id = c.module_id
  join cohort co on co.programme_id = coalesce(c.programme_id, m.programme_id)
  join enrolment e on e.cohort_id = co.id
  where l.id = p_lesson
    and e.learner_id = auth.uid()
    and e.status in ('aktiv', 'abgeschlossen')
  order by (e.status = 'aktiv') desc, e.created_at
  limit 1;

  select coalesce(max(nummer), 0) + 1 into v_nummer from pruefung_durchgang
  where learner_id = auth.uid() and pruefung_id = v_pruefung.id;

  insert into pruefung_durchgang (organisation_id, learner_id, pruefung_id, nummer, anzahl_fragen)
  values (v_org, auth.uid(), v_pruefung.id, v_nummer, v_anzahl)
  returning id into v_id;

  insert into pruefung_durchgang_frage (organisation_id, durchgang_id, position, frage_id, optionen_reihenfolge)
  select v_org, v_id, row_number() over (order by z.zufall), z.id,
         (select array_agg(i::smallint order by random()) from generate_series(1, array_length(z.optionen, 1)) i)
  from (
    select f.id, f.optionen, random() as zufall
    from pruefungsfrage f
    where f.pruefung_id = v_pruefung.id and f.aktiv
    order by random()
    limit v_anzahl
  ) z;

  return v_id;
end;
$$;

comment on function fn_pruefung_starten(uuid) is
  'SR-105: Startet einen Durchgang (zufällige Fragen, gemischte Optionen) oder gibt den offenen zurück.';

-- Fragen eines eigenen Durchgangs in angezeigter Reihenfolge, ohne Lösung.
-- Rückmeldung (richtige Option, Erklärungen) nur für beantwortete Fragen.
create or replace function fn_pruefung_durchgang_fragen(p_durchgang uuid)
returns table (
  "position" integer,
  frage_id uuid,
  fragetyp text,
  fragetext text,
  optionen jsonb,
  gewaehlte_option smallint,
  richtig boolean,
  richtige_option smallint,
  erklaerung_richtig text,
  erklaerung_gewaehlt text,
  loesungsweg text,
  quelle text
)
language sql
stable
security definer
set search_path = public
as $$
  select df.position,
         f.id,
         f.fragetyp,
         f.fragetext,
         (select jsonb_agg(jsonb_build_object('nr', o.nr, 'text', f.optionen[o.nr]) order by o.ord)
            from unnest(df.optionen_reihenfolge) with ordinality as o(nr, ord)),
         a.gewaehlte_option,
         a.richtig,
         case when a.id is not null then f.richtige_option end,
         case when a.id is not null then f.erklaerungen[f.richtige_option] end,
         case when a.id is not null and not a.richtig then f.erklaerungen[a.gewaehlte_option] end,
         case when a.id is not null then f.loesungsweg end,
         case when a.id is not null then f.quelle end
  from pruefung_durchgang d
  join pruefung_durchgang_frage df on df.durchgang_id = d.id
  join pruefungsfrage f on f.id = df.frage_id
  left join pruefung_antwort a on a.durchgang_id = d.id and a.frage_id = f.id
  where d.id = p_durchgang
    and d.learner_id = auth.uid()
  order by df.position;
$$;

comment on function fn_pruefung_durchgang_fragen(uuid) is
  'SR-105: Fragen eines eigenen Durchgangs (gemischte Optionen mit ihrem Index), Lösung und Erklärungen nur nach der Antwort.';

-- Eine Frage beantworten. Gibt die Rückmeldung zurück; ist es die letzte
-- offene Frage, wird der Durchgang ausgewertet und bei Bestehen die Lektion
-- abgeschlossen.
create or replace function fn_pruefung_antworten(p_durchgang uuid, p_frage uuid, p_option smallint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_d pruefung_durchgang%rowtype;
  v_f pruefungsfrage%rowtype;
  v_richtig boolean;
  v_offen int;
  v_anzahl_richtig int;
  v_bestanden boolean;
  v_gewertet boolean;
  v_lesson uuid;
begin
  if auth.uid() is null then
    raise exception 'Nicht angemeldet' using errcode = '42501';
  end if;

  select * into v_d from pruefung_durchgang
  where id = p_durchgang and learner_id = auth.uid()
  for update;
  if v_d.id is null then
    raise exception 'Durchgang nicht gefunden' using errcode = 'P0002';
  end if;
  if v_d.abgeschlossen_am is not null then
    raise exception 'Durchgang ist schon abgeschlossen' using errcode = '22023';
  end if;

  select f.* into v_f
  from pruefung_durchgang_frage df
  join pruefungsfrage f on f.id = df.frage_id
  where df.durchgang_id = v_d.id and df.frage_id = p_frage;
  if v_f.id is null then
    raise exception 'Frage gehört nicht zu diesem Durchgang' using errcode = 'P0002';
  end if;
  if p_option is null or p_option < 1 or p_option > array_length(v_f.optionen, 1) then
    raise exception 'Ungültige Option' using errcode = '22023';
  end if;
  if exists (select 1 from pruefung_antwort where durchgang_id = v_d.id and frage_id = p_frage) then
    raise exception 'Frage ist schon beantwortet' using errcode = '23505';
  end if;

  v_richtig := p_option = v_f.richtige_option;
  insert into pruefung_antwort (organisation_id, learner_id, durchgang_id, frage_id, gewaehlte_option, richtig)
  values (v_d.organisation_id, auth.uid(), v_d.id, p_frage, p_option, v_richtig);

  select count(*) into v_offen
  from pruefung_durchgang_frage df
  where df.durchgang_id = v_d.id
    and not exists (select 1 from pruefung_antwort a where a.durchgang_id = v_d.id and a.frage_id = df.frage_id);

  if v_offen = 0 then
    select count(*) filter (where richtig) into v_anzahl_richtig
    from pruefung_antwort where durchgang_id = v_d.id;
    v_bestanden := v_anzahl_richtig * 10 >= 7 * v_d.anzahl_fragen;
    v_gewertet := not exists (
                    select 1 from pruefung_durchgang
                    where learner_id = auth.uid() and pruefung_id = v_d.pruefung_id
                      and gewertet and bestanden)
                  and (select count(*) from pruefung_durchgang
                       where learner_id = auth.uid() and pruefung_id = v_d.pruefung_id and gewertet) < 3;

    update pruefung_durchgang
       set abgeschlossen_am = now(), richtig = v_anzahl_richtig,
           gewertet = v_gewertet, bestanden = v_bestanden
     where id = v_d.id;

    if v_gewertet and v_bestanden then
      select lesson_id into v_lesson from pruefung where id = v_d.pruefung_id;
      insert into unit_progress (organisation_id, learner_id, lesson_id, status, abgeschlossen_am)
      values (v_d.organisation_id, auth.uid(), v_lesson, 'abgeschlossen', now())
      on conflict (learner_id, lesson_id) do update
        set status = 'abgeschlossen', abgeschlossen_am = coalesce(unit_progress.abgeschlossen_am, now())
        where unit_progress.status <> 'abgeschlossen';
    end if;
  end if;

  return jsonb_build_object(
    'richtig', v_richtig,
    'richtige_option', v_f.richtige_option,
    'erklaerung_richtig', v_f.erklaerungen[v_f.richtige_option],
    'erklaerung_gewaehlt', case when v_richtig then null else v_f.erklaerungen[p_option] end,
    'loesungsweg', v_f.loesungsweg,
    'quelle', v_f.quelle,
    'durchgang_abgeschlossen', v_offen = 0
  );
end;
$$;

comment on function fn_pruefung_antworten(uuid, uuid, smallint) is
  'SR-100/SR-105: Speichert eine Antwort (unveränderlich), gibt die Rückmeldung zurück, wertet nach der letzten Frage '
  'den Durchgang aus und schließt bei Bestehen die Lektion ab (unit_progress).';

revoke execute on function fn_pruefung_starten(uuid), fn_pruefung_durchgang_fragen(uuid),
  fn_pruefung_antworten(uuid, uuid, smallint) from public, anon;
grant execute on function fn_pruefung_starten(uuid), fn_pruefung_durchgang_fragen(uuid),
  fn_pruefung_antworten(uuid, uuid, smallint) to authenticated;
