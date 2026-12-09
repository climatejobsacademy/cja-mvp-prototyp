-- 0089_empfehlung_teilschritte.sql
-- Story „Empfehlungen nach Prüfungsfragen“ (Produkt-Lead 09.12.2026):
--
--   1. fn_pruefung_starten zieht ausgewogen: reihum mindestens eine Frage je
--      Teilschritt, solange die Lektion nicht mehr Teilschritte als Fragen im
--      Durchgang hat; innerhalb einer Runde zufällig. Signatur, Rechte und
--      alles andere wie in 0077.
--   2. fn_lektion_teilschritt_auswertung(lesson): für den letzten
--      abgeschlossenen eigenen Durchgang je Teilschritt Titel, gefragte und
--      falsche Fragen sowie die Videos (Links) und Übungen der Lektion zu
--      diesem Teilschritt. Grundlage der Anzeige „sitzt / noch üben“ mit
--      Verweisen nach nicht bestandenem Test. Nur eigene Daten, nur lesbare
--      Lektionen; Fragen bleiben für Lernende nicht direkt lesbar.
--
-- Rein additiv bzw. Ersatz einer Funktion ohne Signaturänderung.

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
    -- Ausgewogen (0089): reihum je Teilschritt eine Frage, innerhalb einer
    -- Runde zufällig; Fragen ohne Teilschritt bilden eine eigene Gruppe.
    select r.id, r.optionen, random() as zufall
    from (
      select f.id, f.optionen,
             row_number() over (partition by f.teilschritt_id order by random()) as runde
      from pruefungsfrage f
      where f.pruefung_id = v_pruefung.id and f.aktiv
    ) r
    order by r.runde, random()
    limit v_anzahl
  ) z;

  return v_id;
end;
$$;

create or replace function fn_lektion_teilschritt_auswertung(p_lesson uuid)
returns table (
  teilschritt_id uuid,
  kennung text,
  titel text,
  gefragt integer,
  falsche integer,
  videos uuid[],
  uebungen uuid[]
)
language sql
stable
security definer
set search_path = public
as $$
  with letzter as (
    select d.id
    from pruefung_durchgang d
    join pruefung p on p.id = d.pruefung_id
    where p.lesson_id = p_lesson
      and d.learner_id = auth.uid()
      and d.abgeschlossen_am is not null
      and fn_kann_lektion_lesen(p_lesson)
    order by d.nummer desc
    limit 1
  ),
  je_teilschritt as (
    select f.teilschritt_id,
           count(*)::int as gefragt,
           count(*) filter (where a.id is null or not a.richtig)::int as falsche
    from pruefung_durchgang_frage df
    join pruefungsfrage f on f.id = df.frage_id
    left join pruefung_antwort a on a.durchgang_id = df.durchgang_id and a.frage_id = f.id
    where df.durchgang_id = (select id from letzter)
      and f.teilschritt_id is not null
    group by f.teilschritt_id
  )
  select t.teilschritt_id,
         s.kennung,
         s.name,
         t.gefragt,
         t.falsche,
         coalesce((select array_agg(r.id order by r.reihenfolge, r.created_at)
                     from lesson_resource r
                    where r.lesson_id = p_lesson and r.typ = 'link' and r.teilschritt_id = t.teilschritt_id), '{}'),
         coalesce((select array_agg(u.id order by u.position, u.created_at)
                     from uebung u
                    where u.lesson_id = p_lesson and u.aktiv
                      and exists (select 1 from uebung_station st where st.uebung_id = u.id and st.teilschritt_id = t.teilschritt_id)), '{}')
  from je_teilschritt t
  join competency_step s on s.id = t.teilschritt_id
  order by t.falsche desc, s.kennung;
$$;

comment on function fn_lektion_teilschritt_auswertung(uuid) is
  'Empfehlungen nach Prüfungsfragen: je Teilschritt gefragte und falsche Fragen des letzten eigenen Durchgangs, mit Videos und Übungen der Lektion.';

revoke execute on function fn_lektion_teilschritt_auswertung(uuid) from public, anon;
grant execute on function fn_lektion_teilschritt_auswertung(uuid) to authenticated;
