-- 0083_uebung.sql
-- SR-114, SR-115: Interaktive Übungen als Abschnitte einer Selbstlern-Lektion.
-- Eine Übung (uebung) hat ein Format und eine oder mehrere Stationen
-- (uebung_station), jede mit eigenem theoretischem Teilschritt (competency_step,
-- Kennung seit 0082). Jeder
-- Versuch an einer Station ist eine unveränderliche Zeile (uebung_versuch,
-- SR-100), ebenso jedes Anzeigen der Lösung (uebung_loesung_gezeigt).
--
-- Entwurfsentscheidungen (07.12.2026):
--   - uebung und uebung_station sind Curriculum (AfCJ-eigen) wie pruefungsfrage
--     (0077): keine organisation_id, Schreiben nur AfCJ admin über den Import.
--     Kennung (Übungs-ID, Stations-ID aus der Excel) eindeutig je Programm und
--     stabil über Importe; die Station ist darüber direkt ansteuerbar.
--   - Lernende lesen uebung_station NICHT direkt, sonst stünde die Lösung in der
--     API. Inhalte kommen über fn_uebungen_lektion (ohne Lösung), Antworten über
--     fn_uebung_antworten (Auswertung in der Datenbank, nicht im Browser), die
--     Lösung nur über fn_uebung_loesung_zeigen. So ist „richtig“ verlässlich
--     für spätere Empfehlungen je Teilschritt.
--   - Rückmeldung (SR-115, geändert 07.12.2026): nach jeder Antwort, richtig
--     oder falsch, die Erklärung, wenn eine importiert wurde (optional); ohne
--     Erklärung zeigt die App einen Standardtext. Die Lösung gibt es über
--     „Lösung zeigen“ ab dem zweiten Fehlversuch; das Anzeigen wird gespeichert,
--     jeder spätere Versuch trägt loesung_vorher_gesehen.
--   - Wiederholen: beliebig oft; alle Versuche bleiben gespeichert.
--   - Formate und Antworten:
--       beschriften, schaltplan, zuordnen, lueckentext: Auswahl aus einer Liste
--         (antwort {"wert": "..."}, loesung {"wert": "..."})
--       fehler: Stelle im Bild antippen (antwort {"x": 0..100, "y": 0..100},
--         loesung {"x", "y", "r"} in Prozent der Bildbreite bzw. -höhe)
--       reihenfolge: Schritte ordnen (antwort und loesung {"reihenfolge": [...]})
--     Die Form von aufgabe, loesung und optionen prüft der Import
--     (scripts/import-plan/uebungen.mjs); die Datenbank prüft nur Grundformen.
--   - Übungen zählen nicht für den Abschluss der Lektion (SR-114); unit_progress
--     bleibt unberührt.
--   - AfCJ admin (Team-Vorschau, ohne Einschreibung) bekommt Inhalte und
--     Auswertung, gespeichert wird nur mit Einschreibung.
--   - Bilder im privaten Bucket uebung-bilder unter "<lesson_id>/<datei>"
--     (PNG, JPEG, WebP, 2 MB, kein SVG wie fachsprache-bilder, 0051).
--
-- Rein additiv: neue Tabellen, Funktionen, ein Bucket mit Policies.

