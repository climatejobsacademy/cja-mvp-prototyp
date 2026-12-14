-- 0079_vokabel_bildquelle.sql
-- SR-104, SR-84, SR-101, SR-24 (ergänzt 03.12.2026): Bildquelle zu einem
-- Vokabel-Bild (z. B. Urheber:in, Lizenz, Link als Text), damit Bilder mit
-- Lizenz wie CC BY-SA die Quelle sichtbar unter dem Bild zeigen. Nur additiv.
--
-- Entschieden 2026-12-03 (Produkt-Lead):
--   - Eine optionale Textspalte, gepflegt in der Import-Vorlage (Spalte
--     „Bildquelle“). Nur mit Bild erlaubt, nicht leer, höchstens 300 Zeichen.
--   - Ändert sich die Bildquelle, fällt ein veröffentlichtes Warm-up auf
--     Entwurf wie bei jeder anderen sichtbaren Änderung (0076).
--   - Lesen und Schreiben wie die übrigen Spalten von vokabel (0076); keine
--     neue Policy.

alter table vokabel
  add column bild_quelle text,
  add constraint vokabel_bild_quelle_mit_bild check (
    bild_quelle is null
    or (bild is not null and btrim(bild_quelle) <> '' and char_length(bild_quelle) <= 300)
  );

comment on column vokabel.bild_quelle is
  'Bildquelle als Text (z. B. Urheber:in, Lizenz, Link), steht klein unter dem Bild; nur mit Bild. SR-104.';

-- Inhalt geändert: wie 0076, zusätzlich die Bildquelle.
create or replace function fn_vokabel_inhalt_geaendert()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if (new.wort, new.erklaerung, new.beispiel, new.formen, new.bild, new.bild_alt, new.bild_quelle)
     is distinct from
     (old.wort, old.erklaerung, old.beispiel, old.formen, old.bild, old.bild_alt, old.bild_quelle) then
    update warmup
       set status = 'entwurf', inhalt_version = inhalt_version + 1
     where id in (select warmup_id from warmup_vokabel where vokabel_id = new.id);
  end if;
  return new;
end;
$$;
