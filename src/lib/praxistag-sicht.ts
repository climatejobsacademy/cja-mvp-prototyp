// Sicht der Lernenden auf Praxistage (SR-120, SR-121; Pool-Karte Schritt C).
// Zugewiesene Aufträge sind sofort sichtbar (Produkt-Lead 18.12.2026).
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
 * Praxistag mit Zuweisung, an dem die Person (noch) keinen Auftrag hat: Der
 * Tag steht trotzdem im Plan, die Aufträge folgen mit der Zuweisung.
 */
export function leererZuweisungstag(tag: MeinPraxistag | null | undefined, auftraege: number): MeinPraxistag | null {
  return tag && tag.zuweisung && auftraege === 0 ? tag : null;
}
