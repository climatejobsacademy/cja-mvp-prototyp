-- 0092_lern_ereignis_vokabel.sql
-- Vokabelklick ausbauen, Variante B2 (Entscheidung 14.12.2026), SR-24
-- Ergänzung A: drittes Ereignis „Vokabel geöffnet“ für die Evaluation von
-- Modul IV, ohne Inhalte:
--   - vokabel_geoeffnet: Fachwort im Vokabelklick geöffnet
--     (Wort-Kennung, entschieden von Produkt-Lead 14.12.2026; Ziel = Ort,
--     z. B. "lektion", "uebung", "wissens_check", "hilfe", "chat")
-- Kein Text, kein Satz, keine Antwort. Lesen nur AfCJ admin, Auswertung nur
-- zusammengefasst (scripts/sql/lern_ereignis_auswertung.sql). Löschweg:
-- on delete cascade an person und vokabel, wie 0090.

alter table lern_ereignis add column vokabel_id uuid references vokabel (id) on delete cascade;
create index lern_ereignis_vokabel_idx on lern_ereignis (vokabel_id) where vokabel_id is not null;

comment on column lern_ereignis.vokabel_id is
  'Nur bei vokabel_geoeffnet: das geöffnete Fachwort (Kennung, kein Text).';

alter table lern_ereignis drop constraint lern_ereignis_art_check;
alter table lern_ereignis add constraint lern_ereignis_art_check
  check (art in ('sprachtrainer_geoeffnet', 'empfehlung_geklickt', 'vokabel_geoeffnet'));

alter table lern_ereignis drop constraint lern_ereignis_check;
alter table lern_ereignis add constraint lern_ereignis_check check (
  (art = 'sprachtrainer_geoeffnet' and modul_id is not null and lesson_id is null and vokabel_id is null)
  or (art = 'empfehlung_geklickt' and lesson_id is not null and modul_id is null and vokabel_id is null)
  or (art = 'vokabel_geoeffnet' and vokabel_id is not null and lesson_id is null and modul_id is null)
);

comment on table lern_ereignis is
  'Evaluation Modul IV: Sprachtrainer geöffnet, Empfehlung geklickt, Vokabel geöffnet; ohne Inhalte. Nur Einfügen über fn_lern_ereignis_melden bzw. fn_lern_ereignis_vokabel; keine Änderung; Auswertung nur aggregiert.';

-- Eigene Funktion statt eines fünften Parameters: fn_lern_ereignis_melden
-- bleibt unverändert (Aufrufe aus 0090/0091 laufen weiter).
create or replace function fn_lern_ereignis_vokabel(p_vokabel uuid, p_ort text)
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
  if p_vokabel is null then
    raise exception 'Lern-Ereignis: Wort fehlt' using errcode = '22023';
  end if;
  if p_ort is null or p_ort !~ '^[a-z0-9:_-]{1,40}$' then
    raise exception 'Lern-Ereignis: Ort ungültig' using errcode = '22023';
  end if;

  -- Wort → Programm → eigene Einschreibung.
  select e.organisation_id into v_org
  from vokabel v
  join cohort co on co.programme_id = v.programme_id
  join enrolment e on e.cohort_id = co.id
  where v.id = p_vokabel
    and e.learner_id = auth.uid()
    and e.status in ('aktiv', 'abgeschlossen')
  order by (e.status = 'aktiv') desc, e.created_at
  limit 1;

  -- Ohne Einschreibung still nichts (z. B. AfCJ admin in der Vorschau).
  if v_org is null then
    return;
  end if;

  -- Doppelklicks: gleiches Wort am gleichen Ort höchstens alle 3 Sekunden.
  if exists (
    select 1 from lern_ereignis
    where learner_id = auth.uid()
      and art = 'vokabel_geoeffnet'
      and vokabel_id = p_vokabel
      and ziel = p_ort
      and created_at > clock_timestamp() - interval '3 seconds'
  ) then
    return;
  end if;

  insert into lern_ereignis (organisation_id, learner_id, art, vokabel_id, ziel)
  values (v_org, auth.uid(), 'vokabel_geoeffnet', p_vokabel, p_ort);
end;
$$;

comment on function fn_lern_ereignis_vokabel(uuid, text) is
  'SR-24 Ergänzung A (0092): „Vokabel geöffnet“ für eingeschriebene Lernende; ohne Einschreibung still nichts; gleiches Wort und Ort höchstens alle 3 Sekunden.';

revoke execute on function fn_lern_ereignis_vokabel(uuid, text) from public, anon;
grant execute on function fn_lern_ereignis_vokabel(uuid, text) to authenticated;
