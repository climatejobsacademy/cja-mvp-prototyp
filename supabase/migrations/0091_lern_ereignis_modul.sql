-- 0091_lern_ereignis_modul.sql
-- Korrektur zu 0090: „Sprachtrainer geöffnet“ wurde nie gespeichert. Der
-- Sprachtrainer übergibt die Modul-ID (Tabelle modul, z. B. Modul IV), 0090
-- erwartete aber eine Woche (Tabelle module). fn_lern_ereignis_melden fand
-- deshalb keine Einschreibung und tat absichtlich nichts.
--
--   - Spalte module_id heißt jetzt modul_id und verweist auf modul (vorher
--     module). Auf Staging gab es noch keine Zeilen dieser Art; die Prüfung
--     unten bricht ab, falls doch.
--   - fn_lern_ereignis_melden sucht die Einschreibung über modul.programme_id.
--     Parameter und Rechte bleiben gleich.

do $$
begin
  if exists (select 1 from lern_ereignis where module_id is not null) then
    raise exception 'Abbruch: lern_ereignis hat schon Zeilen mit module_id; erst prüfen.';
  end if;
end $$;

alter table lern_ereignis drop constraint lern_ereignis_module_id_fkey;
alter table lern_ereignis rename column module_id to modul_id;
alter table lern_ereignis
  add constraint lern_ereignis_modul_id_fkey foreign key (modul_id) references modul (id) on delete cascade;

comment on column lern_ereignis.modul_id is
  'Nur bei sprachtrainer_geoeffnet: Modul (Tabelle modul), dessen Sprachtrainer geöffnet wurde.';

create or replace function fn_lern_ereignis_melden(p_art text, p_lesson uuid, p_modul uuid, p_ziel text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org uuid;
begin
  if auth.uid() is null then
    raise exception 'Nicht angemeldet' using errcode = '42501';
  end if;
  if p_ziel is null or p_ziel !~ '^[a-z0-9:_-]{1,40}$' then
    raise exception 'Lern-Ereignis: Ziel ungültig' using errcode = '22023';
  end if;

  if p_art = 'empfehlung_geklickt' then
    if p_lesson is null or p_modul is not null or not fn_kann_lektion_lesen(p_lesson) then
      raise exception 'Lern-Ereignis: Lektion nicht lesbar' using errcode = '42501';
    end if;
    v_org := fn_lektion_einschreibung_org(p_lesson);
  elsif p_art = 'sprachtrainer_geoeffnet' then
    if p_modul is null or p_lesson is not null then
      raise exception 'Lern-Ereignis: Modul fehlt' using errcode = '22023';
    end if;
    -- Modul (Tabelle modul) → Programm → eigene Einschreibung.
    select e.organisation_id into v_org
    from modul m
    join cohort co on co.programme_id = m.programme_id
    join enrolment e on e.cohort_id = co.id
    where m.id = p_modul
      and e.learner_id = auth.uid()
      and e.status in ('aktiv', 'abgeschlossen')
    order by (e.status = 'aktiv') desc, e.created_at
    limit 1;
  else
    raise exception 'Lern-Ereignis: Art unbekannt' using errcode = '22023';
  end if;

  -- Ohne Einschreibung still nichts (z. B. AfCJ admin in der Vorschau).
  if v_org is null then
    return;
  end if;

  -- Doppelklicks und erneutes Rendern: gleiches Ereignis höchstens alle 3 Sekunden.
  if exists (
    select 1 from lern_ereignis
    where learner_id = auth.uid()
      and art = p_art
      and lesson_id is not distinct from p_lesson
      and modul_id is not distinct from p_modul
      and ziel = p_ziel
      and created_at > clock_timestamp() - interval '3 seconds'
  ) then
    return;
  end if;

  insert into lern_ereignis (organisation_id, learner_id, art, lesson_id, modul_id, ziel)
  values (v_org, auth.uid(), p_art, p_lesson, p_modul, p_ziel);
end;
$$;
