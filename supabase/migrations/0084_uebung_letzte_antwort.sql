-- 0084_uebung_letzte_antwort.sql
-- SR-114, SR-115 (Schritt 3, Beschriften und Schaltplan): fn_uebungen_lektion
-- liefert je Station zusätzlich die eigene letzte Antwort, wenn sie richtig
-- war. So zeigt die Ansicht gelöste Stellen auch nach dem Neuladen im Bild
-- (Begriff bzw. Symbol). Nur die eigene Antwort (auth.uid()), nie die anderer
-- Lernender; eine falsche letzte Antwort gibt null. Die Lösung einer noch
-- nicht gelösten Station verrät das nicht.
--
-- Rein additiv: ersetzt nur die Lesefunktion aus 0083 (gleiche Signatur,
-- Rechte bleiben), keine Tabellen, nichts wird zusätzlich gespeichert.

create or replace function fn_uebungen_lektion(p_lesson uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(
           jsonb_build_object(
             'id', u.id,
             'kennung', u.kennung,
             'position', u.position,
             'format', u.format,
             'titel', u.titel,
             'anleitung', u.anleitung,
             'bild', u.bild,
             'bild_alt', u.bild_alt,
             'bild_quelle', u.bild_quelle,
             'lueckentext', u.lueckentext,
             'optionen', u.optionen,
             'stationen', (
               select coalesce(jsonb_agg(
                        jsonb_build_object(
                          'id', s.id,
                          'kennung', s.kennung,
                          'position', s.position,
                          'aufgabe', s.aufgabe,
                          'versuche', (select count(*) from uebung_versuch v
                                       where v.station_id = s.id and v.learner_id = auth.uid()),
                          'fehlversuche', (select count(*) from uebung_versuch v
                                           where v.station_id = s.id and v.learner_id = auth.uid() and not v.richtig),
                          'zuletzt_richtig', (select v.richtig from uebung_versuch v
                                              where v.station_id = s.id and v.learner_id = auth.uid()
                                              order by v.nummer desc limit 1),
                          'loesung_gesehen', exists (select 1 from uebung_loesung_gezeigt g
                                                     where g.station_id = s.id and g.learner_id = auth.uid()),
                          -- 0084: eigene letzte Antwort, nur wenn sie richtig war (gelöste Stellen im Bild)
                          'letzte_richtige_antwort', (select case when v.richtig then v.antwort end from uebung_versuch v
                                                      where v.station_id = s.id and v.learner_id = auth.uid()
                                                      order by v.nummer desc limit 1)
                        ) order by s.position), '[]'::jsonb)
               from uebung_station s
               where s.uebung_id = u.id and s.aktiv
             )
           ) order by u.position, u.kennung), '[]'::jsonb)
  from uebung u
  where u.lesson_id = p_lesson
    and u.aktiv
    and auth.uid() is not null
    and (fn_kann_lektion_lesen(p_lesson) or fn_is_afcj_admin());
$$;

comment on function fn_uebungen_lektion(uuid) is
  'SR-114/SR-115: Übungen einer lesbaren Lektion mit Stationen ohne Lösung, dem eigenen Stand je Station und der eigenen letzten richtigen Antwort (0084).';
