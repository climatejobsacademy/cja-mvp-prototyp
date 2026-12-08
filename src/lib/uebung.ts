// Interaktive Übungen einer Selbstlern-Lektion (SR-114, SR-115): Umformen der
// Datenbank-Antwort (fn_uebungen_lektion, Migration 0083) und kleine Regeln
// der Ansicht. Ohne Datenbank, getestet in uebung.test.ts.
//
// Die Lösung kennt der Browser erst nach „Lösung zeigen“; ausgewertet wird
// nur in der Datenbank (fn_uebung_antworten).

import type { SeitenBild } from "@/lib/fachsprache-laden";

export const UEBUNG_BUCKET = "uebung-bilder";
export const UEBUNG_BILD_GUELTIGKEIT_SEKUNDEN = 2 * 60 * 60;

/** Formate, deren Ansicht schon gebaut ist (Schritt 2); die übrigen folgen in eigenen PRs. */
export const ANZEIGBARE_FORMATE = ["reihenfolge", "fehler"] as const;
export type UebungFormat = (typeof ANZEIGBARE_FORMATE)[number];

/** „Lösung zeigen“ ab dem zweiten Fehlversuch (SR-115). */
export const FEHLVERSUCHE_BIS_LOESUNG = 2;

/** Standardtexte, wenn zur Station keine Erklärung importiert wurde (SR-115). */
export const STANDARD_RICHTIG = "Richtig!";
export const STANDARD_FALSCH =
  "Noch nicht richtig. Versuch es nochmal oder lass dir die Lösung zeigen.";

export type Station = {
  id: string;
  /** Aufgabentext (optional bei Reihenfolge) */
  text: string | null;
  /** Reihenfolge: Schritte in gemischter Reihenfolge; sonst leer */
  schritte: string[];
  versuche: number;
  fehlversuche: number;
  /** Ergebnis des letzten Versuchs, null ohne Versuch */
  zuletztRichtig: boolean | null;
  loesungGesehen: boolean;
};

export type Uebung = {
  id: string;
  format: UebungFormat;
  titel: string;
  anleitung: string | null;
  bild: SeitenBild | null;
  stationen: Station[];
};

/** Lösung, wie fn_uebung_loesung_zeigen sie liefert. */
export type Loesung =
  { reihenfolge: string[] } | { x: number; y: number; r: number };

/** Antwort, die an fn_uebung_antworten geht. */
export type Antwort = { reihenfolge: string[] } | { x: number; y: number };

type StationZeile = {
  id: string;
  aufgabe: { text?: string; schritte?: string[] } | null;
  versuche: number;
  fehlversuche: number;
  zuletzt_richtig: boolean | null;
  loesung_gesehen: boolean;
};

export type UebungZeile = {
  id: string;
  format: string;
  titel: string;
  anleitung: string | null;
  bild: string | null;
  bild_alt: string | null;
  bild_quelle: string | null;
  stationen: StationZeile[] | null;
};

export function uebungBildPfad(lessonId: string, datei: string): string {
  return `${lessonId}/${datei}`;
}

function anzeigbar(format: string): format is UebungFormat {
  return (ANZEIGBARE_FORMATE as readonly string[]).includes(format);
}

/** Bildpfade der anzeigbaren Übungen (zum Signieren). */
export function uebungBildPfade(
  lessonId: string,
  zeilen: UebungZeile[],
): string[] {
  return [
    ...new Set(
      zeilen.flatMap((u) =>
        anzeigbar(u.format) && u.bild ? [uebungBildPfad(lessonId, u.bild)] : [],
      ),
    ),
  ];
}

/**
 * Zeilen aus fn_uebungen_lektion -> Übungen der Ansicht. Ausgelassen werden
 * Formate ohne Ansicht, Übungen ohne Stationen und „Fehler im Bild“ ohne
 * ladbares Bild (ohne Bild lässt sich keine Stelle antippen).
 */
