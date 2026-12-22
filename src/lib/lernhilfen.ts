// Chat-Knopf im Kopf und Prüfungstrainer-Knopf (SR-107): reine Regeln ohne
// React und ohne Supabase, getestet in src/lib/lernhilfen.test.ts. Zahlen nur
// bei einem konkreten Anlass. Grundlage ist allein der Gelesen-Stand im Chat
// (0050), den das Chat-Fenster ohnehin abfragt; der Knopf speichert und
// erfasst nichts.

/** Was der Chat-Knopf je Kanal braucht: Zahl ungelesen und Anzeigename der neuesten Nachricht. */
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
 * Zugänglicher Name des Chat-Knopfs (die Zahl am Knopf ist für Screenreader
 * ausgeblendet). Neue Ankündigungen werden mit Vornamen genannt.
 */
export function chatKnopfLabel(hinweis: ChatHinweis, gesamt: number): string {
  if (gesamt <= 0) return "Chat öffnen";
  const nachrichten = gesamt === 1 ? "1 neue Nachricht" : `${gesamt} neue Nachrichten`;
  if (hinweis.art !== "ankuendigung") return `Chat öffnen, ${nachrichten}`;
  const von = hinweis.vorname ? ` von ${hinweis.vorname}` : "";
  if (hinweis.anzahl < gesamt) {
    const davon = hinweis.anzahl === 1 ? `1 neue Ankündigung${von}` : `${hinweis.anzahl} neue Ankündigungen`;
    return `Chat öffnen, ${nachrichten}, davon ${davon}`;
  }
  // Bei mehreren ist nur die neueste sicher von dieser Person, deshalb „zuletzt“.
  return hinweis.anzahl === 1
    ? `Chat öffnen, neue Ankündigung${von}`
    : `Chat öffnen, ${hinweis.anzahl} neue Ankündigungen${hinweis.vorname ? `, zuletzt${von}` : ""}`;
}

/**
 * In einer Lektion (/content/<id> und darunter): dort kein Prüfungstrainer-Knopf
 * (SR-107, 18.12.2026); nach dem Abschlusstest führt der Verweis in der Lektion hin.
 */
export function inLektion(pfad: string | null): boolean {
  return !!pfad && /^\/content\/[^/]+/.test(pfad);
}

/** Zahl im Badge: ab 100 "99+". */
export function badgeZahl(anzahl: number): string {
  return anzahl > 99 ? "99+" : String(anzahl);
}
