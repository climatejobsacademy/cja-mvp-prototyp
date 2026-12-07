-- 0081_pruefung_optionen_bilder.sql
-- SR-105 (ergänzt 03.12.2026, zweiter Schritt nach 0080): auch die
-- Antwortoptionen einer Prüfungsfrage können ein Bild haben.
--
-- Entschieden 2026-12-03 (Produkt-Lead):
--   - Eine Option hat Text, Bild oder beides. Ohne Text trägt die
--     Pflicht-Bildbeschreibung die Option (Screenreader).
--   - Je Option optional eine Bildquelle (Spalten "Bildquelle A" bis "E").
--   - Bilder wie bei der Frage (0080): Dateiname PNG/JPG/WebP im Bucket
--     fachsprache-bilder unter "pruefungen/<programme_id>/<datei>"; lesen
--     darf, wer die Lektion einer aktiven Frage lesen kann, die die Datei als
--     Frage- oder Optionsbild nennt.
--   - Ist eine Frage beantwortet, bleiben auch die Optionsbilder fest;
--     Beschreibungen und Quellen bleiben korrigierbar.
--
-- Gespeichert als parallele Listen zu optionen (gleiche Länge, Einträge null
-- für Optionen ohne Bild); ohne Optionsbild sind alle drei Listen null.
-- Nicht rein additiv: Constraint pruefungsfrage_optionen wird ersetzt
-- (erweitert: leerer Optionstext nur mit Bild), die Funktionen
-- fn_pruefungsfrage_inhalt_fest, fn_pruefung_durchgang_fragen (gleiche
-- Signatur, je Option zusätzlich bild, bild_alt, bild_quelle) und
-- fn_kann_pruefungsbild_lesen werden ersetzt.

alter table pruefungsfrage
  add column optionen_bild text[],
  add column optionen_bild_alt text[],
  add column optionen_bild_quelle text[];

comment on column pruefungsfrage.optionen_bild is
  'Bild je Option (gleiche Länge wie optionen, null = ohne Bild), Dateiname unter pruefungen/<programme_id>/. SR-105.';
comment on column pruefungsfrage.optionen_bild_alt is 'Bildbeschreibung je Option (Pflicht mit Bild). SR-105.';
comment on column pruefungsfrage.optionen_bild_quelle is 'Bildquelle je Option (optional, nur mit Bild, höchstens 300 Zeichen). SR-105.';

-- Optionen mit ihren Bildern prüfen (für den Check-Constraint).
create or replace function fn_pruefungsfrage_optionen_gueltig(
  p_optionen text[], p_bild text[], p_alt text[], p_quelle text[]
)
returns boolean
language sql
immutable
set search_path = public
as $$
  select coalesce(
    array_ndims(p_optionen) = 1
    and array_length(p_optionen, 1) between 3 and 5
    and array_position(p_optionen, null) is null
    and case
      when p_bild is null then
        p_alt is null and p_quelle is null
        and not exists (select 1 from unnest(p_optionen) t where btrim(t) = '')
      else
        array_ndims(p_bild) = 1 and array_ndims(p_alt) = 1 and array_ndims(p_quelle) = 1
        and array_length(p_bild, 1) = array_length(p_optionen, 1)
        and array_length(p_alt, 1) = array_length(p_optionen, 1)
        and array_length(p_quelle, 1) = array_length(p_optionen, 1)
        and not exists (
          select 1 from generate_series(1, array_length(p_optionen, 1)) i
          where case
            when p_bild[i] is null then
              p_alt[i] is not null or p_quelle[i] is not null or btrim(p_optionen[i]) = ''
            else
              not (p_bild[i] ~* '^[a-z0-9][a-z0-9._-]{0,99}\.(png|jpe?g|webp)$') or p_bild[i] like '%..%'
              or p_alt[i] is null or btrim(p_alt[i]) = ''
              or (p_quelle[i] is not null and (btrim(p_quelle[i]) = '' or char_length(p_quelle[i]) > 300))
          end
        )
    end,
    false);
$$;

alter table pruefungsfrage drop constraint pruefungsfrage_optionen;
alter table pruefungsfrage add constraint pruefungsfrage_optionen check (
  fn_pruefungsfrage_optionen_gueltig(optionen, optionen_bild, optionen_bild_alt, optionen_bild_quelle)
);

-- Beantwortete Frage: auch die Optionsbilder bleiben fest.
create or replace function fn_pruefungsfrage_inhalt_fest()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if (new.fragetext, new.optionen, new.richtige_option, new.bild, new.optionen_bild)
     is distinct from (old.fragetext, old.optionen, old.richtige_option, old.bild, old.optionen_bild)
     and exists (select 1 from pruefung_antwort a where a.frage_id = old.id) then
    raise exception 'SR-105: Frage % ist schon beantwortet; inhaltliche Änderung nur mit neuer Fragen-ID', old.kennung
      using errcode = '23514';
  end if;
  return new;
end;
$$;

-- Fragen eines Durchgangs: wie 0080, je Option zusätzlich das Bild.
create or replace function fn_pruefung_durchgang_fragen(p_durchgang uuid)
returns table (
  "position" integer,
  frage_id uuid,
  fragetyp text,
  fragetext text,
  optionen jsonb,
  gewaehlte_option smallint,
  richtig boolean,
  richtige_option smallint,
  erklaerung_richtig text,
  erklaerung_gewaehlt text,
  loesungsweg text,
  quelle text,
  programme_id uuid,
  bild text,
  bild_alt text,
  bild_quelle text
)
language sql
stable
security definer
set search_path = public
as $$
  select df.position,
         f.id,
         f.fragetyp,
         f.fragetext,
         (select jsonb_agg(jsonb_build_object(
                   'nr', o.nr, 'text', f.optionen[o.nr],
                   'bild', f.optionen_bild[o.nr], 'bild_alt', f.optionen_bild_alt[o.nr], 'bild_quelle', f.optionen_bild_quelle[o.nr])
                 order by o.ord)
            from unnest(df.optionen_reihenfolge) with ordinality as o(nr, ord)),
         a.gewaehlte_option,
         a.richtig,
         case when a.id is not null then f.richtige_option end,
         case when a.id is not null then f.erklaerungen[f.richtige_option] end,
         case when a.id is not null and not a.richtig then f.erklaerungen[a.gewaehlte_option] end,
         case when a.id is not null then f.loesungsweg end,
         case when a.id is not null then f.quelle end,
         f.programme_id,
         f.bild,
         f.bild_alt,
         f.bild_quelle
  from pruefung_durchgang d
  join pruefung_durchgang_frage df on df.durchgang_id = d.id
  join pruefungsfrage f on f.id = df.frage_id
  left join pruefung_antwort a on a.durchgang_id = d.id and a.frage_id = f.id
  where d.id = p_durchgang
    and d.learner_id = auth.uid()
  order by df.position;
$$;

-- Bilder lesen: Frage- oder Optionsbild einer aktiven Frage einer lesbaren Lektion.
create or replace function fn_kann_pruefungsbild_lesen(p_programm text, p_datei text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from pruefungsfrage f
    join pruefung p on p.id = f.pruefung_id
    where f.programme_id::text = p_programm
      and (f.bild = p_datei or p_datei = any (f.optionen_bild))
      and f.aktiv
      and fn_kann_lektion_lesen(p.lesson_id)
  );
$$;
