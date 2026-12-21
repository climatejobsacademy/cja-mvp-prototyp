-- scripts/sql/lern_ereignis_auswertung.sql
-- Team-Auswertung der Lern-Ereignisse (Evaluation Modul IV, 0090–0092, 0103), nur
-- lesend und nur aggregiert: Sprachtrainer geöffnet, Empfehlung geklickt,
-- Vokabel geöffnet, Prüfungstrainer geöffnet (Einstieg) und Runden im
-- Prüfungstrainer (0102, Hypothese „Lernende kommen freiwillig zurück“). Keine
-- Personen in der Ausgabe. Aufruf und Filter wie scripts/sql/pruefung_auswertung.sql:
--   PGPASSWORD="$(security find-generic-password -s cja-db-irl -w)" psql \
--     "host=<Session-Pooler> port=5432 dbname=postgres user=postgres.keijrwvegmwgpvprpoxa sslmode=require" \
--     -X -A -F ' | ' -v ON_ERROR_STOP=1 \
--     -v kohorte='<Name der Kohorte>' -v traeger='<Domain-Muster der Trainer-Konten, sonst ->' \
--     -v ab='2027-01-04' \
--     -f scripts/sql/lern_ereignis_auswertung.sql
--
-- Herausgerechnet: Teamkonten, Rollen trainer und afcj_admin, Konten mit
-- Domain :traeger. Ergebnisse als Häufigkeiten nach Notion (Pilot Data).
-- Kleine Zahlen: Zellen unter 5 Personen nicht einzeln berichten.

\if :{?ab}
\else
  \set ab '2000-01-01'
\endif


create temp view p as
  select e.learner_id from enrolment e
  join cohort c on c.id = e.cohort_id and c.name = :'kohorte'
  join auth.users u on u.id = e.learner_id
  where e.status = 'aktiv'
    and u.email not ilike '%@climatejobsacademy.com'
    and split_part(u.email, '@', 2) not ilike :'traeger'
    and not exists (select 1 from role_assignment r where r.person_id = e.learner_id and r.rolle in ('trainer', 'afcj_admin'));

create temp view ev as
  select le.* from lern_ereignis le join p on p.learner_id = le.learner_id
  where (le.created_at at time zone 'Europe/Berlin')::date >= :'ab'::date;

-- Runden im Prüfungstrainer (0102): begonnen = angelegt, abgeschlossen = alle Fragen beantwortet.
create temp view r as
  select pr.learner_id, pr.abgeschlossen_am, (pr.created_at at time zone 'Europe/Berlin')::date as tag
  from pruefungstraining_runde pr join p on p.learner_id = pr.learner_id
  where (pr.created_at at time zone 'Europe/Berlin')::date >= :'ab'::date;

create function pg_temp.k(n bigint) returns text language sql as
  $$ select case when n < 5 then '<5' else n::text end $$;

-- Schreibschutz erst nach dem Anlegen der (nur in dieser Sitzung sichtbaren) Hilfsansichten.
set session characteristics as transaction read only;
select 'read_only=' || current_setting('transaction_read_only') as pruefung;

\echo === Sprachtrainer: Personen und Öffnungen je Reiter
select ziel as reiter,
       count(distinct learner_id) as personen,
       count(*) as oeffnungen
from ev where art = 'sprachtrainer_geoeffnet'
group by ziel order by personen desc;

\echo === Sprachtrainer: Personen je Woche (Montag)
select date_trunc('week', created_at at time zone 'Europe/Berlin')::date as woche,
       count(distinct learner_id) as personen,
       count(*) as oeffnungen
from ev where art = 'sprachtrainer_geoeffnet'
group by 1 order by 1;

\echo === Empfehlungen: Klicks je Ort und Art (z. B. teilschritt:ansehen, kachel:ueben, gezielt_ueben)
select regexp_replace(ziel, ':[0-9]+$', '') as ort_art,
       count(distinct learner_id) as personen,
       count(*) as klicks
from ev where art = 'empfehlung_geklickt'
group by 1 order by klicks desc;

\echo === Empfehlungen: Personen mit nicht bestandenem gewerteten Durchgang, davon mit Klick
with nb as (
  select distinct d.learner_id, pr.lesson_id
  from pruefung_durchgang d
  join p on p.learner_id = d.learner_id
  join pruefung pr on pr.id = d.pruefung_id
  where d.gewertet and d.bestanden = false
    and (d.created_at at time zone 'Europe/Berlin')::date >= :'ab'::date
)
select count(*) as person_lektion_nicht_bestanden,
       count(*) filter (where exists (
         select 1 from ev where ev.art = 'empfehlung_geklickt'
           and ev.learner_id = nb.learner_id and ev.lesson_id = nb.lesson_id)) as davon_mit_klick
from nb;

\echo === Vokabel geöffnet: Personen und Öffnungen je Ort (0092)
select ziel as ort,
       count(distinct learner_id) as personen,
       count(*) as oeffnungen
from ev where art = 'vokabel_geoeffnet'
group by ziel order by oeffnungen desc;

