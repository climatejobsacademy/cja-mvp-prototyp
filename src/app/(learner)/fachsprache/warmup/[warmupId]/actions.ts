"use server";

import { revalidatePath } from "next/cache";

import { fachspracheEinheitAn } from "@/lib/schalter";
import { createClient } from "@/lib/supabase/server";

/**
 * SR-84 (ergänzt 02.12.2026, Migration 0076): Das Warm-up wurde bis nach der
 * letzten Karte durchgeblättert. Speichert „erledigt“ für die angemeldete
 * Person über fn_warmup_erledigt_setzen (einmal je Person und Warm-up; die
 * Datenbank prüft, dass es veröffentlicht und lesbar ist). Nur dass es erledigt
 * ist, nicht einzelne Karten. Kein Lektionsabschluss, kein Nachweis (Regel 6).
 * Fehler bleiben still (z. B. Entwurf, den nur AfCJ admin sieht); es wird
 * nichts geloggt.
 */
export async function warmupErledigt(warmupId: string): Promise<void> {
  if (!fachspracheEinheitAn()) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("fn_warmup_erledigt_setzen", { p_warmup: warmupId });
  if (error) return;
  revalidatePath("/schedule");
  revalidatePath("/home");
}
