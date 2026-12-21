import { createClient } from "@/lib/supabase/server";
import type { MeinPraxistag } from "@/lib/praxistag-sicht";

/**
 * Praxistage der eigenen Kohorte von `von` bis `bis` (fn_meine_praxistage,
 * 0109): auch ohne Auftrag, mit Trainer:innen und Kennzeichen Zuweisung.
 */
export async function getMeinePraxistage(von: string, bis: string): Promise<MeinPraxistag[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("fn_meine_praxistage", { p_von: von, p_bis: bis });
  // Vor 0109 oder bei einem Fehler: keine Praxistage, der Plan zeigt wie bisher nur Aufträge.
  if (error) return [];
  return (data ?? []).map((t) => ({
    id: t.id,
    datum: t.datum,
    start: t.start,
    ende: t.ende,
    standort: t.standort,
    labor: t.labor,
    zuweisung: t.zuweisung,
    trainerIds: t.trainer_ids ?? [],
  }));
}

