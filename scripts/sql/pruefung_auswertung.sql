-- scripts/sql/pruefung_auswertung.sql
-- Team-Auswertung der Prüfungsfragen (SR-100, SR-105), nur lesend und nur
-- aggregiert: Häufigkeiten und Anteile je Lektion, Frage, Teilschritt und Tag,
-- keine Personen, keine Antworttexte. Grundlage: pruefung_durchgang,
-- pruefung_antwort, pruefungsfrage, competency_step (Migrationen 0077, 0082).
--
-- Aufruf (Beispiel Staging, Ref keijrwvegmwgpvprpoxa; Production nur mit
-- Freigabe und Ref vqfnmkcfjsudsujiuoqm; Passwort aus dem Schlüsselbund, nie
-- im Klartext):
--   PGPASSWORD="$(security find-generic-password -s cja-db-irl -w)" psql \
--     "host=<Session-Pooler> port=5432 dbname=postgres user=postgres.keijrwvegmwgpvprpoxa sslmode=require" \
--     -X -A -F ' | ' -v ON_ERROR_STOP=1 \
--     -v kohorte='<Name der Kohorte>' -v traeger='<Domain-Muster der Trainer-Konten, sonst ->' \
--     -v ab='2027-01-04' \
--     -f scripts/sql/pruefung_auswertung.sql
--
-- Herausgerechnet wie in praxis_auswertung.sql: Teamkonten (eigene Domain),
-- Personen mit Rolle trainer oder afcj_admin und Konten, deren Domain auf
-- :traeger passt. Das Muster wird beim Aufruf übergeben und steht nicht im
-- Repo. Ergebnisse gehören als Häufigkeiten nach Notion (Pilot Data), nicht
-- ins Repo.
--
-- :ab (optional, JJJJ-MM-TT): nur Durchgänge und Antworten ab diesem Tag
-- (Berliner Zeit).
--
-- „Richtig im ersten Versuch“ (SR-100): je Person und Frage zählt die
-- früheste Antwort; Anteil = Personen mit richtiger erster Antwort / Personen,
-- die die Frage beantwortet haben. Übungsdurchgänge zählen mit, denn auch
-- dort ist die erste Antwort einer Person auf eine Frage aussagekräftig.

\if :{?ab}
\else
  \set ab '2000-01-01'
\endif


-- Schreibschutz erst nach dem Anlegen der (nur in dieser Sitzung sichtbaren) Hilfsansichten.
set session characteristics as transaction read only;
select 'read_only=' || current_setting('transaction_read_only') as pruefung;

\echo === Überblick
with p as (
  select e.learner_id from enrolment e
  join cohort c on c.id = e.cohort_id and c.name = :'kohorte'
  join auth.users u on u.id = e.learner_id
  where e.status = 'aktiv'
    and u.email not ilike '%@climatejobsacademy.com'
    and split_part(u.email, '@', 2) not ilike :'traeger'
    and not exists (select 1 from role_assignment r where r.person_id = e.learner_id and r.rolle in ('trainer', 'afcj_admin'))
),
d as (
  select d.* from pruefung_durchgang d join p on p.learner_id = d.learner_id
  where (d.created_at at time zone 'Europe/Berlin')::date >= :'ab'::date
)
select (select count(*) from p) as lernende_in_kohorte,
       count(distinct d.learner_id) as mit_durchgang,
       count(*) as durchgaenge,
       count(*) filter (where d.abgeschlossen_am is null) as offen,
       count(*) filter (where d.gewertet) as gewertet,
       count(*) filter (where d.gewertet and d.bestanden) as gewertet_bestanden,
       count(*) filter (where d.gewertet = false) as uebung
from d;

\echo === Je Lektion: Personen, Abschluss, Durchgänge bis zum Bestehen, Abschlussergebnis
with p as (
  select e.learner_id from enrolment e
  join cohort c on c.id = e.cohort_id and c.name = :'kohorte'
  join auth.users u on u.id = e.learner_id
  where e.status = 'aktiv'
    and u.email not ilike '%@climatejobsacademy.com'
    and split_part(u.email, '@', 2) not ilike :'traeger'
    and not exists (select 1 from role_assignment r where r.person_id = e.learner_id and r.rolle in ('trainer', 'afcj_admin'))
),
je_person as (
  select d.pruefung_id, d.learner_id,
         bool_or(d.gewertet and d.bestanden) as bestanden,
         count(*) filter (where d.gewertet) as gewertet,
         min(d.nummer) filter (where d.gewertet and d.bestanden) as bestanden_in,
         avg(d.richtig::numeric / d.anzahl_fragen) filter (where d.gewertet) as abschluss
  from pruefung_durchgang d join p on p.learner_id = d.learner_id
  where (d.created_at at time zone 'Europe/Berlin')::date >= :'ab'::date
  group by 1, 2
)
select coalesce(c.name, '?') as kurs,
       count(*) as personen,
       count(*) filter (where j.bestanden) as bestanden,
       count(*) filter (where j.bestanden_in = 1) as im_1,
       count(*) filter (where j.bestanden_in = 2) as im_2,
       count(*) filter (where j.bestanden_in = 3) as im_3,
       count(*) filter (where not j.bestanden and j.gewertet >= 3) as nicht_bestanden_fest,
       round(100 * avg(j.abschluss)) as abschluss_prozent_mittel
