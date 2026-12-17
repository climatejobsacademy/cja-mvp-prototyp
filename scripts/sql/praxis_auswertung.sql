-- scripts/sql/praxis_auswertung.sql
-- Tägliche Auswertung des Praxisflows (SR-92), nur lesend und nur
-- aggregiert: Häufigkeiten, Mediane, keine Personen, keine Inhalte.
-- Grundlage: praxis_ereignis (0064), field_job.phase / praxisflow (0058 ff.).
-- Seit 0094 (Phasenzuschnitt, praxisflow.version = 2) gibt es die Phase
-- reflexion; Messen liegt dann in Kontrollieren, das Deuten in Bewerten.
-- Phasen werden deshalb getrennt nach Ablauf (v2 / alt) gezählt.
--
-- Aufruf (Beispiel Production, Ref vqfnmkcfjsudsujiuoqm, nur mit Freigabe; Passwort aus dem
-- Schlüsselbund, nie im Klartext):
--   PGPASSWORD="$(security find-generic-password -s cja-db-fra -w)" psql \
--     "host=<Session-Pooler> port=5432 dbname=postgres user=postgres.vqfnmkcfjsudsujiuoqm sslmode=require" \
--     -X -A -F ' | ' -v ON_ERROR_STOP=1 \
--     -v kohorte='<Name der Kohorte>' -v traeger='<Domain-Muster der Trainer-Konten, sonst ->' \
--     -v ab='2026-11-16' \
--     -f scripts/sql/praxis_auswertung.sql
--
-- Herausgerechnet: Teamkonten (eigene Domain), Personen mit Rolle trainer
-- oder afcj_admin und Konten, deren Domain auf :traeger passt. Das Muster
-- wird beim Aufruf übergeben und steht nicht im Repo.
-- Ergebnisse gehören als Häufigkeiten nach Notion (Pilot Data), nicht ins Repo.
--
-- :ab (optional, JJJJ-MM-TT): nur Praxisaufträge ab diesem Datum zählen
-- (Phasen und Ergebnisse). Ohne :ab zählen auch ältere Aufträge, z. B. die
-- Modul-I-Aufträge, die seit 0068 ebenfalls im geführten Ablauf stehen.

\if :{?ab}
\else
  \set ab '2000-01-01'
\endif


-- Schreibschutz erst nach dem Anlegen der (nur in dieser Sitzung sichtbaren) Hilfsansichten.
set session characteristics as transaction read only;
select 'read_only=' || current_setting('transaction_read_only') as pruefung;

\echo === Praxisaufträge im geführten Ablauf je Phase (jetzt)
with p as (
  select e.learner_id from enrolment e
  join cohort c on c.id = e.cohort_id and c.name = :'kohorte'
  join auth.users u on u.id = e.learner_id
  where e.status = 'aktiv'
    and u.email not ilike '%@climatejobsacademy.com'
    and split_part(u.email, '@', 2) not ilike :'traeger'
    and not exists (select 1 from role_assignment r where r.person_id = e.learner_id and r.rolle in ('trainer', 'afcj_admin'))
)
select fj.phase, case when fj.praxisflow ->> 'version' = '2' then 'v2' else 'alt' end as ablauf, count(*) as auftraege,
       count(*) filter (where fj.phase not in ('abgeschlossen') and fj.phase_seit < now() - interval '30 minutes') as seit_ueber_30_min
from field_job fj join field_job_type t on t.id = fj.field_job_type_id and t.ablauf = 'gefuehrt'
join p on p.learner_id = fj.learner_id
where fj.datum >= :'ab'::date
group by fj.phase, 2 order by min(fn_praxis_phase_nr(fj.phase)), 2;

