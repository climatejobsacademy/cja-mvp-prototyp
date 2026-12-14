"use server";

import { revalidatePath } from "next/cache";

import { fachspracheEinheitAn } from "@/lib/schalter";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * SR-110: Im Reiter „Heute“ bis zur letzten Karte gekommen = die Warm-ups des
 * Tages sind erledigt. Speichert wie das Warm-up selbst über
 * fn_warmup_erledigt_setzen (0076; einmal je Person und Warm-up, die
 * Datenbank prüft, dass es veröffentlicht und lesbar ist). Nur „erledigt“,
 * keine einzelnen Karten, kein Ergebnis, kein Nachweis (Regel 6). Fehler
 * bleiben still; es wird nichts geloggt.
 */
export async function heuteErledigt(warmupIds: string[]): Promise<void> {
  if (!fachspracheEinheitAn()) return;
  const ids = [...new Set(warmupIds)].filter((id) => UUID.test(id)).slice(0, 10);
  if (ids.length === 0) return;
  const supabase = await createClient();
  const ergebnisse = await Promise.all(ids.map((id) => supabase.rpc("fn_warmup_erledigt_setzen", { p_warmup: id })));
  if (ergebnisse.every((e) => e.error)) return;
  revalidatePath("/schedule");
  revalidatePath("/home");
  revalidatePath("/fachsprache/sprachtrainer");
}
