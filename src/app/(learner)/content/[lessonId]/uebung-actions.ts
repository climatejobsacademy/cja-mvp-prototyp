"use server";

// Übungen (SR-114, SR-115): eine Antwort prüfen lassen und die Lösung zeigen.
// Ausgewertet und gespeichert wird in der Datenbank (fn_uebung_antworten,
// fn_uebung_loesung_zeigen, Migration 0083); hier wird nur aufgerufen.
// Übungen zählen nicht für den Lektionsabschluss, daher kein revalidatePath.
// Fehlertexte ohne Personenbezug, nichts wird geloggt.

import type { Json } from "@/lib/database.types";
import { requireCurrentLearner } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";
import type { Antwort } from "@/lib/uebung";

type Fehler = { ok: false; fehler: string };

const NICHT_GEFUNDEN =
  "Diese Aufgabe gibt es nicht mehr. Bitte lade die Seite neu.";

/** Fehler aus 0083 -> Text für Lernende (P0002: Station inaktiv oder nicht lesbar). */
function fehlerText(code: string | undefined, standard: string): string {
  return code === "P0002" ? NICHT_GEFUNDEN : standard;
}

export async function uebungAntworten(
  stationId: string,
  antwort: Antwort,
): Promise<
  | {
      ok: true;
      richtig: boolean;
      erklaerung: string | null;
      gespeichert: boolean;
    }
  | Fehler
> {
  await requireCurrentLearner();
  const standard =
    "Deine Antwort ließ sich nicht prüfen. Bitte versuch es noch einmal.";
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("fn_uebung_antworten", {
      p_station: stationId,
      p_antwort: antwort as unknown as Json,
    });
    if (error || !data)
      return { ok: false, fehler: fehlerText(error?.code, standard) };
    return {
      ok: true,
      richtig: data.richtig,
      erklaerung: data.erklaerung,
      gespeichert: data.gespeichert,
    };
  } catch {
    return { ok: false, fehler: standard };
  }
}

export async function uebungLoesungZeigen(
  stationId: string,
): Promise<{ ok: true; loesung: unknown; erklaerung: string | null } | Fehler> {
  await requireCurrentLearner();
  const standard =
    "Die Lösung ließ sich nicht laden. Bitte versuch es noch einmal.";
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("fn_uebung_loesung_zeigen", {
      p_station: stationId,
    });
    // Sperre aus 0083 (SR-115); am Text erkannt, weil P0001 auch der Standardcode jedes raise ist.
    if (error?.code === "P0001" && error.message.includes("SR-115")) {
      return {
        ok: false,
        fehler: "Die Lösung gibt es ab dem zweiten Fehlversuch.",
      };
    }
    if (error || !data)
      return { ok: false, fehler: fehlerText(error?.code, standard) };
    return { ok: true, loesung: data.loesung, erklaerung: data.erklaerung };
  } catch {
    return { ok: false, fehler: standard };
  }
}
