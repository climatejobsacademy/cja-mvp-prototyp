// Lernhilfen-Leiste (SR-107): reine Regeln ohne React und ohne Supabase,
// getestet in src/lib/lernhilfen.test.ts. Die Leiste führt zum Sprachtrainer
// und zum Kohorten-Chat; der Chat zeigt eine Zahl nur bei einem konkreten
// Anlass (ungelesene Nachrichten oder Ankündigungen). Grundlage ist allein der
// Gelesen-Stand im Chat (0050), den das Chat-Fenster ohnehin abfragt; die
// Leiste speichert und erfasst nichts.

/** Seiten mit Leiste. Nur genau diese Pfade: /content/<id> ist eine Lektion und hat keine Leiste. */
export const LEISTEN_PFADE = ["/home", "/schedule", "/kompetenzen", "/content"] as const;

export function zeigtLeiste(pfad: string): boolean {
  const ohneSchraegstrich = pfad.length > 1 ? pfad.replace(/\/+$/, "") : pfad;
  return (LEISTEN_PFADE as readonly string[]).includes(ohneSchraegstrich);
}

/** Was die Leiste je Kanal braucht: Zahl ungelesen und Anzeigename der neuesten Nachricht. */
export type KanalZahl = { kanal: "ankuendigungen" | "treffpunkt"; ungelesen: number; letzteName: string | null };

export type ChatHinweis =
  | { art: "ruhig" }
  | { art: "nachrichten"; anzahl: number }
  | { art: "ankuendigung"; anzahl: number; vorname: string | null };

/** Erstes Wort des Anzeigenamens: "Anne M." -> "Anne"; leer oder null -> null. */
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

/** Zugänglicher Name des Chat-Knopfs mit Zahl und Anlass (die Zahl am Knopf ist für Screenreader ausgeblendet). */
export function chatLabel(hinweis: ChatHinweis): string {
  if (hinweis.art === "nachrichten") {
    return `Chat öffnen, ${hinweis.anzahl === 1 ? "1 neue Nachricht" : `${hinweis.anzahl} neue Nachrichten`}`;
  }
  if (hinweis.art === "ankuendigung") {
    const von = hinweis.vorname ? ` von ${hinweis.vorname}` : "";
    return hinweis.anzahl === 1
      ? `Chat öffnen, neue Ankündigung${von}`
      : `Chat öffnen, ${hinweis.anzahl} neue Ankündigungen, die neueste${von}`;
  }
  return "Chat öffnen";
}

/** Zahl im Badge: ab 100 "99+". */
export function badgeZahl(anzahl: number): string {
  return anzahl > 99 ? "99+" : String(anzahl);
}
