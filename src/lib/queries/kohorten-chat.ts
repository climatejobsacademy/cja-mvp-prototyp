import { cache } from "react";

import type { ChatKanal } from "@/lib/database.types";
import { chatKarteAb, KANAELE, keineReaktionen, NACHRICHTEN_LIMIT, reaktionenJeNachricht, vorZeit, type ReaktionSumme } from "@/lib/kohorten-chat";
import { createClient } from "@/lib/supabase/server";

// Kohorten-Chat (SR-83, Migration 0050; SR-106, 0078: Reaktionen als Summen,
// Antworten, angeheftete Nachricht, Home-Karte). Gelesen wird mit der Session der
// Person; welche Nachrichten sie sieht und wo sie schreiben darf, entscheidet
// die Datenbank (RLS und fn_chat_darf_*). Kohorte ist immer die des aktuellen
// Kontexts (requireCurrentLearner), nie ein Wert aus dem Browser.

export type ChatNachricht = {
  id: string;
  /** created_at (ISO) */
  zeit: string;
  name: string | null;
  /** null = gelöscht */
  text: string | null;
  eigene: boolean;
  /** Nur für Moderierende: offene Meldungen zu dieser Nachricht */
  meldungIds: string[];
  /** SR-106: alle drei Reaktionen mit Anzahl und ob die eigene gesetzt ist (leer bei gelöschter Nachricht) */
  reaktionen: ReaktionSumme[];
  /** SR-106: Vorlage, auf die diese Nachricht antwortet (text null = gelöscht) */
  antwortAuf: { id: string; name: string | null; text: string | null; eigene: boolean } | null;
  angeheftet: boolean;
};

export type ChatKanalStand = {
  kanal: ChatKanal;
  titel: string;
  zusatz: string;
  darfSchreiben: boolean;
  ungelesen: number;
  letzte: { name: string | null; text: string; eigene: boolean } | null;
};

export type ChatStand = {
  /** Darf die Person alle Nachrichten der Kohorte löschen und Meldungen sehen? (fn_chat_moderiert) */
  moderation: boolean;
  kanaele: ChatKanalStand[];
  /** Nachrichten des angefragten Kanals, älteste zuerst; null ohne Kanal */
  nachrichten: ChatNachricht[] | null;
  /** SR-106: angeheftete Nachricht des angefragten Kanals (auch wenn sie älter als die geladenen ist) */
  angeheftet: { id: string; name: string | null; text: string; eigene: boolean } | null;
};

// Explizite Spaltenliste: der Spalten-Grant (0050) erlaubt kein select *.
const SPALTEN = "id, created_at, person_id, autor_anzeigename, text, geloescht_am, antwort_auf_id, angeheftet_am";

/** Ist der Chat für die Kohorte an und darf die Person ihn lesen? */
export async function chatSichtbar(cohortId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("fn_chat_darf_lesen", { p_cohort_id: cohortId });
  return data === true;
}

