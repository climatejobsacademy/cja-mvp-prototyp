-- 050_vokabel_bildquelle.test.sql
-- SR-104 (ergänzt 03.12.2026, Migration 0079): Bildquelle an vokabel.
-- Geprüft: Spalte, nur mit Bild, nicht leer, Länge, Bild entfernen nur mit
-- Quelle, Entwurf bei geänderter Bildquelle. Keine neue Policy (Lesen und
-- Schreiben wie 0076, RLS-Tests in 047).
--
-- Ausführen mit: supabase test db
begin;

create extension if not exists pgtap schema extensions;

select plan(8);

-- Fixtures (als Superuser), Kennungen …050xxx
insert into programme (id, name, kuerzel, status) values
  ('00000000-0000-0000-0000-000000050021', 'Programm BQ', 'BQ-P1', 'published');
insert into course (id, programme_id, name, typ, reihenfolge, status) values
  ('00000000-0000-0000-0000-000000050031', '00000000-0000-0000-0000-000000050021', 'Kurs BQ', 'synchron', 1, 'published');
insert into lesson (id, course_id, name, content_type, reihenfolge, status) values
  ('00000000-0000-0000-0000-0000000500a1', '00000000-0000-0000-0000-000000050031', 'LA', 'live', 1, 'published');
insert into vokabel (id, programme_id, kennung, wort, erklaerung, beispiel, bild, bild_alt, bild_quelle) values
  ('00000000-0000-0000-0000-0000000500c1', '00000000-0000-0000-0000-000000050021', 'bq-1', 'der Motor', 'Treibt an.', 'Der Motor läuft.',
   'motor.jpg', 'Ein Elektromotor', 'Foto: Beispiel, CC BY-SA 4.0');
insert into warmup (id, lesson_id) values
  ('00000000-0000-0000-0000-0000000500d1', '00000000-0000-0000-0000-0000000500a1');
insert into warmup_vokabel (warmup_id, vokabel_id, reihenfolge) values
  ('00000000-0000-0000-0000-0000000500d1', '00000000-0000-0000-0000-0000000500c1', 1);
update warmup set status = 'veroeffentlicht' where id = '00000000-0000-0000-0000-0000000500d1';

select has_column('public', 'vokabel', 'bild_quelle', 'SR-104: Spalte vokabel.bild_quelle existiert');

select is(
  (select bild_quelle from vokabel where id = '00000000-0000-0000-0000-0000000500c1'),
  'Foto: Beispiel, CC BY-SA 4.0', 'SR-104: Bild mit Bildquelle lässt sich speichern');

select throws_ok(
  $$insert into vokabel (programme_id, kennung, wort, erklaerung, beispiel, bild_quelle)
    values ('00000000-0000-0000-0000-000000050021', 'bq-2', 'die Welle', 'Dreht sich.', 'Die Welle dreht.', 'Foto: X')$$,
  '23514', null, 'SR-104: Bildquelle ohne Bild wird abgelehnt');

select throws_ok(
  $$update vokabel set bild_quelle = '   ' where id = '00000000-0000-0000-0000-0000000500c1'$$,
  '23514', null, 'SR-104: leere Bildquelle wird abgelehnt');

select throws_ok(
  $$update vokabel set bild_quelle = repeat('x', 301) where id = '00000000-0000-0000-0000-0000000500c1'$$,
  '23514', null, 'SR-104: Bildquelle über 300 Zeichen wird abgelehnt');

select throws_ok(
  $$update vokabel set bild = null, bild_alt = null where id = '00000000-0000-0000-0000-0000000500c1'$$,
  '23514', null, 'SR-104: Bild entfernen, solange eine Bildquelle steht, wird abgelehnt');

update vokabel set bild_quelle = 'Foto: Beispiel, CC BY-SA 4.0, geändert'
 where id = '00000000-0000-0000-0000-0000000500c1';
select is(
  (select status::text from warmup where id = '00000000-0000-0000-0000-0000000500d1'),
  'entwurf', 'SR-84: geänderte Bildquelle setzt das Warm-up auf Entwurf');

update warmup set status = 'veroeffentlicht' where id = '00000000-0000-0000-0000-0000000500d1';
update vokabel set bild_quelle = 'Foto: Beispiel, CC BY-SA 4.0, geändert'
 where id = '00000000-0000-0000-0000-0000000500c1';
select is(
  (select status::text from warmup where id = '00000000-0000-0000-0000-0000000500d1'),
  'veroeffentlicht', 'SR-84: unveränderte Bildquelle lässt das Warm-up veröffentlicht');

select * from finish();
rollback;
