-- 0090_lern_ereignis.sql
-- Evaluation Modul IV (Entscheidung 10.12.2026): zwei Klicks, die sonst
-- nirgends gespeichert werden, als Ereignisse ohne Inhalte:
--   - sprachtrainer_geoeffnet: Sprachtrainer eines Moduls geöffnet
--     (Ziel = Reiter, z. B. "heute", "woche", "modul", "auswahl", "liste")
--   - empfehlung_geklickt: Empfehlung nach nicht bestandenem Test geklickt
--     (Ziel z. B. "gezielt_ueben", "teilschritt:ansehen:2", "kachel:ueben")
-- Zweck: Auswertung des Piloten, nur zusammengefasst (scripts/sql/
-- lern_ereignis_auswertung.sql). Kein Nachweis, keine Leistungsbewertung.
--
-- Lernende schreiben nur über fn_lern_ereignis_melden, lesen nichts; eine
-- Zeile lässt sich nicht ändern. Lesen nur AfCJ admin. Löschweg: on delete
-- cascade an person, lesson und module; Löschfrist wie praxis_ereignis (0064).

create table lern_ereignis (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),

  organisation_id uuid not null references organisation (id) on delete cascade,
  learner_id uuid not null references person (id) on delete cascade,
  art text not null check (art in ('sprachtrainer_geoeffnet', 'empfehlung_geklickt')),
  lesson_id uuid references lesson (id) on delete cascade,
  module_id uuid references module (id) on delete cascade,
  -- Kennung des Ziels in der App, nie Inhalt oder Titel.
  ziel text not null check (ziel ~ '^[a-z0-9:_-]{1,40}$'),

  check (
    (art = 'sprachtrainer_geoeffnet' and module_id is not null and lesson_id is null)
    or (art = 'empfehlung_geklickt' and lesson_id is not null and module_id is null)
  )
);

create index lern_ereignis_zeit_idx on lern_ereignis (created_at);
create index lern_ereignis_person_idx on lern_ereignis (learner_id, art, created_at);

comment on table lern_ereignis is
  'Evaluation Modul IV: Sprachtrainer geöffnet, Empfehlung geklickt; ohne Inhalte. Nur Einfügen über fn_lern_ereignis_melden; keine Änderung; Auswertung nur aggregiert.';

-- Keine Änderung, auch nicht für AfCJ admin (wie 0064).
create trigger unveraenderlich before update on lern_ereignis
  for each row execute function fn_unveraenderlich();

alter table lern_ereignis enable row level security;

revoke all on lern_ereignis from public, anon, authenticated;
grant select on lern_ereignis to authenticated;

create policy lern_ereignis_admin_lesen on lern_ereignis
  for select to authenticated
  using (fn_is_afcj_admin());

-- Ereignis für die angemeldete Person melden. Ohne Einschreibung (AfCJ admin,
-- Trainer:in, Vorschau) still nichts; gleiches Ereignis innerhalb von
-- 3 Sekunden (Doppelklick, doppeltes Laden) nur einmal.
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
    select e.organisation_id into v_org
    from module m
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

  if v_org is null then
    return;
  end if;

  if exists (
    select 1 from lern_ereignis
    where learner_id = auth.uid()
      and art = p_art
      and lesson_id is not distinct from p_lesson
      and module_id is not distinct from p_modul
      and ziel = p_ziel
      and created_at > clock_timestamp() - interval '3 seconds'
  ) then
    return;
  end if;

  insert into lern_ereignis (organisation_id, learner_id, art, lesson_id, module_id, ziel)
  values (v_org, auth.uid(), p_art, p_lesson, p_modul, p_ziel);
end;
$$;

comment on function fn_lern_ereignis_melden(text, uuid, uuid, text) is
  'Evaluation Modul IV: Sprachtrainer geöffnet oder Empfehlung geklickt für die angemeldete Person merken (nur eingeschrieben, ohne Inhalte).';

revoke execute on function fn_lern_ereignis_melden(text, uuid, uuid, text) from public, anon;
grant execute on function fn_lern_ereignis_melden(text, uuid, uuid, text) to authenticated;
