-- 0100_testkonten.sql
-- Testkonten in echten Kohorten (Entscheidung 16.12.2026, decisions.md).
--
-- Team und Bildungsträger brauchen Konten, die eine Kohorte wie Lernende
-- erleben (Frontend testen, mitverfolgen). Diese Konten sollen aber nirgends
-- als Lernende zählen: nicht in Anwesenheit und Nachtrag-Hinweis, nicht in den
-- Kennzahlen für Trainer:innen, nicht in „Mit wem du lernst“ und nicht im
-- Kohorten-Chat oder Fragen-Thread unter Lektionen der anderen.
--
-- Bewusst keine Rolle: Rollen vergeben Rechte (afcj_admin, trainer), und eine
-- aktive Einschreibung führt immer in den Lernenden-Bereich. „Testkonto“ sagt
-- nur, ob eine Person mitzählt; Rechte und eigene Ansicht bleiben gleich.
--
-- Regel (eine Stelle, privat.fn_testkonto_ausblenden):
--   Ein Testkonto wird in einer Kohorte ausgeblendet, sobald dort mindestens
--   eine echte Person eingeschrieben ist (aktiv oder abgeschlossen). In einer reinen Testkohorte
--   bleibt alles sichtbar, sonst ließe sich der Trainer-Bereich nicht testen.
--   Die eigene Ansicht des Testkontos ändert sich nie.
--
-- Setzen: nur per SQL (Spalte ist für authenticated nicht änderbar, 0033).
-- Nur für Lernkonten gedacht, NICHT für Konten mit Rolle trainer oder afcj_admin
-- (deren Chat-Nachrichten wären sonst für die Gruppe unsichtbar). Wer beides
-- braucht, hat zwei Konten: Trainer-Konto unmarkiert, Lernkonto markiert.
-- Rein additiv: eine Spalte, zwei Hilfsfunktionen, ersetzte Funktionen und
-- eine ersetzte Leseregel mit gleicher Signatur.

-- 1. Markierung
alter table public.person
  add column testkonto boolean not null default false;

comment on column public.person.testkonto is
  'Testkonto von Team oder Bildungsträger: zählt nicht als Lernende:r, wird in Kohorten '
  'mit echten Lernenden für andere ausgeblendet (0100). Nur per SQL setzen, nur für '
  'Lernkonten, nicht für Konten mit Rolle trainer oder afcj_admin.';

-- 2. Hilfsfunktionen (Schema privat, nicht in der API)
create function privat.fn_ist_testkonto(p_person uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select p.testkonto from person p where p.id = p_person), false);
$$;

create function privat.fn_testkonto_ausblenden(p_person uuid, p_cohort uuid)
returns boolean
language sql
stable
security definer
set search_path = public, privat
as $$
  select case
    when not privat.fn_ist_testkonto(p_person) then false
    else exists (
      select 1
        from enrolment e
        join person p on p.id = e.learner_id
       where e.cohort_id = p_cohort
         and e.status in ('aktiv', 'abgeschlossen')
         and not p.testkonto
    )
  end;
$$;

comment on function privat.fn_testkonto_ausblenden(uuid, uuid) is
  'True, wenn die Person ein Testkonto ist und die Kohorte echte Lernende hat (aktiv oder abgeschlossen, 0100).';

revoke execute on function privat.fn_ist_testkonto(uuid) from public, anon;
revoke execute on function privat.fn_testkonto_ausblenden(uuid, uuid) from public, anon;
grant execute on function privat.fn_ist_testkonto(uuid) to authenticated;
grant execute on function privat.fn_testkonto_ausblenden(uuid, uuid) to authenticated;

-- 3. Trainer-Bereich: Anwesenheitsliste, Nachtrag-Hinweis, „Lernende“ (Namen)
create or replace function public.fn_trainer_teilnehmende()
returns table (person_id uuid, cohort_id uuid, enrolment_id uuid, name text, rufname text)
language sql
stable
security definer
set search_path = public, privat
as $$
  select p.id, e.cohort_id, e.id, p.name, p.rufname
    from enrolment e
    join person p on p.id = e.learner_id
   where e.cohort_id in (select fn_trainer_kohorten_ids())
     and e.status in ('aktiv', 'abgeschlossen')
     and not privat.fn_testkonto_ausblenden(p.id, e.cohort_id);
$$;

