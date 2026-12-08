// Interaktive Übungen einer Selbstlern-Lektion (SR-114, SR-115): Umformen der
// Datenbank-Antwort (fn_uebungen_lektion, Migrationen 0083, 0084) und kleine Regeln
// der Ansicht. Ohne Datenbank, getestet in uebung.test.ts.
//
// Die Lösung kennt der Browser erst nach „Lösung zeigen“; ausgewertet wird
// nur in der Datenbank (fn_uebung_antworten).

import type { SeitenBild } from "@/lib/fachsprache-laden";

export const UEBUNG_BUCKET = "uebung-bilder";
export const UEBUNG_BILD_GUELTIGKEIT_SEKUNDEN = 2 * 60 * 60;

/** Alle sechs Formate haben eine Ansicht (Schritte 2 bis 4). */
export const ANZEIGBARE_FORMATE = ["reihenfolge", "fehler", "beschriften", "schaltplan", "zuordnen", "lueckentext"] as const;
/** Formate mit Antwort aus der Auswahlliste (antwort {"wert"}). */
export const AUSWAHL_FORMATE = ["beschriften", "schaltplan", "zuordnen", "lueckentext"] as const;
/** Formate mit markierten Stellen im Bild und Antwort aus der Auswahl. */
export const STELLEN_FORMATE = ["beschriften", "schaltplan"] as const;
export type UebungFormat = (typeof ANZEIGBARE_FORMATE)[number];

/** „Lösung zeigen“ ab dem zweiten Fehlversuch (SR-115). */
export const FEHLVERSUCHE_BIS_LOESUNG = 2;

/** Standardtexte, wenn zur Station keine Erklärung importiert wurde (SR-115). */
export const STANDARD_RICHTIG = "Richtig!";
export const STANDARD_FALSCH =
  "Noch nicht richtig. Versuch es nochmal oder lass dir die Lösung zeigen.";

export type Station = {
  id: string;
  /** Stations-ID; beim Lückentext Name des Platzhalters {Kennung} */
  kennung: string;
  /** Zuordnen: Bild dessen, was zugeordnet wird (mit Beschreibung); sonst null */
  bild: SeitenBild | null;
  /** Aufgabentext (optional bei Reihenfolge) */
  text: string | null;
  /** Reihenfolge: Schritte in gemischter Reihenfolge; sonst leer */
  schritte: string[];
  /** Beschriften, Schaltplan: markierte Stelle in Prozent des Bildes; sonst null */
  stelle: { x: number; y: number } | null;
  /** Eigene letzte Antwort, wenn sie richtig war (0084): Wert aus der Auswahl; sonst null */
  geloestMit: string | null;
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
  /** Auswahl (alle Formate mit Auswahl), alphabetisch; beim Schaltplan mit Symbolbild */
  optionen: AuswahlOption[];
  /** Lückentext mit Platzhaltern {Stations-ID}; sonst null */
  lueckentext: string | null;
  stationen: Station[];
};

export type AuswahlOption = { wert: string; bild: SeitenBild | null };

/** Lösung, wie fn_uebung_loesung_zeigen sie liefert. */
export type Loesung =
  | { reihenfolge: string[] }
  | { x: number; y: number; r: number }
  | { wert: string };

/** Antwort, die an fn_uebung_antworten geht. */
export type Antwort =
  | { reihenfolge: string[] }
  | { x: number; y: number }
  | { wert: string };

type StationZeile = {
  id: string;
  kennung?: string;
  aufgabe: {
    text?: string;
    schritte?: string[];
    x?: number;
    y?: number;
    bild?: string;
    bild_alt?: string;
  } | null;
  versuche: number;
  fehlversuche: number;
  zuletzt_richtig: boolean | null;
  loesung_gesehen: boolean;
  letzte_richtige_antwort?: { wert?: unknown } | null;
};

export type UebungZeile = {
  id: string;
  format: string;
  titel: string;
  anleitung: string | null;
  bild: string | null;
  bild_alt: string | null;
  bild_quelle: string | null;
  lueckentext?: string | null;
  optionen?: { wert: string; bild?: string | null }[] | null;
  stationen: StationZeile[] | null;
};

export function uebungBildPfad(lessonId: string, datei: string): string {
  return `${lessonId}/${datei}`;
}

function anzeigbar(format: string): format is UebungFormat {
  return (ANZEIGBARE_FORMATE as readonly string[]).includes(format);
}

export function mitAuswahl(format: UebungFormat): format is (typeof AUSWAHL_FORMATE)[number] {
  return (AUSWAHL_FORMATE as readonly string[]).includes(format);
}

export function mitStellen(format: UebungFormat): format is (typeof STELLEN_FORMATE)[number] {
  return (STELLEN_FORMATE as readonly string[]).includes(format);
}

/** Auswahl robust lesen: nur Einträge mit Text-Wert (Form prüft der Import). */
function optionenAus(o: unknown): { wert: string; bild?: string | null }[] {
  if (!Array.isArray(o)) return [];
  return o.filter(
    (e): e is { wert: string; bild?: string | null } =>
      typeof e === "object" && e !== null && typeof (e as { wert?: unknown }).wert === "string",
  );
}

function zahl(w: unknown): number | null {
  return typeof w === "number" && Number.isFinite(w) ? w : null;
}