\echo === Vokabel geöffnet: die 20 meistgeöffneten Wörter (Personen, Öffnungen)
select v.wort,
       count(distinct ev.learner_id) as personen,
       count(*) as oeffnungen
from ev join vokabel v on v.id = ev.vokabel_id
where ev.art = 'vokabel_geoeffnet'
group by v.wort order by oeffnungen desc, v.wort limit 20;

\echo === Vokabel geöffnet: Personen je Woche (Montag)
select date_trunc('week', created_at at time zone 'Europe/Berlin')::date as woche,
       count(distinct learner_id) as personen,
       count(*) as oeffnungen
from ev where art = 'vokabel_geoeffnet'
group by 1 order by 1;

\echo === Vokabelklick: Nutzung (Anteil der Teilnehmenden mit mindestens einer Öffnung, Öffnungen je nutzender Person)
select (select pg_temp.k(count(*)) from p) as teilnehmende,
       pg_temp.k(count(distinct learner_id)) as mit_oeffnung,
       round(100.0 * count(distinct learner_id) / nullif((select count(*) from p), 0)) as anteil_prozent,
       round(count(*)::numeric / nullif(count(distinct learner_id), 0), 1) as oeffnungen_je_person
from ev where art = 'vokabel_geoeffnet';

\echo === Vokabelklick: Öffnungen je Person und Tag (Mittel über nutzende Personen-Tage)
select round(avg(n), 1) as mittel, max(n) as hoechstens, pg_temp.k(count(distinct learner_id)) as personen
from (select learner_id, (created_at at time zone 'Europe/Berlin')::date as tag, count(*) as n
      from ev where art = 'vokabel_geoeffnet' group by 1, 2) t;

\echo === Vokabelklick: Weg Fachwort zu Wiederholen (Sprachtrainer über das Erklärfenster im Verhältnis zu allen Fachwort-Öffnungen)
select count(*) filter (where art = 'sprachtrainer_geoeffnet' and ziel = 'vokabel') as sprachtrainer_ueber_fenster,
       count(*) filter (where art = 'vokabel_geoeffnet') as vokabel_oeffnungen,
       round(100.0 * count(*) filter (where art = 'sprachtrainer_geoeffnet' and ziel = 'vokabel')
             / nullif(count(*) filter (where art = 'vokabel_geoeffnet'), 0), 1) as verhaeltnis_prozent
from ev;

\echo === Prüfungstrainer: Personen und Öffnungen je Einstieg (0103)
select ziel as einstieg,
       pg_temp.k(count(distinct learner_id)) as personen,
       count(*) as oeffnungen
from ev where art = 'pruefungstrainer_geoeffnet'
group by ziel order by count(distinct learner_id) desc;

-- Seit 18.12.2026: Einstiege nur noch „leiste“ (Lernhilfen-Leiste) und
-- „abschlusstest“; „home“ und „stundenplan“ kommen nur in älteren Daten vor.
\echo === Prüfungstrainer: Personen je Woche (Montag), geöffnet und mit Runde
select w.woche,
       pg_temp.k(count(distinct w.learner_id) filter (where w.quelle = 'geoeffnet')) as geoeffnet,
       pg_temp.k(count(distinct w.learner_id) filter (where w.quelle = 'runde')) as mit_runde
from (
  select date_trunc('week', created_at at time zone 'Europe/Berlin')::date as woche, learner_id, 'geoeffnet' as quelle
  from ev where art = 'pruefungstrainer_geoeffnet'
  union all
  select date_trunc('week', tag)::date, learner_id, 'runde' from r
) w
group by 1 order by 1;

\echo === Prüfungstrainer: vom Öffnen zum Üben (Personen, die ihn geöffnet haben, davon mit Runde)
select (select pg_temp.k(count(*)) from p) as teilnehmende,
       pg_temp.k(count(distinct ev.learner_id)) as geoeffnet,
       pg_temp.k(count(distinct ev.learner_id) filter (where exists (select 1 from r where r.learner_id = ev.learner_id))) as davon_mit_runde
from ev where ev.art = 'pruefungstrainer_geoeffnet';

\echo === Prüfungstrainer: Runden je Person (begonnen, abgeschlossen; Mittel und höchstens über Personen mit Runde)
select pg_temp.k(count(*)) as personen_mit_runde,
       round(avg(begonnen), 1) as begonnen_mittel,
       max(begonnen) as begonnen_hoechstens,
       round(avg(abgeschlossen), 1) as abgeschlossen_mittel
from (select learner_id, count(*) as begonnen, count(abgeschlossen_am) as abgeschlossen from r group by learner_id) t;

\echo === Prüfungstrainer: Wiederkommen (Personen nach Zahl der verschiedenen Tage mit Runde)
select case when tage >= 5 then '5 und mehr' else tage::text end as tage_mit_runde,
       pg_temp.k(count(*)) as personen
from (select learner_id, count(distinct tag) as tage from r group by learner_id) t
group by 1 order by min(tage);
