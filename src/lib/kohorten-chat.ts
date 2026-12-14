// Kohorten-Chat (SR-83, Migration 0050): reine Hilfsfunktionen ohne
// Server-Import, damit sie in Server- und Client-Komponenten sowie in
// node:test nutzbar sind.

import type { ChatKanal, ChatReaktionArt } from "@/lib/database.types";

/** Höchstlänge einer Nachricht, wie der Check in 0050. */
export const NACHRICHT_MAX = 1000;

/** So viele Nachrichten je Kanal lädt die App (die neuesten). */
export const NACHRICHTEN_LIMIT = 100;

/** Abstand zwischen zwei Abfragen bei offenem Chat (SR-83: spätestens nach 30 Sekunden). */
export const ABFRAGE_OFFEN_MS = 30_000;
/** Bei geschlossenem Chat reicht ein seltenerer Blick auf den Ungelesen-Zähler. */
export const ABFRAGE_ZU_MS = 120_000;

export type KanalInfo = { kanal: ChatKanal; titel: string; zusatz: string; nurTeam: boolean };

/** Die beiden festen Kanäle je Kohorte (Entscheidung Geschäftsführung 2026-10-16). */
export const KANAELE: KanalInfo[] = [
  { kanal: "ankuendigungen", titel: "Ankündigungen", zusatz: "Nur deine Trainer:innen und die Academy for Climate Jobs schreiben hier", nurTeam: true },
  { kanal: "treffpunkt", titel: "Treffpunkt", zusatz: "Für alle in deiner Kohorte", nurTeam: false },
];

export function istKanal(wert: unknown): wert is ChatKanal {
  return wert === "ankuendigungen" || wert === "treffpunkt";
}

/** Eingabe prüfen wie die Datenbank: getrimmt, 1 bis 1000 Zeichen. */
export function nachrichtPruefen(eingabe: string): { ok: true; text: string } | { ok: false; fehler: "leer" | "zu_lang" } {
  const text = eingabe.trim();
  if (text.length === 0) return { ok: false, fehler: "leer" };
  if ([...text].length > NACHRICHT_MAX) return { ok: false, fehler: "zu_lang" };
  return { ok: true, text };
}

/** Kürzel für den runden Platzhalter: "Lea M." -> "LM", "Cem" -> "C". */
export function kuerzel(anzeigename: string | null): string {
  if (!anzeigename) return "?";
  const teile = anzeigename.replace(/\./g, "").trim().split(/\s+/).filter(Boolean);
  return teile
    .slice(0, 2)
    .map((t) => [...t][0]?.toUpperCase() ?? "")
    .join("");
}

/** Vorschau der letzten Nachricht in der Kanalliste. */
export function vorschau(name: string, text: string, max = 60): string {
  const zeile = `${name}: ${text.replace(/\s+/g, " ").trim()}`;
  return [...zeile].length > max ? `${[...zeile].slice(0, max - 1).join("")}…` : zeile;
}

// SR-106 (0078): Reaktionen, Antworten, angeheftete Nachricht.

export type ReaktionInfo = { art: ChatReaktionArt; text: string; name: string };

/** Die drei festen Reaktionen in fester Reihenfolge (Entscheidung Produkt-Lead 2026-12-03). */
export const REAKTIONEN: ReaktionInfo[] = [
  { art: "daumen", text: "👍", name: "Daumen hoch" },
  { art: "danke", text: "Danke", name: "Danke" },
  { art: "ich_auch", text: "Ich auch", name: "Ich auch" },
];

export function istReaktion(wert: unknown): wert is ChatReaktionArt {
  return wert === "daumen" || wert === "danke" || wert === "ich_auch";
}

export type ReaktionSumme = { art: ChatReaktionArt; anzahl: number; eigene: boolean };

/**
 * Summen aus fn_chat_reaktionen je Nachricht in fester Reihenfolge, fehlende
 * Arten mit 0 -- die App zeigt immer alle drei (Entscheidung 2026-12-03).
 */
