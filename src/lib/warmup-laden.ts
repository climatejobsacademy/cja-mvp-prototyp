// Fachsprache-Warm-up als Flashcards (SR-84, ergänzt 02.12.2026; Tabellen aus
// Migration 0076, SR-104): die Regeln der Seite /fachsprache/warmup/[warmupId]
// und der Einstiege in Stundenplan und Home, als Funktionen ohne Next und ohne
// Supabase-Import. Die Datenquelle kommt von außen (src/lib/queries/warmup.ts
// mit dem Client der angemeldeten Person, RLS, kein Service-Role). Getestet in
// src/lib/warmup-laden.test.ts.
//
// Nur Lesen. Kein Lernstand, kein Ergebnis, keine competency_evidence
// (Regel 6). Gespeichert wird nur „erledigt“, und das nicht hier, sondern über
// fn_warmup_erledigt_setzen (actions.ts der Seite).

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { einheitAnzeige, type EinheitStatus } from "./fachsprache.ts";
// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { BILD_GUELTIGKEIT_SEKUNDEN, istEinheitId, type SeitenBild } from "./fachsprache-laden.ts";

/** Zeile aus warmup samt Lektionsname, so wie die RLS sie der Person liefert. */
export type WarmupZeile = { id: string; lesson_id: string; status: string; lektion: string | null };

/** Eine Karte: Vokabel in der Reihenfolge des Warm-ups. */
export type KartenZeile = {
  reihenfolge: number;
  programme_id: string;
  wort: string;
  erklaerung: string;
  beispiel: string;
  bild: string | null;
  bild_alt: string | null;
  bild_quelle: string | null;
};

export interface WarmupQuelle {
  /** Ein Warm-up; die RLS liefert Lernenden nur veröffentlichte, AfCJ admin auch Entwürfe. */
  warmup(id: string): Promise<WarmupZeile | null>;
  /** Die Karten des Warm-ups (die RLS liefert nur Vokabeln lesbarer Warm-ups). */
  karten(warmupId: string): Promise<KartenZeile[]>;
  istAfcjAdmin(): Promise<boolean>;
  /** Signierte Links zu Pfaden im Bucket fachsprache-bilder; Pfade ohne Link fehlen in der Map. */
  signierteLinks(pfade: string[], gueltigSekunden: number): Promise<Map<string, string>>;
}

export type Flashcard = { wort: string; erklaerung: string; beispiel: string; bild: SeitenBild | null };

/** Alles, was die Oberfläche braucht; nur einfache Werte (Props einer Client-Komponente). */
export type SeitenWarmup = {
  id: string;
  /** Name der Live-Lektion, zu der das Warm-up gehört; sonst null */
  lektion: string | null;
  /** AfCJ admin sieht einen Entwurf: Banner zeigen */
  entwurf: boolean;
  karten: Flashcard[];
  /** Bilder ohne signierten Link (Datei fehlt im Bucket); die Karte zeigt dann kein Bild */
  bilderOhneLink: number;
};

export type WarmupErgebnis = { art: "nicht_gefunden" } | { art: "ok"; warmup: SeitenWarmup };

/** Pfad eines Vokabel-Bilds im Bucket fachsprache-bilder (0076). */
export function vokabelBildPfad(programmeId: string, datei: string): string {
  return `vokabeln/${programmeId}/${datei}`;
}

function alsStatus(wert: string): EinheitStatus | null {
  return wert === "entwurf" || wert === "veroeffentlicht" ? wert : null;
}

/**
 * Lädt das Warm-up für die Seite. "nicht_gefunden" (404) bei: Schalter aus
 * (dann wird nicht gefragt), ungültiger Id, keine lesbare Zeile, Entwurf ohne
 * AfCJ admin, keine Karten.
 */
