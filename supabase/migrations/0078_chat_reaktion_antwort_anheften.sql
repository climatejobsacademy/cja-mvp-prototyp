-- 0078_chat_reaktion_antwort_anheften.sql
-- SR-106: Kohorten-Chat (SR-83, 0050) um Reaktionen, Antworten und eine
-- angeheftete Nachricht je Kanal ergänzt. Nur additiv.
--
-- Entschieden 2026-12-03 (Produkt-Lead):
--   - Reaktionen: drei feste Arten (daumen = 👍, danke, ich_auch) an jeder
--     nicht gelöschten Nachricht beider Kanäle. Je Person und Art höchstens
--     einmal; erneutes Setzen nimmt sie zurück. Reagieren darf, wer im
--     Treffpunkt schreiben darf (aktive Einschreibung, Trainer:innen der
--     Kohorte, Team), auch in "ankuendigungen".
--   - Angezeigt wird nur die Anzahl je Art und ob die eigene gesetzt ist:
--     Lernende lesen von chat_reaktion nur die eigenen Zeilen, Summen kommen
--     über fn_chat_reaktionen. Wer reagiert hat, zeigt die App niemandem.
--   - Antworten: nur im Treffpunkt, Verweis auf eine Nachricht derselben
--     Kohorte und desselben Kanals (antwort_auf_id). Eine Ebene in der
--     Anzeige; die App zeigt über der Antwort nur die direkte Vorlage.
--     Gelöschte Vorlagen bleiben als "gelöscht"-Zeile stehen.
--   - Anheften: Trainer:innen der Kohorte und Team (fn_chat_moderiert) heften
--     je Kanal höchstens eine Nachricht an (auch von Lernenden), nur über
--     fn_chat_anheften. Eine neue ersetzt die alte. Wird die Nachricht
--     gelöscht, ist sie nicht mehr angeheftet.
--   - Wird eine Nachricht gelöscht (Soft-Delete, Anonymisieren), werden ihre
--     Reaktionen entfernt. Wird eine Person gelöscht, gehen ihre Reaktionen
--     per Kaskade mit (docs/loeschweg.md).
--   - chat_reaktion gehört einer Person wie chat_gelesen (0050) und hat keine
--     organisation_id.
--   - Keine RAISE-Meldung enthält Text oder Namen (CLAUDE.md Regel 9).

-- ============================================================
-- chat_nachricht: Antwort und Anheften
-- ============================================================
alter table chat_nachricht
  add column antwort_auf_id uuid references chat_nachricht (id) on delete set null,
  add column angeheftet_am timestamptz;

create index chat_nachricht_antwort_idx on chat_nachricht (antwort_auf_id);
create unique index chat_nachricht_angeheftet_eins_je_kanal
  on chat_nachricht (cohort_id, kanal) where angeheftet_am is not null;

comment on column chat_nachricht.antwort_auf_id is
  'Antwort auf diese Nachricht (nur Treffpunkt, gleiche Kohorte und Kanal; per Trigger geprüft). SR-106.';
comment on column chat_nachricht.angeheftet_am is
  'Seit wann die Nachricht oben im Kanal angeheftet ist; höchstens eine je Kohorte und Kanal. Nur über fn_chat_anheften. SR-106.';

-- Antwort prüfen (vor dem Insert). Angeheftet ist eine neue Nachricht nie.
create or replace function fn_chat_antwort_pruefen()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_vorlage chat_nachricht%rowtype;
begin
  new.angeheftet_am := null;
  if new.antwort_auf_id is null then
    return new;
  end if;
  if new.kanal <> 'treffpunkt' then
    raise exception 'Antworten gibt es nur im Treffpunkt' using errcode = '22023';
  end if;
  select * into v_vorlage from chat_nachricht where id = new.antwort_auf_id;
  if not found or v_vorlage.cohort_id <> new.cohort_id or v_vorlage.kanal <> new.kanal then
    raise exception 'Nachricht für die Antwort nicht gefunden' using errcode = 'P0002';
  end if;
  return new;
end;
$$;

revoke execute on function fn_chat_antwort_pruefen() from public, anon, authenticated;

create trigger chat_nachricht_antwort_pruefen
  before insert on chat_nachricht
  for each row execute function fn_chat_antwort_pruefen();

-- Gelöscht heißt nicht mehr angeheftet (läuft nach chat_nachricht_anonymisieren,
-- Trigger feuern in alphabetischer Reihenfolge).
create or replace function fn_chat_nachricht_geloescht_loesen()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.geloescht_am is not null then
    new.angeheftet_am := null;
  end if;
  return new;
end;
$$;

revoke execute on function fn_chat_nachricht_geloescht_loesen() from public, anon, authenticated;

create trigger chat_nachricht_zz_geloescht_loesen
  before update on chat_nachricht
  for each row execute function fn_chat_nachricht_geloescht_loesen();

-- Lesen und Schreiben der neuen Spalten: lesen beide, schreiben nur
-- antwort_auf_id (angeheftet_am nur über die Funktion).
grant select (antwort_auf_id, angeheftet_am) on chat_nachricht to authenticated;
grant insert (antwort_auf_id) on chat_nachricht to authenticated;

-- ============================================================
-- chat_reaktion
-- ============================================================
create table chat_reaktion (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  nachricht_id uuid not null references chat_nachricht (id) on delete cascade,
  person_id uuid not null references person (id) on delete cascade,
  art text not null check (art in ('daumen', 'danke', 'ich_auch')),

  unique (nachricht_id, person_id, art)
);

