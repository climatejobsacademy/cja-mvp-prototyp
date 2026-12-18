-- 0102_pruefungstrainer.sql
-- Prüfungstrainer (SR-118, Entscheidungen 16.12.2026): Lernende üben täglich
-- etwa 10 Minuten mit den Prüfungsfragen der Lektionen, die laut Stundenplan
-- schon dran waren. Eine Runde hat bis zu 10 Fragen, zuerst die zum
-- Wiederholen, dann neue. Rückmeldung mit Erklärung sofort nach jeder Antwort.
--
-- Entwurfsentscheidungen:
--   - Keine Kopie: Die Fragen kommen aus pruefungsfrage (0077), wie beim
--     Wissens-Check (0088).
--   - Pool: aktive Fragen der veröffentlichten Lektionen, die im Stundenplan
--     der Kohorte (oder der Person) als Selbstlern-Termin bis heute stehen.
--     Entscheidung 16.12.2026: ab dem Tag der Lektion, nicht erst nach dem
--     eigenen Abschlusstest. Damit kann man vor einem Wiederholungsdurchgang
--     alle Fragen der Lektion üben; das ist gewollt.
--   - Sichtbar je Kohorte ab einem Datum (cohort.pruefungstrainer_ab); ohne
--     Datum gibt es keinen Pool. Pilotkohorte: ab 15.01.2027 (per SQL setzen).
--   - „Sicher“ = die letzten zwei Antworten auf die Frage waren richtig.
--     „Zum Wiederholen“ = mindestens eine falsche Antwort und noch nicht
--     wieder sicher. Antworten aus dem Abschlusstest (pruefung_antwort) zählen
--     mit, Antworten aus dem Wissens-Check nicht (feste Auswahl, Üben in der
--     Lektion).
--   - Trainingsantworten zählen nicht für Abschlusstest, Durchgänge oder
--     Kompetenzen und sind unveränderlich. Übungsdaten, kein Nachweis: Fällt
--     eine Frage aus dem Pool, fallen ihre Antworten mit (on delete cascade).
--   - Heute = Kalendertag in Europe/Berlin. Ein Wunschdatum (p_heute, für den
--     Trick ?now= beim Testen) gilt nur, wenn in privat.schalter der Eintrag
--     'pruefungstrainer_testdatum' an ist; den gibt es nur auf Staging, nie auf
--     Production. Sonst wird p_heute ignoriert, damit niemand Fragen künftiger
--     Lektionen abruft.
--   - Lesen nur die Person selbst und AfCJ admin (Datensparsamkeit wie 0088);
--     Trainer:innen sehen im ersten Schritt nichts davon. Schreiben nur über
--     die Funktionen.
--
-- Rein additiv: eine Spalte, drei Tabellen (eine davon privat.schalter), drei
-- interne und vier öffentliche Funktionen.

alter table cohort add column pruefungstrainer_ab date;

comment on column cohort.pruefungstrainer_ab is
  'SR-118: Ab diesem Tag (Europe/Berlin) ist der Prüfungstrainer für die Kohorte sichtbar; null = aus. Per SQL setzen.';

-- ------------------------------------------------------------
-- Tabellen
-- ------------------------------------------------------------
create table pruefungstraining_runde (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  organisation_id uuid not null references organisation (id) on delete cascade,
  learner_id uuid not null references person (id) on delete cascade,
  -- Filter, mit dem die Runde gestartet wurde (null = alle Module)
  modul_id uuid references modul (id) on delete set null,
  fragen uuid[] not null check (array_length(fragen, 1) between 1 and 10),
  abgeschlossen_am timestamptz,
  richtig integer,

  constraint pruefungstraining_runde_ergebnis check (
    (abgeschlossen_am is null and richtig is null)
    or (abgeschlossen_am is not null and richtig between 0 and array_length(fragen, 1))
  )
);

comment on table pruefungstraining_runde is
  'SR-118: Eine Runde im Prüfungstrainer (bis zu 10 Fragen, beim Start festgelegt). '
  'Abgeschlossen, sobald jede Frage beantwortet ist.';

