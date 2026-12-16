// Unterlagen, die Trainer:innen zu ihren Live-Terminen hochladen (SR-81,
// ergänzt 16.12.2026). Reine Regeln ohne Server- oder Browser-Import, damit
// sie testbar sind. Speicherort und Rechte: Migration 0097.

/** Formate wie im Bucket lesson-resources (0023), bis 50 MB. */
export const UNTERLAGEN_FORMATE: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

export const UNTERLAGEN_ACCEPT = Object.keys(UNTERLAGEN_FORMATE)
  .map((e) => `.${e}`)
  .concat([...new Set(Object.values(UNTERLAGEN_FORMATE))])
  .join(",");

export const UNTERLAGEN_MAX_BYTES = 50 * 1024 * 1024;

/** Fotos werden vor dem Hochladen auf diese Kantenlänge verkleinert. */
export const FOTO_MAX_KANTE = 1600;

export function endung(dateiname: string): string {
  const teil = dateiname.toLowerCase().split(".");
  return teil.length > 1 ? teil[teil.length - 1] : "";
}

/** MIME-Typ einer erlaubten Datei, sonst null. Die Endung entscheidet, der Browser-Typ muss passen, wenn er da ist. */
export function unterlageTyp(dateiname: string, browserTyp: string): string | null {
  const typ = UNTERLAGEN_FORMATE[endung(dateiname)];
  if (!typ) return null;
  if (browserTyp && browserTyp !== typ) return null;
  return typ;
}

/** Titel aus dem Dateinamen: ohne Endung, Unterstriche als Leerzeichen. */
export function titelAusDateiname(dateiname: string): string {
  const ohne = dateiname.replace(/\.[^./\\]+$/, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
  return (ohne || "Unterlage").slice(0, 200);
}

/** Speicherpfad im Ordner des Termins (Policy 0097: termin/<live_session_id>/…). */
export function unterlagePfad(liveSessionId: string, dateiname: string, id: string): string {
  const e = endung(dateiname);
  return `termin/${liveSessionId}/${id}${e ? `.${e}` : ""}`;
}

/** Fotos verkleinern? PDF und Office bleiben, wie sie sind. */
export function istVerkleinerbar(typ: string): boolean {
  return typ === "image/jpeg" || typ === "image/png" || typ === "image/webp";
}

/** Zielgröße beim Verkleinern; null, wenn das Bild schon klein genug ist. */
export function zielGroesse(breite: number, hoehe: number, max: number = FOTO_MAX_KANTE): { breite: number; hoehe: number } | null {
  const lang = Math.max(breite, hoehe);
  if (lang <= max || lang === 0) return null;
  const faktor = max / lang;
  return { breite: Math.round(breite * faktor), hoehe: Math.round(hoehe * faktor) };
}

/** Standardtext der Ankündigung im Kanal „Ankündigungen“ (SR-81, 16.12.2026). */
export function ankuendigungText(terminTitel: string, datumLang: string): string {
  return `Neue Unterlagen zu „${terminTitel}“ (${datumLang}). Du findest sie im Stundenplan beim Termin. Viel Freude beim Nacharbeiten!`;
}

/** Mehrere Uploads kurz nacheinander zum selben Termin ergeben eine Nachricht. */
export const ANKUENDIGUNG_SPERRE_MINUTEN = 10;
