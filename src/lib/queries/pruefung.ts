// Prüfungsfragen einer Selbstlern-Lektion (SR-105, SR-100): ob die Lektion
// einen Pool hat, eigene Durchgänge und die Fragen des offenen Durchgangs.
// Gelesen mit der Session der Person (RLS 0077); Fragen und Lösungen nur
// über fn_pruefung_durchgang_fragen, nie aus pruefungsfrage.

import type { Database } from "@/lib/database.types";
import type { Durchgang, Frage } from "@/lib/pruefung";
import { createClient } from "@/lib/supabase/server";

type FrageZeile = Database["public"]["Functions"]["fn_pruefung_durchgang_fragen"]["Returns"][number];

export type PruefungStand = {
  id: string;
  ziehgroesse: number;
  durchgaenge: Durchgang[];
  /** Fragen des offenen Durchgangs, sonst null */
  offeneFragen: Frage[] | null;
};

export function frageAus(z: FrageZeile): Frage {
  return {
    position: z.position,
    id: z.frage_id,
    rechnen: z.fragetyp === "rechnen",
    text: z.fragetext,
    optionen: z.optionen,
    antwort:
      z.gewaehlte_option === null || z.richtig === null || z.richtige_option === null
        ? null
        : {
            gewaehlt: z.gewaehlte_option,
            richtig: z.richtig,
            richtigeOption: z.richtige_option,
            erklaerungRichtig: z.erklaerung_richtig ?? "",
            erklaerungGewaehlt: z.erklaerung_gewaehlt,
            loesungsweg: z.loesungsweg,
            quelle: z.quelle,
          },
  };
}

/** Fragen eines eigenen Durchgangs in Anzeigereihenfolge. */
export async function getDurchgangFragen(durchgangId: string): Promise<Frage[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("fn_pruefung_durchgang_fragen", { p_durchgang: durchgangId });
  if (error) throw new Error("Die Fragen ließen sich nicht laden.");
  return (data ?? []).map(frageAus);
}

/** null, wenn die Lektion keinen Fragenpool hat (oder er nicht lesbar ist). */
export async function getPruefungStand(lessonId: string, learnerId: string): Promise<PruefungStand | null> {
  const supabase = await createClient();
  const { data: pruefung } = await supabase.from("pruefung").select("id, ziehgroesse").eq("lesson_id", lessonId).maybeSingle();
  if (!pruefung) return null;

  const { data: zeilen } = await supabase
    .from("pruefung_durchgang")
    .select("id, nummer, anzahl_fragen, richtig, gewertet, bestanden")
    .eq("pruefung_id", pruefung.id)
    .eq("learner_id", learnerId)
    .order("nummer");
  const durchgaenge: Durchgang[] = (zeilen ?? []).map((d) => ({
    id: d.id,
    nummer: d.nummer,
    anzahlFragen: d.anzahl_fragen,
    richtig: d.richtig,
    gewertet: d.gewertet,
    bestanden: d.bestanden,
  }));
  const offen = durchgaenge.find((d) => d.richtig === null);
  return {
    id: pruefung.id,
    ziehgroesse: pruefung.ziehgroesse,
    durchgaenge,
    // Ladefehler: der Knopf holt die Fragen beim Fortsetzen neu (fn_pruefung_starten liefert den offenen Durchgang).
    offeneFragen: offen ? await getDurchgangFragen(offen.id).catch(() => null) : null,
  };
}

/** Hat die Lektion einen Fragenpool? (Abschluss nur über die Prüfung, SR-105.) */
export async function lektionHatPruefung(lessonId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.from("pruefung").select("id").eq("lesson_id", lessonId).maybeSingle();
  return data !== null;
}