-- ============================================================
-- uebung
-- ============================================================
create table uebung (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  programme_id uuid not null references programme (id) on delete cascade,
  kennung text not null check (kennung ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$'),
  lesson_id uuid not null references lesson (id) on delete cascade,
  -- Reihenfolge der Abschnitte in der Lektion (SR-114)
  position integer not null check (position >= 1),
  format text not null check (format in ('beschriften', 'fehler', 'reihenfolge', 'zuordnen', 'lueckentext', 'schaltplan')),
  titel text not null check (btrim(titel) <> ''),
  anleitung text,
  bild text check (bild is null or bild ~ '^[A-Za-z0-9][A-Za-z0-9._ -]{0,119}\.(png|jpe?g|webp)$'),
  bild_alt text,
  bild_quelle text check (bild_quelle is null or (btrim(bild_quelle) <> '' and char_length(bild_quelle) <= 300)),
  -- nur Lückentext: Text mit Platzhaltern {Stations-ID}
  lueckentext text,
  -- Auswahlliste für Formate mit Auswahl: [{"wert": "...", "bild": "datei.png"?}]
  optionen jsonb,
  -- nicht mehr in der Excel; bleibt für die Auswertung
  aktiv boolean not null default true,

  constraint uebung_bild_alt check ((bild is null) = (bild_alt is null) and (bild_alt is null or btrim(bild_alt) <> '')),
  constraint uebung_bild_quelle_mit_bild check (bild_quelle is null or bild is not null),
  constraint uebung_bild_noetig check (format not in ('beschriften', 'fehler', 'schaltplan') or bild is not null),
  constraint uebung_lueckentext check ((format = 'lueckentext') = (lueckentext is not null) and (lueckentext is null or btrim(lueckentext) <> '')),
  constraint uebung_optionen check (
    (format in ('beschriften', 'schaltplan', 'zuordnen', 'lueckentext'))
      = (optionen is not null and jsonb_typeof(optionen) = 'array' and jsonb_array_length(optionen) >= 2)
  ),

  unique (programme_id, kennung)
);

comment on table uebung is
  'SR-114/SR-115: Interaktive Übung als Abschnitt einer Selbstlern-Lektion (Import, Kennung = Übungs-ID). '
  'Zählt nicht für den Abschluss der Lektion.';

create index uebung_lesson_idx on uebung (lesson_id, position);

create trigger set_updated_at before update on uebung
  for each row execute function set_updated_at();

-- ============================================================
-- uebung_station
-- ============================================================
create table uebung_station (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  programme_id uuid not null references programme (id) on delete cascade,
  kennung text not null check (kennung ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$'),
  uebung_id uuid not null references uebung (id) on delete cascade,
  teilschritt_id uuid not null references competency_step (id) on delete restrict,
  position integer not null check (position >= 1),
  -- sichtbar für Lernende (z. B. Zielpunkt, Aufgabe, gemischte Schritte)
  aufgabe jsonb not null check (jsonb_typeof(aufgabe) = 'object'),
  -- nur über fn_uebung_antworten und fn_uebung_loesung_zeigen
  loesung jsonb not null check (jsonb_typeof(loesung) = 'object'),
  -- optional; ohne Erklärung zeigt die App einen Standardtext
  erklaerung text check (erklaerung is null or btrim(erklaerung) <> ''),
  aktiv boolean not null default true,

  unique (programme_id, kennung)
);

comment on table uebung_station is
  'SR-115: Station einer Übung mit eigenem Teilschritt (Import, Kennung = Stations-ID). '
  'Für Lernende nicht direkt lesbar; Zugriff nur über fn_uebungen_lektion, fn_uebung_antworten, fn_uebung_loesung_zeigen.';

create index uebung_station_uebung_idx on uebung_station (uebung_id, position);
create index uebung_station_teilschritt_idx on uebung_station (teilschritt_id);

create trigger set_updated_at before update on uebung_station
  for each row execute function set_updated_at();

-- Übung gehört zum Programm ihrer Lektion; Station zum Programm ihrer Übung,
-- ihr Teilschritt ist theoretisch und gehört zum selben Programm.
create or replace function fn_uebung_pruefen()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if fn_lektion_programm(new.lesson_id) is distinct from new.programme_id then
    raise exception 'Übung gehört zu einem anderen Programm als ihre Lektion'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger uebung_pruefen before insert or update on uebung
  for each row execute function fn_uebung_pruefen();

create or replace function fn_uebung_station_pruefen()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_u uebung%rowtype;
begin
  select * into v_u from uebung where id = new.uebung_id;
  if v_u.programme_id is distinct from new.programme_id then
    raise exception 'Station gehört zu einem anderen Programm als ihre Übung'
      using errcode = '23514';
  end if;
  if (select typ from competency_step where id = new.teilschritt_id) is distinct from 'theoretisch'
     or not fn_teilschritt_im_programm(new.teilschritt_id, new.programme_id) then
    raise exception 'Teilschritt der Station ist nicht theoretisch oder gehört zu einem anderen Programm'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger uebung_station_pruefen before insert or update on uebung_station
  for each row execute function fn_uebung_station_pruefen();

-- ============================================================
-- uebung_versuch, uebung_loesung_gezeigt
-- ============================================================
create table uebung_versuch (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  organisation_id uuid not null references organisation (id) on delete cascade,
  learner_id uuid not null references person (id) on delete cascade,
  station_id uuid not null references uebung_station (id) on delete restrict,
  -- Teilschritt der Station zum Zeitpunkt des Versuchs (die Station lässt sich
  -- später einem anderen Teilschritt zuordnen; die Auswertung bleibt verlässlich)
  teilschritt_id uuid not null references competency_step (id) on delete restrict,
  nummer integer not null check (nummer >= 1),
  antwort jsonb not null check (jsonb_typeof(antwort) = 'object'),
  richtig boolean not null,
  loesung_vorher_gesehen boolean not null,

  unique (learner_id, station_id, nummer)
);

comment on table uebung_versuch is
  'SR-100/SR-115: Ein Versuch an einer Station; unveränderlich. nummer zählt je Person und Station ab 1; '
  'loesung_vorher_gesehen, wenn die Person die Lösung vorher angezeigt hat. Erzeugt keinen Kompetenznachweis.';

create index uebung_versuch_station_idx on uebung_versuch (station_id);
create index uebung_versuch_teilschritt_idx on uebung_versuch (teilschritt_id);

create table uebung_loesung_gezeigt (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  organisation_id uuid not null references organisation (id) on delete cascade,
  learner_id uuid not null references person (id) on delete cascade,
  station_id uuid not null references uebung_station (id) on delete restrict
);

comment on table uebung_loesung_gezeigt is
  'SR-115: Die Person hat die Lösung einer Station angezeigt (je Mal eine Zeile); unveränderlich.';

create index uebung_loesung_gezeigt_idx on uebung_loesung_gezeigt (learner_id, station_id);

create or replace function fn_uebung_protokoll_unveraenderlich()
returns trigger
language plpgsql
as $$
begin
  raise exception 'SR-100: Versuche und angezeigte Lösungen sind unveränderlich -- ein neuer Versuch ist eine neue Zeile'
    using errcode = 'insufficient_privilege';
end;
$$;

create trigger unveraenderlich before update on uebung_versuch
  for each row execute function fn_uebung_protokoll_unveraenderlich();
create trigger unveraenderlich before update on uebung_loesung_gezeigt
  for each row execute function fn_uebung_protokoll_unveraenderlich();

-- Station mit Versuchen: Aufgabe und Lösung bleiben fest (neue Stations-ID nötig);
-- Erklärung, Position und Teilschritt bleiben korrigierbar.
create or replace function fn_uebung_station_inhalt_fest()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if (new.aufgabe, new.loesung) is distinct from (old.aufgabe, old.loesung)
     and exists (select 1 from uebung_versuch v where v.station_id = old.id) then
    raise exception 'SR-115: Station % hat schon Versuche; inhaltliche Änderung nur mit neuer Stations-ID', old.kennung
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger uebung_station_inhalt_fest before update on uebung_station
  for each row execute function fn_uebung_station_inhalt_fest();

-- ============================================================
-- Hilfen
-- ============================================================

-- Organisation der Einschreibung, über die die eingeloggte Person die Lektion
-- liest (wie fn_pruefung_starten, 0077); aktive vor abgeschlossenen. null ohne
-- Einschreibung.
create or replace function fn_lektion_einschreibung_org(p_lesson uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select e.organisation_id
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
$$;

-- Versuche einer Person an einer Station: sichtbar für Trainer:innen mit
-- eigenem Termin in einer Kohorte der Person im Programm der Übung (SR-100).
create or replace function fn_trainer_sieht_uebung(p_learner uuid, p_station uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from uebung_station s
    join uebung u on u.id = s.uebung_id
    join enrolment e on e.learner_id = p_learner
    join cohort co on co.id = e.cohort_id
    where s.id = p_station
      and co.programme_id = u.programme_id
      and e.cohort_id in (select fn_trainer_kohorten_ids())
  );
$$;

comment on function fn_trainer_sieht_uebung(uuid, uuid) is
  'SR-100: true, wenn die eingeloggte Trainer:in einen eigenen Termin in einer Kohorte hat, in der die Person '
  'eingeschrieben ist und die zum Programm der Übung gehört.';

revoke execute on function fn_lektion_einschreibung_org(uuid), fn_trainer_sieht_uebung(uuid, uuid) from public, anon;
grant execute on function fn_lektion_einschreibung_org(uuid), fn_trainer_sieht_uebung(uuid, uuid) to authenticated;

-- ============================================================
-- Zeilenrechte
-- ============================================================
alter table uebung enable row level security;
alter table uebung_station enable row level security;
alter table uebung_versuch enable row level security;
alter table uebung_loesung_gezeigt enable row level security;

revoke all on uebung, uebung_station, uebung_versuch, uebung_loesung_gezeigt from public, anon, authenticated;
grant select, insert, update, delete on uebung, uebung_station, uebung_versuch, uebung_loesung_gezeigt to authenticated;

-- Übungen (ohne Lösungen) lesen alle, die die Lektion lesen; Stationen nur AfCJ admin.
create policy uebung_lesen on uebung
  for select to authenticated
  using (aktiv and fn_kann_lektion_lesen(lesson_id));

create policy uebung_admin_all on uebung
  for all to authenticated
  using (fn_is_afcj_admin())
  with check (fn_is_afcj_admin());

create policy uebung_station_admin_all on uebung_station
  for all to authenticated
  using (fn_is_afcj_admin())
  with check (fn_is_afcj_admin());

-- Versuche und angezeigte Lösungen: eigene; Trainer:innen ihrer Kohorten; AfCJ admin.
-- Schreiben nur über die Funktionen unten.
create policy uebung_versuch_eigene on uebung_versuch
  for select to authenticated
  using (learner_id = auth.uid());

create policy uebung_versuch_trainer on uebung_versuch
  for select to authenticated
  using (fn_trainer_sieht_uebung(learner_id, station_id));

create policy uebung_versuch_admin_all on uebung_versuch
  for all to authenticated
  using (fn_is_afcj_admin())
  with check (fn_is_afcj_admin());

create policy uebung_loesung_gezeigt_eigene on uebung_loesung_gezeigt
  for select to authenticated
  using (learner_id = auth.uid());

create policy uebung_loesung_gezeigt_trainer on uebung_loesung_gezeigt
  for select to authenticated
  using (fn_trainer_sieht_uebung(learner_id, station_id));

create policy uebung_loesung_gezeigt_admin_all on uebung_loesung_gezeigt
  for all to authenticated
  using (fn_is_afcj_admin())
  with check (fn_is_afcj_admin());

-- ============================================================
-- Funktionen für Lernende
-- ============================================================

-- Alle aktiven Übungen einer lesbaren Lektion in Abschnittsreihenfolge, mit
-- Stationen (ohne Lösung) und dem eigenen Stand je Station.
create or replace function fn_uebungen_lektion(p_lesson uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(
           jsonb_build_object(
             'id', u.id,
             'kennung', u.kennung,
             'position', u.position,
             'format', u.format,
             'titel', u.titel,
             'anleitung', u.anleitung,
             'bild', u.bild,
             'bild_alt', u.bild_alt,
             'bild_quelle', u.bild_quelle,
             'lueckentext', u.lueckentext,
             'optionen', u.optionen,
             'stationen', (
               select coalesce(jsonb_agg(
                        jsonb_build_object(
                          'id', s.id,
                          'kennung', s.kennung,
                          'position', s.position,
                          'aufgabe', s.aufgabe,
                          'versuche', (select count(*) from uebung_versuch v
                                       where v.station_id = s.id and v.learner_id = auth.uid()),
                          'fehlversuche', (select count(*) from uebung_versuch v
                                           where v.station_id = s.id and v.learner_id = auth.uid() and not v.richtig),
                          'zuletzt_richtig', (select v.richtig from uebung_versuch v
                                              where v.station_id = s.id and v.learner_id = auth.uid()
                                              order by v.nummer desc limit 1),
                          'loesung_gesehen', exists (select 1 from uebung_loesung_gezeigt g
                                                     where g.station_id = s.id and g.learner_id = auth.uid())
                        ) order by s.position), '[]'::jsonb)
               from uebung_station s
               where s.uebung_id = u.id and s.aktiv
             )
           ) order by u.position, u.kennung), '[]'::jsonb)
  from uebung u
  where u.lesson_id = p_lesson
    and u.aktiv
    and auth.uid() is not null
    and (fn_kann_lektion_lesen(p_lesson) or fn_is_afcj_admin());
$$;

comment on function fn_uebungen_lektion(uuid) is
  'SR-114/SR-115: Übungen einer lesbaren Lektion mit Stationen ohne Lösung und dem eigenen Stand je Station.';

-- Station einer lesbaren, aktiven Übung, oder Fehler.
create or replace function fn_uebung_station_fuer_mich(p_station uuid)
returns table (station uebung_station, format text, lesson_id uuid)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Nicht angemeldet' using errcode = '42501';
  end if;
  return query
    select s, u.format, u.lesson_id
    from uebung_station s
    join uebung u on u.id = s.uebung_id
    where s.id = p_station and s.aktiv and u.aktiv
      and (fn_kann_lektion_lesen(u.lesson_id) or fn_is_afcj_admin());
  if not found then
    raise exception 'Station nicht gefunden' using errcode = 'P0002';
  end if;
end;
$$;

revoke execute on function fn_uebung_station_fuer_mich(uuid) from public, anon, authenticated;

-- Einen Versuch auswerten und speichern. Gibt richtig, die Erklärung (falls importiert),
-- die Versuchsnummer und ob gespeichert wurde zurück.
create or replace function fn_uebung_antworten(p_station uuid, p_antwort jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_f record;
  v_s uebung_station%rowtype;
  v_format text;
  v_lesson uuid;
  v_org uuid;
  v_richtig boolean;
  v_x numeric;
  v_y numeric;
  v_nummer int;
  v_gesehen boolean;
begin
  select * into v_f from fn_uebung_station_fuer_mich(p_station);
  v_s := v_f.station;
  v_format := v_f.format;
  v_lesson := v_f.lesson_id;

  if p_antwort is null or jsonb_typeof(p_antwort) <> 'object' then
    raise exception 'Ungültige Antwort' using errcode = '22023';
  end if;

  if v_format = 'fehler' then
    if jsonb_typeof(p_antwort -> 'x') is distinct from 'number' or jsonb_typeof(p_antwort -> 'y') is distinct from 'number' then
      raise exception 'Ungültige Antwort' using errcode = '22023';
    end if;
    v_x := (p_antwort ->> 'x')::numeric;
    v_y := (p_antwort ->> 'y')::numeric;
    if v_x < 0 or v_x > 100 or v_y < 0 or v_y > 100 then
      raise exception 'Ungültige Antwort' using errcode = '22023';
    end if;
    v_richtig := sqrt(power(v_x - (v_s.loesung ->> 'x')::numeric, 2) + power(v_y - (v_s.loesung ->> 'y')::numeric, 2))
                 <= (v_s.loesung ->> 'r')::numeric;
    p_antwort := jsonb_build_object('x', v_x, 'y', v_y);
  elsif v_format = 'reihenfolge' then
    if jsonb_typeof(p_antwort -> 'reihenfolge') is distinct from 'array' then
      raise exception 'Ungültige Antwort' using errcode = '22023';
    end if;
    v_richtig := (p_antwort -> 'reihenfolge') = (v_s.loesung -> 'reihenfolge');
    p_antwort := jsonb_build_object('reihenfolge', p_antwort -> 'reihenfolge');
  else
    if jsonb_typeof(p_antwort -> 'wert') is distinct from 'string' then
      raise exception 'Ungültige Antwort' using errcode = '22023';
    end if;
    v_richtig := (p_antwort ->> 'wert') = (v_s.loesung ->> 'wert');
    p_antwort := jsonb_build_object('wert', p_antwort ->> 'wert');
  end if;

  v_org := fn_lektion_einschreibung_org(v_lesson);
  if v_org is not null then
    -- gleichzeitige Versuche derselben Person an derselben Station nacheinander
    perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || v_s.id::text, 1));
    select coalesce(max(nummer), 0) + 1 into v_nummer
    from uebung_versuch where learner_id = auth.uid() and station_id = v_s.id;
    v_gesehen := exists (select 1 from uebung_loesung_gezeigt
                         where learner_id = auth.uid() and station_id = v_s.id);
    insert into uebung_versuch (organisation_id, learner_id, station_id, teilschritt_id, nummer, antwort, richtig, loesung_vorher_gesehen)
    values (v_org, auth.uid(), v_s.id, v_s.teilschritt_id, v_nummer, p_antwort, v_richtig, v_gesehen);
  end if;

  return jsonb_build_object(
    'richtig', v_richtig,
    'erklaerung', v_s.erklaerung,
    'versuch', v_nummer,
    'gespeichert', v_org is not null
  );
end;
$$;

comment on function fn_uebung_antworten(uuid, jsonb) is
  'SR-100/SR-115: Wertet einen Versuch an einer Station aus und speichert ihn (unveränderlich); '
  'Erklärung (falls importiert) bei richtig und falsch. Ohne Einschreibung nur Auswertung.';

-- Lösung und Erklärung einer Station anzeigen; das Anzeigen wird gespeichert.
-- Für Lernende erst ab dem zweiten Fehlversuch (SR-115); Team-Vorschau ohne
-- Einschreibung immer.
create or replace function fn_uebung_loesung_zeigen(p_station uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_f record;
  v_s uebung_station%rowtype;
  v_lesson uuid;
  v_org uuid;
begin
  select * into v_f from fn_uebung_station_fuer_mich(p_station);
  v_s := v_f.station;
  v_lesson := v_f.lesson_id;

  v_org := fn_lektion_einschreibung_org(v_lesson);
  if v_org is not null then
    if (select count(*) from uebung_versuch
         where learner_id = auth.uid() and station_id = v_s.id and not richtig) < 2 then
      raise exception 'SR-115: Lösung erst nach zwei Fehlversuchen' using errcode = 'P0001';
    end if;
    insert into uebung_loesung_gezeigt (organisation_id, learner_id, station_id)
    values (v_org, auth.uid(), v_s.id);
  end if;

  return jsonb_build_object('loesung', v_s.loesung, 'erklaerung', v_s.erklaerung);
end;
$$;

comment on function fn_uebung_loesung_zeigen(uuid) is
  'SR-115: Gibt Lösung und Erklärung einer Station zurück und speichert, dass sie angezeigt wurde.';

revoke execute on function fn_uebungen_lektion(uuid), fn_uebung_antworten(uuid, jsonb), fn_uebung_loesung_zeigen(uuid)
  from public, anon;
grant execute on function fn_uebungen_lektion(uuid), fn_uebung_antworten(uuid, jsonb), fn_uebung_loesung_zeigen(uuid)
  to authenticated;

-- ============================================================
-- Bucket uebung-bilder (privat, 2 MB, PNG/JPEG/WebP, kein SVG)
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'uebung-bilder',
  'uebung-bilder',
  false,
  2097152,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Lernende lesen ein Objekt nur, wenn es unter "<lesson_id>/" liegt, die Lektion
-- lesbar ist UND eine aktive Übung dieser Lektion den Dateinamen nutzt: als Bild
-- der Übung, als Bild einer Auswahl oder als Bild einer aktiven Station
-- (verwaiste Dateien bleiben unsichtbar). Security definer, weil Stationen für
-- Lernende nicht lesbar sind.
create or replace function fn_uebung_bild_sichtbar(p_name text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from uebung u
    where u.lesson_id::text = (storage.foldername(p_name))[1]
      and u.aktiv
      and (fn_kann_lektion_lesen(u.lesson_id) or fn_is_afcj_admin())
      and (
        u.bild = storage.filename(p_name)
        or jsonb_path_exists(coalesce(u.optionen, '[]'::jsonb), '$[*].bild ? (@ == $n)',
                             jsonb_build_object('n', storage.filename(p_name)))
        or exists (select 1 from uebung_station s
                   where s.uebung_id = u.id and s.aktiv and s.aufgabe ->> 'bild' = storage.filename(p_name))
      )
  );
$$;

revoke execute on function fn_uebung_bild_sichtbar(text) from public, anon;
grant execute on function fn_uebung_bild_sichtbar(text) to authenticated;

create policy uebung_bilder_lesen on storage.objects
  for select to authenticated
  using (bucket_id = 'uebung-bilder' and fn_uebung_bild_sichtbar(name));

create policy uebung_bilder_admin on storage.objects
  for all to authenticated
  using (bucket_id = 'uebung-bilder' and fn_is_afcj_admin())
  with check (bucket_id = 'uebung-bilder' and fn_is_afcj_admin());