from je_person j
join pruefung pr on pr.id = j.pruefung_id
join lesson l on l.id = pr.lesson_id
left join course c on c.id = l.course_id
group by pr.id, c.name order by c.name, pr.id;

\echo === Je Frage: Versuche und Anteil richtig im ersten Versuch (schwächste zuerst)
with p as (
  select e.learner_id from enrolment e
  join cohort c on c.id = e.cohort_id and c.name = :'kohorte'
  join auth.users u on u.id = e.learner_id
  where e.status = 'aktiv'
    and u.email not ilike '%@climatejobsacademy.com'
    and split_part(u.email, '@', 2) not ilike :'traeger'
    and not exists (select 1 from role_assignment r where r.person_id = e.learner_id and r.rolle in ('trainer', 'afcj_admin'))
),
a as (
  select a.* from pruefung_antwort a join p on p.learner_id = a.learner_id
  where (a.created_at at time zone 'Europe/Berlin')::date >= :'ab'::date
),
erste as (
  select distinct on (a.learner_id, a.frage_id) a.frage_id, a.richtig
  from a order by a.learner_id, a.frage_id, a.created_at
)
select f.kennung as frage, f.fragetyp, ts.kennung as teilschritt,
       (select count(*) from a where a.frage_id = f.id) as versuche,
       count(e.*) as personen,
       round(100.0 * count(*) filter (where e.richtig) / nullif(count(e.*), 0)) as richtig_erster_versuch_prozent,
       round(100.0 * (select count(*) from a where a.frage_id = f.id and a.richtig) / nullif((select count(*) from a where a.frage_id = f.id), 0)) as richtig_alle_prozent,
       f.aktiv
from pruefungsfrage f
join erste e on e.frage_id = f.id
left join competency_step ts on ts.id = f.teilschritt_id
group by f.id, f.kennung, f.fragetyp, ts.kennung, f.aktiv
order by richtig_erster_versuch_prozent, f.kennung;

\echo === Je Teilschritt: Anteil richtig im ersten Versuch
with p as (
  select e.learner_id from enrolment e
  join cohort c on c.id = e.cohort_id and c.name = :'kohorte'
  join auth.users u on u.id = e.learner_id
  where e.status = 'aktiv'
    and u.email not ilike '%@climatejobsacademy.com'
    and split_part(u.email, '@', 2) not ilike :'traeger'
    and not exists (select 1 from role_assignment r where r.person_id = e.learner_id and r.rolle in ('trainer', 'afcj_admin'))
),
erste as (
  select distinct on (a.learner_id, a.frage_id) a.learner_id, a.frage_id, a.richtig
  from pruefung_antwort a join p on p.learner_id = a.learner_id
  where (a.created_at at time zone 'Europe/Berlin')::date >= :'ab'::date
  order by a.learner_id, a.frage_id, a.created_at
)
select coalesce(ts.kennung, '(ohne)') as teilschritt,
       count(distinct f.id) as fragen,
       count(distinct e.learner_id) as personen,
       count(*) as erste_antworten,
       round(100.0 * count(*) filter (where e.richtig) / count(*)) as richtig_erster_versuch_prozent
from erste e
join pruefungsfrage f on f.id = e.frage_id
left join competency_step ts on ts.id = f.teilschritt_id
group by ts.kennung
order by richtig_erster_versuch_prozent, teilschritt;

\echo === Je Tag (Berliner Zeit): Antworten, Personen, beendete Durchgänge
with p as (
  select e.learner_id from enrolment e
  join cohort c on c.id = e.cohort_id and c.name = :'kohorte'
  join auth.users u on u.id = e.learner_id
  where e.status = 'aktiv'
    and u.email not ilike '%@climatejobsacademy.com'
    and split_part(u.email, '@', 2) not ilike :'traeger'
    and not exists (select 1 from role_assignment r where r.person_id = e.learner_id and r.rolle in ('trainer', 'afcj_admin'))
),
tage as (
  select (a.created_at at time zone 'Europe/Berlin')::date as tag, a.learner_id, 'antwort' as art
  from pruefung_antwort a join p on p.learner_id = a.learner_id
  union all
  select (d.abgeschlossen_am at time zone 'Europe/Berlin')::date, d.learner_id, 'durchgang'
  from pruefung_durchgang d join p on p.learner_id = d.learner_id
  where d.abgeschlossen_am is not null
)
select tag,
       count(*) filter (where art = 'antwort') as antworten,
       count(distinct learner_id) filter (where art = 'antwort') as personen,
       count(*) filter (where art = 'durchgang') as durchgaenge_beendet
from tage where tag >= :'ab'::date
group by tag order by tag;
