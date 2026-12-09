-- 0088_wissens_check.sql
-- Wissens-Check (Produkt-Lead 09.12.2026, Pilot): Jede Lektion mit Fragenpool
-- (pruefung, 0077) bekommt im Panel „Üben“ zusätzlich eine Übung aus fünf
-- Prüfungsfragen. Anders als in der Prüfung gibt es nach jeder Antwort sofort
-- die Rückmeldung mit Erklärung. Der Wissens-Check zählt nicht für den
-- Abschluss der Lektion und nicht für den Kompetenzring.
--
-- Entwurfsentscheidungen:
--   - Keine Kopie: Die Fragen kommen aus pruefungsfrage. Korrekturen am Pool
--     gelten sofort in Prüfung und Wissens-Check.
--   - Überlappung bewusst (Entscheidung 09.12.2026, Variante B): Die fünf
--     Fragen können auch in der Prüfung gezogen werden. Damit nicht nach und
--     nach der ganze Pool samt Lösungen sichtbar wird, ist die Auswahl fest:
--     reihum eine Frage je Teilschritt (nach Kennung), bis fünf erreicht sind.
--     Gemischt werden nur Reihenfolge von Fragen und Optionen (in der App).
--   - Wie in der Prüfung kennt der Browser die Lösung erst nach der Antwort
--     (fn_wissens_check_antworten wertet aus).
--   - Jede Antwort ist eine Zeile (wissens_check_antwort), damit die Kachel
--     „geübt“ zeigt und der Pilot auswerten kann, ob der Wissens-Check genutzt
--     wird. Lesen nur die Person selbst und AfCJ admin (Datensparsamkeit, wie
--     0085). Ohne Einschreibung (z. B. Vorschau als admin) wird nichts gespeichert.
--   - Übungsdaten, kein Nachweis: Fällt eine Frage aus dem Pool, fallen ihre
--     Antworten mit (on delete cascade), damit Pflege am Pool nie blockiert.
--
-- Rein additiv: eine Tabelle, zwei Funktionen.

create table wissens_check_antwort (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),

  organisation_id uuid not null references organisation (id) on delete cascade,
  learner_id uuid not null references person (id) on delete cascade,
  frage_id uuid not null references pruefungsfrage (id) on delete cascade,
  -- Teilschritt der Frage zum Zeitpunkt der Antwort (für die Auswertung je Teilschritt)
  teilschritt_id uuid references competency_step (id) on delete set null,
  gewaehlte_option smallint not null check (gewaehlte_option >= 1),
  richtig boolean not null
);

comment on table wissens_check_antwort is
  'Wissens-Check (0088): eine Antwort einer Person auf eine Prüfungsfrage im Üben-Modus; erzeugt keinen Kompetenznachweis.';

create index wissens_check_antwort_learner_idx on wissens_check_antwort (learner_id, frage_id);
create index wissens_check_antwort_frage_idx on wissens_check_antwort (frage_id);

alter table wissens_check_antwort enable row level security;

create policy wissens_check_antwort_eigene on wissens_check_antwort
  for select to authenticated
  using (learner_id = auth.uid());

create policy wissens_check_antwort_admin_all on wissens_check_antwort
  for all to authenticated
  using (fn_is_afcj_admin())
  with check (fn_is_afcj_admin());