create index pruefungstraining_runde_learner_idx on pruefungstraining_runde (learner_id, created_at);

create trigger set_updated_at before update on pruefungstraining_runde
  for each row execute function set_updated_at();

create table pruefungstraining_antwort (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),

  organisation_id uuid not null references organisation (id) on delete cascade,
  learner_id uuid not null references person (id) on delete cascade,
  runde_id uuid not null references pruefungstraining_runde (id) on delete cascade,
  frage_id uuid not null references pruefungsfrage (id) on delete cascade,
  gewaehlte_option smallint not null check (gewaehlte_option >= 1),
  richtig boolean not null,

  unique (runde_id, frage_id)
);

comment on table pruefungstraining_antwort is
  'SR-118: Eine Antwort im Prüfungstrainer; unveränderlich. Zählt nicht für Abschlusstest, Durchgänge oder Kompetenzen.';

create index pruefungstraining_antwort_learner_idx on pruefungstraining_antwort (learner_id, frage_id, created_at);
create index pruefungstraining_antwort_frage_idx on pruefungstraining_antwort (frage_id);

create or replace function fn_pruefungstraining_antwort_unveraenderlich()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  raise exception 'SR-118: pruefungstraining_antwort ist unveränderlich'
    using errcode = 'insufficient_privilege';
end;
$$;

create trigger unveraenderlich before update on pruefungstraining_antwort
  for each row execute function fn_pruefungstraining_antwort_unveraenderlich();

alter table pruefungstraining_runde enable row level security;
alter table pruefungstraining_antwort enable row level security;

create policy pruefungstraining_runde_eigene on pruefungstraining_runde
  for select to authenticated
  using (learner_id = auth.uid());

create policy pruefungstraining_runde_admin_all on pruefungstraining_runde
  for all to authenticated
  using (privat.fn_is_afcj_admin())
  with check (privat.fn_is_afcj_admin());

create policy pruefungstraining_antwort_eigene on pruefungstraining_antwort
  for select to authenticated
  using (learner_id = auth.uid());

create policy pruefungstraining_antwort_admin_all on pruefungstraining_antwort
  for all to authenticated
  using (privat.fn_is_afcj_admin())
  with check (privat.fn_is_afcj_admin());

-- ------------------------------------------------------------
-- Interne Funktionen (nicht für authenticated ausführbar)
-- ------------------------------------------------------------

-- Pool einer Person an einem Tag: je Frage die Lektion, das Modul, die
-- Organisation der Einschreibung und der erste Tag, an dem die Lektion dran war.
create or replace function privat.fn_pruefungstrainer_pool(p_learner uuid, p_heute date)
returns table (frage_id uuid, lesson_id uuid, modul_id uuid, organisation_id uuid, datum date)
language sql
stable
set search_path = public, privat
as $$
  select distinct on (f.id) f.id, l.id, w.modul_id, e.organisation_id, se.datum
  from enrolment e
  join cohort co on co.id = e.cohort_id
  join schedule_entry se
    on (se.cohort_id = co.id or se.enrolment_id = e.id)
   and se.art = 'asynchron'
   and se.datum <= p_heute
  join lesson l on l.id = se.lesson_id and l.status = 'published'
  join course c on c.id = l.course_id
  left join module w on w.id = c.module_id -- Woche; das Modul steht in w.modul_id
  join pruefung p on p.lesson_id = l.id
  join pruefungsfrage f on f.pruefung_id = p.id and f.aktiv
  where e.learner_id = p_learner
    and e.status = 'aktiv'
    and co.pruefungstrainer_ab is not null
    and co.pruefungstrainer_ab <= p_heute
    and privat.fn_lektion_programm(l.id) = co.programme_id
  order by f.id, se.datum, e.created_at;
$$;

