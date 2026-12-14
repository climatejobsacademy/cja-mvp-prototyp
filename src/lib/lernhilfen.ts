// Lernhilfen (SR-107, seit 10.12.2026 zwei schwebende Knöpfe auf allen
// Lernenden-Seiten): reine Regeln ohne React und ohne Supabase, getestet in
// src/lib/lernhilfen.test.ts. Die Knöpfe führen zum Sprachtrainer und zum
// Kohorten-Chat; Zahlen nur bei einem konkreten Anlass (ungelesene
// Nachrichten, offene Wörter von heute). Grundlage ist allein der
// Gelesen-Stand im Chat (0050), den das Chat-Fenster ohnehin abfragt, und
// der Erledigt-Stand der Warm-ups (0074); die Knöpfe speichern und erfassen nichts.

/** Was die Leiste je Kanal braucht: Zahl ungelesen und Anzeigename der neuesten Nachricht. */
export type KanalZahl = { kanal: "ankuendigungen" | "treffpunkt"; ungelesen: number; letzteName: string | null };

export type ChatHinweis =
  | { art: "ruhig" }
  | { art: "nachrichten"; anzahl: number }
  | { art: "ankuendigung"; anzahl: number; vorname: string | null };

/** Erstes Wort des Anzeigenamens: "Mia K." -> "Mia"; leer oder null -> null. */
export function vorname(anzeigename: string | null): string | null {
  const erstes = anzeigename?.trim().split(/\s+/)[0]?.replace(/[.,]+$/, "") ?? "";
  return erstes.length > 0 ? erstes : null;
}

/**
 * Zustand des Chat-Teils: Eine ungelesene Ankündigung geht vor ungelesenen
 * Nachrichten im Treffpunkt; ohne beides bleibt der Chat ruhig. Die neueste
 * Nachricht des Kanals ist bei ungelesenen Ankündigungen die neueste ungelesene.
 */
export function chatHinweis(kanaele: KanalZahl[]): ChatHinweis {
  const ankuendigungen = kanaele.find((k) => k.kanal === "ankuendigungen");
  if (ankuendigungen && ankuendigungen.ungelesen > 0) {
    return { art: "ankuendigung", anzahl: ankuendigungen.ungelesen, vorname: vorname(ankuendigungen.letzteName) };
  }
  const treffpunkt = kanaele.find((k) => k.kanal === "treffpunkt");
  if (treffpunkt && treffpunkt.ungelesen > 0) return { art: "nachrichten", anzahl: treffpunkt.ungelesen };
  return { art: "ruhig" };
}

/** Gesamtzahl ungelesener Nachrichten über alle Kanäle; Ankündigungen zählen mit (10.12.2026). */
export function ungelesenGesamt(kanaele: KanalZahl[]): number {
  return kanaele.reduce((summe, k) => summe + Math.max(0, k.ungelesen), 0);
}

/**
 * Zugänglicher Name des runden Chat-Knopfs (die Zahl am Knopf ist für
 * Screenreader ausgeblendet). Ankündigungen werden genannt, wenn welche
 * ungelesen sind.
 */
export function chatKnopfLabel(hinweis: ChatHinweis, gesamt: number): string {
  if (gesamt <= 0) return "Chat, alles gelesen";
  const nachrichten = gesamt === 1 ? "1 neue Nachricht" : `${gesamt} neue Nachrichten`;
  if (hinweis.art !== "ankuendigung") return `Chat, ${nachrichten}`;
  const ankuendigung = hinweis.anzahl === 1 ? "1 neue Ankündigung" : `${hinweis.anzahl} neue Ankündigungen`;
  return hinweis.anzahl >= gesamt ? `Chat, ${ankuendigung}` : `Chat, ${nachrichten}, davon ${ankuendigung}`;
}

/** Zugänglicher Name des Sprachtrainer-Knopfs; `offen` = Wörter von heute, die noch nicht geübt sind. */
export function sprachtrainerLabel(offen: number): string {
  const basis = "Sprachtrainer, alle Wörter des Moduls";
  if (offen <= 0) return basis;
  return `${basis}, ${offen === 1 ? "1 Wort" : `${offen} Wörter`} von heute offen`;
}

/** Zahl am Sprachtrainer: Wörter im heutigen Warm-up, solange es nicht erledigt ist; sonst 0. */
export function sprachtrainerZahl(warmup: { woerter: number; erledigt: boolean } | null): number {
  return warmup && !warmup.erledigt ? warmup.woerter : 0;
}

/** Zahl im Badge: ab 100 "99+". */
export function badgeZahl(anzahl: number): string {
  return anzahl > 99 ? "99+" : String(anzahl);
}
