// Fortschritt einer Kompetenz in Prozent, überall gleich gerechnet (Home,
// Kompetenzen, Lektion): Jeder Teilschritt zählt mit seinem Anteil erledigter
// Lektionen bzw. Praxisaufgaben, nicht erst ganz (Geschäftsführung 2026-10-16).
// „Erfüllt“ bleibt die AND-Regel aus der Datenbank.

export type AnteilSchritt = {
  id: string;
  status: string;
  fortschritt: { abgeschlossen: number; gesamt: number; einheit: string } | null;
};

function schrittAnteil({ status, fortschritt: f }: AnteilSchritt): number {
  if (status === "abgeschlossen") return 1;
  return f && f.gesamt > 0 ? f.abgeschlossen / f.gesamt : 0;
}

function prozentAus(summe: number, anzahl: number): number {
  return anzahl > 0 ? Math.min(100, Math.round((summe / anzahl) * 100)) : 0;
}

export function kompetenzProzent(schritte: AnteilSchritt[]): number {
  return prozentAus(schritte.reduce((a, s) => a + schrittAnteil(s), 0), schritte.length);
}

/**
 * Ring der Lektion: erreicht (dunkel) und was diese eine Lektion noch bringt
 * (hell). Sie erfüllt von einem Teilschritt nur ihren eigenen Anteil.
 * `inLektion`: Teilschritte der Lektion; `zaehltNoch`: Lektion ist weder
 * erledigt noch nach drei Versuchen geschlossen.
 */
export function ringAnteile(schritte: AnteilSchritt[], inLektion: Set<string>, zaehltNoch: boolean): { prozent: number; dazu: number } {
  const jetzt = schritte.reduce((a, s) => a + schrittAnteil(s), 0);
  const prozent = prozentAus(jetzt, schritte.length);
  if (!zaehltNoch) return { prozent, dazu: 0 };
  const plus = schritte.reduce((a, s) => {
    const f = s.fortschritt;
    const offen = inLektion.has(s.id) && s.status !== "abgeschlossen" && f?.einheit === "Lektionen" && f.abgeschlossen < f.gesamt;
    return offen ? a + 1 / f.gesamt : a;
  }, 0);
  return { prozent, dazu: prozentAus(jetzt + plus, schritte.length) - prozent };
}
