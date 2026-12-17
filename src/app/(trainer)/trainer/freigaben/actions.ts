"use server";

import { revalidatePath } from "next/cache";

import { BEWERTUNGSBOGEN_STANDARD } from "@/lib/praxisflow-inhalte";
import type { AktionErgebnis } from "@/lib/praxisflow-shared";
import { requireCurrentTrainer } from "@/lib/queries/trainer-bereich";
import { createClient } from "@/lib/supabase/server";
import { punkteAusFormular } from "@/lib/trainer-freigaben";

// Freigaben im Trainer-Bereich (SR-65, SR-67, SR-89; 0105). Wer freigeben
// oder einschätzen darf (Trainer:in des Praxistags oder AfCJ admin), prüft
// die Datenbank; ihre Meldungen sind für Trainer:innen geschrieben.

function meldung(error: { code?: string; message: string }): string {
  if (error.code === "23514" && /schon entschieden|schon gespeichert/.test(error.message)) {
    return "Das hat schon eine andere Trainer:in erledigt.";
  }
  if (["23514", "42501", "P0002", "22023"].includes(error.code ?? "")) return error.message;
  return "Das hat nicht geklappt. Bitte versuch es noch einmal.";
}

function neuLaden(fieldJobId: string) {
  revalidatePath("/trainer", "layout");
  revalidatePath(`/praxistag/${fieldJobId}`);
}

export async function freigeben(freigabeId: string, fieldJobId: string): Promise<AktionErgebnis> {
  await requireCurrentTrainer();
  const supabase = await createClient();
  const { error } = await supabase.rpc("fn_praxis_freigeben", { p_freigabe: freigabeId });
  if (error) return { ok: false, fehler: meldung(error) };
  neuLaden(fieldJobId);
  return { ok: true, wert: undefined };
}

/** „Nicht freigeben“ mit optionalem Kommentar (SR-119, 0106). */
export async function nichtFreigeben(freigabeId: string, fieldJobId: string, kommentar: string): Promise<AktionErgebnis> {
  await requireCurrentTrainer();
  if (kommentar.length > 1000) return { ok: false, fehler: "Der Kommentar darf höchstens 1000 Zeichen haben." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("fn_praxis_nicht_freigeben", { p_freigabe: freigabeId, p_kommentar: kommentar.trim() || null });
  if (error) return { ok: false, fehler: meldung(error) };
  neuLaden(fieldJobId);
  return { ok: true, wert: undefined };
}

export async function einschaetzen(fieldJobId: string, eingaben: Record<string, string>): Promise<AktionErgebnis> {
  await requireCurrentTrainer();
  const werte = punkteAusFormular(eingaben, BEWERTUNGSBOGEN_STANDARD);
  if (!werte) return { ok: false, fehler: "Bitte zu jedem Kriterium einen Wert wählen." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("fn_praxis_trainer_bewerten", { p_job: fieldJobId, p_werte: werte });
  if (error) return { ok: false, fehler: meldung(error) };
  neuLaden(fieldJobId);
  return { ok: true, wert: undefined };
}
