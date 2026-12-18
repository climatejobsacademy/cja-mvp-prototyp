import { createClient } from "@/lib/supabase/server";
import { vorDemPraxistag, zuweisungsTage, type MeinPraxistag } from "@/lib/praxistag-sicht";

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

/**
 * IDs der eigenen Aufträge, die Lernende noch nicht sehen (SR-121): an einem
 * künftigen Praxistag mit Zuweisung. Fragt die Praxistage nur ab, wenn es
 * solche Aufträge geben kann.
 */
export async function verborgeneAuftraege(
  jobs: { id: string; datum: string; praxistag_id: string | null }[],
  heute: string
): Promise<Set<string>> {
  const kuenftig = jobs.filter((j) => j.datum > heute && j.praxistag_id);
  if (kuenftig.length === 0) return new Set();
  const daten = kuenftig.map((j) => j.datum).sort();
  const tage = zuweisungsTage(await getMeinePraxistage(daten[0], daten[daten.length - 1]));
  return new Set(kuenftig.filter((j) => vorDemPraxistag(j, heute, tage)).map((j) => j.id));
}