-- Die fünf Fragen des Wissens-Checks einer lesbaren Lektion, ohne Lösung,
-- mit dem eigenen Stand je Frage. Optionen in Originalreihenfolge (die App mischt).
create or replace function fn_wissens_check_fragen(p_lesson uuid)
returns table (
  "position" integer,
  frage_id uuid,
  fragetyp text,
  fragetext text,
  optionen jsonb,
  programme_id uuid,
  bild text,
  bild_alt text,
  bild_quelle text,
  versuche integer,
  zuletzt_richtig boolean
)
language sql
stable
security definer
set search_path = public
as $$
  with pool as (
    select f.*,
           row_number() over (partition by f.teilschritt_id order by f.kennung) as rang,
           cs.kennung as schritt
    from pruefung p
    join pruefungsfrage f on f.pruefung_id = p.id
    left join competency_step cs on cs.id = f.teilschritt_id
    where p.lesson_id = p_lesson
      and f.aktiv
  ),
  auswahl as (
    select *, row_number() over (order by rang, schritt nulls last, kennung)::int as pos
    from pool
    order by rang, schritt nulls last, kennung
    limit 5
  )
  select a.pos,
         a.id,
         a.fragetyp,
         a.fragetext,
         (select jsonb_agg(jsonb_build_object(
                   'nr', o.nr, 'text', a.optionen[o.nr],
                   'bild', a.optionen_bild[o.nr], 'bild_alt', a.optionen_bild_alt[o.nr], 'bild_quelle', a.optionen_bild_quelle[o.nr])
                 order by o.nr)
            from generate_series(1, array_length(a.optionen, 1)) as o(nr)),
         a.programme_id,
         a.bild,
         a.bild_alt,
         a.bild_quelle,
         (select count(*)::int from wissens_check_antwort w where w.frage_id = a.id and w.learner_id = auth.uid()),
         (select w.richtig from wissens_check_antwort w
           where w.frage_id = a.id and w.learner_id = auth.uid()
           order by w.created_at desc limit 1)
  from auswahl a
  where auth.uid() is not null
    and (fn_kann_lektion_lesen(p_lesson) or fn_is_afcj_admin())
  order by a.pos;
$$;

comment on function fn_wissens_check_fragen(uuid) is
  'Wissens-Check (0088): feste Auswahl von fünf Prüfungsfragen einer lesbaren Lektion (reihum je Teilschritt), '
  'ohne Lösung, mit eigenem Stand je Frage.';

-- Antwort auswerten, speichern (mit Einschreibung) und die Rückmeldung zurückgeben.
create or replace function fn_wissens_check_antworten(p_lesson uuid, p_frage uuid, p_option smallint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_f pruefungsfrage%rowtype;
  v_richtig boolean;
  v_org uuid;
begin
  if auth.uid() is null then
    raise exception 'Nicht angemeldet' using errcode = '42501';
  end if;
  if not (fn_kann_lektion_lesen(p_lesson) or fn_is_afcj_admin()) then
    raise exception 'Lektion nicht lesbar' using errcode = '42501';
  end if;
  -- nur Fragen der festen Auswahl dieser Lektion
  if not exists (select 1 from fn_wissens_check_fragen(p_lesson) w where w.frage_id = p_frage) then
    raise exception 'Frage gehört nicht zum Wissens-Check' using errcode = 'P0002';
  end if;
  select * into v_f from pruefungsfrage where id = p_frage;
  if p_option is null or p_option < 1 or p_option > array_length(v_f.optionen, 1) then
    raise exception 'Ungültige Option' using errcode = '22023';
  end if;

  v_richtig := p_option = v_f.richtige_option;
  v_org := fn_lektion_einschreibung_org(p_lesson);
  if v_org is not null then
    insert into wissens_check_antwort (organisation_id, learner_id, frage_id, teilschritt_id, gewaehlte_option, richtig)
    values (v_org, auth.uid(), p_frage, v_f.teilschritt_id, p_option, v_richtig);
  end if;

  return jsonb_build_object(
    'richtig', v_richtig,
    'richtige_option', v_f.richtige_option,
    'erklaerung_richtig', v_f.erklaerungen[v_f.richtige_option],
    'erklaerung_gewaehlt', case when v_richtig then null else v_f.erklaerungen[p_option] end,
    'loesungsweg', v_f.loesungsweg,
    'quelle', v_f.quelle,
    'gespeichert', v_org is not null
  );
end;
$$;

comment on function fn_wissens_check_antworten(uuid, uuid, smallint) is
  'Wissens-Check (0088): wertet eine Antwort aus, speichert sie (nur mit Einschreibung) und gibt Rückmeldung '
  'und Erklärungen zurück. Kein Lektionsabschluss, kein Kompetenznachweis.';

revoke execute on function fn_wissens_check_fragen(uuid), fn_wissens_check_antworten(uuid, uuid, smallint) from public, anon;
grant execute on function fn_wissens_check_fragen(uuid), fn_wissens_check_antworten(uuid, uuid, smallint) to authenticated;
