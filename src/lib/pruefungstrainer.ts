// Prüfungstrainer (SR-118, Migration 0102): täglich bis zu 10 Prüfungsfragen
// der Lektionen, die schon dran waren; zuerst die zum Wiederholen.
// Ohne Datenbank, getestet in pruefungstrainer.test.ts.

import type { FrageZeile } from "./pruefung";
import type { PruefungstrainerFrage, PruefungstrainerStand } from "./database.types";

export const PRUEFUNGSTRAINER_TITEL = "Prüfungstrainer";
export const PRUEFUNGSTRAINER_PFAD = "/pruefungstrainer";

/** Adresse der Trainer-Seite, optional auf ein Modul gefiltert; now = simuliertes Datum beim Testen. */
export function pruefungstrainerHref(modulId: string | null = null, now: string | null = null): string {
  const teile = [modulId ? `modul=${encodeURIComponent(modulId)}` : null, now ? `now=${encodeURIComponent(now)}` : null].filter(Boolean);
  return teile.length > 0 ? `${PRUEFUNGSTRAINER_PFAD}?${teile.join("&")}` : PRUEFUNGSTRAINER_PFAD;
}

/** Nur eine UUID gilt als Modul-Filter; alles andere = alle Module. */
export function modulAusParameter(wert: string | string[] | undefined): string | null {
  const v = Array.isArray(wert) ? wert[0] : wert;
  return v && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v) ? v : null;
}

/** Frage einer Runde als offene Prüfungsfrage, damit die Prüfungsansicht passt. */
export function alsFrageZeile(f: PruefungstrainerFrage): FrageZeile {
  return {
    position: f.position,
    frage_id: f.frage_id,
    fragetyp: f.fragetyp,
    fragetext: f.fragetext,
    optionen: f.optionen,
    gewaehlte_option: null,
    richtig: null,
    richtige_option: null,
    erklaerung_richtig: null,
    erklaerung_gewaehlt: null,
    loesungsweg: null,
    quelle: null,
    programme_id: f.programme_id,
    bild: f.bild,
    bild_alt: f.bild_alt,
    bild_quelle: f.bild_quelle,
  };
}

/** Anteil sicherer Fragen in Prozent (0–100, gerundet). */
export function sicherProzent(stand: Pick<PruefungstrainerStand, "gesamt" | "sicher">): number {
  if (stand.gesamt <= 0) return 0;
  return Math.round((stand.sicher / stand.gesamt) * 100);
}

/** Satz unter dem Stand: was als Nächstes dran ist. */
export function standText(stand: Pick<PruefungstrainerStand, "gesamt" | "sicher" | "wiederholen">): string {
  if (stand.gesamt === 0) return "Sobald die erste Lektion mit Prüfungsfragen dran war, kannst du hier üben.";
  if (stand.wiederholen > 0) {
    return stand.wiederholen === 1 ? "1 Frage wartet aufs Wiederholen." : `${stand.wiederholen} Fragen warten aufs Wiederholen.`;
  }
  if (stand.sicher === stand.gesamt) return "Alles wiederholt. Stark!";
  return "Keine Frage zum Wiederholen. Weiter mit neuen Fragen.";
}

/** Abschlusstext nach einer Runde, freundlich und ohne Druck. */
export function rundenFazit(richtig: number, gesamt: number): string {
  if (gesamt > 0 && richtig === gesamt) return "Alles richtig. Stark gemacht!";
  if (richtig * 2 >= gesamt) return "Gut gemacht! Was noch nicht saß, kommt in einer der nächsten Runden wieder.";
  return "Gut, dass du geübt hast. Die Fragen kommen wieder, bis sie sitzen.";
}

/**
 * Prüfungstrainer im Stundenplan (SR-118, Canvas 16.12.2026): ein Eintrag unter
 * „Flexibel“ an Werktagen ab heute; vergangene Tage nur, wenn dort eine Runde
 * abgeschlossen wurde (mit Haken), damit keine Spur verpasster Tage entsteht.
 */
export function pruefungstrainerAmTag(
  datum: string,
  heute: string,
  arbeitstag: boolean,
  geuebt: ReadonlySet<string>
): { erledigt: boolean } | null {
  if (geuebt.has(datum)) return { erledigt: true };
  if (!arbeitstag || datum < heute) return null;
  return { erledigt: false };
}
