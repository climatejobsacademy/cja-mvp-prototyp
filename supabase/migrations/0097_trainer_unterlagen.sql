-- 0097_trainer_unterlagen.sql
-- Trainer:innen laden Unterlagen zu ihren Live-Terminen hoch (SR-81, ergänzt
-- 11.12. und 16.12.2026). Unterlagen bleiben, was sie sind: `lesson_resource`
-- an der Live-Lektion des Termins, Dateien im Bucket `lesson-resources`
-- (SR-68). Neu ist nur, wer schreiben darf.
--
-- Regel: Eine Trainer:in darf zu einem Termin schreiben, wenn sie dort die
-- Anwesenheit bestätigen darf (fn_trainer_darf_session, 0032). Dateien von
-- Trainer:innen liegen unter `termin/<live_session_id>/…`; daran hängen
-- Hochladen und Löschen. Unterlagen von AfCJ (andere Pfade) können
-- Trainer:innen sehen, aber nicht löschen.
--
-- Bewusst offen: Unterlagen an der Live-Lektion gelten programmweit, also für
-- alle Kohorten dieses Programms. Das Scoping je Kohorte folgt, sobald mehrere
-- Kohorten dasselbe Programm durchlaufen (Asana „Plattform für weitere
-- Kohorten und Programme vorbereiten“). Termine von Begleitkursen haben keine
-- Live-Lektion und damit keinen Platz für Unterlagen.

-- 1. Hilfsfunktionen (Schema privat, 0096)

-- Termin aus einem Speicherpfad `termin/<uuid>/…`; sonst null. CASE wertet
-- die Umwandlung erst aus, wenn das Muster passt.
create function privat.fn_termin_aus_pfad(p_pfad text)
returns uuid
language sql
immutable
set search_path = public, privat
as $$
  select case
    when p_pfad ~ '^termin/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/'
      then split_part(p_pfad, '/', 2)::uuid
  end;
$$;

-- Darf die eingeloggte Person die Unterlagen dieser Lektion sehen, weil sie
-- einen Live-Termin dazu hat?
create function privat.fn_trainer_kann_lektion(p_lesson_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, privat
as $$
  select exists (
    select 1 from live_session ls
     where ls.lesson_id = p_lesson_id
       and fn_trainer_darf_session(ls.id)
  );
$$;

revoke execute on function privat.fn_termin_aus_pfad(text) from public, anon;
grant execute on function privat.fn_termin_aus_pfad(text) to authenticated;
revoke execute on function privat.fn_trainer_kann_lektion(uuid) from public, anon;
grant execute on function privat.fn_trainer_kann_lektion(uuid) to authenticated;

-- 2. file_asset: eigene Dateien im Ordner des Termins anlegen und löschen
create policy file_asset_trainer_anlegen on file_asset
  for insert to authenticated
  with check (
    hochgeladen_von = auth.uid()
    and privat.fn_trainer_darf_session(privat.fn_termin_aus_pfad(storage_pfad))
  );

create policy file_asset_trainer_loeschen on file_asset
  for delete to authenticated
  using (privat.fn_trainer_darf_session(privat.fn_termin_aus_pfad(storage_pfad)));

-- 3. lesson_resource: lesen zu eigenen Terminen, anlegen und löschen nur mit
--    Datei aus dem Ordner eines Termins dieser Lektion
create policy lesson_resource_trainer_lesen on lesson_resource
  for select to authenticated
  using (privat.fn_trainer_kann_lektion(lesson_id));

create policy lesson_resource_trainer_anlegen on lesson_resource
  for insert to authenticated
  with check (
    typ = 'datei'
    and exists (
      select 1
        from file_asset fa
        join live_session ls on ls.id = privat.fn_termin_aus_pfad(fa.storage_pfad)
       where fa.id = lesson_resource.file_asset_id
         and ls.lesson_id = lesson_resource.lesson_id
         and privat.fn_trainer_darf_session(ls.id)
    )
  );

create policy lesson_resource_trainer_loeschen on lesson_resource
  for delete to authenticated
  using (
    exists (
      select 1
        from file_asset fa
        join live_session ls on ls.id = privat.fn_termin_aus_pfad(fa.storage_pfad)
       where fa.id = lesson_resource.file_asset_id
         and ls.lesson_id = lesson_resource.lesson_id
         and privat.fn_trainer_darf_session(ls.id)
    )
  );

-- 4. Speicher: im Ordner des eigenen Termins hochladen, lesen und löschen;
--    Unterlagen von AfCJ zu Lektionen eigener Termine lesen
create policy lesson_resources_trainer_anlegen on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'lesson-resources'
    and privat.fn_trainer_darf_session(privat.fn_termin_aus_pfad(name))
  );

create policy lesson_resources_trainer_loeschen on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'lesson-resources'
    and privat.fn_trainer_darf_session(privat.fn_termin_aus_pfad(name))
  );

create policy lesson_resources_trainer_lesen on storage.objects
  for select to authenticated
  using (
    bucket_id = 'lesson-resources'
    and (
      privat.fn_trainer_darf_session(privat.fn_termin_aus_pfad(name))
      or exists (
        select 1
          from lesson_resource lr
          join file_asset fa on fa.id = lr.file_asset_id
         where fa.storage_pfad = storage.objects.name
           and privat.fn_trainer_kann_lektion(lr.lesson_id)
      )
    )
  );
