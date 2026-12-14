// Wissens-Check (Migration 0088, Produkt-Lead 09.12.2026): fünf feste
// Prüfungsfragen einer Lektion als Übung, mit sofortiger Rückmeldung.
// Ohne Datenbank, getestet in wissens-check.test.ts.

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { uebungStand, type UebungStand } from "./lektion-layout.ts";
// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { frageAus, type Frage, type FrageZeile } from "./pruefung.ts";
import type { Database } from "./database.types";

export const WISSENS_CHECK_TITEL = "Wissens-Check";
/** Unter so vielen Fragen im Pool lohnt kein Wissens-Check. */
export const WISSENS_CHECK_MINDEST = 3;

export type WissensCheckZeile = Database["public"]["Functions"]["fn_wissens_check_fragen"]["Returns"][number];

export type WissensCheck = {
  fragen: Frage[];
  stand: UebungStand;
};

/** Zeile aus fn_wissens_check_fragen als offene Prüfungsfrage (ohne Antwort), damit die Prüfungsansicht passt. */
export function alsFrageZeile(z: WissensCheckZeile): FrageZeile {
  return {
    position: z.position,
    frage_id: z.frage_id,
    fragetyp: z.fragetyp,
    fragetext: z.fragetext,
    optionen: z.optionen,
    gewaehlte_option: null,
    richtig: null,
    richtige_option: null,
    erklaerung_richtig: null,
    erklaerung_gewaehlt: null,
    loesungsweg: null,
    quelle: null,
    programme_id: z.programme_id,
    bild: z.bild,
    bild_alt: z.bild_alt,
    bild_quelle: z.bild_quelle,
  };
}

/** Wissens-Check aus den Zeilen; null bei zu kleinem Pool. links: Pfad -> signierter Bildlink. */
export function wissensCheckAus(zeilen: WissensCheckZeile[], links: Map<string, string> = new Map()): WissensCheck | null {
  if (zeilen.length < WISSENS_CHECK_MINDEST) return null;
  return {
    fragen: zeilen.map((z) => frageAus(alsFrageZeile(z), links)),
    stand: uebungStand(zeilen.map((z) => ({ zuletztRichtig: z.zuletzt_richtig, versuche: z.versuche }))),
  };
}

/** Neue Reihenfolge (Fisher-Yates); `zufall` für Tests austauschbar. */
export function mischen<T>(liste: readonly T[], zufall: () => number = Math.random): T[] {
  const neu = [...liste];
  for (let i = neu.length - 1; i > 0; i--) {
    const j = Math.floor(zufall() * (i + 1));
    [neu[i], neu[j]] = [neu[j], neu[i]];
  }
  return neu;
}

/** Fragen und je Frage die Optionen neu gemischt; Optionen behalten ihre Nummer (Auswertung über nr). */
export function gemischteFragen(fragen: readonly Frage[], zufall: () => number = Math.random): Frage[] {
  return mischen(fragen, zufall).map((f) => ({ ...f, antwort: null, optionen: mischen(f.optionen, zufall) }));
}

/** Abschlusstext nach einer Runde, freundlich und ohne Druck. */
export function wissensCheckFazit(richtig: number, gesamt: number): string {
  if (richtig === gesamt) return "Alles richtig. Stark gemacht! 🎉";
  if (richtig * 2 >= gesamt) return "Gut gemacht! Die Erklärungen helfen dir beim Rest.";
  return "Gut, dass du geübt hast. Schau dir die Erklärungen in Ruhe an und probier es nochmal.";
}
