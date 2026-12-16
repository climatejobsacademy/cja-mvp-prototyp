-- 0099_trainer_selbstlernen.sql
-- SR-117: Trainer:innen sehen im Bereich „Lernende“, wie die Lernenden ihrer
-- Kohorten das Selbstlernen nutzen.
--
-- Entscheidung (16.12.2026): Trainer:innen bekommen keine neuen Leserechte auf
-- Lernstands-Tabellen, sondern eine Funktion, die je Person nur Kennzahlen
-- liefert (Zahlen und ein Zeitpunkt, keine Antworten, keine Inhalte).
-- Datensparsam und leicht zu prüfen; die Tabellen bleiben, wie sie sind.
--
-- Sichtbar: Lernende (Einschreibung aktiv oder abgeschlossen) der Kohorten mit
-- mindestens einem eigenen Termin (fn_trainer_kohorten_ids, E3, wie
-- fn_trainer_teilnehmende). Ohne Rolle trainer oder ohne Termin: keine Zeilen.
--
-- Kennzahlen je Person und Kohorte:
--   lektionen_geplant  Selbstlern-Lektionen (published) laut Stundenplan bis p_heute
--   lektionen_fertig   davon abgeschlossen (unit_progress)
--   pruefungen_versucht / _bestanden  Prüfungen im Programm der Kohorte mit
--                      mindestens einem abgeschlossenen / bestandenen Durchgang
--   fehlversuche       abgeschlossene, gewertete, nicht bestandene Durchgänge
--   wort_tage          Tage (Berlin) in den letzten 7 Tagen bis p_heute mit einer
--                      erledigten Wort-Einheit oder einem Warm-up. Wiederholtes
--                      Üben einer schon erledigten Einheit wird nicht gespeichert.
--   zuletzt_aktiv      jüngster Zeitpunkt aus Lektionen, Prüfungen, Übungen,
--                      Wort-Einheiten und Warm-ups. Wissens-Check und
--                      lern_ereignis bleiben bewusst außen vor (nur für die
--                      Person selbst bzw. AfCJ admin, 0088, 0090).
--
-- Rein additiv: eine Funktion.

create function public.fn_trainer_selbstlernen(p_heute date)
returns table (
  learner_id uuid,
  cohort_id uuid,
  lektionen_fertig integer,
  lektionen_geplant integer,
  pruefungen_bestanden integer,
  pruefungen_versucht integer,
  fehlversuche integer,
  wort_tage integer,
  zuletzt_aktiv timestamptz
)
language sql
stable
security definer
set search_path = public, privat
as $$
  with lernende as (
    select e.id as enrolment_id, e.learner_id as person_id, e.cohort_id as kohorte_id, co.programme_id
      from enrolment e
      join cohort co on co.id = e.cohort_id
     where e.cohort_id in (select fn_trainer_kohorten_ids())
       and e.status in ('aktiv', 'abgeschlossen')
  ),
  geplant as (
    select distinct l.enrolment_id, se.lesson_id
      from lernende l
      join schedule_entry se on se.cohort_id = l.kohorte_id or se.enrolment_id = l.enrolment_id
      join lesson le on le.id = se.lesson_id and le.status = 'published'
     where se.art = 'asynchron'
       and se.datum <= p_heute
  ),
  durchgaenge as (
    select l.enrolment_id, d.pruefung_id, d.abgeschlossen_am, d.gewertet, d.bestanden
      from lernende l
      join pruefung_durchgang d on d.learner_id = l.person_id
      join pruefung p on p.id = d.pruefung_id
     where fn_lektion_programm(p.lesson_id) = l.programme_id
  ),
  worttage as (
    select l.enrolment_id, (f.erledigt_am at time zone 'Europe/Berlin')::date as tag
      from lernende l join fachsprache_erledigt f on f.learner_id = l.person_id
    union
    select l.enrolment_id, (w.erledigt_am at time zone 'Europe/Berlin')::date
      from lernende l join warmup_erledigt w on w.learner_id = l.person_id
  )
  select
    l.person_id,
    l.kohorte_id,
    (select count(*) from geplant g
       join unit_progress u on u.lesson_id = g.lesson_id and u.learner_id = l.person_id and u.status = 'abgeschlossen'
      where g.enrolment_id = l.enrolment_id)::integer,
    (select count(*) from geplant g where g.enrolment_id = l.enrolment_id)::integer,
    (select count(distinct d.pruefung_id) from durchgaenge d where d.enrolment_id = l.enrolment_id and d.bestanden)::integer,
    (select count(distinct d.pruefung_id) from durchgaenge d
      where d.enrolment_id = l.enrolment_id and d.abgeschlossen_am is not null)::integer,
    (select count(*) from durchgaenge d
      where d.enrolment_id = l.enrolment_id and d.abgeschlossen_am is not null and d.gewertet and not d.bestanden)::integer,
    (select count(*) from worttage t
      where t.enrolment_id = l.enrolment_id and t.tag between p_heute - 6 and p_heute)::integer,
    greatest(
      (select max(u.updated_at) from unit_progress u where u.learner_id = l.person_id),
      (select max(d.updated_at) from pruefung_durchgang d where d.learner_id = l.person_id),
      (select max(v.created_at) from uebung_versuch v where v.learner_id = l.person_id),
      (select max(f.erledigt_am) from fachsprache_erledigt f where f.learner_id = l.person_id),
      (select max(w.erledigt_am) from warmup_erledigt w where w.learner_id = l.person_id)
    )
  from lernende l;
$$;

comment on function public.fn_trainer_selbstlernen(date) is
  'SR-117: Kennzahlen zum Selbstlernen je Lernende:r in den Kohorten der eingeloggten '
  'Trainer:in (0099). Nur Zahlen und ein Zeitpunkt, öffnet keine Tabelle.';

revoke execute on function public.fn_trainer_selbstlernen(date) from public, anon;
grant execute on function public.fn_trainer_selbstlernen(date) to authenticated;