-- Stand je Frage im Pool: Anzahl Antworten (Abschlusstest und Training),
-- sicher, zum Wiederholen, letzte Antwort.
create or replace function privat.fn_pruefungstrainer_fragestand(p_learner uuid, p_heute date)
returns table (
  frage_id uuid, lesson_id uuid, modul_id uuid, organisation_id uuid, datum date,
  antworten integer, sicher boolean, wiederholen boolean, zuletzt timestamptz
)
language sql
stable
set search_path = public, privat
as $$
  with pool as (
    select * from privat.fn_pruefungstrainer_pool(p_learner, p_heute)
  ),
  alle as (
    select a.frage_id, a.richtig, a.created_at
      from pruefung_antwort a
     where a.learner_id = p_learner and a.frage_id in (select frage_id from pool)
    union all
    select t.frage_id, t.richtig, t.created_at
      from pruefungstraining_antwort t
     where t.learner_id = p_learner and t.frage_id in (select frage_id from pool)
  )
  select p.frage_id, p.lesson_id, p.modul_id, p.organisation_id, p.datum,
         coalesce(s.anzahl, 0),
         coalesce(s.sicher, false),
         coalesce(s.falsch_gehabt, false) and not coalesce(s.sicher, false),
         s.zuletzt
  from pool p
  left join lateral (
    select count(*)::int as anzahl,
           (count(*) filter (where x.rn <= 2) = 2 and bool_and(x.richtig) filter (where x.rn <= 2)) as sicher,
           bool_or(not x.richtig) as falsch_gehabt,
           max(x.created_at) as zuletzt
    from (
      select al.richtig, al.created_at, row_number() over (order by al.created_at desc) as rn
      from alle al
      where al.frage_id = p.frage_id
    ) x
  ) s on true;
$$;

revoke all on function privat.fn_pruefungstrainer_pool(uuid, date) from public, anon, authenticated;
revoke all on function privat.fn_pruefungstrainer_fragestand(uuid, date) from public, anon, authenticated;

-- Schalter für Testumgebungen (nur per SQL, nur auf Staging). Ohne Zeile: aus.
create table privat.schalter (
  name text primary key,
  an boolean not null default false,
  geaendert_am timestamptz not null default now()
);
alter table privat.schalter enable row level security;
revoke all on table privat.schalter from public, anon, authenticated;
comment on table privat.schalter is
  'Schalter für Testumgebungen, nur per SQL. pruefungstrainer_testdatum = an: der Prüfungstrainer übernimmt '
  'das Datum aus ?now= (nur Staging, nie Production).';

-- Heute für den Prüfungstrainer: Berlin, oder das Wunschdatum, wenn der Testschalter an ist.
create or replace function privat.fn_pruefungstrainer_heute(p_wunsch date)
returns date
language sql
stable
set search_path = public, privat
as $$
  select case
    when p_wunsch is not null
     and exists (select 1 from privat.schalter where name = 'pruefungstrainer_testdatum' and an)
    then p_wunsch
    else (now() at time zone 'Europe/Berlin')::date
  end;
$$;
revoke all on function privat.fn_pruefungstrainer_heute(date) from public, anon, authenticated;

-- ------------------------------------------------------------
-- Öffentliche Funktionen
-- ------------------------------------------------------------

-- Stand für Home, Stundenplan und Trainer-Seite. p_modul = null: alle Module.
create or replace function fn_pruefungstrainer_stand(p_modul uuid default null, p_heute date default null)
returns jsonb
language sql
stable
security definer
set search_path = public, privat
as $$
  with stand as (
    select * from privat.fn_pruefungstrainer_fragestand(auth.uid(), privat.fn_pruefungstrainer_heute(p_heute))
  ),
  gefiltert as (
    select * from stand where p_modul is null or modul_id = p_modul
  )
  select jsonb_build_object(
    'sichtbar', exists (select 1 from stand),
    'gesamt', (select count(*) from gefiltert),
    'sicher', (select count(*) from gefiltert where sicher),
    'wiederholen', (select count(*) from gefiltert where wiederholen),
    'aktuelles_modul', (select modul_id from stand order by datum desc, modul_id nulls last limit 1),
    'module', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'gesamt', g.anzahl) order by m.reihenfolge)
      from (select modul_id, count(*) as anzahl from stand where modul_id is not null group by modul_id) g
      join modul m on m.id = g.modul_id
    ), '[]'::jsonb),
    'runde_heute', exists (
      select 1 from pruefungstraining_runde r
      where r.learner_id = auth.uid()
        and r.abgeschlossen_am is not null
        and (r.abgeschlossen_am at time zone 'Europe/Berlin')::date = (now() at time zone 'Europe/Berlin')::date
    )
  )
  where auth.uid() is not null;
