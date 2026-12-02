// Blättern durch die Flashcards eines Warm-ups (SR-84, ergänzt 02.12.2026):
// vorne Bild (falls vorhanden) und Wort, hinten Erklärung und Beispielsatz.
// Reiner Zustand ohne React, getestet in src/lib/warmup-karten.test.ts. Nichts
// davon wird gespeichert; nur das Erreichen des Endes („fertig“) meldet die
// Seite einmal als „erledigt“.

export type KartenZustand = {
  /** 0-basierte Nummer der Karte */
  nr: number;
  /** Rückseite (Erklärung, Beispiel) sichtbar */
  umgedreht: boolean;
  /** Nach der letzten Karte: Abschluss */
  fertig: boolean;
};

export type KartenAktion = { typ: "umdrehen" } | { typ: "weiter" } | { typ: "zurueck" } | { typ: "nochmal" };

export const KARTEN_START: KartenZustand = { nr: 0, umgedreht: false, fertig: false };

export function kartenSchritt(z: KartenZustand, a: KartenAktion, anzahl: number): KartenZustand {
  switch (a.typ) {
    case "umdrehen":
      return z.fertig ? z : { ...z, umgedreht: !z.umgedreht };
    case "weiter":
      if (z.fertig) return z;
      // Jede neue Karte beginnt mit der Vorderseite; nach der letzten kommt der Abschluss.
      return z.nr >= anzahl - 1 ? { ...z, fertig: true } : { nr: z.nr + 1, umgedreht: false, fertig: false };
    case "zurueck":
      // Vom Abschluss zurück zur letzten Karte, sonst eine Karte zurück (Vorderseite).
      if (z.fertig) return { nr: Math.max(anzahl - 1, 0), umgedreht: false, fertig: false };
      return z.nr === 0 ? z : { nr: z.nr - 1, umgedreht: false, fertig: false };
    case "nochmal":
      return KARTEN_START;
  }
}