-- 4. Trainer-Bereich: Kennzahlen zum Selbstlernen (0099, nur Filter neu)
create or replace function public.fn_trainer_selbstlernen(p_heute date)
returns table (
  learner_id uuid,
  cohort_id uuid,
  lektionen_fertig integer,
  lektionen_geplant integer,
  pruefungen_bestanden integer,
  pruefungen_versucht integer,
  fehlversuche integer,
  wort_tage integer,
  zuletzt_aktiv timestamptz
)
language sql
stable
security definer
set search_path = public, privat
as $$
  with lernende as (
    select e.id as enrolment_id, e.learner_id as person_id, e.cohort_id as kohorte_id, co.programme_id
      from enrolment e
      join cohort co on co.id = e.cohort_id
     where e.cohort_id in (select fn_trainer_kohorten_ids())
       and e.status = 'aktiv'
       and not privat.fn_testkonto_ausblenden(e.learner_id, e.cohort_id)
  ),
  geplant as (
    select distinct l.enrolment_id, se.lesson_id
      from lernende l
      join schedule_entry se on se.cohort_id = l.kohorte_id or se.enrolment_id = l.enrolment_id
      join lesson le on le.id = se.lesson_id and le.status = 'published'
     where se.art = 'asynchron'
       and se.datum <= p_heute
  ),
  durchgaenge as (
    select l.enrolment_id, d.pruefung_id, d.abgeschlossen_am, d.gewertet, d.bestanden
      from lernende l
      join pruefung_durchgang d on d.learner_id = l.person_id
      join pruefung p on p.id = d.pruefung_id
     where fn_lektion_programm(p.lesson_id) = l.programme_id
  ),
  worttage as (
    select l.enrolment_id, (f.erledigt_am at time zone 'Europe/Berlin')::date as tag
      from lernende l join fachsprache_erledigt f on f.learner_id = l.person_id
    union
    select l.enrolment_id, (w.erledigt_am at time zone 'Europe/Berlin')::date
      from lernende l join warmup_erledigt w on w.learner_id = l.person_id
  )
  select
    l.person_id,
    l.kohorte_id,
    (select count(*) from geplant g
       join unit_progress u on u.lesson_id = g.lesson_id and u.learner_id = l.person_id and u.status = 'abgeschlossen'
      where g.enrolment_id = l.enrolment_id)::integer,
    (select count(*) from geplant g where g.enrolment_id = l.enrolment_id)::integer,
    (select count(distinct d.pruefung_id) from durchgaenge d where d.enrolment_id = l.enrolment_id and d.bestanden)::integer,
    (select count(distinct d.pruefung_id) from durchgaenge d
      where d.enrolment_id = l.enrolment_id and d.abgeschlossen_am is not null)::integer,
    (select count(*) from durchgaenge d
      where d.enrolment_id = l.enrolment_id and d.abgeschlossen_am is not null and d.gewertet and not d.bestanden)::integer,
    (select count(*) from worttage t
      where t.enrolment_id = l.enrolment_id and t.tag between p_heute - 6 and p_heute)::integer,
    greatest(
      (select max(u.updated_at) from unit_progress u where u.learner_id = l.person_id),
      (select max(d.updated_at) from pruefung_durchgang d where d.learner_id = l.person_id),
      (select max(v.created_at) from uebung_versuch v where v.learner_id = l.person_id),
      (select max(f.erledigt_am) from fachsprache_erledigt f where f.learner_id = l.person_id),
      (select max(w.erledigt_am) from warmup_erledigt w where w.learner_id = l.person_id)
    )
  from lernende l;
$$;

-- 5. Lernende: „Mit wem du lernst“ (0034, nur Filter neu)
create or replace function public.fn_meine_kohorte()
returns table (person_id uuid, anzeigename text, foto_pfad text)
language sql
stable
security definer
set search_path = public, privat
as $$
  select p.id,
         case
           when array_length(n.teile, 1) > 1
             then p.rufname || ' ' || upper(left(n.teile[array_length(n.teile, 1)], 1)) || '.'
           else p.rufname
         end,
         p.foto_pfad
  from enrolment ich
  join enrolment e
    on e.cohort_id = ich.cohort_id
   and e.organisation_id = ich.organisation_id
  join person p on p.id = e.learner_id
  cross join lateral (select regexp_split_to_array(btrim(p.name), '\s+') as teile) n
  where ich.learner_id = auth.uid()
    and ich.status = 'aktiv'
    and e.status = 'aktiv'
    and e.learner_id <> auth.uid()
    and not privat.fn_testkonto_ausblenden(p.id, e.cohort_id)
  group by p.id, p.name, p.rufname, p.foto_pfad, n.teile
  order by 2, 1;
$$;

-- 6. Kohorten-Chat: Nachrichten von Testkonten sehen nur sie selbst und AfCJ admin.
--    Die Ungelesen-Zähler (fn_chat_ungelesen, security invoker) folgen der Regel.
drop policy chat_nachricht_lesen on public.chat_nachricht;
create policy chat_nachricht_lesen on public.chat_nachricht
  for select to authenticated
  using (
    public.fn_chat_darf_lesen(cohort_id)
    and (
      person_id is null
      or person_id = auth.uid()
      or privat.fn_is_afcj_admin()
      or not privat.fn_testkonto_ausblenden(person_id, cohort_id)
    )
  );

-- 7. Reaktionen von Testkonten zählen für andere nicht (0078, nur Filter neu)
create or replace function public.fn_chat_reaktionen(p_nachricht_ids uuid[])
returns table (nachricht_id uuid, art text, anzahl integer, eigene boolean)
language sql
stable
security definer
set search_path = public, privat
as $$
  select r.nachricht_id, r.art, count(*)::int, bool_or(r.person_id = auth.uid())
  from chat_reaktion r
  join chat_nachricht n on n.id = r.nachricht_id
  where auth.uid() is not null
    and r.nachricht_id = any (p_nachricht_ids)
    and n.geloescht_am is null
    and fn_chat_darf_lesen(n.cohort_id)
    and (r.person_id = auth.uid() or privat.fn_is_afcj_admin()
         or not privat.fn_testkonto_ausblenden(r.person_id, n.cohort_id))
  group by r.nachricht_id, r.art;
$$;

-- 8. Fragen-Thread unter Lektionen (0024): Beiträge von Testkonten wie im Chat
drop policy lektion_beitrag_lesen on public.lektion_beitrag;
create policy lektion_beitrag_lesen on public.lektion_beitrag
  for select to authenticated
  using (
    public.fn_kann_beitraege_lesen(lesson_id, cohort_id)
    and (
      person_id is null
      or person_id = auth.uid()
      or privat.fn_is_afcj_admin()
      or not privat.fn_testkonto_ausblenden(person_id, cohort_id)
    )
  );