create index chat_reaktion_person_idx on chat_reaktion (person_id);

create trigger set_updated_at before update on chat_reaktion
  for each row execute function set_updated_at();

comment on table chat_reaktion is
  'Reaktion einer Person auf eine Chat-Nachricht (daumen, danke, ich_auch). Lernende lesen nur die '
  'eigenen Zeilen, Summen über fn_chat_reaktionen; geschrieben nur über fn_chat_reagieren. SR-106.';

-- Gelöschte Nachricht: Reaktionen entfernen.
create or replace function fn_chat_reaktionen_entfernen()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.geloescht_am is not null and old.geloescht_am is null then
    delete from chat_reaktion where nachricht_id = new.id;
  end if;
  return null;
end;
$$;

revoke execute on function fn_chat_reaktionen_entfernen() from public, anon, authenticated;

create trigger chat_nachricht_reaktionen_entfernen
  after update of geloescht_am on chat_nachricht
  for each row execute function fn_chat_reaktionen_entfernen();

-- ============================================================
-- Reagieren (umschalten). Gibt zurück, ob die Reaktion danach gesetzt ist.
-- ============================================================
create or replace function fn_chat_reagieren(p_nachricht_id uuid, p_art text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nachricht chat_nachricht%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Nicht angemeldet' using errcode = '42501';
  end if;
  if p_art is null or p_art not in ('daumen', 'danke', 'ich_auch') then
    raise exception 'Unbekannte Reaktion' using errcode = '22023';
  end if;

  select * into v_nachricht from chat_nachricht where id = p_nachricht_id;
  if not found or not fn_chat_darf_lesen(v_nachricht.cohort_id) then
    raise exception 'Nachricht nicht gefunden' using errcode = 'P0002';
  end if;
  if v_nachricht.geloescht_am is not null then
    raise exception 'Nachricht gelöscht' using errcode = 'P0002';
  end if;
  if not fn_chat_darf_schreiben(v_nachricht.cohort_id, 'treffpunkt') then
    raise exception 'Keine Berechtigung' using errcode = '42501';
  end if;

  delete from chat_reaktion
   where nachricht_id = p_nachricht_id and person_id = auth.uid() and art = p_art;
  if found then
    return false;
  end if;

  insert into chat_reaktion (nachricht_id, person_id, art)
  values (p_nachricht_id, auth.uid(), p_art);
  return true;
end;
$$;

revoke execute on function fn_chat_reagieren(uuid, text) from public, anon;
grant execute on function fn_chat_reagieren(uuid, text) to authenticated;

-- Summen je Nachricht und Art für Nachrichten, die die Person lesen darf;
-- dazu, ob die eigene gesetzt ist. Keine Personen in der Ausgabe.
create or replace function fn_chat_reaktionen(p_nachricht_ids uuid[])
returns table (nachricht_id uuid, art text, anzahl integer, eigene boolean)
language sql
stable
security definer
set search_path = public
as $$
  select r.nachricht_id, r.art, count(*)::int, bool_or(r.person_id = auth.uid())
  from chat_reaktion r
  join chat_nachricht n on n.id = r.nachricht_id
  where auth.uid() is not null
    and r.nachricht_id = any (p_nachricht_ids)
    and n.geloescht_am is null
    and fn_chat_darf_lesen(n.cohort_id)
  group by r.nachricht_id, r.art;
$$;

revoke execute on function fn_chat_reaktionen(uuid[]) from public, anon;
grant execute on function fn_chat_reaktionen(uuid[]) to authenticated;

-- ============================================================
-- Anheften / lösen (nur Moderierende der Kohorte)
-- ============================================================
create or replace function fn_chat_anheften(p_nachricht_id uuid, p_anheften boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nachricht chat_nachricht%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Nicht angemeldet' using errcode = '42501';
  end if;

  select * into v_nachricht from chat_nachricht where id = p_nachricht_id for update;
  if not found then
    raise exception 'Nachricht nicht gefunden' using errcode = 'P0002';
  end if;
  if not fn_chat_moderiert(v_nachricht.cohort_id) then
    raise exception 'Keine Berechtigung' using errcode = '42501';
  end if;

  if not coalesce(p_anheften, false) then
    update chat_nachricht set angeheftet_am = null where id = p_nachricht_id and angeheftet_am is not null;
    return;
  end if;

  if v_nachricht.geloescht_am is not null then
    raise exception 'Nachricht gelöscht' using errcode = 'P0002';
  end if;

  update chat_nachricht set angeheftet_am = null
   where cohort_id = v_nachricht.cohort_id and kanal = v_nachricht.kanal
     and angeheftet_am is not null and id <> p_nachricht_id;
  update chat_nachricht set angeheftet_am = now()
   where id = p_nachricht_id and angeheftet_am is null;
end;
$$;

revoke execute on function fn_chat_anheften(uuid, boolean) from public, anon;
grant execute on function fn_chat_anheften(uuid, boolean) to authenticated;

-- ============================================================
-- RLS chat_reaktion: nur die eigenen Zeilen lesen; schreiben über die Funktion.
-- ============================================================
alter table chat_reaktion enable row level security;
revoke all on chat_reaktion from public, anon, authenticated;
grant select on chat_reaktion to authenticated;

create policy chat_reaktion_eigene on chat_reaktion
  for select to authenticated
  using (person_id = auth.uid());
