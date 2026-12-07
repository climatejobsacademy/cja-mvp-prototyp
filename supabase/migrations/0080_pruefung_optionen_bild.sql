-- 0080_pruefung_optionen_bild.sql
-- SR-105 (ergänzt 03.12.2026): Prüfungsfragen mit 3 bis 5 Antwortoptionen
-- (bisher 3 bis 4) und optional einem Bild zur Frage (nicht zu den Optionen).
--
-- Entschieden 2026-12-03 (Produkt-Lead):
--   - Bild als Dateiname PNG/JPG/WebP wie bei Vokabeln (0076), mit
--     Pflicht-Bildbeschreibung, optional Bildquelle (wie 0079). Es liegt im
--     bestehenden privaten Bucket fachsprache-bilder unter
--     "pruefungen/<programme_id>/<datei>"; hochladen darf AfCJ admin
--     (Policy fachsprache_bilder_admin, 0051).
--   - Lernende lesen pruefungsfrage weiterhin nicht direkt. Das Bild kommt
--     über fn_pruefung_durchgang_fragen (Dateiname, Beschreibung, Quelle);
--     den signierten Link darf erzeugen, wer die Lektion einer aktiven
--     Frage mit diesem Bild lesen kann (Policy pruefung_bilder_lesen über
--     fn_kann_pruefungsbild_lesen).
--   - Ist eine Frage schon beantwortet, bleibt auch ihr Bild fest
--     (fn_pruefungsfrage_inhalt_fest); Beschreibung und Quelle bleiben
--     korrigierbar.
--
-- Nicht rein additiv: Constraint pruefungsfrage_optionen wird ersetzt (nur
-- erweitert, bestehende Zeilen bleiben gültig); fn_pruefung_durchgang_fragen
-- wird wegen neuer Ausgabespalten gelöscht und neu angelegt (gleiche Rechte).

-- ============================================================
-- Optionen 3 bis 5
-- ============================================================
alter table pruefungsfrage drop constraint pruefungsfrage_optionen;
alter table pruefungsfrage add constraint pruefungsfrage_optionen check (
  fn_texte_gefuellt(optionen) and array_length(optionen, 1) between 3 and 5
);

-- ============================================================
-- Bild zur Frage
-- ============================================================
alter table pruefungsfrage
  add column bild text check (bild is null or (bild ~* '^[a-z0-9][a-z0-9._-]{0,99}\.(png|jpe?g|webp)$' and bild not like '%..%')),
  add column bild_alt text,
  add column bild_quelle text,
  add constraint pruefungsfrage_bild_mit_alt check (
    (bild is null and bild_alt is null)
    or (bild is not null and bild_alt is not null and btrim(bild_alt) <> '')
  ),
  add constraint pruefungsfrage_bild_quelle_mit_bild check (
    bild_quelle is null
    or (bild is not null and btrim(bild_quelle) <> '' and char_length(bild_quelle) <= 300)
  );

comment on column pruefungsfrage.bild is
  'Bild zur Frage: Dateiname im Bucket fachsprache-bilder unter pruefungen/<programme_id>/. SR-105.';
comment on column pruefungsfrage.bild_alt is 'Bildbeschreibung (Pflicht mit Bild). SR-105.';
comment on column pruefungsfrage.bild_quelle is 'Bildquelle als Text, nur mit Bild. SR-105.';

-- Beantwortete Frage: zusätzlich zum Inhalt aus 0077 bleibt das Bild fest.
create or replace function fn_pruefungsfrage_inhalt_fest()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if (new.fragetext, new.optionen, new.richtige_option, new.bild)
     is distinct from (old.fragetext, old.optionen, old.richtige_option, old.bild)
     and exists (select 1 from pruefung_antwort a where a.frage_id = old.id) then
    raise exception 'SR-105: Frage % ist schon beantwortet; inhaltliche Änderung nur mit neuer Fragen-ID', old.kennung
      using errcode = '23514';
  end if;
  return new;
end;
$$;

-- ============================================================
-- Fragen eines Durchgangs: wie 0077, dazu das Bild
-- ============================================================
drop function fn_pruefung_durchgang_fragen(uuid);

create function fn_pruefung_durchgang_fragen(p_durchgang uuid)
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
         (select jsonb_agg(jsonb_build_object('nr', o.nr, 'text', f.optionen[o.nr]) order by o.ord)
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

comment on function fn_pruefung_durchgang_fragen(uuid) is
  'SR-105: Fragen eines eigenen Durchgangs (gemischte Optionen mit ihrem Index, Bild zur Frage), Lösung und Erklärungen nur nach der Antwort.';

revoke execute on function fn_pruefung_durchgang_fragen(uuid) from public, anon;
grant execute on function fn_pruefung_durchgang_fragen(uuid) to authenticated;

-- ============================================================
-- Bilder lesen: wer die Lektion einer aktiven Frage mit diesem Bild lesen kann
-- ============================================================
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
      and f.bild = p_datei
      and f.aktiv
      and fn_kann_lektion_lesen(p.lesson_id)
  );
$$;

revoke execute on function fn_kann_pruefungsbild_lesen(text, text) from public, anon;
grant execute on function fn_kann_pruefungsbild_lesen(text, text) to authenticated;

create policy pruefung_bilder_lesen on storage.objects
  for select to authenticated
  using (
    bucket_id = 'fachsprache-bilder'
    and (storage.foldername(storage.objects.name))[1] = 'pruefungen'
    and fn_kann_pruefungsbild_lesen((storage.foldername(storage.objects.name))[2], storage.filename(storage.objects.name))
  );