\echo === Neuer Ablauf (Version 2): Plan, Notizen, Reflexion (Häufigkeiten, Mediane)
with p as (
  select e.learner_id from enrolment e
  join cohort c on c.id = e.cohort_id and c.name = :'kohorte'
  join auth.users u on u.id = e.learner_id
  where e.status = 'aktiv'
    and u.email not ilike '%@climatejobsacademy.com'
    and split_part(u.email, '@', 2) not ilike :'traeger'
    and not exists (select 1 from role_assignment r where r.person_id = e.learner_id and r.rolle in ('trainer', 'afcj_admin'))
)
select count(*) as auftraege_v2,
       count(*) filter (where jsonb_array_length(coalesce(fj.praxisflow -> 'materialplan', '[]'::jsonb)) > 0) as mit_materialplan,
       round((percentile_cont(0.5) within group (order by jsonb_array_length(coalesce(fj.praxisflow -> 'materialplan', '[]'::jsonb))))::numeric, 1) as median_materialzeilen,
       count(*) filter (where jsonb_array_length(coalesce(fj.praxisflow -> 'arbeitsplan', '[]'::jsonb)) > 0) as mit_arbeitsplan,
       round((percentile_cont(0.5) within group (order by jsonb_array_length(coalesce(fj.praxisflow -> 'arbeitsplan', '[]'::jsonb))))::numeric, 1) as median_arbeitsschritte,
       count(*) filter (where fj.praxisflow ? 'notizen') as mit_notizen,
       count(*) filter (where fj.praxisflow ? 'plan_freigegeben_am') as plan_freigegeben,
       count(*) filter (where fj.praxisflow ? 'rueckblick_am') as rueckblick_gemacht,
       count(*) filter (where fj.phase = 'reflexion') as in_reflexion,
       count(*) filter (where fj.praxisflow ? 'bewertung_freigeschaltet') as bewertung_freigeschaltet,
       count(*) filter (where fj.praxisflow #> '{einschaetzung,selbst}' is not null) as mit_selbst,
       count(*) filter (where fj.praxisflow #> '{einschaetzung,peer}' is not null) as mit_peer,
       count(*) filter (where fj.praxisflow #> '{einschaetzung,trainer}' is not null) as mit_trainer
from field_job fj join field_job_type t on t.id = fj.field_job_type_id and t.ablauf = 'gefuehrt'
join p on p.learner_id = fj.learner_id
where fj.datum >= :'ab'::date and fj.praxisflow ->> 'version' = '2';

\echo === Ergebnisse und K.-o.-Durchläufe
with p as (
  select e.learner_id from enrolment e
  join cohort c on c.id = e.cohort_id and c.name = :'kohorte'
  join auth.users u on u.id = e.learner_id
  where e.status = 'aktiv'
    and u.email not ilike '%@climatejobsacademy.com'
    and split_part(u.email, '@', 2) not ilike :'traeger'
    and not exists (select 1 from role_assignment r where r.person_id = e.learner_id and r.rolle in ('trainer', 'afcj_admin'))
)
select coalesce(fj.praxisflow ->> 'ergebnis', '(offen)') as ergebnis, count(*) as auftraege,
       sum(jsonb_array_length(coalesce(fj.praxisflow -> 'durchlaeufe', '[]'::jsonb))) as ko_durchlaeufe
from field_job fj join field_job_type t on t.id = fj.field_job_type_id and t.ablauf = 'gefuehrt'
join p on p.learner_id = fj.learner_id
where fj.datum >= :'ab'::date
group by 1 order by 1;

\echo === Freigaben im Trainer-Bereich (0105, 0106): Anfragen, Entscheidungen und Wartezeit je Gate
with p as (
  select e.learner_id from enrolment e
  join cohort c on c.id = e.cohort_id and c.name = :'kohorte'
  join auth.users u on u.id = e.learner_id
  where e.status = 'aktiv'
    and u.email not ilike '%@climatejobsacademy.com'
    and split_part(u.email, '@', 2) not ilike :'traeger'
    and not exists (select 1 from role_assignment r where r.person_id = e.learner_id and r.rolle in ('trainer', 'afcj_admin'))
)
-- Zurückgezogene Anfragen (Plan geändert, Rücksprung) sind gelöscht und zählen nicht.
select pf.gate, count(*) as anfragen,
       count(*) filter (where pf.ergebnis = 'freigegeben') as freigegeben,
       count(*) filter (where pf.ergebnis = 'nicht_freigegeben') as nicht_freigegeben,
       count(*) filter (where pf.ergebnis = 'nicht_freigegeben' and pf.kommentar is not null) as davon_mit_kommentar,
       count(*) filter (where pf.entschieden_am is null) as offen,
       count(distinct pf.field_job_id) as auftraege,
       round((percentile_cont(0.5) within group (order by extract(epoch from pf.entschieden_am - pf.angefragt_am)) / 60)::numeric, 1) as median_wartezeit_min,
       round((percentile_cont(0.9) within group (order by extract(epoch from pf.entschieden_am - pf.angefragt_am)) / 60)::numeric, 1) as p90_wartezeit_min
from praxis_freigabe pf
join field_job fj on fj.id = pf.field_job_id
join p on p.learner_id = pf.learner_id
where fj.datum >= :'ab'::date
group by pf.gate order by array_position(array['plan', 'zuschalten', 'bewertung'], pf.gate);

\echo === Einstieg in den Praxisauftrag (SR-92, 0072): Öffnungen je Weg
with p as (
  select e.learner_id from enrolment e
  join cohort c on c.id = e.cohort_id and c.name = :'kohorte'
  join auth.users u on u.id = e.learner_id
  where e.status = 'aktiv'
    and u.email not ilike '%@climatejobsacademy.com'
    and split_part(u.email, '@', 2) not ilike :'traeger'
    and not exists (select 1 from role_assignment r where r.person_id = e.learner_id and r.rolle in ('trainer', 'afcj_admin'))
)
select ev.schritt as einstieg, count(*) as oeffnungen, count(distinct ev.learner_id) as personen
from praxis_ereignis ev join p on p.learner_id = ev.learner_id
where ev.art = 'auftrag_geoeffnet'
group by 1 order by 2 desc;

\echo === Ereignisse je Art und Schritt (Anzahl Ereignisse, Anzahl Personen)
with p as (
  select e.learner_id from enrolment e
  join cohort c on c.id = e.cohort_id and c.name = :'kohorte'
  join auth.users u on u.id = e.learner_id
  where e.status = 'aktiv'
    and u.email not ilike '%@climatejobsacademy.com'
    and split_part(u.email, '@', 2) not ilike :'traeger'
    and not exists (select 1 from role_assignment r where r.person_id = e.learner_id and r.rolle in ('trainer', 'afcj_admin'))
)
select ev.art,
       case when ev.schritt like 'tun:%' then 'tun:*' else ev.schritt end as schritt,
       count(*) as ereignisse, count(distinct ev.learner_id) as personen
from praxis_ereignis ev join p on p.learner_id = ev.learner_id
where ev.art not in ('schritt_geoeffnet', 'schritt_beendet', 'auftrag_geoeffnet')
group by 1, 2 order by 1, 2;

\echo === Verweildauer je Schritt (Median in Minuten, geöffnet bis nächstes Ereignis der Person im Auftrag)
with p as (
  select e.learner_id from enrolment e
  join cohort c on c.id = e.cohort_id and c.name = :'kohorte'
  join auth.users u on u.id = e.learner_id
  where e.status = 'aktiv'
    and u.email not ilike '%@climatejobsacademy.com'
    and split_part(u.email, '@', 2) not ilike :'traeger'
    and not exists (select 1 from role_assignment r where r.person_id = e.learner_id and r.rolle in ('trainer', 'afcj_admin'))
),
x as (
  select ev.phase, case when ev.schritt like 'tun:%' then 'tun:*' else ev.schritt end as schritt, ev.art, ev.learner_id,
         lead(ev.created_at) over (partition by ev.field_job_id order by ev.created_at) - ev.created_at as dauer
  from praxis_ereignis ev join p on p.learner_id = ev.learner_id
  where ev.art in ('schritt_geoeffnet', 'schritt_beendet')
)
select phase, schritt, count(*) as geoeffnet, count(distinct learner_id) as personen,
       round((percentile_cont(0.5) within group (order by extract(epoch from dauer)) / 60)::numeric, 1) as median_min
from x where art = 'schritt_geoeffnet' and dauer is not null
group by 1, 2 order by min(fn_praxis_phase_nr(phase)), 2;

\echo === Ereignisse je Tag (Berlin)
with p as (
  select e.learner_id from enrolment e
  join cohort c on c.id = e.cohort_id and c.name = :'kohorte'
  join auth.users u on u.id = e.learner_id
  where e.status = 'aktiv'
    and u.email not ilike '%@climatejobsacademy.com'
    and split_part(u.email, '@', 2) not ilike :'traeger'
    and not exists (select 1 from role_assignment r where r.person_id = e.learner_id and r.rolle in ('trainer', 'afcj_admin'))
)
select (ev.created_at at time zone 'Europe/Berlin')::date as tag, count(*) as ereignisse, count(distinct ev.learner_id) as personen
from praxis_ereignis ev join p on p.learner_id = ev.learner_id
group by 1 order by 1;
