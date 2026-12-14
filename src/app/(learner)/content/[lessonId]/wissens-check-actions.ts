"use server";

// Wissens-Check (0088): eine Antwort auswerten lassen. Ausgewertet und
// gespeichert wird in der Datenbank (fn_wissens_check_antworten); zählt nicht
// für den Lektionsabschluss, daher kein revalidatePath. Nichts wird geloggt.

import type { Antwort } from "@/lib/pruefung";
import { requireCurrentLearner } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";

export async function wissensCheckAntworten(
  lessonId: string,
  frageId: string,
  option: number
): Promise<{ ok: true; antwort: Antwort } | { ok: false; fehler: string }> {
  await requireCurrentLearner();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("fn_wissens_check_antworten", { p_lesson: lessonId, p_frage: frageId, p_option: option });
  if (error || !data) {
    const text =
      error?.code === "P0002"
        ? "Diese Frage gibt es nicht mehr. Bitte lade die Seite neu."
        : "Deine Antwort ließ sich nicht prüfen. Bitte versuch es noch einmal.";
    return { ok: false, fehler: text };
  }
  return {
    ok: true,
    antwort: {
      gewaehlt: option,
      richtig: data.richtig,
      richtigeOption: data.richtige_option,
      erklaerungRichtig: data.erklaerung_richtig,
      erklaerungGewaehlt: data.erklaerung_gewaehlt,
      loesungsweg: data.loesungsweg,
      quelle: data.quelle,
    },
  };
}
