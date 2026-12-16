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

/** Tage (YYYY-MM-DD) mit abgeschlossener Runde im Zeitraum (höchstens 63 Tage); leer bei Fehler oder vor 0102. */
export async function getPruefungstrainerTage(von: string, bis: string): Promise<Set<string>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("fn_pruefungstrainer_tage", { p_von: von, p_bis: bis });
  if (error || !data) return new Set();
  return new Set(data);
}
