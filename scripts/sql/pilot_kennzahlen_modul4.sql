-- scripts/sql/pilot_kennzahlen_modul4.sql
-- Ergänzende Kennzahlen der Pilot-Auswertung Modul IV, nur lesend und nur
-- aggregiert: Lektionen abgeschlossen, Anwesenheit, Wissens-Check, Übungen,
-- Warm-ups, Chat-Beteiligung (nur Zählung, keine Texte). Prüfungen, Praxisflow
-- und Lern-Ereignisse liefern die Skripte pruefung_auswertung.sql,
-- praxis_auswertung.sql und lern_ereignis_auswertung.sql; aufgerufen werden
-- alle zusammen über scripts/pilot-auswertung.sh.
--
-- Aufruf wie dort: -v kohorte='<Name>' -v traeger='<Domain-Muster oder ->' -v ab='2027-01-04'
-- Herausgerechnet: Teamkonten, Rollen trainer und afcj_admin, Konten mit
-- Domain :traeger. Personenzahlen unter 5 erscheinen als '<5'.

\if :{?ab}
\else
  \set ab '2000-01-01'
\endif


create temp view p as
  select e.learner_id, e.cohort_id from enrolment e
  join cohort c on c.id = e.cohort_id and c.name = :'kohorte'
  join auth.users u on u.id = e.learner_id
  where e.status = 'aktiv'
    and u.email not ilike '%@climatejobsacademy.com'
    and split_part(u.email, '@', 2) not ilike :'traeger'
    and not exists (select 1 from role_assignment r where r.person_id = e.learner_id and r.rolle in ('trainer', 'afcj_admin'));

create function pg_temp.k(n bigint) returns text language sql as
  $$ select case when n < 5 then '<5' else n::text end $$;

-- Schreibschutz erst nach dem Anlegen der (nur in dieser Sitzung sichtbaren) Hilfsansichten.
set session characteristics as transaction read only;
select 'read_only=' || current_setting('transaction_read_only') as pruefung;

\echo === Teilnehmende in der Auswertung (Personen)
select pg_temp.k(count(*)) as personen from p;

\echo === Lektionen abgeschlossen je Tag (Berliner Zeit)
select (u.abgeschlossen_am at time zone 'Europe/Berlin')::date as tag,
       pg_temp.k(count(distinct u.learner_id)) as personen,
       count(*) as abschluesse
from unit_progress u join p on p.learner_id = u.learner_id
where u.status = 'abgeschlossen' and (u.abgeschlossen_am at time zone 'Europe/Berlin')::date >= :'ab'::date
group by 1 having count(distinct u.learner_id) >= 1 order by 1;

\echo === Anwesenheit (Einträge nach Status)
select a.status, count(*) as eintraege, pg_temp.k(count(distinct a.learner_id)) as personen
from attendance a join p on p.learner_id = a.learner_id
where (a.created_at at time zone 'Europe/Berlin')::date >= :'ab'::date
group by 1 order by 2 desc;

\echo === Wissens-Check: Antworten, Personen, Anteil richtig (Prozent)
select count(*) as antworten, pg_temp.k(count(distinct w.learner_id)) as personen,
       round(100.0 * count(*) filter (where w.richtig) / nullif(count(*), 0)) as richtig_prozent
from wissens_check_antwort w join p on p.learner_id = w.learner_id
where (w.created_at at time zone 'Europe/Berlin')::date >= :'ab'::date;

\echo === Übungen: Versuche, Personen, Anteil richtig (Prozent), Lösung vorher gesehen (Prozent)
select count(*) as versuche, pg_temp.k(count(distinct v.learner_id)) as personen,
       round(100.0 * count(*) filter (where v.richtig) / nullif(count(*), 0)) as richtig_prozent,
       round(100.0 * count(*) filter (where v.loesung_vorher_gesehen) / nullif(count(*), 0)) as loesung_gesehen_prozent
from uebung_versuch v join p on p.learner_id = v.learner_id
where (v.created_at at time zone 'Europe/Berlin')::date >= :'ab'::date;

\echo === Warm-ups erledigt je Tag (Berliner Zeit)
select (w.erledigt_am at time zone 'Europe/Berlin')::date as tag,
       pg_temp.k(count(distinct w.learner_id)) as personen, count(*) as erledigt
from warmup_erledigt w join p on p.learner_id = w.learner_id
where (w.erledigt_am at time zone 'Europe/Berlin')::date >= :'ab'::date
group by 1 order by 1;

\echo === Chat-Beteiligung (nur Zählung, ohne Trainer- und Teamkonten)
select m.kanal, count(*) as nachrichten, pg_temp.k(count(distinct m.person_id)) as personen
from chat_nachricht m join p on p.learner_id = m.person_id
where m.geloescht_am is null and (m.created_at at time zone 'Europe/Berlin')::date >= :'ab'::date
group by 1 order by 1;
