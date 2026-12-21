-- 0112_praxisaufgabe_dateien.sql
-- SR-124, SR-88 (Karte „Trainer:innen pflegen Praxisaufträge: Auftragsblatt
-- und Kontrollschritte“, PR 3): Trainer:innen laden je Praxisaufgabe ein
-- Auftragsblatt und Hilfsmittel und je Kontrollschritt Dateien hoch.
--
-- Aufbau: dieselbe Tabelle wie die Hilfen (field_job_type_resource, 0069)
-- und derselbe private Bucket lesson-resources (Formate und 50 MB aus 0023,
-- also die Dateien, die es heute schon gibt: PDF, Bilder, Word, PowerPoint,
-- Excel). Neu sind die Art (hilfe, auftragsblatt, kontrollschritt), der
-- Verweis auf den Kontrollschritt und wer schreiben darf. Dateien von
-- Trainer:innen liegen unter `aufgabe/<field_job_type_id>/…` (wie 0097 mit
-- `termin/<id>/…`).
--
-- Schreiben: nur über fn_aufgabe_datei_anlegen und fn_aufgabe_datei_entfernen
-- (security definer), berechtigt wie bei den Kontrollschritten
-- (privat.fn_darf_aufgabe_pflegen, 0111): Trainer:innen mit Praxistag in
-- einer Kohorte des Programms und AfCJ admin. Entfernen dürfen sie auch
-- Hilfen, die AfCJ früher hochgeladen hat (Entscheidung Produkt-Lead
-- 21.12.2026). Den Speicher löscht die App vorher mit der Policy aus
-- Abschnitt 4; geteilte Dateien (z. B. auch an einer Lektion) bleiben.
--
-- Lesen für Lernende: wie bisher mit eigenem Praxisauftrag der
-- veröffentlichten Aufgabe (privat.fn_kann_praxisaufgabe_lesen); Dateien
-- eines Kontrollschritts nur, wenn der Schritt geprüft und nicht ausgeblendet
-- ist. Die Zuordnung Datei → Schritt-Kennung liefert
-- fn_praxis_kontrollschritt_dateien, weil Lernende kontrollschritt nicht lesen.
--
-- SR-88: Ist ein Auftragsblatt hinterlegt, müssen Lernende keine eigene Datei
-- „Auftrag“ hochladen.

-- ============================================================
-- 1. Struktur
-- ============================================================
alter table kontrollschritt
  add constraint kontrollschritt_id_aufgabe unique (id, field_job_type_id);

alter table field_job_type_resource
  add column art text not null default 'hilfe',
  add column kontrollschritt_id uuid,
  add constraint field_job_type_resource_art check (art in ('hilfe', 'auftragsblatt', 'kontrollschritt')),
  add constraint field_job_type_resource_schritt_passt check ((art = 'kontrollschritt') = (kontrollschritt_id is not null)),
  add constraint field_job_type_resource_auftragsblatt_datei check (art = 'hilfe' or typ = 'datei'),
  add constraint field_job_type_resource_schritt_derselben_aufgabe
    foreign key (kontrollschritt_id, field_job_type_id) references kontrollschritt (id, field_job_type_id) on delete cascade;

create unique index field_job_type_resource_ein_auftragsblatt
  on field_job_type_resource (field_job_type_id) where art = 'auftragsblatt';
create index field_job_type_resource_kontrollschritt on field_job_type_resource (kontrollschritt_id)
  where kontrollschritt_id is not null;

comment on column field_job_type_resource.art is
  'SR-124 (0112): hilfe (Hilfsmittel, wie bisher), auftragsblatt (höchstens eines je Aufgabe), '
  'kontrollschritt (Datei eines Kontrollschritts, z. B. Grenzwert-Tabelle oder Bild).';
comment on column field_job_type_resource.kontrollschritt_id is
  'SR-124 (0112): Kontrollschritt derselben Aufgabe, nur bei art kontrollschritt.';

-- ============================================================
-- 2. Hilfsfunktionen (Schema privat, 0096)
-- ============================================================

-- Aufgabe aus einem Speicherpfad `aufgabe/<uuid>/…`; sonst null.
create function privat.fn_aufgabe_aus_pfad(p_pfad text)
returns uuid
language sql
immutable
set search_path = public, privat
as $$
  select case
    when p_pfad ~ '^aufgabe/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[^/]+$'
      then split_part(p_pfad, '/', 2)::uuid
  end;
$$;