export function uebungenAus(
  lessonId: string,
  zeilen: UebungZeile[],
  links: Map<string, string> = new Map(),
): Uebung[] {
  return zeilen.flatMap((u) => {
    if (!anzeigbar(u.format)) return [];
    const url = u.bild
      ? links.get(uebungBildPfad(lessonId, u.bild))
      : undefined;
    const bild = url
      ? { url, alt: u.bild_alt ?? "", quelle: u.bild_quelle }
      : null;
    if (u.format === "fehler" && !bild) return [];
    const stationen = (u.stationen ?? []).map((s) => ({
      id: s.id,
      text: s.aufgabe?.text?.trim() || null,
      schritte: s.aufgabe?.schritte ?? [],
      versuche: Number(s.versuche) || 0,
      fehlversuche: Number(s.fehlversuche) || 0,
      zuletztRichtig: s.zuletzt_richtig ?? null,
      loesungGesehen: !!s.loesung_gesehen,
    }));
    if (stationen.length === 0) return [];
    return [
      {
        id: u.id,
        format: u.format,
        titel: u.titel,
        anleitung: u.anleitung,
        bild,
        stationen,
      },
    ];
  });
}

/** Text nach einer Antwort: die Erklärung, sonst der Standardtext (SR-115). */
export function erklaerungText(
  richtig: boolean,
  erklaerung: string | null | undefined,
): string {
  const e = erklaerung?.trim();
  if (e) return e;
  return richtig ? STANDARD_RICHTIG : STANDARD_FALSCH;
}

export function loesungZeigbar(fehlversuche: number): boolean {
  return fehlversuche >= FEHLVERSUCHE_BIS_LOESUNG;
}

/** Erste Station, die noch nicht zuletzt richtig gelöst ist; sonst 0 (alles geschafft). */
export function startStation(
  stationen: Pick<Station, "zuletztRichtig">[],
): number {
  const i = stationen.findIndex((s) => s.zuletztRichtig !== true);
  return i >= 0 ? i : 0;
}

export function geschafft(
  stationen: Pick<Station, "zuletztRichtig">[],
): number {
  return stationen.filter((s) => s.zuletztRichtig === true).length;
}

/** Nächste noch nicht gelöste Station nach Stelle ab; -1, wenn keine mehr offen ist. */
export function naechsteOffene(
  stationen: Pick<Station, "zuletztRichtig">[],
  ab: number,
): number {
  const i = stationen.findIndex((s, j) => j > ab && s.zuletztRichtig !== true);
  return i;
}

/** Verschiebt den Eintrag an Stelle i um einen Platz nach oben (-1) oder unten (+1). */
export function verschiebe<T>(liste: T[], i: number, richtung: -1 | 1): T[] {
  const j = i + richtung;
  if (i < 0 || i >= liste.length || j < 0 || j >= liste.length) return liste;
  const neu = [...liste];
  [neu[i], neu[j]] = [neu[j], neu[i]];
  return neu;
}

/** Klickpunkt -> Prozent der Bildfläche, auf 0..100 begrenzt und auf eine Nachkommastelle gerundet. */
export function prozentPunkt(
  klickX: number,
  klickY: number,
  flaeche: { left: number; top: number; width: number; height: number },
): { x: number; y: number } {
  const begrenzt = (w: number) =>
    Math.round(Math.min(100, Math.max(0, w)) * 10) / 10;
  if (flaeche.width <= 0 || flaeche.height <= 0) return { x: 50, y: 50 };
  return {
    x: begrenzt(((klickX - flaeche.left) / flaeche.width) * 100),
    y: begrenzt(((klickY - flaeche.top) / flaeche.height) * 100),
  };
}

export function istReihenfolgeLoesung(
  l: unknown,
): l is { reihenfolge: string[] } {
  return (
    typeof l === "object" &&
    l !== null &&
    Array.isArray((l as { reihenfolge?: unknown }).reihenfolge)
  );
}

export function istPunktLoesung(
  l: unknown,
): l is { x: number; y: number; r: number } {
  if (typeof l !== "object" || l === null) return false;
  const p = l as Record<string, unknown>;
  return (
    typeof p.x === "number" &&
    typeof p.y === "number" &&
    typeof p.r === "number"
  );
}
