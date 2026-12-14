"use server";

import { revalidatePath } from "next/cache";

import { lektionHatPruefung } from "@/lib/queries/pruefung";
import { requireCurrentLearner } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";

export async function markLessonComplete(lessonId: string) {
  const learner = await requireCurrentLearner();
  // SR-105: Lektionen mit Fragenpool schließt nur der erste bestandene
  // Durchgang ab (fn_pruefung_antworten); die Policy aus 0077 lehnt das
  // Schreiben hier ohnehin ab. Inhalt durchgearbeitet ist dann kein Fehler.
  if (await lektionHatPruefung(lessonId)) return { ok: true as const };
  const supabase = await createClient();

  const { error } = await supabase.from("unit_progress").upsert(
    {
      organisation_id: learner.organisationId,
      learner_id: learner.personId,
      lesson_id: lessonId,
      status: "abgeschlossen",
      abgeschlossen_am: new Date().toISOString(),
    },
    { onConflict: "learner_id,lesson_id" }
  );

  if (error) {
    return { ok: false as const, error: error.message };
  }

  revalidatePath(`/content/${lessonId}`);
  revalidatePath("/content");
  revalidatePath("/kompetenzen");
  return { ok: true as const };
}
