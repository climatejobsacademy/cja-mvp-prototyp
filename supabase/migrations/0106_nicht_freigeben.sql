-- 0106_nicht_freigeben.sql
-- Karte „Freigaben im Backend statt Codewort“, Schritt C (SR-119, SR-92).
--
-- 1. „Nicht freigeben“ mit optionalem Kommentar an den Gates Plan und
--    Zuschalten (fn_praxis_nicht_freigeben). Der Praxisauftrag bleibt, wo er
--    ist: in Entscheiden ist der Plan weiter bearbeitbar, beim Zuschalten
--    bleibt die lernende Person am Gate; beide fragen neu an (neue Zeile).
--    Trainer:innen ändern den Plan nicht (keine Schreibrechte auf field_job,
--    Test 070).
-- 2. Entscheidungen sind unveränderlich: Eine entschiedene Anfrage lässt sich
--    nicht mehr ändern, auch nicht vom Superuser (Trigger). Offene Anfragen
--    werden weiter entschieden oder zurückgezogen (0105).
-- 3. Ereignisse ohne Inhalte (SR-92): freigabe_angefragt, freigabe_erteilt,
--    freigabe_nicht_erteilt; schritt = Gate, nie der Kommentar. Wartezeiten
--    und Nicht-Freigaben je Gate wertet scripts/sql/praxis_auswertung.sql
--    aggregiert aus praxis_freigabe aus.
-- Rein additiv: eine Funktion, zwei Trigger, erweiterte Ereignisarten.

-- ============================================================
-- 1. Ereignisarten
-- ============================================================
alter table praxis_ereignis drop constraint praxis_ereignis_art_check;
alter table praxis_ereignis add constraint praxis_ereignis_art_check check (art in (
  'auftrag_geoeffnet',
  'schritt_geoeffnet', 'schritt_beendet', 'hilfe_geoeffnet', 'vorschau_geoeffnet',
  'datei_hochgeladen', 'datei_geloescht', 'plan_geaendert',
  'freigabe_ok', 'freigabe_fehler', 'phase_gewechselt', 'ruecksprung', 'abschluss',
  'freigabe_angefragt', 'freigabe_erteilt', 'freigabe_nicht_erteilt'
));

-- ============================================================
-- 2. Entscheidungen unveränderlich
-- ============================================================
create or replace function privat.fn_praxis_freigabe_entschieden_fest()
returns trigger
language plpgsql
set search_path = public, privat
as $$
begin
  if old.entschieden_am is not null then
    raise exception 'Eine Entscheidung lässt sich nicht mehr ändern' using errcode = '23514';
  end if;
  return new;
end;
$$;
comment on function privat.fn_praxis_freigabe_entschieden_fest() is
  'SR-119: Eine entschiedene Anfrage (Person, Zeitstempel, Kommentar) bleibt, wie sie ist.';

create trigger praxis_freigabe_entschieden_fest before update on praxis_freigabe
  for each row execute function privat.fn_praxis_freigabe_entschieden_fest();

-- ============================================================
-- 3. Ereignisse aus Anfrage und Entscheidung
-- ============================================================
create or replace function privat.fn_praxis_freigabe_ereignis()
returns trigger
language plpgsql
security definer
set search_path = public, privat
as $$
declare
  v_art text;
begin
  if tg_op = 'INSERT' then
    v_art := 'freigabe_angefragt';
  elsif old.entschieden_am is null and new.entschieden_am is not null then
    v_art := case new.ergebnis when 'freigegeben' then 'freigabe_erteilt' else 'freigabe_nicht_erteilt' end;
  else
    return null;
  end if;
  insert into praxis_ereignis (organisation_id, field_job_id, learner_id, phase, schritt, art)
  select new.organisation_id, new.field_job_id, new.learner_id, fj.phase, new.gate, v_art
  from field_job fj where fj.id = new.field_job_id;
  return null;
end;
$$;
comment on function privat.fn_praxis_freigabe_ereignis() is
  'SR-92: Ereignis zu Anfrage und Entscheidung im Trainer-Bereich, nur Gate und Phase, kein Kommentar.';

create trigger praxis_freigabe_ereignis after insert or update of entschieden_am on praxis_freigabe
  for each row execute function privat.fn_praxis_freigabe_ereignis();

-- ============================================================
-- 4. Nicht freigeben
-- ============================================================
create or replace function fn_praxis_nicht_freigeben(p_freigabe uuid, p_kommentar text default null)
returns void
language plpgsql
security definer
set search_path = public, privat
as $$
declare
  f praxis_freigabe;
begin
  if auth.uid() is null then
    raise exception 'Nicht angemeldet' using errcode = '42501';
  end if;
  -- Gleiche Sperrreihenfolge wie fn_praxis_freigeben (erst field_job).
  select * into f from praxis_freigabe where id = p_freigabe;
  if not found then
    raise exception 'Anfrage nicht gefunden' using errcode = 'P0002';
  end if;
  perform 1 from field_job where id = f.field_job_id for update;
  select * into f from praxis_freigabe where id = p_freigabe for update;
  if not found then
    raise exception 'Die Anfrage wurde zurückgezogen' using errcode = '23514';
  end if;
  if not (privat.fn_is_afcj_admin() or privat.fn_trainer_des_praxisauftrags(f.field_job_id)) then
    raise exception 'Nur Trainer:innen des Praxistags oder AfCJ admin entscheiden' using errcode = '42501';
  end if;
  if f.gate = 'bewertung' then
    raise exception 'Die Trainer-Einschätzung kennt kein „Nicht freigeben“' using errcode = '22023';
  end if;
  if f.entschieden_am is not null then
    raise exception 'Darüber ist schon entschieden' using errcode = '23514';
  end if;
  update praxis_freigabe
  set entschieden_am = now(), entschieden_von = auth.uid(), ergebnis = 'nicht_freigegeben',
      kommentar = nullif(btrim(p_kommentar), '')
  where id = f.id;
end;
$$;
comment on function fn_praxis_nicht_freigeben(uuid, text) is
  'SR-119: Trainer:in des Praxistags oder AfCJ admin gibt Plan oder Zuschalten nicht frei, optional mit Kommentar (höchstens 1000 Zeichen). Der Praxisauftrag bleibt unverändert; die lernende Person fragt neu an.';

revoke execute on function fn_praxis_nicht_freigeben(uuid, text) from public, anon;
grant execute on function fn_praxis_nicht_freigeben(uuid, text) to authenticated;
