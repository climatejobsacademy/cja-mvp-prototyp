-- 0086_lektion_empfehlung.sql
-- Lektionslayout (Entscheidungen 08.12.2026): Nach einem nicht bestandenen
-- Abschlusstest empfiehlt die Lektion Videos und Übungen zu den Teilschritten
-- der falsch beantworteten Fragen. Empfehlungen basieren immer auf
-- Teilschritten.
--
--   - lesson_resource.teilschritt_id: theoretischer Teilschritt eines Eintrags
--     (gedacht für Videos; gepflegt über scripts/sql/lernmaterial_anlegen.sql,
--     Vorlage Tab „Videos“, Spalte „Teilschritt“). Optional; ohne Teilschritt
--     wird der Eintrag nie empfohlen.
--   - fn_lektion_empfehlung(lesson): für den letzten abgeschlossenen Durchgang
--     der angemeldeten Person die Videos (Links) und Übungen der Lektion, deren
--     Teilschritt zu einer falsch beantworteten Frage passt, mit Zahl dieser
--     Fragen. Nur eigene Daten, nur lesbare Lektionen; Fragen und Stationen
--     bleiben für Lernende weiter nicht direkt lesbar.
--
-- Rein additiv: eine nullable Spalte mit Prüfung, eine Funktion.

alter table lesson_resource
  add column teilschritt_id uuid references competency_step (id) on delete restrict;

comment on column lesson_resource.teilschritt_id is
  'Lektionslayout: theoretischer Teilschritt eines Eintrags (Videos) für Empfehlungen nach nicht bestandenem Test.';

create index lesson_resource_teilschritt_idx on lesson_resource (teilschritt_id);

create or replace function fn_lesson_resource_teilschritt_pruefen()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.teilschritt_id is not null then
    if (select typ from competency_step where id = new.teilschritt_id) is distinct from 'theoretisch' then
      raise exception 'Teilschritt eines Lernmaterials muss theoretisch sein' using errcode = '23514';
    end if;
    if not fn_teilschritt_im_programm(new.teilschritt_id, fn_lektion_programm(new.lesson_id)) then
      raise exception 'Teilschritt gehört zu einem anderen Programm als die Lektion' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

create trigger teilschritt_pruefen before insert or update of teilschritt_id, lesson_id on lesson_resource
  for each row execute function fn_lesson_resource_teilschritt_pruefen();

create or replace function fn_lektion_empfehlung(p_lesson uuid)
returns table (art text, ziel_id uuid, falsche integer)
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
  falsch as (
    select a.frage_id, f.teilschritt_id
    from pruefung_antwort a
    join pruefungsfrage f on f.id = a.frage_id
    where a.durchgang_id = (select id from letzter)
      and not a.richtig
      and f.teilschritt_id is not null
  )
  select 'video'::text, r.id, count(distinct x.frage_id)::int
  from lesson_resource r
  join falsch x on x.teilschritt_id = r.teilschritt_id
  where r.lesson_id = p_lesson and r.typ = 'link'
  group by r.id
  union all
  select 'uebung'::text, u.id, count(distinct x.frage_id)::int
  from uebung u
  join uebung_station s on s.uebung_id = u.id
  join falsch x on x.teilschritt_id = s.teilschritt_id
  where u.lesson_id = p_lesson and u.aktiv
  group by u.id;
$$;

comment on function fn_lektion_empfehlung(uuid) is
  'Lektionslayout: Videos und Übungen zu den Teilschritten der falsch beantworteten Fragen im letzten eigenen Durchgang.';

revoke execute on function fn_lektion_empfehlung(uuid) from public, anon;
grant execute on function fn_lektion_empfehlung(uuid) to authenticated;