-- Darf die eingeloggte Lernende diese Unterlage sehen? Eigener Praxisauftrag
-- der veröffentlichten Aufgabe; bei Dateien eines Kontrollschritts nur, wenn
-- der Schritt geprüft und nicht ausgeblendet ist.
create function privat.fn_lernende_sehen_unterlage(p_aufgabe uuid, p_schritt uuid)
returns boolean
language sql
stable
security definer
set search_path = public, privat
as $$
  select privat.fn_kann_praxisaufgabe_lesen(p_aufgabe)
     and (p_schritt is null or exists (
           select 1 from kontrollschritt k
            where k.id = p_schritt and k.status = 'geprueft' and k.ausgeblendet_am is null
         ));
$$;

-- Gehört die Datei zu einer Aufgabe, die die Person pflegen darf (eigener
-- Ordner oder als Unterlage einer solchen Aufgabe verwendet)?
create function privat.fn_aufgabendatei_pflegbar(p_pfad text)
returns boolean
language sql
stable
security definer
set search_path = public, privat
as $$
  select privat.fn_darf_aufgabe_pflegen(privat.fn_aufgabe_aus_pfad(p_pfad))
      or exists (
           select 1
             from field_job_type_resource r
             join file_asset fa on fa.id = r.file_asset_id
            where fa.storage_pfad = p_pfad
              and privat.fn_darf_aufgabe_pflegen(r.field_job_type_id)
         );
$$;

-- Darf die Datei im Speicher gelöscht werden? Eigener Ordner einer pflegbaren
-- Aufgabe, oder genau eine Unterlage einer pflegbaren Aufgabe verwendet sie
-- und sonst nichts (keine Lektion, keine andere Unterlage).
create function privat.fn_aufgabendatei_loeschbar(p_pfad text)
returns boolean
language sql
stable
security definer
set search_path = public, privat
as $$
  select privat.fn_darf_aufgabe_pflegen(privat.fn_aufgabe_aus_pfad(p_pfad))
      or (
        (select count(*)
           from field_job_type_resource r
           join file_asset fa on fa.id = r.file_asset_id
          where fa.storage_pfad = p_pfad
            and privat.fn_darf_aufgabe_pflegen(r.field_job_type_id)) = 1
        and (select count(*)
               from field_job_type_resource r
               join file_asset fa on fa.id = r.file_asset_id
              where fa.storage_pfad = p_pfad) = 1
        and not exists (
              select 1
                from lesson_resource l
                join file_asset fa on fa.id = l.file_asset_id
               where fa.storage_pfad = p_pfad)
      );
$$;

revoke execute on function privat.fn_aufgabe_aus_pfad(text) from public, anon;
grant execute on function privat.fn_aufgabe_aus_pfad(text) to authenticated;
revoke execute on function privat.fn_lernende_sehen_unterlage(uuid, uuid) from public, anon;
grant execute on function privat.fn_lernende_sehen_unterlage(uuid, uuid) to authenticated;
revoke execute on function privat.fn_aufgabendatei_pflegbar(text) from public, anon;
grant execute on function privat.fn_aufgabendatei_pflegbar(text) to authenticated;
revoke execute on function privat.fn_aufgabendatei_loeschbar(text) from public, anon;
grant execute on function privat.fn_aufgabendatei_loeschbar(text) to authenticated;

-- ============================================================
-- 3. Lesen in den Tabellen
-- ============================================================
drop policy field_job_type_resource_lernende_lesen on field_job_type_resource;
create policy field_job_type_resource_lernende_lesen on field_job_type_resource
  for select to authenticated
  using (privat.fn_lernende_sehen_unterlage(field_job_type_id, kontrollschritt_id));

create policy field_job_type_resource_pflege_lesen on field_job_type_resource
  for select to authenticated
  using (privat.fn_darf_aufgabe_pflegen(field_job_type_id));

-- file_asset ist für angemeldete Personen ohnehin lesbar (file_asset_read_all).

-- ============================================================
-- 4. Speicher: in den Ordner einer pflegbaren Aufgabe hochladen; Dateien
--    pflegbarer Aufgaben lesen; löschen, was nur dort verwendet wird.
--    Lesen für Lernende: Policy aus 0069 auf die neue Regel umgestellt.
-- ============================================================
create policy lesson_resources_aufgabe_anlegen on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'lesson-resources'
    and privat.fn_darf_aufgabe_pflegen(privat.fn_aufgabe_aus_pfad(name))
  );

create policy lesson_resources_aufgabe_lesen on storage.objects
  for select to authenticated
  using (bucket_id = 'lesson-resources' and privat.fn_aufgabendatei_pflegbar(name));