export function reaktionenJeNachricht(
  zeilen: { nachricht_id: string; art: string; anzahl: number; eigene: boolean }[]
): Map<string, ReaktionSumme[]> {
  const roh = new Map<string, Map<string, { anzahl: number; eigene: boolean }>>();
  for (const z of zeilen) {
    if (!istReaktion(z.art)) continue;
    const je = roh.get(z.nachricht_id) ?? new Map();
    je.set(z.art, { anzahl: z.anzahl, eigene: z.eigene });
    roh.set(z.nachricht_id, je);
  }
  const ergebnis = new Map<string, ReaktionSumme[]>();
  for (const [id, je] of roh) {
    ergebnis.set(
      id,
      REAKTIONEN.map((r) => ({ art: r.art, anzahl: je.get(r.art)?.anzahl ?? 0, eigene: je.get(r.art)?.eigene ?? false }))
    );
  }
  return ergebnis;
}

/** Alle drei Reaktionen ohne Stimmen (Nachricht ohne Reaktion). */
export function keineReaktionen(): ReaktionSumme[] {
  return REAKTIONEN.map((r) => ({ art: r.art, anzahl: 0, eigene: false }));
}

/** Eigene Reaktion sofort umschalten, bis der nächste Abruf den echten Stand bringt. */
export function reaktionUmschalten(summen: ReaktionSumme[], art: ChatReaktionArt): ReaktionSumme[] {
  return summen.map((s) =>
    s.art === art ? { ...s, eigene: !s.eigene, anzahl: Math.max(0, s.anzahl + (s.eigene ? -1 : 1)) } : s
  );
}

/** Anfang einer Nachricht in einer Zeile (Zitat über einer Antwort, Home-Karte). */
export function anfang(text: string, max = 80): string {
  const zeile = text.replace(/\s+/g, " ").trim();
  return [...zeile].length > max ? `${[...zeile].slice(0, max - 1).join("")}…` : zeile;
}

/** Ereignis am window, mit dem Leiste und Programmseite das Chat-Fenster öffnen (SR-107, SR-113); detail: ChatOeffnenWunsch. */
export const CHAT_OEFFNEN_EREIGNIS = "kohorten-chat-oeffnen";

/**
 * SR-113: Ab wann eine Nachricht auf der Karte "Mit wem du lernst" zählt:
 * ungelesen (nach dem eigenen Lesestand des Kanals) und höchstens
 * `stunden` alt. Gibt den späteren der beiden Zeitpunkte als ISO zurück.
 */
export function chatKarteAb(gelesenBis: string | null, jetztMs: number, stunden: number): string {
  const grenze = jetztMs - stunden * 3_600_000;
  const gelesen = gelesenBis ? Date.parse(gelesenBis) : Number.NaN;
  return new Date(Number.isNaN(gelesen) ? grenze : Math.max(grenze, gelesen)).toISOString();
}

/** SR-113: "gerade eben", "vor 12 Min.", "vor 3 Std.", "vor 2 Tagen". */
export function vorZeit(iso: string, jetztMs: number): string {
  const minuten = Math.floor((jetztMs - Date.parse(iso)) / 60_000);
  if (!(minuten >= 1)) return "gerade eben";
  if (minuten < 60) return `vor ${minuten} Min.`;
  const stunden = Math.floor(minuten / 60);
  if (stunden < 24) return `vor ${stunden} Std.`;
  const tage = Math.floor(stunden / 24);
  return tage === 1 ? "vor 1 Tag" : `vor ${tage} Tagen`;
}

/** SR-113: Wunsch an das Chat-Fenster -- Kanal, Nachricht, als Antwort-Bezug, Schreibfeld offen. */
export type ChatOeffnenWunsch = { kanal?: ChatKanal; nachrichtId?: string; antworten?: boolean; schreiben?: boolean };
