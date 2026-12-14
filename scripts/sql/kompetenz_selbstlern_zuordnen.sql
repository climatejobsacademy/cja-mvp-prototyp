-- Entscheidung 09.12.2026 (Produkt-Lead): Ein theoretischer Teilschritt gilt
-- erst als erreicht, wenn die Anwesenheit im Live-Unterricht bestätigt UND die
-- zugehörige Selbstlern-Lektion erledigt ist (mit Prüfung: Abschlusstest
-- bestanden). Dafür erbt jede Selbstlern-Lektion die Zuordnungen ihrer
-- Live-Lektion (lesson.live_lektion_id); competency_fulfilment (0052) verlangt
-- dann beide. Gilt für alle Module. Wiederholbar (on conflict do nothing).
-- Neue Importe ordnen beide selbst zu (scripts/import-plan/import.sql).
insert into content_competency_mapping (lesson_id, competency_step_id)
select s.id, m.competency_step_id
  from lesson s
  join content_competency_mapping m on m.lesson_id = s.live_lektion_id
 where s.live_lektion_id is not null
on conflict do nothing;