create policy lesson_resources_aufgabe_loeschen on storage.objects
  for delete to authenticated
  using (bucket_id = 'lesson-resources' and privat.fn_aufgabendatei_loeschbar(name));

drop policy praxisaufgabe_hilfen_lesen on storage.objects;
create policy praxisaufgabe_hilfen_lesen on storage.objects
  for select to authenticated
  using (
    bucket_id = 'lesson-resources'
    and exists (
      select 1
        from field_job_type_resource r
        join file_asset fa on fa.id = r.file_asset_id
       where fa.storage_pfad = storage.objects.name
         and privat.fn_lernende_sehen_unterlage(r.field_job_type_id, r.kontrollschritt_id)
    )
  );

-- ============================================================
-- 5. Schreiben nur über Funktionen
-- ============================================================

-- Datei anlegen, nachdem der Browser sie nach `aufgabe/<Aufgabe>/…`
-- hochgeladen hat. Ein neues Auftragsblatt ersetzt das alte; zurück kommt der
-- Speicherpfad des alten, wenn die App ihn löschen soll (sonst null).
-- Wiederholter Aufruf mit demselben Pfad legt nichts doppelt an.
create or replace function fn_aufgabe_datei_anlegen(
  p_aufgabe uuid, p_art text, p_kontrollschritt uuid, p_pfad text, p_dateiname text, p_dateityp text
)
returns text
language plpgsql
security definer
set search_path = public, privat
as $$
declare
  v_alt field_job_type_resource;
  v_alt_pfad text;
  v_asset uuid;
  v_titel text;
begin
  perform privat.fn_aufgabe_pflegbar(p_aufgabe);
  if p_art not in ('hilfe', 'auftragsblatt', 'kontrollschritt') then
    raise exception 'Unbekannte Art' using errcode = '22023';
  end if;
  if (p_art = 'kontrollschritt') <> (p_kontrollschritt is not null) then
    raise exception 'Kontrollschritt nur bei Dateien eines Kontrollschritts' using errcode = '22023';
  end if;
  if p_kontrollschritt is not null and not exists (
    select 1 from kontrollschritt where id = p_kontrollschritt and field_job_type_id = p_aufgabe
  ) then
    raise exception 'Kontrollschritt gehört zu einer anderen Aufgabe' using errcode = '22023';
  end if;
  if privat.fn_aufgabe_aus_pfad(p_pfad) is distinct from p_aufgabe then
    raise exception 'Datei liegt nicht im Ordner der Aufgabe' using errcode = '42501';
  end if;
  if p_dateityp not in (
    'application/pdf', 'image/png', 'image/jpeg', 'image/webp',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ) then
    raise exception 'Dieses Format geht hier nicht' using errcode = '22023';
  end if;
  if not exists (select 1 from storage.objects where bucket_id = 'lesson-resources' and name = p_pfad) then
    raise exception 'Datei nicht gefunden' using errcode = 'P0002';
  end if;

  -- Wiederholung: dieselbe Datei ist schon angelegt.
  if exists (
    select 1 from field_job_type_resource r join file_asset fa on fa.id = r.file_asset_id
     where r.field_job_type_id = p_aufgabe and fa.storage_pfad = p_pfad
  ) then
    return null;
  end if;

  v_titel := left(coalesce(nullif(btrim(regexp_replace(p_dateiname, '\.[A-Za-z0-9]{1,5}$', '')), ''), 'Datei'), 200);

  if p_art = 'auftragsblatt' then
    select * into v_alt from field_job_type_resource
     where field_job_type_id = p_aufgabe and art = 'auftragsblatt';
    if found then
      select fa.storage_pfad into v_alt_pfad from file_asset fa where fa.id = v_alt.file_asset_id;
      if not privat.fn_aufgabendatei_loeschbar(v_alt_pfad) then
        v_alt_pfad := null;
      end if;
      delete from field_job_type_resource where id = v_alt.id;
      begin
        delete from file_asset where id = v_alt.file_asset_id;
      exception when foreign_key_violation then
        v_alt_pfad := null;
      end;
    end if;
  end if;

  insert into file_asset (dateiname, dateityp, storage_pfad, hochgeladen_von)
  values (left(p_dateiname, 255), p_dateityp, p_pfad, auth.uid())
  returning id into v_asset;

  insert into field_job_type_resource (field_job_type_id, reihenfolge, typ, titel, file_asset_id, art, kontrollschritt_id)
  values (
    p_aufgabe,
    coalesce((select max(reihenfolge) from field_job_type_resource where field_job_type_id = p_aufgabe), 0) + 1,
    'datei', v_titel, v_asset, p_art, p_kontrollschritt
  );

  return v_alt_pfad;
