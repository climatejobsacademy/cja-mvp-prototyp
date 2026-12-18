// Sicht der Lernenden auf Praxistage (SR-120, SR-121; Pool-Karte Schritt C).
// Reine Funktionen, ohne Datenbank, damit sie getestet werden können.

export type MeinPraxistag = {
  id: string;
  /** "JJJJ-MM-TT" */
  datum: string;
  /** "HH:MM:SS", beide null = ganztägig */
  start: string | null;
  ende: string | null;
  standort: string | null;
  labor: boolean;
  /** Modul mit Zuweisung aus dem Pool (SR-121) und kein Labortag */
  zuweisung: boolean;
  /** Trainer:innen des Praxistags (Namen über fn_meine_trainer) */
  trainerIds: string[];
};

/**
 * SR-121: Einen zugewiesenen Auftrag sehen Lernende erst ab dem Praxistag.
 * Verborgen ist ein Auftrag, wenn er an einem Praxistag mit Zuweisung hängt
 * und dieser Tag nach `heute` (Berliner Datum, auf Staging ggf. ?now) liegt.
 * Das ist nur Anzeige; RLS bleibt unverändert.
 */
export function vorDemPraxistag(
  job: { datum: string; praxistag_id: string | null },
  heute: string,
  zuweisungsTage: ReadonlySet<string>
): boolean {
  return job.datum > heute && job.praxistag_id !== null && zuweisungsTage.has(job.praxistag_id);
}

/** IDs der Praxistage mit Zuweisung. */
export function zuweisungsTage(tage: MeinPraxistag[]): Set<string> {
  return new Set(tage.filter((t) => t.zuweisung).map((t) => t.id));
}

/**
 * Praxistag mit Zuweisung, an dem die Person (noch) keinen Auftrag hat: Der
 * Tag steht trotzdem im Plan, die Aufträge gibt es vor Ort.
 */
export function leererZuweisungstag(tag: MeinPraxistag | null | undefined, auftraege: number): MeinPraxistag | null {
  return tag && tag.zuweisung && auftraege === 0 ? tag : null;
}
