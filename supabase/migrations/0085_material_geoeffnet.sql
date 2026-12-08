-- 0085_material_geoeffnet.sql
-- Lektionslayout (Entscheidungen 08.12.2026): Kacheln und Panels „Lesen“ und
-- „Ansehen“ zeigen, was eine Person schon geöffnet hat („Neu“ / „Geöffnet“,
-- „1 von 2“). Dafür eine Zeile je Person und Lektions-Eintrag
-- (lesson_resource: Dateien, Links, YouTube-Videos), gesetzt beim Öffnen bzw.
-- Herunterladen einer Datei und beim Laden eines Videos.
--
-- Entwurfsentscheidungen:
--   - Nur „geöffnet“, keine Video-Position und kein „angesehen ab 90 %“
--     (Entscheidung 08.12.2026). Erstes Öffnen zählt, weitere ändern nichts.
--   - Kein Lernfortschritt und kein Kompetenznachweis: unit_progress und
--     Kompetenzen bleiben unberührt.
--   - Lesen nur die Person selbst und AfCJ admin. Trainer:innen sehen es nicht
--     (wird für das Layout nicht gebraucht; Datensparsamkeit).
--   - Schreiben nur über fn_material_geoeffnet: prüft, dass die Person die
--     Lektion lesen darf; ohne Einschreibung (Team-Vorschau) wird nichts
--     gespeichert.
--   - Owner: Employer -> organisation_id (wie uebung_versuch, 0083); Löschweg
--     über person und lesson_resource (on delete cascade).
--
-- Rein additiv: eine Tabelle, eine Funktion.

create table material_geoeffnet (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  organisation_id uuid not null references organisation (id) on delete cascade,
  learner_id uuid not null references person (id) on delete cascade,
  resource_id uuid not null references lesson_resource (id) on delete cascade,

  unique (learner_id, resource_id)
);

comment on table material_geoeffnet is
  'Lektionslayout: Die Person hat ein Material oder Video der Lektion geöffnet (erstes Öffnen). Kein Nachweis.';

create index material_geoeffnet_resource_idx on material_geoeffnet (resource_id);

create trigger set_updated_at before update on material_geoeffnet
  for each row execute function set_updated_at();

alter table material_geoeffnet enable row level security;

revoke all on material_geoeffnet from public, anon, authenticated;
grant select, insert, update, delete on material_geoeffnet to authenticated;

create policy material_geoeffnet_eigene on material_geoeffnet
  for select to authenticated
  using (learner_id = auth.uid());

create policy material_geoeffnet_admin_all on material_geoeffnet
  for all to authenticated
  using (fn_is_afcj_admin())
  with check (fn_is_afcj_admin());

-- Merkt „geöffnet“ für die angemeldete Person. Fehler, wenn sie die Lektion
-- nicht lesen darf; ohne Einschreibung (AfCJ admin, Vorschau) still nichts.
create or replace function fn_material_geoeffnet(p_resource uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lesson uuid;
  v_org uuid;
begin
  select lesson_id into v_lesson from lesson_resource where id = p_resource;
  if v_lesson is null or not (fn_kann_lektion_lesen(v_lesson) or fn_is_afcj_admin()) then
    raise exception 'Lektionslayout: Material nicht lesbar' using errcode = '42501';
  end if;

  v_org := fn_lektion_einschreibung_org(v_lesson);
  if v_org is null then
    return;
  end if;

  insert into material_geoeffnet (organisation_id, learner_id, resource_id)
  values (v_org, auth.uid(), p_resource)
  on conflict (learner_id, resource_id) do nothing;
end;
$$;

comment on function fn_material_geoeffnet(uuid) is
  'Lektionslayout: Merkt, dass die angemeldete Person ein Material oder Video der Lektion geöffnet hat.';

revoke execute on function fn_material_geoeffnet(uuid) from public, anon;
grant execute on function fn_material_geoeffnet(uuid) to authenticated;
