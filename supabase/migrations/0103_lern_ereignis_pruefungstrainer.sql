-- 0103_lern_ereignis_pruefungstrainer.sql
-- Prüfungstrainer (SR-118), Evaluation Modul IV (Entscheidung Produkt-Lead
-- 16.12.2026): viertes Ereignis ohne Inhalte, über welchen Einstieg jemand
-- den Prüfungstrainer öffnet:
--   - pruefungstrainer_geoeffnet: Ziel = Einstieg ("home", "stundenplan",
--     "abschlusstest", "leiste"); keine Lektion, kein Modul, kein Wort.
-- Ergänzt 18.12.2026 um "leiste" (Knopf in der Lernhilfen-Leiste, SR-107),
-- bevor 0103 auf Production lief; Staging bekommt dieselbe Änderung über 0110.
-- Nur für Lernende einer Kohorte mit Prüfungstrainer. Lesen nur AfCJ admin,
-- Auswertung nur zusammengefasst (scripts/sql/lern_ereignis_auswertung.sql).
-- Löschweg: on delete cascade an person, wie 0090.

alter table lern_ereignis drop constraint lern_ereignis_art_check;
alter table lern_ereignis add constraint lern_ereignis_art_check
  check (art in ('sprachtrainer_geoeffnet', 'empfehlung_geklickt', 'vokabel_geoeffnet', 'pruefungstrainer_geoeffnet'));

alter table lern_ereignis drop constraint lern_ereignis_check;
alter table lern_ereignis add constraint lern_ereignis_check check (
  (art = 'sprachtrainer_geoeffnet' and modul_id is not null and lesson_id is null and vokabel_id is null)
  or (art = 'empfehlung_geklickt' and lesson_id is not null and modul_id is null and vokabel_id is null)
  or (art = 'vokabel_geoeffnet' and vokabel_id is not null and lesson_id is null and modul_id is null)
  or (art = 'pruefungstrainer_geoeffnet' and vokabel_id is null and lesson_id is null and modul_id is null
      and ziel in ('home', 'stundenplan', 'abschlusstest', 'leiste'))
);

comment on table lern_ereignis is
  'Evaluation Modul IV: Sprachtrainer geöffnet, Empfehlung geklickt, Vokabel geöffnet, Prüfungstrainer geöffnet (Einstieg); ohne Inhalte. Nur Einfügen über fn_lern_ereignis_melden, fn_lern_ereignis_vokabel bzw. fn_lern_ereignis_pruefungstrainer; keine Änderung; Auswertung nur aggregiert.';

create or replace function fn_lern_ereignis_pruefungstrainer(p_einstieg text)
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
  if p_einstieg is null or p_einstieg not in ('home', 'stundenplan', 'abschlusstest', 'leiste') then
    raise exception 'Lern-Ereignis: Einstieg ungültig' using errcode = '22023';
  end if;

  -- Nur eigene aktive Einschreibung in einer Kohorte mit Prüfungstrainer.
  select e.organisation_id into v_org
  from enrolment e
  join cohort co on co.id = e.cohort_id
  where e.learner_id = auth.uid()
    and e.status = 'aktiv'
    and co.pruefungstrainer_ab is not null
  order by e.created_at
  limit 1;

  -- Ohne passende Einschreibung still nichts (z. B. AfCJ admin).
  if v_org is null then
    return;
  end if;

  -- Doppelklicks: gleicher Einstieg höchstens alle 3 Sekunden.
  if exists (
    select 1 from lern_ereignis
    where learner_id = auth.uid()
      and art = 'pruefungstrainer_geoeffnet'
      and ziel = p_einstieg
      and created_at > clock_timestamp() - interval '3 seconds'
  ) then
    return;
  end if;

  insert into lern_ereignis (organisation_id, learner_id, art, ziel)
  values (v_org, auth.uid(), 'pruefungstrainer_geoeffnet', p_einstieg);
end;
$$;

comment on function fn_lern_ereignis_pruefungstrainer(text) is
  'SR-118 (0103): „Prüfungstrainer geöffnet“ mit Einstieg (home, stundenplan, abschlusstest, leiste) für Lernende einer Kohorte mit Prüfungstrainer; sonst still nichts; gleicher Einstieg höchstens alle 3 Sekunden.';

revoke execute on function fn_lern_ereignis_pruefungstrainer(text) from public, anon;
grant execute on function fn_lern_ereignis_pruefungstrainer(text) to authenticated;