export async function getChatStand(
  learner: { personId: string; cohortId: string },
  kanal: ChatKanal | null
): Promise<ChatStand | null> {
  const supabase = await createClient();
  const { cohortId, personId } = learner;

  const { data: darfLesen } = await supabase.rpc("fn_chat_darf_lesen", { p_cohort_id: cohortId });
  if (darfLesen !== true) return null;

  const letzteVon = (k: ChatKanal) =>
    supabase
      .from("chat_nachricht")
      .select(SPALTEN)
      .eq("cohort_id", cohortId)
      .eq("kanal", k)
      .is("geloescht_am", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

  const [moderiert, ungelesen, schreibrechte, letzte, liste, angeheftet] = await Promise.all([
    supabase.rpc("fn_chat_moderiert", { p_cohort_id: cohortId }),
    supabase.rpc("fn_chat_ungelesen", { p_cohort_id: cohortId }),
    Promise.all(KANAELE.map((k) => supabase.rpc("fn_chat_darf_schreiben", { p_cohort_id: cohortId, p_kanal: k.kanal }))),
    Promise.all(KANAELE.map((k) => letzteVon(k.kanal))),
    kanal
      ? supabase
          .from("chat_nachricht")
          .select(SPALTEN)
          .eq("cohort_id", cohortId)
          .eq("kanal", kanal)
          .order("created_at", { ascending: false })
          .limit(NACHRICHTEN_LIMIT)
      : Promise.resolve(null),
    kanal
      ? supabase
          .from("chat_nachricht")
          .select(SPALTEN)
          .eq("cohort_id", cohortId)
          .eq("kanal", kanal)
          .not("angeheftet_am", "is", null)
          .is("geloescht_am", null)
          .maybeSingle()
      : Promise.resolve(null),
  ]);

  const ungelesenJeKanal = new Map((ungelesen.data ?? []).map((u) => [u.kanal, u.anzahl]));
  const moderation = moderiert.data === true;

  // Offene Meldungen nur für Moderierende (RLS lässt Lernende ohnehin keine lesen).
  const meldungenJeNachricht = new Map<string, string[]>();
  const nachrichtIds = (liste?.data ?? []).map((n) => n.id);
  if (moderation && nachrichtIds.length > 0) {
    const { data: meldungen } = await supabase
      .from("chat_meldung")
      .select("id, nachricht_id")
      .is("erledigt_am", null)
      .in("nachricht_id", nachrichtIds);
    for (const m of meldungen ?? []) meldungenJeNachricht.set(m.nachricht_id, [...(meldungenJeNachricht.get(m.nachricht_id) ?? []), m.id]);
  }

  // SR-106: Summen der Reaktionen (ohne Personen) und Vorlagen der Antworten,
  // die nicht unter den geladenen Nachrichten sind.
  const geladen = new Map((liste?.data ?? []).map((n) => [n.id, n]));
  const fehlendeVorlagen = [...new Set((liste?.data ?? []).flatMap((n) => (n.antwort_auf_id && !geladen.has(n.antwort_auf_id) ? [n.antwort_auf_id] : [])))];
  const [summen, vorlagen] = await Promise.all([
    nachrichtIds.length > 0 ? supabase.rpc("fn_chat_reaktionen", { p_nachricht_ids: nachrichtIds }) : Promise.resolve(null),
    fehlendeVorlagen.length > 0 ? supabase.from("chat_nachricht").select(SPALTEN).in("id", fehlendeVorlagen) : Promise.resolve(null),
  ]);
  const reaktionen = reaktionenJeNachricht(summen?.data ?? []);
  for (const v of vorlagen?.data ?? []) geladen.set(v.id, v);
  const vorlage = (id: string | null) => {
    if (!id) return null;
    const v = geladen.get(id);
    if (!v) return { id, name: null, text: null, eigene: false };
    return { id, name: v.autor_anzeigename, text: v.geloescht_am ? null : v.text, eigene: v.person_id !== null && v.person_id === personId };
  };
  const a = angeheftet?.data ?? null;

  return {
    moderation,
    kanaele: KANAELE.map((k, i) => {
      const l = letzte[i].data;
      return {
        kanal: k.kanal,
        titel: k.titel,
        zusatz: k.zusatz,
        darfSchreiben: schreibrechte[i].data === true,
        ungelesen: ungelesenJeKanal.get(k.kanal) ?? 0,
        letzte: l && l.text ? { name: l.autor_anzeigename, text: l.text, eigene: l.person_id === personId } : null,
      };
    }),
    nachrichten: liste
      ? [...(liste.data ?? [])].reverse().map((n) => ({
          id: n.id,
          zeit: n.created_at,
          name: n.autor_anzeigename,
          text: n.geloescht_am ? null : n.text,
          eigene: n.person_id !== null && n.person_id === personId,
          meldungIds: meldungenJeNachricht.get(n.id) ?? [],
          reaktionen: n.geloescht_am ? [] : (reaktionen.get(n.id) ?? keineReaktionen()),
          antwortAuf: vorlage(n.antwort_auf_id),
          angeheftet: n.angeheftet_am !== null && !n.geloescht_am,
        }))
      : null,
    angeheftet:
      a && a.text ? { id: a.id, name: a.autor_anzeigename, text: a.text, eigene: a.person_id !== null && a.person_id === personId } : null,
  };
}

export type ChatKarteNachricht = {
  id: string;
  /** "vor 12 Min." */
  vor: string;
  name: string | null;
  text: string;
  personId: string | null;
};

/** SR-113: Was die Karte "Mit wem du lernst" aus dem Chat zeigt; null = Chat für die Kohorte aus. */
export type ChatKarte = {
  /** Neueste ungelesene Nachricht im Treffpunkt, nicht von mir, höchstens 24 Stunden alt */
  neu: ChatKarteNachricht | null;
  /** Neueste ungelesene Ankündigung, höchstens 7 Tage alt */
  ankuendigung: ChatKarteNachricht | null;
  /** Darf die Person im Treffpunkt schreiben? Sonst keine Einstiege zum Schreiben. */
  darfSchreiben: boolean;
};

/**
 * SR-113: Einstiege in den Chat auf der Programmseite. Liest mit der Session
 * der Person (RLS wie SR-83): Lesestand je Kanal aus chat_gelesen, dann je
 * Kanal höchstens eine Nachricht. Fünf kleine Abfragen (zwei Rechte-Prüfungen,
 * Lesestand, zwei Nachrichten), parallel in zwei Runden.
 */
export async function getChatKarte(learner: { personId: string; cohortId: string }): Promise<ChatKarte | null> {
  const supabase = await createClient();
  const { cohortId, personId } = learner;

  // Ohne Leserecht liefert RLS ohnehin nichts; darum alles parallel.
  const [{ data: darfLesen }, { data: darfSchreiben }, { data: gelesen }] = await Promise.all([
    supabase.rpc("fn_chat_darf_lesen", { p_cohort_id: cohortId }),
    supabase.rpc("fn_chat_darf_schreiben", { p_cohort_id: cohortId, p_kanal: "treffpunkt" }),
    supabase.from("chat_gelesen").select("kanal, gelesen_bis").eq("person_id", personId).eq("cohort_id", cohortId),
  ]);
  if (darfLesen !== true) return null;
  const gelesenBis = new Map((gelesen ?? []).map((g) => [g.kanal, g.gelesen_bis]));
  // Absoluter Zeitpunkt (Vergleich mit timestamptz), darum nicht über
  // src/lib/date.ts; das simulierte ?now= der Seite gilt hier nicht.
  const jetzt = Date.now();

  const neueste = (kanal: ChatKanal, stunden: number) =>
    supabase
      .from("chat_nachricht")
      .select("id, created_at, person_id, autor_anzeigename, text")
      .eq("cohort_id", cohortId)
      .eq("kanal", kanal)
      .is("geloescht_am", null)
      .neq("person_id", personId)
      .gt("created_at", chatKarteAb(gelesenBis.get(kanal) ?? null, jetzt, stunden))
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

  const [treffpunkt, ankuendigungen] = await Promise.all([neueste("treffpunkt", 24), neueste("ankuendigungen", 24 * 7)]);
  const karte = (n: typeof treffpunkt.data): ChatKarteNachricht | null =>
    n && n.text ? { id: n.id, vor: vorZeit(n.created_at, jetzt), name: n.autor_anzeigename, text: n.text, personId: n.person_id } : null;
  return { neu: karte(treffpunkt.data), ankuendigung: karte(ankuendigungen.data), darfSchreiben: darfSchreiben === true };
}

/**
 * Kohorten, deren Chat die angemeldete Trainer:in moderiert (Termin in der
 * Kohorte, kohorte_moderation oder AfCJ admin) und die freigeschaltet sind.
 */
export const chatKohortenFuerTrainer = cache(async (): Promise<{ id: string; name: string }[]> => {
  const supabase = await createClient();
  const { data: kohorten } = await supabase.from("cohort").select("id, name, chat_aktiv").eq("chat_aktiv", true).order("name");
  const geprueft = await Promise.all(
    (kohorten ?? []).map(async (k) => {
      const { data } = await supabase.rpc("fn_chat_moderiert", { p_cohort_id: k.id });
      return data === true ? { id: k.id, name: k.name } : null;
    })
  );
  return geprueft.filter((k): k is { id: string; name: string } => k !== null);
});
