"use server";

import { revalidatePath } from "next/cache";

import type { AktionErgebnis } from "@/lib/praxisflow-shared";
import { requireCurrentTrainer } from "@/lib/queries/trainer-bereich";
import { createClient } from "@/lib/supabase/server";

// Zuweisen aus dem Pool (SR-121, 0108). Wer darf, bis wann und was zum Pool
// gehört, prüft die Datenbank; ihre Meldungen sind für Trainer:innen geschrieben.

function meldung(error: { code?: string; message: string }): string {
  if (["23514", "42501", "22023"].includes(error.code ?? "")) return error.message;
  return "Das hat nicht geklappt. Bitte versuch es noch einmal.";
}

function neuLaden(tagId: string) {
  revalidatePath("/trainer", "layout");
  revalidatePath(`/trainer/lernende/praxistage/${tagId}`);
}

/**
 * Aufgaben in der Reihenfolge der Auswahl zuweisen. personen = null heißt
 * „alle“: alle, die zum Zeitpunkt der Zuweisung aktiv eingeschrieben sind.
 * Gibt die Zahl neuer Praxisaufträge zurück; ein Doppelklick ergibt 0.
 */
export async function zuweisen(tagId: string, aufgaben: string[], personen: string[] | null): Promise<AktionErgebnis<number>> {
  await requireCurrentTrainer();
  if (!aufgaben.length) return { ok: false, fehler: "Wähl mindestens eine Aufgabe aus." };
  if (personen && !personen.length) return { ok: false, fehler: "Wähl mindestens eine Person aus." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("fn_praxis_zuweisen", { p_tag: tagId, p_aufgaben: aufgaben, p_personen: personen });
  if (error) return { ok: false, fehler: meldung(error) };
  neuLaden(tagId);
  return { ok: true, wert: data ?? 0 };
}

/** Zuweisung zurücknehmen, solange der Auftrag nicht begonnen ist. */
export async function zuruecknehmen(tagId: string, zuweisungId: string): Promise<AktionErgebnis> {
  await requireCurrentTrainer();
  const supabase = await createClient();
  const { error } = await supabase.rpc("fn_praxis_zuweisung_zuruecknehmen", { p_zuweisung: zuweisungId });
  if (error) return { ok: false, fehler: meldung(error) };
  neuLaden(tagId);
  return { ok: true, wert: undefined };
}
