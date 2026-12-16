// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { heuteInBerlin, tageZwischen } from "./date.ts";
import type { Kachel } from "./trainer-tag.ts";

// SR-117: Bereich „Lernende“ für Trainer:innen. Reine Logik ohne Datenbank:
// Texte je Person, Kennzahlen je Kohorte und die Kacheln „Selbstlernen“ und
// „Chat“ auf „Heute“. Die Zahlen kommen aus fn_trainer_selbstlernen (0099).

/** Ab so vielen Tagen ohne Aktivität: „Länger nicht aktiv“ (SR-117). */
export const INAKTIV_TAGE = 5;

export type SelbstlernStand = {
  personId: string;
  name: string;
  kohorteId: string;
  lektionenFertig: number;
  lektionenGeplant: number;
  pruefungenBestanden: number;
  pruefungenVersucht: number;
  fehlversuche: number;
  wortTage: number;
  /** ISO-Zeitpunkt oder null (noch nichts im Selbstlernen) */
  zuletztAktiv: string | null;
};

export type SelbstlernZeile = {
  personId: string;
  name: string;
  lektionen: string;
  pruefungen: string;
  woerter: string;
  zuletzt: string;
  hinweis: "inaktiv" | "alle-lektionen" | null;
};

/** Tage seit der letzten Aktivität (Berlin), null = noch nie aktiv. */
export function tageInaktiv(zuletztAktiv: string | null, heute: string): number | null {
  if (!zuletztAktiv) return null;
  return Math.max(0, tageZwischen(heuteInBerlin(new Date(zuletztAktiv)), heute));
}

/**
 * Länger nicht aktiv: 5 Tage und mehr; nie aktiv nur, wenn schon etwas dran
 * war. Wer alle geplanten Lektionen fertig hat, gilt nicht als inaktiv.
 */
export function istInaktiv(s: SelbstlernStand, heute: string): boolean {
  if (s.lektionenGeplant > 0 && s.lektionenFertig >= s.lektionenGeplant) return false;
  const tage = tageInaktiv(s.zuletztAktiv, heute);
  return tage === null ? s.lektionenGeplant > 0 : tage >= INAKTIV_TAGE;
}

function zuletztText(tage: number | null): string {
  if (tage === null) return "noch nicht";
  if (tage === 0) return "heute";
  if (tage === 1) return "gestern";
  return `vor ${tage} Tagen`;
}

export function selbstlernZeile(s: SelbstlernStand, heute: string): SelbstlernZeile {
  const fehl = s.fehlversuche === 1 ? "1 Fehlversuch" : `${s.fehlversuche} Fehlversuche`;
  const pruefungen =
    s.pruefungenVersucht === 0
      ? "noch keine"
      : `${s.pruefungenBestanden} von ${s.pruefungenVersucht} bestanden${s.fehlversuche > 0 ? ` · ${fehl}` : ""}`;
  const alle = s.lektionenGeplant > 0 && s.lektionenFertig >= s.lektionenGeplant;
  return {
    personId: s.personId,
    name: s.name,
    lektionen: `${s.lektionenFertig} von ${s.lektionenGeplant}`,
    pruefungen,
    woerter: s.wortTage === 0 ? "an keinem Tag" : s.wortTage === 1 ? "an 1 Tag" : `an ${s.wortTage} Tagen`,
    zuletzt: zuletztText(tageInaktiv(s.zuletztAktiv, heute)),
    hinweis: istInaktiv(s, heute) ? "inaktiv" : alle ? "alle-lektionen" : null,
  };
}

export type KohortenKennzahlen = { lektionenSchnitt: string; lektionenGeplant: number; woerterGeuebt: number; inaktiv: number; gesamt: number };

/** Drei Kennzahlen je Kohorte (SR-117), Schnitt mit einer Nachkommastelle („3,4“). */
export function kohortenKennzahlen(staende: SelbstlernStand[], heute: string): KohortenKennzahlen {
  const gesamt = staende.length;
  const schnitt = gesamt ? staende.reduce((s, x) => s + x.lektionenFertig, 0) / gesamt : 0;
  return {
    lektionenSchnitt: schnitt.toLocaleString("de-DE", { maximumFractionDigits: 1 }),
    lektionenGeplant: Math.max(0, ...staende.map((x) => x.lektionenGeplant)),
    woerterGeuebt: staende.filter((x) => x.wortTage > 0).length,
    inaktiv: staende.filter((x) => istInaktiv(x, heute)).length,
    gesamt,
  };
}

export function inaktivText(anzahl: number): string {
  return `${anzahl === 1 ? "Lernende:r" : "Lernende"} seit ${INAKTIV_TAGE} Tagen oder länger nicht aktiv`;
}

/** Kachel, wenn die Zahlen nicht geladen werden konnten: nicht „erledigt“. */
export function selbstlernKachelFehler(): Kachel {
  return { titel: "Selbstlernen", zahl: "?", text: "Die Zahlen konnten gerade nicht geladen werden.", knopf: { text: "Lernende ansehen", ziel: "lernende" }, fertig: false, ton: "ruhig" };
}

/** Kachel „Selbstlernen“ auf „Heute“: wartet etwas, wenn jemand länger nicht aktiv ist. */
export function selbstlernKachel(staende: SelbstlernStand[], heute: string): Kachel {
  const titel = "Selbstlernen";
  if (staende.length === 0) {
    return { titel, zahl: "–", text: "Noch keine Lernenden in deinen Kohorten.", knopf: null, fertig: true, ton: "ruhig" };
  }
  const k = kohortenKennzahlen(staende, heute);
  if (k.inaktiv > 0) {
    return {
      titel,
      zahl: String(k.inaktiv),
      text: inaktivText(k.inaktiv),
      knopf: { text: "Lernende ansehen", ziel: "lernende" },
      fertig: false,
      ton: "achtung",
    };
  }
  return {
    titel,
    zahl: "✓ Alle aktiv",
    text: `${k.woerterGeuebt} von ${k.gesamt} haben diese Woche Wörter geübt`,
    knopf: { text: "Lernende ansehen", ziel: "lernende" },
    fertig: true,
    ton: "fertig",
  };
}

/** Kachel „Chat“: neue Nachrichten in den eigenen Kohorten; ohne freigeschalteten Chat ruhig. */
export function chatKachel(chatKohorten: number, ungelesen: number): Kachel {
  const titel = "Chat";
  if (chatKohorten === 0) {
    return { titel, zahl: "–", text: "Der Chat ist für deine Kohorten noch nicht freigeschaltet.", knopf: null, fertig: true, ton: "ruhig" };
  }
  if (ungelesen > 0) {
    return {
      titel,
      zahl: `${ungelesen} neu`,
      text: ungelesen === 1 ? "neue Nachricht im Kohorten-Chat" : "neue Nachrichten im Kohorten-Chat",
      knopf: { text: "Chat öffnen", ziel: "chat" },
      fertig: false,
      ton: "offen",
    };
  }
  return { titel, zahl: "✓ Ruhig", text: "keine neuen Nachrichten", knopf: { text: "Chat öffnen", ziel: "chat" }, fertig: true, ton: "fertig" };
}
