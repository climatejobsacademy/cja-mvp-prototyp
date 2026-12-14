// Vokabelklick (SR-24, ergänzt 02.12.2026): Quelle der markierten Wörter ist
// die Vokabelquelle des Programms (Migration 0076, SR-104), und zwar nur
// Wörter, die in mindestens einem veröffentlichten Warm-up stehen, samt
// Formen. Die Fachsprache-Einheiten alter Form sind keine Quelle mehr
// (Entscheidung Produkt-Lead 02.12.2026). Regeln ohne Next und ohne Supabase,
// die Datenquelle kommt von außen (src/lib/queries/fachsprache.ts, Client der
// angemeldeten Person, RLS). Getestet in src/lib/vokabelklick-quelle.test.ts.
// Nur Lesen. Wer welches Wort öffnet, meldet das Fenster als Lernereignis
// ohne Text (SR-24 Ergänzung A, 0092).

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { BILD_GUELTIGKEIT_SEKUNDEN } from "./fachsprache-laden.ts";
// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { vokabelBildPfad } from "./warmup-laden.ts";
import type { Vokabel } from "./vokabeln.ts";

export type QuellVokabel = {
  id: string;
  programme_id: string;
  wort: string;
  erklaerung: string;
  beispiel: string;
  formen: string[];
  bild: string | null;
  bild_alt: string | null;
  bild_quelle: string | null;
};

export interface VokabelklickQuelle {
  /** Ids der veröffentlichten Warm-ups, die die Person lesen darf (RLS). */
  veroeffentlichteWarmups(): Promise<string[]>;
  /** Vokabel-Ids in diesen Warm-ups. */
  vokabelIdsIn(warmupIds: string[]): Promise<string[]>;
  /** Die Vokabeln zu den Ids (RLS: nur Wörter lesbarer, veröffentlichter Warm-ups). */
  vokabeln(ids: string[]): Promise<QuellVokabel[]>;
  /** Signierte Links zu Pfaden im Bucket fachsprache-bilder; Pfade ohne Link fehlen. */
  signierteLinks(pfade: string[], gueltigSekunden: number): Promise<Map<string, string>>;
}

/**
 * Wörter für den Vokabelklick in einer Lektion des Programms `programmeId`.
 * Leer bei Schalter aus (dann wird nicht gefragt), ohne Programm oder ohne
 * veröffentlichtes Warm-up. Wörter anderer Programme und aus Entwürfen fallen
 * weg, auch wenn die RLS sie (AfCJ admin) liefern würde. Reihenfolge nach Wort.
 */
export async function vokabelnFuerProgramm(
  optionen: { schalterAn: boolean; programmeId: string | null },
  quelle: VokabelklickQuelle
): Promise<Vokabel[]> {
  if (!optionen.schalterAn || !optionen.programmeId) return [];
  const warmups = await quelle.veroeffentlichteWarmups();
  if (warmups.length === 0) return [];
  const ids = [...new Set(await quelle.vokabelIdsIn(warmups))];
  if (ids.length === 0) return [];
  const zeilen = (await quelle.vokabeln(ids))
    .filter((v) => v.programme_id === optionen.programmeId && ids.includes(v.id))
    .sort((a, b) => a.wort.localeCompare(b.wort, "de"));

  const pfade = [...new Set(zeilen.flatMap((v) => (v.bild ? [vokabelBildPfad(v.programme_id, v.bild)] : [])))];
  const links = pfade.length > 0 ? await quelle.signierteLinks(pfade, BILD_GUELTIGKEIT_SEKUNDEN) : new Map<string, string>();

  return zeilen.map((v) => {
    const url = v.bild ? (links.get(vokabelBildPfad(v.programme_id, v.bild)) ?? null) : null;
    return {
      id: v.id,
      wort: v.wort,
      erklaerung: v.erklaerung,
      beispiel: v.beispiel,
      bildUrl: url,
      bildAlt: url ? v.bild_alt : null,
      bildQuelle: url ? v.bild_quelle : null,
      formen: v.formen ?? [],
    };
  });
}
