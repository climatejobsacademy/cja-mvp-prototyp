// Wissens-Check (0088): fünf feste Prüfungsfragen einer Lektion als Übung.
// Gelesen mit der Session der Person; Fragen nur über fn_wissens_check_fragen
// (ohne Lösung). Bilder wie in der Prüfung signiert (Policy pruefung_bilder_lesen).

import { bildPfade, PRUEFUNG_BILD_GUELTIGKEIT_SEKUNDEN } from "@/lib/pruefung";
import { FACHSPRACHE_BUCKET } from "@/lib/queries/fachsprache";
import { createClient } from "@/lib/supabase/server";
import { alsFrageZeile, wissensCheckAus, type WissensCheck } from "@/lib/wissens-check";

/** null ohne Fragenpool, bei zu kleinem Pool oder vor Migration 0088. */
export async function getWissensCheck(lessonId: string): Promise<WissensCheck | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("fn_wissens_check_fragen", { p_lesson: lessonId });
  if (error || !data) return null;
  const pfade = bildPfade(data.map(alsFrageZeile));
  let links = new Map<string, string>();
  if (pfade.length > 0) {
    const { data: signiert } = await supabase.storage.from(FACHSPRACHE_BUCKET).createSignedUrls(pfade, PRUEFUNG_BILD_GUELTIGKEIT_SEKUNDEN);
    links = new Map((signiert ?? []).flatMap((e) => (e.path && e.signedUrl && !e.error ? [[e.path, e.signedUrl] as const] : [])));
  }
  return wissensCheckAus(data, links);
}