/** Bildpfade der anzeigbaren Übungen (zum Signieren). */
export function uebungBildPfade(
  lessonId: string,
  zeilen: UebungZeile[],
): string[] {
  return [
    ...new Set(
      zeilen.flatMap((u) =>
        anzeigbar(u.format)
          ? [
              u.bild,
              ...(u.format === "schaltplan" ? optionenAus(u.optionen) : []).map((o) => o.bild),
              ...(u.format === "zuordnen" ? (u.stationen ?? []).map((s) => s.aufgabe?.bild) : []),
            ].flatMap((b) =>
              b ? [uebungBildPfad(lessonId, b)] : [],
            )
          : [],
      ),
    ),
  ];
}

/**
 * Zeilen aus fn_uebungen_lektion -> Übungen der Ansicht. Ausgelassen werden
 * Formate ohne Ansicht, Übungen ohne Stationen, Formate im Bild (Fehler,
 * Beschriften, Schaltplan) ohne ladbares Bild, Formate mit Auswahl mit
 * weniger als zwei Einträgen, Lückentext ohne Text, Stationen ohne gültige
 * Stelle (Beschriften, Schaltplan), Zuordnen-Stationen ohne Text und Bild
 * und Lückentext-Stationen ohne Lücke im Text.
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
    const format = u.format;
    if ((format === "fehler" || mitStellen(format)) && !bild) return [];
    const bildLink = (datei: string | null | undefined) => {
      const l = datei ? links.get(uebungBildPfad(lessonId, datei)) : undefined;
      return l ? { url: l, alt: "", quelle: null } : null;
    };
    const optionen: AuswahlOption[] = mitAuswahl(format)
      ? optionenAus(u.optionen).map((o) => ({
          wert: o.wert,
          // Symbolbild: Name steht als Text daneben, daher alt leer (dekorativ).
          bild: format === "schaltplan" ? bildLink(o.bild) : null,
        }))
      : [];
    if (mitAuswahl(format) && optionen.length < 2) return [];
    const lueckentext = format === "lueckentext" ? u.lueckentext?.trim() || null : null;
    if (format === "lueckentext" && !lueckentext) return [];
    let stationen = (u.stationen ?? []).flatMap((s) => {
      const x = zahl(s.aufgabe?.x);
      const y = zahl(s.aufgabe?.y);
      const stelle = x !== null && y !== null ? { x, y } : null;
      if (mitStellen(format) && !stelle) return [];
      // Zuordnen: Bild mit Beschreibung; fehlt der Link, bleibt die Beschreibung als Text.
      const bildUrl = format === "zuordnen" && s.aufgabe?.bild ? links.get(uebungBildPfad(lessonId, s.aufgabe.bild)) : undefined;
      // Ohne Beschreibung gilt das Bild als nicht ladbar: es ist das, was zugeordnet wird.
      const bildAlt = s.aufgabe?.bild_alt?.trim() || null;
      const stationBild = bildUrl && bildAlt ? { url: bildUrl, alt: bildAlt, quelle: null } : null;
      let text = s.aufgabe?.text?.trim() || null;
      if (format === "zuordnen" && !text && !stationBild) text = s.aufgabe?.bild_alt?.trim() || null;
      if (format === "zuordnen" && !text && !stationBild) return [];
      const gemerkt = s.letzte_richtige_antwort?.wert;
      return [{
      id: s.id,
      kennung: s.kennung ?? "",
      bild: stationBild,
      text,
      schritte: s.aufgabe?.schritte ?? [],
      stelle: mitStellen(format) ? stelle : null,
      geloestMit: typeof gemerkt === "string" ? gemerkt : null,
      versuche: Number(s.versuche) || 0,
      fehlversuche: Number(s.fehlversuche) || 0,
      zuletztRichtig: s.zuletzt_richtig ?? null,
      loesungGesehen: !!s.loesung_gesehen,
    }];
    });
    if (lueckentext) {
      // Nur Stationen mit Lücke im Text, in der Reihenfolge der Lücken (Lücke N = N-te im Text).
      const orte = lueckenTeile(lueckentext).flatMap((t) => ("kennung" in t ? [t.kennung] : []));
      const ort = (k: string) => orte.indexOf(k);
      stationen = stationen.filter((s) => ort(s.kennung) >= 0).sort((a, b) => ort(a.kennung) - ort(b.kennung));
    }
    if (stationen.length === 0) return [];
    return [
      {
        id: u.id,
        format,
        titel: u.titel,
        anleitung: u.anleitung,
        bild,
        optionen,
        lueckentext,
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

export function istWertLoesung(l: unknown): l is { wert: string } {
  return typeof l === "object" && l !== null && typeof (l as { wert?: unknown }).wert === "string";
}

export type LueckenTeil = { text: string } | { kennung: string };

/** Lückentext in Text und Lücken {Kennung} zerlegen (Zeilenumbrüche bleiben im Text). */
export function lueckenTeile(text: string): LueckenTeil[] {
  const teile: LueckenTeil[] = [];
  let ab = 0;
  for (const m of text.matchAll(/\{([^{}]+)\}/g)) {
    const i = m.index ?? 0;
    if (i > ab) teile.push({ text: text.slice(ab, i) });
    teile.push({ kennung: m[1].trim() });
    ab = i + m[0].length;
  }
  if (ab < text.length) teile.push({ text: text.slice(ab) });
  return teile;
}