export async function ladeWarmupSeite(
  optionen: { schalterAn: boolean; warmupId: string },
  quelle: WarmupQuelle
): Promise<WarmupErgebnis> {
  const nichts: WarmupErgebnis = { art: "nicht_gefunden" };
  if (!optionen.schalterAn || !istEinheitId(optionen.warmupId)) return nichts;

  const zeile = await quelle.warmup(optionen.warmupId);
  if (!zeile) return nichts;
  const status = alsStatus(zeile.status);
  if (!status) return nichts;
  const admin = status === "entwurf" ? await quelle.istAfcjAdmin() : false;
  const anzeige = einheitAnzeige(status, admin);
  if (!anzeige) return nichts;

  const karten = [...(await quelle.karten(zeile.id))].sort((a, b) => a.reihenfolge - b.reihenfolge);
  if (karten.length === 0) return nichts;

  const pfade = [...new Set(karten.flatMap((k) => (k.bild ? [vokabelBildPfad(k.programme_id, k.bild)] : [])))];
  const links = pfade.length > 0 ? await quelle.signierteLinks(pfade, BILD_GUELTIGKEIT_SEKUNDEN) : new Map<string, string>();

  let ohneLink = 0;
  const flashcards = karten.map((k): Flashcard => {
    let bild: SeitenBild | null = null;
    if (k.bild) {
      const url = links.get(vokabelBildPfad(k.programme_id, k.bild));
      if (url) bild = { url, alt: k.bild_alt ?? "", quelle: k.bild_quelle };
      else ohneLink += 1;
    }
    return { wort: k.wort, erklaerung: k.erklaerung, beispiel: k.beispiel, bild };
  });

  return {
    art: "ok",
    warmup: { id: zeile.id, lektion: zeile.lektion, entwurf: anzeige.entwurf, karten: flashcards, bilderOhneLink: ohneLink },
  };
}

// ---------- Einstiege in Stundenplan und Home ----------

/** Link zur Seite; `von` und `datum` wie bei der Fachsprache-Einheit (Zurück zum selben Tag). */
export function warmupHref(warmupId: string, von?: "stundenplan" | "home", datum?: string): string {
  if (von !== "stundenplan") return `/fachsprache/warmup/${warmupId}`;
  const tag = datum && /^\d{4}-\d{2}-\d{2}$/.test(datum) ? `&datum=${datum}` : "";
  return `/fachsprache/warmup/${warmupId}?von=stundenplan${tag}`;
}

export type WarmupLink = { warmupId: string; lessonId: string; titel: string; karten: number };

export interface WarmupListeQuelle {
  /** Warm-ups zu den Lektionen (RLS: Lernende nur veröffentlichte). */
  fuerLektionen(lessonIds: string[]): Promise<{ id: string; lesson_id: string; status: string }[]>;
  /** Kartenzahl je Warm-up. */
  kartenzahl(warmupIds: string[]): Promise<Map<string, number>>;
  /** Name je Lektion. */
  lektionsnamen(lessonIds: string[]): Promise<Map<string, string>>;
}

/**
 * Zu jeder Lektion das veröffentlichte Warm-up mit mindestens einer Karte.
 * Leer bei Schalter aus (dann wird nicht gefragt) oder ohne Lektionen.
 * Entwürfe kommen nie hinein, auch wenn die RLS sie AfCJ admin liefert.
 */
export async function warmupsFuerLektionen(
  optionen: { schalterAn: boolean; lessonIds: string[] },
  quelle: WarmupListeQuelle
): Promise<Map<string, WarmupLink>> {
  const ergebnis = new Map<string, WarmupLink>();
  const ids = [...new Set(optionen.lessonIds)];
  if (!optionen.schalterAn || ids.length === 0) return ergebnis;
  const zeilen = (await quelle.fuerLektionen(ids)).filter((z) => z.status === "veroeffentlicht" && ids.includes(z.lesson_id));
  if (zeilen.length === 0) return ergebnis;
  const [zahl, namen] = await Promise.all([
    quelle.kartenzahl(zeilen.map((z) => z.id)),
    quelle.lektionsnamen([...new Set(zeilen.map((z) => z.lesson_id))]),
  ]);
  for (const z of zeilen) {
    const karten = zahl.get(z.id) ?? 0;
    if (karten === 0 || ergebnis.has(z.lesson_id)) continue;
    ergebnis.set(z.lesson_id, { warmupId: z.id, lessonId: z.lesson_id, titel: namen.get(z.lesson_id) ?? "Sprachtrainer", karten });
  }
  return ergebnis;
}

/** "1 Karte", "8 Karten". */
export function kartenText(anzahl: number): string {
  return anzahl === 1 ? "1 Karte" : `${anzahl} Karten`;
}
