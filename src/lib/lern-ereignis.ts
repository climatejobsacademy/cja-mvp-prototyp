// Evaluation Modul IV (0090–0092, 0103): vier Klicks als Ereignisse ohne Inhalte.

export type LernEreignis =
  | { art: "sprachtrainer_geoeffnet"; modulId: string; ziel: string }
  | { art: "empfehlung_geklickt"; lessonId: string; ziel: string }
  | { art: "vokabel_geoeffnet"; vokabelId: string; ziel: VokabelOrt }
  | { art: "pruefungstrainer_geoeffnet"; ziel: PruefungstrainerEinstieg };

/**
 * Über welchen Einstieg der Prüfungstrainer geöffnet wurde (SR-118, 0103/0110).
 * Benutzt werden „home“ und „abschlusstest“ (22.12.2026); „leiste“ und „stundenplan“
 * bleiben gültig, damit ältere Einträge lesbar bleiben.
 */
export const PRUEFUNGSTRAINER_EINSTIEGE = ["home", "stundenplan", "abschlusstest", "leiste"] as const;
export type PruefungstrainerEinstieg = (typeof PRUEFUNGSTRAINER_EINSTIEGE)[number];

/** Wo ein Fachwort geöffnet wurde (SR-24 Ergänzung A, 0092). */
export const VOKABEL_ORTE = ["lektion", "uebung", "wissens_check", "hilfe", "chat", "video", "teilschritt", "kompetenz"] as const;
export type VokabelOrt = (typeof VOKABEL_ORTE)[number];

const ZIEL = /^[a-z0-9:_-]{1,40}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Prüft ein Ereignis aus dem Browser; ungültig = null (wird still verworfen). */
export function lernEreignisPruefen(e: unknown): LernEreignis | null {
  if (!e || typeof e !== "object") return null;
  const o = e as Record<string, unknown>;
  if (typeof o.ziel !== "string" || !ZIEL.test(o.ziel)) return null;
  if (o.art === "sprachtrainer_geoeffnet" && typeof o.modulId === "string" && UUID.test(o.modulId)) {
    return { art: o.art, modulId: o.modulId, ziel: o.ziel };
  }
  if (o.art === "empfehlung_geklickt" && typeof o.lessonId === "string" && UUID.test(o.lessonId)) {
    return { art: o.art, lessonId: o.lessonId, ziel: o.ziel };
  }
  if (o.art === "vokabel_geoeffnet" && typeof o.vokabelId === "string" && UUID.test(o.vokabelId) && (VOKABEL_ORTE as readonly string[]).includes(o.ziel)) {
    return { art: o.art, vokabelId: o.vokabelId, ziel: o.ziel as VokabelOrt };
  }
  if (o.art === "pruefungstrainer_geoeffnet" && (PRUEFUNGSTRAINER_EINSTIEGE as readonly string[]).includes(o.ziel)) {
    return { art: o.art, ziel: o.ziel as PruefungstrainerEinstieg };
  }
  return null;
}

/** Ziel eines Verweises in der Teilschritt-Box oder der Hauptempfehlung, z. B. "teilschritt:ansehen:2". */
export function empfehlungZiel(ort: "teilschritt" | "haupt", art: "ansehen" | "ueben", nr: number): string {
  return `${ort}:${art}:${nr}`;
}
