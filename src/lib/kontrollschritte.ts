// Kontrollschritte einer Praxisaufgabe im Trainer-Bereich (SR-123, 0111):
// reine Hilfen für Gruppierung, Stand und Reihenfolge. Die Regeln selbst
// (Berechtigung, Status „geprüft“, Reihenfolge) prüft die Datenbank.

export type KontrollTeil = "spannungsfrei" | "unter_spannung";

export type SchrittAnsicht = {
  id: string;
  teil: KontrollTeil;
  nr: number;
  titel: string;
  anweisung: string | null;
  unterpunkte: string[];
  hinweis: string | null;
  herkunft: "vorlage" | "hand";
  status: "entwurf" | "geprueft";
  ausgeblendet: boolean;
};

/** Stand einer Aufgabe: was Lernende bekommen. */
export type AufgabenStand = "geprueft" | "entwurf" | "keine" | "ohne_pruefung";

export const TEIL_TEXT: Record<KontrollTeil, string> = {
  spannungsfrei: "Ohne Spannung",
  unter_spannung: "Unter Spannung",
};

export const STAND_TEXT: Record<AufgabenStand, string> = {
  geprueft: "Geprüft",
  entwurf: "Entwurf",
  keine: "Keine Schritte (Standardliste)",
  ohne_pruefung: "Ohne Prüfung",
};

function nachNr(a: SchrittAnsicht, b: SchrittAnsicht): number {
  return a.nr - b.nr || a.titel.localeCompare(b.titel, "de");
}

/** Sichtbare Schritte je Teil in Reihenfolge, dazu die ausgeblendeten. */
export function gruppiere(schritte: SchrittAnsicht[]): {
  spannungsfrei: SchrittAnsicht[];
  unterSpannung: SchrittAnsicht[];
  ausgeblendet: SchrittAnsicht[];
} {
  const sichtbar = schritte.filter((s) => !s.ausgeblendet);
  return {
    spannungsfrei: sichtbar.filter((s) => s.teil === "spannungsfrei").sort(nachNr),
    unterSpannung: sichtbar.filter((s) => s.teil === "unter_spannung").sort(nachNr),
    ausgeblendet: schritte.filter((s) => s.ausgeblendet).sort(nachNr),
  };
}

/**
 * Was Lernende bekommen, spiegelt privat.fn_kontrollschritte_live: „Ohne
 * Prüfung“ vor allem; sonst geprüfte sichtbare Schritte; sonst Standardliste.
 */
export function standAufgabe(schritte: SchrittAnsicht[], ohnePruefung: boolean): AufgabenStand {
  if (ohnePruefung) return "ohne_pruefung";
  const sichtbar = schritte.filter((s) => !s.ausgeblendet);
  if (sichtbar.some((s) => s.status === "geprueft")) return "geprueft";
  if (sichtbar.length > 0) return "entwurf";
  return "keine";
}

/** Kennung der Vorlage „Ohne Prüfung“ (nur Rückblick, kein Prüfprotokoll). */
export const OHNE_PRUEFUNG = "ohne-pruefung";

/** Zahlen für den Kopf der Seite: sichtbare Schritte, davon geprüft und Entwurf, dazu die ausgeblendeten. */
export function zaehle(schritte: SchrittAnsicht[]): { sichtbar: number; geprueft: number; entwuerfe: number; ausgeblendet: number } {
  const sichtbar = schritte.filter((s) => !s.ausgeblendet);
  const geprueft = sichtbar.filter((s) => s.status === "geprueft").length;
  return { sichtbar: sichtbar.length, geprueft, entwuerfe: sichtbar.length - geprueft, ausgeblendet: schritte.length - sichtbar.length };
}

/** Sichtbare Entwürfe in der Reihenfolge der Seite (erst ohne, dann unter Spannung). */
export function offeneEntwuerfe(schritte: SchrittAnsicht[]): SchrittAnsicht[] {
  const g = gruppiere(schritte);
  return [...g.spannungsfrei, ...g.unterSpannung].filter((s) => s.status === "entwurf");
}

/** Ids eines Teils in neuer Reihenfolge: Schritt `id` um eins nach oben (-1) oder unten (1). */
export function verschiebe(ids: string[], id: string, richtung: -1 | 1): string[] | null {
  const von = ids.indexOf(id);
  const nach = von + richtung;
  if (von < 0 || nach < 0 || nach >= ids.length) return null;
  const neu = [...ids];
  [neu[von], neu[nach]] = [neu[nach], neu[von]];
  return neu;
}

/** Speicherpfad im Ordner der Aufgabe (Policy 0112: aufgabe/<field_job_type_id>/…). */
export function aufgabeDateiPfad(aufgabeId: string, dateiname: string, id: string): string {
  const teil = dateiname.toLowerCase().split(".");
  const e = teil.length > 1 ? teil[teil.length - 1].replace(/[^a-z0-9]/g, "") : "";
  return `aufgabe/${aufgabeId}/${id}${e ? `.${e}` : ""}`;
}

/** Art einer Unterlage der Aufgabe (0112). */
export type UnterlagenArt = "hilfe" | "auftragsblatt" | "kontrollschritt";

/** Unterpunkte: eine Zeile je Punkt, leere Zeilen entfallen. */
export function unterpunkteAusText(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((z) => z.trim())
    .filter(Boolean);
}

export function unterpunkteText(punkte: string[]): string {
  return punkte.join("\n");
}

const FEHLER: Record<string, string> = {
  "42501": "Dafür fehlt dir gerade die Berechtigung.",
  P0002: "Dieser Eintrag existiert nicht mehr. Lade die Seite neu.",
  "22023": "Die Reihenfolge hat sich inzwischen geändert. Lade die Seite neu und versuche es noch einmal.",
  "23514": "Das geht in diesem Zustand nicht.",
};

/** Verständliche Meldung zu einem Datenbankfehler (keine Inhalte im Text). */
export function fehlerText(code: string | undefined): string {
  return (code && FEHLER[code]) || "Speichern hat nicht geklappt. Versuche es gleich noch einmal.";
}
