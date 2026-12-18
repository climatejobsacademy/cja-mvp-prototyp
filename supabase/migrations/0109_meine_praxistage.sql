-- 0109_meine_praxistage.sql
-- SR-120, SR-78 (Karte „Trainer:innen weisen Praxisaufträge aus dem Pool zu“,
-- Schritt C). Lernende sehen einen Praxistag ohne Auftrag mit Uhrzeit, Ort
-- und Trainer:innen. praxistag lesen sie schon (0107), praxistag_trainer
-- bewusst nicht; diese Funktion gibt je Praxistag der eigenen Kohorte nur die
-- Personen-IDs der Trainer:innen zurück. Namen und Fotos kommen wie bisher aus
-- fn_meine_trainer (0107 enthält die Trainer:innen dieser Praxistage).
--
-- zuweisung = Modul mit Zuweisung aus dem Pool (SR-121) und kein Labortag:
-- dann sehen Lernende zugewiesene Aufträge erst ab dem Praxistag (Anzeige).
--
-- Rein additiv, eine Funktion. Test: supabase/tests/database/073_meine_praxistage.test.sql

create or replace function fn_meine_praxistage(p_von date, p_bis date)
returns table (
  id uuid,
  datum date,
  start time,
  ende time,
  standort text,
  labor boolean,
  zuweisung boolean,
  trainer_ids uuid[]
)
language sql
stable
security definer
set search_path = public, privat
as $$
  select p.id, p.datum, p.start, p.ende, p.standort, p.labor,
         (not p.labor and coalesce(m.praxis_zuweisung, false)),
         coalesce(
           (select array_agg(pt.person_id order by pt.created_at, pt.person_id)
              from praxistag_trainer pt where pt.praxistag_id = p.id),
           '{}'::uuid[])
    from praxistag p
    left join modul m on m.id = p.modul_id
   where p.cohort_id in (select privat.fn_current_cohort_ids())
     and p.datum between p_von and p_bis
   order by p.datum;
$$;

comment on function fn_meine_praxistage(date, date) is
  'SR-120: Praxistage der eigenen Kohorte im Zeitraum, mit Personen-IDs der Trainer:innen (Namen über fn_meine_trainer) '
  'und Kennzeichen Zuweisung (SR-121). Öffnet praxistag_trainer nicht.';

revoke execute on function fn_meine_praxistage(date, date) from public, anon;
grant execute on function fn_meine_praxistage(date, date) to authenticated;
