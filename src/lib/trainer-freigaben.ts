import type { PraxisPhase } from "./database.types";
import type { FreigabeGate } from "./praxisflow-shared";

// Texte und kleine Regeln für Freigaben im Trainer-Bereich (SR-67, 0105).

/** Knopftext je Gate in „Wartet auf dich“ (Canvas, Gate-Namen wie im Praxisflow v2). */
export const AKTION_TEXT: Record<FreigabeGate, string> = {
  plan: "Plan freigeben",
  zuschalten: "Zuschalten freigeben",
  bewertung: "Einschätzung abgeben",
};

export const GATE_TEXT: Record<FreigabeGate, string> = {
  plan: "Plan",
  zuschalten: "Zuschalten",
  bewertung: "Einschätzung",
};

const PHASE_TEXT: Record<PraxisPhase, string> = {
  informieren: "Informieren",
  planen: "Planen",
  entscheiden: "Entscheiden",
  ausfuehren: "Durchführen",
  kontrollieren: "Kontrollieren",
  bewerten: "Bewerten",
  reflexion: "Reflexion",
  abgeschlossen: "Abgeschlossen",
};

/** Phase wie in der Ansicht der Lernenden („ausfuehren“ heißt Durchführen). */
export function phaseText(phase: PraxisPhase): string {
  return PHASE_TEXT[phase] ?? phase;
}

/** Wie lange eine Anfrage schon wartet: „seit 3 Min.“, „seit 2 Std.“, ab einem Tag „seit 1 Tag“. */
export function wartetSeit(angefragtAm: string, jetzt: Date = new Date()): string {
  const minuten = Math.max(0, Math.floor((jetzt.getTime() - new Date(angefragtAm).getTime()) / 60000));
  if (minuten < 1) return "gerade eben";
  if (minuten < 60) return `seit ${minuten} Min.`;
  const stunden = Math.floor(minuten / 60);
  if (stunden < 24) return `seit ${stunden} Std.`;
  const tage = Math.floor(stunden / 24);
  return `seit ${tage} ${tage === 1 ? "Tag" : "Tagen"}`;
}

/** Punkte der Trainer-Einschätzung aus dem Formular: nur Werte der Skala, sonst null. */
export function punkteAusFormular(
  eingaben: Record<string, string | undefined>,
  bogen: { id: string; skala: readonly number[] }[]
): Record<string, number> | null {
  const werte: Record<string, number> = {};
  for (const k of bogen) {
    const roh = eingaben[k.id];
    if (roh === undefined || roh === "" || !/^\d+$/.test(roh)) return null;
    const zahl = Number(roh);
    if (!k.skala.includes(zahl)) return null;
    werte[k.id] = zahl;
  }
  return werte;
}