$$;

comment on function fn_pruefungstrainer_stand(uuid, date) is
  'SR-118: Stand im Prüfungstrainer der angemeldeten Person (sichtbar, gesamt, sicher, wiederholen, Module, '
  'Runde heute). Ohne Pool ist sichtbar = false.';

-- Tage (Europe/Berlin), an denen die Person eine Runde abgeschlossen hat; für den Stundenplan.
create or replace function fn_pruefungstrainer_tage(p_von date, p_bis date)
returns setof date
language sql
stable
security definer
set search_path = public
as $$
  select distinct (r.abgeschlossen_am at time zone 'Europe/Berlin')::date
  from pruefungstraining_runde r
  where r.learner_id = auth.uid()
    and r.abgeschlossen_am is not null
    and p_bis - p_von between 0 and 62
    and (r.abgeschlossen_am at time zone 'Europe/Berlin')::date between p_von and p_bis
  order by 1;
$$;

comment on function fn_pruefungstrainer_tage(date, date) is
  'SR-118: Tage mit abgeschlossener Runde der angemeldeten Person im Zeitraum (höchstens 63 Tage).';

-- Neue Runde: bis zu 10 Fragen, zuerst zum Wiederholen (älteste zuerst), dann
-- neue (zufällig), dann begonnene, zuletzt sichere (älteste zuerst). Ohne Lösung.
create or replace function fn_pruefungstrainer_runde_starten(p_modul uuid default null, p_heute date default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, privat
as $$
declare
  v_fragen uuid[];
  v_org uuid;
  v_runde uuid;
begin
  if auth.uid() is null then
    raise exception 'Nicht angemeldet' using errcode = '42501';
  end if;

  select array_agg(a.frage_id order by a.rang, a.zuletzt nulls first, a.zufall), min(a.organisation_id::text)::uuid
    into v_fragen, v_org
  from (
    select s.frage_id, s.organisation_id, s.zuletzt, random() as zufall,
           case when s.wiederholen then 1
                when s.antworten = 0 then 2
                when not s.sicher then 3
                else 4 end as rang
    from privat.fn_pruefungstrainer_fragestand(auth.uid(), privat.fn_pruefungstrainer_heute(p_heute)) s
    where p_modul is null or s.modul_id = p_modul
    order by rang, s.zuletzt nulls first, zufall
    limit 10
  ) a;

  if v_fragen is null then
    raise exception 'Keine Fragen im Prüfungstrainer' using errcode = 'P0002';
  end if;

  insert into pruefungstraining_runde (organisation_id, learner_id, modul_id, fragen)
  values (v_org, auth.uid(), p_modul, v_fragen)
  returning id into v_runde;

  return jsonb_build_object(
    'runde_id', v_runde,
    'fragen', (
      select jsonb_agg(jsonb_build_object(
               'position', q.pos,
               'frage_id', f.id,
               'programme_id', f.programme_id, -- Pfad der Bilder (pruefungen/<programm>/...)
               'fragetyp', f.fragetyp,
               'fragetext', f.fragetext,
               'bild', f.bild,
               'bild_alt', f.bild_alt,
               'bild_quelle', f.bild_quelle,
               'optionen', (select jsonb_agg(jsonb_build_object(
                                 'nr', o.nr, 'text', f.optionen[o.nr],
                                 'bild', f.optionen_bild[o.nr], 'bild_alt', f.optionen_bild_alt[o.nr],
                                 'bild_quelle', f.optionen_bild_quelle[o.nr])
                               order by o.nr)
                            from generate_series(1, array_length(f.optionen, 1)) as o(nr))
             ) order by q.pos)
      from unnest(v_fragen) with ordinality as q(frage_id, pos)
      join pruefungsfrage f on f.id = q.frage_id
    )
  );
end;
$$;

comment on function fn_pruefungstrainer_runde_starten(uuid, date) is
  'SR-118: startet eine Runde mit bis zu 10 Fragen aus dem eigenen Pool (zuerst zum Wiederholen, dann neue) '
  'und gibt die Fragen ohne Lösung zurück.';

-- Antwort auswerten, speichern und Rückmeldung zurückgeben; schließt die Runde
-- nach der letzten Frage ab.
create or replace function fn_pruefungstrainer_antworten(p_runde uuid, p_frage uuid, p_option smallint)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_r pruefungstraining_runde%rowtype;
  v_f pruefungsfrage%rowtype;
  v_richtig boolean;
  v_beantwortet integer;
  v_richtig_gesamt integer;
begin
  if auth.uid() is null then
    raise exception 'Nicht angemeldet' using errcode = '42501';
  end if;

  select * into v_r from pruefungstraining_runde where id = p_runde for update;
  if not found or v_r.learner_id <> auth.uid() then
    raise exception 'Runde nicht gefunden' using errcode = 'P0002';
  end if;
  if v_r.abgeschlossen_am is not null then
    raise exception 'Runde ist schon abgeschlossen' using errcode = '22023';
  end if;
  if not (p_frage = any (v_r.fragen)) then
    raise exception 'Frage gehört nicht zur Runde' using errcode = 'P0002';
  end if;
  if exists (select 1 from pruefungstraining_antwort where runde_id = p_runde and frage_id = p_frage) then
    raise exception 'Frage ist schon beantwortet' using errcode = '23505';
  end if;

  select * into v_f from pruefungsfrage where id = p_frage;
  if not found then
    raise exception 'Frage nicht gefunden' using errcode = 'P0002';
  end if;
  if p_option is null or p_option < 1 or p_option > array_length(v_f.optionen, 1) then
    raise exception 'Ungültige Option' using errcode = '22023';
  end if;

  v_richtig := p_option = v_f.richtige_option;

  insert into pruefungstraining_antwort (organisation_id, learner_id, runde_id, frage_id, gewaehlte_option, richtig)
  values (v_r.organisation_id, auth.uid(), p_runde, p_frage, p_option, v_richtig);

  select count(*), count(*) filter (where richtig)
    into v_beantwortet, v_richtig_gesamt
  from pruefungstraining_antwort where runde_id = p_runde;

  if v_beantwortet = array_length(v_r.fragen, 1) then
    update pruefungstraining_runde
       set abgeschlossen_am = now(), richtig = v_richtig_gesamt
     where id = p_runde;
  end if;

  return jsonb_build_object(
    'richtig', v_richtig,
    'richtige_option', v_f.richtige_option,
    'erklaerung_richtig', v_f.erklaerungen[v_f.richtige_option],
    'erklaerung_gewaehlt', case when v_richtig then null else v_f.erklaerungen[p_option] end,
    'loesungsweg', v_f.loesungsweg,
    'quelle', v_f.quelle,
    'runde_fertig', v_beantwortet = array_length(v_r.fragen, 1),
    'beantwortet', v_beantwortet,
    'richtig_gesamt', v_richtig_gesamt,
    'anzahl', array_length(v_r.fragen, 1)
  );
end;
$$;

comment on function fn_pruefungstrainer_antworten(uuid, uuid, smallint) is
  'SR-118: wertet eine Antwort in einer eigenen, offenen Runde aus, speichert sie und gibt Rückmeldung '
  'und Erklärungen zurück. Kein Abschlusstest, kein Kompetenznachweis.';

revoke execute on function
  fn_pruefungstrainer_stand(uuid, date),
  fn_pruefungstrainer_tage(date, date),
  fn_pruefungstrainer_runde_starten(uuid, date),
  fn_pruefungstrainer_antworten(uuid, uuid, smallint)
from public, anon;
grant execute on function
  fn_pruefungstrainer_stand(uuid, date),
  fn_pruefungstrainer_tage(date, date),
  fn_pruefungstrainer_runde_starten(uuid, date),
  fn_pruefungstrainer_antworten(uuid, uuid, smallint)
to authenticated;
