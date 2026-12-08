// Übungen einer Selbstlern-Lektion (SR-114, SR-115). Gelesen mit der Session
// der Person über fn_uebungen_lektion (Migration 0083): Stationen ohne Lösung,
// eigener Stand je Station. Bilder bekommen einen kurzlebigen signierten Link
// (Policy auf uebung-bilder, 0083). Pfade werden nicht geloggt.

import {
  UEBUNG_BILD_GUELTIGKEIT_SEKUNDEN,
  UEBUNG_BUCKET,
  uebungBildPfade,
  uebungenAus,
  type Uebung,
  type UebungZeile,
} from "@/lib/uebung";
import { createClient } from "@/lib/supabase/server";

/** Anzeigbare Übungen der Lektion in Abschnittsreihenfolge; leer, wenn es keine gibt oder sie nicht lesbar sind. */
export async function getUebungen(lessonId: string): Promise<Uebung[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("fn_uebungen_lektion", {
    p_lesson: lessonId,
  });
  if (error || !Array.isArray(data)) return [];
  const zeilen = data as unknown as UebungZeile[];
  const pfade = uebungBildPfade(lessonId, zeilen);
  let links = new Map<string, string>();
  if (pfade.length > 0) {
    const { data: signiert } = await supabase.storage
      .from(UEBUNG_BUCKET)
      .createSignedUrls(pfade, UEBUNG_BILD_GUELTIGKEIT_SEKUNDEN);
    links = new Map(
      (signiert ?? []).flatMap((e) =>
        e.path && e.signedUrl && !e.error
          ? [[e.path, e.signedUrl] as const]
          : [],
      ),
    );
  }
  return uebungenAus(lessonId, zeilen, links);
}
