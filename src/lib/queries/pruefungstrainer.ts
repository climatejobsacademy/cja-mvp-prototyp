// Prüfungstrainer (SR-118, 0102): Stand der angemeldeten Person.
// Gelesen mit ihrer Session; heute = Europe/Berlin in der Datenbank.

import type { PruefungstrainerStand } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";

/**
 * null vor Migration 0102 oder bei Fehler; sichtbar = false ohne Schalter der Kohorte.
 * testHeute (YYYY-MM-DD, aus ?now=) gilt nur, wenn die Datenbank den Testschalter hat (Staging).
 */
export async function getPruefungstrainerStand(
  modulId: string | null = null,
  testHeute: string | null = null
): Promise<PruefungstrainerStand | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("fn_pruefungstrainer_stand", { p_modul: modulId, p_heute: testHeute });
  if (error || !data) return null;
  return data;
}

/**
 * Prüfungstrainer-Datum der Kohorte (cohort.pruefungstrainer_ab, SR-107/118);
 * null ohne Datum, vor Migration 0102 oder bei Fehler. Leichte Abfrage für das
 * Lernenden-Layout (Knopf in der Lernhilfen-Leiste auf jeder Seite).
 */
export async function getPruefungstrainerAb(cohortId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("cohort").select("pruefungstrainer_ab").eq("id", cohortId).maybeSingle();
  if (error || !data) return null;
  return data.pruefungstrainer_ab ?? null;
}
