-- 0082_teilschritt_kennung.sql
-- SR-105, SR-114, SR-115 (geändert 07.12.2026): Prüfungsfragen und Übungen
-- werden auf Teilschritte gemappt statt auf Lernziele.
--
--   - competency_step bekommt eine feste Kennung (Spalte „Kennung“ im Tab
--     Teilschritte der Plan-Excel, z. B. M04-K02-T03). Der Plan-Import setzt
--     sie; bisher fand er Teilschritte nur über den Namen. Eindeutig über alle
--     Programme (die Kennung enthält Modul und Kompetenz); null erlaubt für
--     Teilschritte, die noch nicht über den Import gelaufen sind.
--   - pruefungsfrage.teilschritt_id ersetzt lernziel_id: ein theoretischer
--     Teilschritt aus dem Programm der Frage. Dient der Auswertung je
--     Teilschritt und zählt nicht für den Kompetenzfortschritt.
--   - lernziel (0077) entfällt samt lernziel_id. Stand 07.12.2026: auf Staging
--     nur Testdaten, auf Production ist 0077 noch nicht angewendet.

-- ============================================================
-- competency_step.kennung
-- ============================================================
alter table competency_step
  add column kennung text check (kennung ~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$');

create unique index competency_step_kennung_key on competency_step (kennung);

comment on column competency_step.kennung is
  'Feste Kennung aus dem Tab Teilschritte der Plan-Excel (Plan-Import); Ziel des Mappings von Prüfungsfragen und Übungen.';

-- Gehört ein Teilschritt (über eine seiner Kompetenzen) zu einem Modul des
-- Programms? Für Trigger der Import-Tabellen (auch wenn AfCJ admin über die API
-- schreibt); liest nur Strukturdaten, die ohnehin lesbar sind.
create or replace function fn_teilschritt_im_programm(p_schritt uuid, p_programm uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from competency_competency_step ccs
    join modul_competency mc on mc.competency_id = ccs.competency_id
    join modul m on m.id = mc.modul_id
    where ccs.competency_step_id = p_schritt
      and m.programme_id = p_programm
  );
$$;

revoke all on function fn_teilschritt_im_programm(uuid, uuid) from public, anon;
grant execute on function fn_teilschritt_im_programm(uuid, uuid) to authenticated;

-- ============================================================
-- pruefungsfrage: teilschritt_id statt lernziel_id
-- ============================================================
alter table pruefungsfrage
  add column teilschritt_id uuid references competency_step (id) on delete restrict;

create index pruefungsfrage_teilschritt_idx on pruefungsfrage (teilschritt_id);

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
  if new.teilschritt_id is not null then
    if (select typ from competency_step where id = new.teilschritt_id) is distinct from 'theoretisch' then
      raise exception 'Teilschritt einer Frage muss theoretisch sein'
        using errcode = '23514';
    end if;
    if not fn_teilschritt_im_programm(new.teilschritt_id, new.programme_id) then
      raise exception 'Teilschritt gehört zu einem anderen Programm als die Frage'
        using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

alter table pruefungsfrage drop column lernziel_id;

drop trigger lernziel_pruefen on lernziel;
drop function fn_lernziel_pruefen();
drop table lernziel;
