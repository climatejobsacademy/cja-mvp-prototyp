"use server";

// Prüfungsfragen (SR-105, SR-100): Durchgang starten bzw. fortsetzen und eine
// Frage beantworten. Ziehung, Wertung und Lektionsabschluss entstehen in der
// Datenbank (fn_pruefung_starten, fn_pruefung_antworten, Migration 0077);
// hier wird nur aufgerufen und umgeformt. Fehlertexte ohne Personenbezug,
// nichts wird geloggt.

import { revalidatePath } from "next/cache";

import type { Antwort, Frage } from "@/lib/pruefung";
import { getDurchgangFragen } from "@/lib/queries/pruefung";
import { requireCurrentLearner } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";

type Fehler = { ok: false; fehler: string };

export async function pruefungStarten(lessonId: string): Promise<{ ok: true; durchgangId: string; fragen: Frage[] } | Fehler> {
  await requireCurrentLearner();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("fn_pruefung_starten", { p_lesson: lessonId });
  if (error || !data) return { ok: false, fehler: "Die Prüfung ließ sich nicht starten. Bitte lade die Seite neu." };
  try {
    return { ok: true, durchgangId: data, fragen: await getDurchgangFragen(data) };
  } catch {
    return { ok: false, fehler: "Die Fragen ließen sich nicht laden. Bitte lade die Seite neu." };
  }
}

export async function pruefungAntworten(
  lessonId: string,
  durchgangId: string,
  frageId: string,
  option: number
): Promise<{ ok: true; antwort: Antwort; abgeschlossen: boolean } | Fehler> {
  await requireCurrentLearner();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("fn_pruefung_antworten", { p_durchgang: durchgangId, p_frage: frageId, p_option: option });
  if (error || !data) {
    // 23505: schon beantwortet (z. B. auf einem anderen Gerät) -> neu laden zeigt die gespeicherte Antwort.
    const text =
      error?.code === "23505"
        ? "Diese Frage ist schon beantwortet. Bitte lade die Seite neu."
        : "Die Antwort ließ sich nicht speichern. Bitte versuch es noch einmal.";
    return { ok: false, fehler: text };
  }
  if (data.durchgang_abgeschlossen) {
    revalidatePath(`/content/${lessonId}`);
    revalidatePath("/content");
    revalidatePath("/kompetenzen");
    revalidatePath("/home");
  }
  return {
    ok: true,
    abgeschlossen: data.durchgang_abgeschlossen,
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
