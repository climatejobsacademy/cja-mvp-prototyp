// Prüfungstrainer (SR-118, Migration 0102): täglich bis zu 10 Prüfungsfragen
// der Lektionen, die schon dran waren; zuerst die zum Wiederholen.
// Ohne Datenbank, getestet in pruefungstrainer.test.ts.

import type { FrageZeile } from "./pruefung";
import type { PruefungstrainerFrage, PruefungstrainerStand } from "./database.types";

export const PRUEFUNGSTRAINER_TITEL = "Prüfungstrainer";
export const PRUEFUNGSTRAINER_PFAD = "/pruefungstrainer";

/** Adresse der Trainer-Seite, optional auf ein Modul gefiltert; now = simuliertes Datum beim Testen. */
export function pruefungstrainerHref(modulId: string | null = null, now: string | null = null): string {
  // modulId darf auch ALLE_MODULE sein.
  const teile = [modulId ? `modul=${encodeURIComponent(modulId)}` : null, now ? `now=${encodeURIComponent(now)}` : null].filter(Boolean);
  return teile.length > 0 ? `${PRUEFUNGSTRAINER_PFAD}?${teile.join("&")}` : PRUEFUNGSTRAINER_PFAD;
}

/** Parameter für „alle Module“ (seit der Einstieg das aktuelle Modul öffnet, 18.12.2026). */
export const ALLE_MODULE = "alle";

/**
 * Freigeschaltet (SR-107/118): ab dem Prüfungstrainer-Datum der Kohorte
 * (cohort.pruefungstrainer_ab) an jedem Tag, auch ohne Fragen im Pool.
 */
export function pruefungstrainerFreigeschaltet(ab: string | null, heute: string): boolean {
  return ab !== null && ab <= heute;
}

/**
 * Verweis aus einer Lektion (SR-118, 22.12.2026): erst ab dem Tag, an dem die
 * Lektion im eigenen Stundenplan dran ist. Vorher sind ihre Fragen noch nicht
 * im Pool, und wer vorarbeitet, landete auf einer leeren Seite.
 */
export function trainerVerweisHref(ab: string | null, lektionAb: string | null, heute: string): string | null {
  return pruefungstrainerFreigeschaltet(ab, heute) && lektionAb !== null && lektionAb <= heute ? PRUEFUNGSTRAINER_PFAD : null;
}

/**
 * Welches Modul die Seite zeigt (SR-118): „alle“ aus der Adresse = alle Module;
 * ein bekanntes Modul aus der Adresse; sonst das aktuelle Modul (das der zuletzt
 * geplanten Lektion mit Fragen, aus fn_pruefungstrainer_stand), aber nur, wenn es
 * mindestens zwei Module mit Fragen gibt -- sonst gibt es keinen Filter.
 */
export function gewaehltesModul(
  wert: string | string[] | undefined,
  module: readonly { id: string }[],
  aktuelles: string | null
): string | null {
  const v = Array.isArray(wert) ? wert[0] : wert;
  if (v === ALLE_MODULE || module.length < 2) return null;
  const id = modulAusParameter(v);
  if (id && module.some((m) => m.id === id)) return id;
  return aktuelles && module.some((m) => m.id === aktuelles) ? aktuelles : null;
}

/** Nur eine UUID gilt als Modul-Filter; alles andere = kein Modul. */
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

/** Abschlusstext nach einer Runde: kurz, einfach (A2), ohne Druck. */
export function rundenFazit(richtig: number, gesamt: number): string {
  if (gesamt > 0 && richtig === gesamt) return "Alles richtig. Stark!";
  if (richtig * 2 >= gesamt) return "Gut gemacht! Was noch nicht sitzt, kommt wieder.";
  return "Gut, dass du übst. Die Fragen kommen wieder.";
}

