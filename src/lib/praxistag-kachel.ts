// Praxistag-Kachel im Stundenplan (SR-13): jeder Tag mit Praxisaufträgen
// erscheint als gleich aufgebauter Block „Praxistag“ mit Fortschritt, egal
// ob ein oder mehrere Aufträge. Reine Funktionen, getestet in
// praxistag-kachel.test.ts.

/** Fortschritt eines Praxistags: ein Eintrag je Auftrag in fester Reihenfolge. */
/** Praxistag ohne Auftrag (SR-121): Die Trainer:innen weisen die Aufträge noch zu. */
export const VOR_ORT = "Aufträge folgen";

export type PraxistagFortschritt = {
  anzahl: number;
  fertig: number;
  /** je Auftrag: erledigt (Phase abgeschlossen oder durchgeführt) */
  erledigt: boolean[];
};

type Auftrag = { titel: string; phase: string; status: string };

/** Erledigt heißt: Praxisflow abgeschlossen oder als durchgeführt markiert. */
export function auftragErledigt(a: Pick<Auftrag, "phase" | "status">): boolean {
  return a.phase === "abgeschlossen" || a.status === "durchgeführt";
}

export function praxistagFortschritt(auftraege: Pick<Auftrag, "phase" | "status">[]): PraxistagFortschritt {
  const erledigt = auftraege.map(auftragErledigt);
  return { anzahl: auftraege.length, fertig: erledigt.filter(Boolean).length, erledigt };
}

/** Titel der Kachel: immer die Zahl, "1 Praxisauftrag" bzw. "3 Praxisaufträge". */
export function praxistagTitel(auftraege: unknown[]): string {
  // Praxistag mit Zuweisung, noch ohne Auftrag (SR-120/121)
  if (auftraege.length === 0) return "Praxistag";
  return auftraege.length === 1 ? "1 Praxisauftrag" : `${auftraege.length} Praxisaufträge`;
}

/** "1 von 3 erledigt" */
export function fortschrittText(f: Pick<PraxistagFortschritt, "anzahl" | "fertig">): string {
  if (f.anzahl === 0) return VOR_ORT;
  return `${f.fertig} von ${f.anzahl} erledigt`;
}

/** Kurzform für die Wochenansicht: "1 von 3" */
export function fortschrittMittel(f: Pick<PraxistagFortschritt, "anzahl" | "fertig">): string {
  if (f.anzahl === 0) return VOR_ORT;
  return `${f.fertig} von ${f.anzahl}`;
}

/** Kurzform für die Monatsansicht: "1/3" */
export function fortschrittKurz(f: Pick<PraxistagFortschritt, "anzahl" | "fertig">): string {
  if (f.anzahl === 0) return "folgt";
  return `${f.fertig}/${f.anzahl}`;
}