end;
$$;

comment on function fn_aufgabe_datei_anlegen(uuid, text, uuid, text, text, text) is
  'SR-124: Datei einer Praxisaufgabe (Hilfsmittel, Auftragsblatt, Datei eines Kontrollschritts) anlegen. '
  'Ein neues Auftragsblatt ersetzt das alte; Rückgabe: zu löschender Speicherpfad des alten oder null.';

-- Unterlage entfernen. Die Datei im Speicher löscht die App vorher (Policy
-- lesson_resources_aufgabe_loeschen); file_asset bleibt, wenn es noch
-- anderswo verwendet wird. Unbekannte Id: nichts zu tun (wiederholter Aufruf).
create or replace function fn_aufgabe_datei_entfernen(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public, privat
as $$
declare
  r field_job_type_resource;
begin
  select * into r from field_job_type_resource where id = p_id;
  if not found then
    if auth.uid() is null then
      raise exception 'Nicht angemeldet' using errcode = '42501';
    end if;
    return;
  end if;
  perform privat.fn_aufgabe_pflegbar(r.field_job_type_id);
  delete from field_job_type_resource where id = r.id;
  if r.file_asset_id is not null then
    begin
      delete from file_asset where id = r.file_asset_id;
    exception when foreign_key_violation then
      null;
    end;
  end if;
end;
$$;

comment on function fn_aufgabe_datei_entfernen(uuid) is
  'SR-124: Unterlage einer Praxisaufgabe entfernen (auch Hilfen von AfCJ); file_asset nur, wenn nirgends sonst verwendet.';

revoke execute on function fn_aufgabe_datei_anlegen(uuid, text, uuid, text, text, text) from public, anon;
grant execute on function fn_aufgabe_datei_anlegen(uuid, text, uuid, text, text, text) to authenticated;
revoke execute on function fn_aufgabe_datei_entfernen(uuid) from public, anon;
grant execute on function fn_aufgabe_datei_entfernen(uuid) to authenticated;

-- ============================================================
-- 6. Dateien der Kontrollschritte eines Auftrags (Lernende)
-- ============================================================
create or replace function fn_praxis_kontrollschritt_dateien(p_job uuid)
returns table (kennung text, unterlage_id uuid)
language plpgsql
stable
security definer
set search_path = public, privat
as $$
declare
  v field_job;
begin
  if auth.uid() is null then
    raise exception 'Nicht angemeldet' using errcode = '42501';
  end if;
  select * into v from field_job where id = p_job;
  if not found or not (
    v.learner_id = auth.uid() or privat.fn_is_afcj_admin() or privat.fn_trainer_des_praxisauftrags(p_job)
  ) then
    raise exception 'Praxisauftrag nicht gefunden' using errcode = 'P0002';
  end if;
  return query
    select k.kennung, r.id
      from field_job_type_resource r
      join kontrollschritt k on k.id = r.kontrollschritt_id
     where r.field_job_type_id = v.field_job_type_id
       and r.art = 'kontrollschritt'
       and k.status = 'geprueft'
       and k.ausgeblendet_am is null
     order by k.kennung, r.reihenfolge;
end;
$$;

comment on function fn_praxis_kontrollschritt_dateien(uuid) is
  'SR-124: Dateien der geprüften, sichtbaren Kontrollschritte zur Aufgabe eines Praxisauftrags, '
  'als Kennung des Schritts und Id der Unterlage. Lesbar wie fn_praxis_kontrollschritte.';
revoke execute on function fn_praxis_kontrollschritt_dateien(uuid) from public, anon;
grant execute on function fn_praxis_kontrollschritt_dateien(uuid) to authenticated;

-- ============================================================
-- 7. SR-88: Auftragsblatt ersetzt die eigene Datei „Auftrag“
-- ============================================================
create or replace function fn_praxis_pruefe_informieren(v field_job)
returns void
language plpgsql
stable
set search_path = public
as $$
begin
  if not exists (
    select 1 from field_job_datei d
    where d.field_job_id = v.id and d.art = 'auftrag'
  ) and not exists (
    select 1 from field_job_type_resource r
    where r.field_job_type_id = v.field_job_type_id and r.art = 'auftragsblatt'
  ) then
    raise exception 'Erst den Arbeitsauftrag hochladen' using errcode = '23514';
  end if;
end;
$$;

revoke execute on function fn_praxis_pruefe_informieren(field_job) from public, anon, authenticated;
