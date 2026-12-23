// Vokabelklick (SR-24): Fachwörter der Fachsprache-Einheiten eines Moduls im
// Text einer nativen Selbstlern-Lektion finden und markieren. Reine Funktionen
// ohne Datenbank und ohne React, getestet in src/lib/vokabeln.test.ts.
//
// - Gesucht wird das Wort ohne bestimmten Artikel („die Diode“ → „Diode“) und
//   jede hinterlegte Form (Spalte „Formen“), ohne Groß-/Kleinschreibung und nur
//   als ganzes Wort (keine Treffer mitten in einem längeren Wort).
// - Längere Begriffe gehen vor kürzeren („PE-Leiter“ vor „Leiter“).
// - Je Schritt wird jedes Fachwort nur beim ersten Vorkommen markiert; die
//   Menge `gesehen` gehört dem Aufrufer (ein Schritt = eine Menge).
// - Texte mit Formeln (KaTeX) werden nicht markiert, damit nichts zerbricht.

export type Vokabel = {
  /** stabile Kennung (z. B. Einheit + Nr), für Schlüssel und „schon markiert“ */
  id: string;
  wort: string;
  erklaerung: string;
  beispiel: string;
  bildUrl: string | null;
  bildAlt: string | null;
  /** Bildquelle (SR-24, ergänzt 03.12.2026); fehlt bei Wörtern ohne Quelle */
  bildQuelle?: string | null;
  formen: string[];
};

export type Abschnitt = { text: string } | { text: string; vokabelId: string };

export type Suche = {
  muster: RegExp | null;
  jeBegriff: Map<string, string>;
  /** SR-24 Ergänzung D: einzelne Wörter (klein) für Treffer über die Endung */
  einzeln?: Map<string, string>;
  /** SR-24 Ergänzung D: Begriffe ab 5 Buchstaben (klein, längste zuerst) für zusammengesetzte Wörter */
  teile?: [string, string][];
  /** SR-24 Ergänzung D: Vokabeln, die Nomen sind (großgeschrieben); sie treffen nur großgeschriebene Wörter */
  nomen?: Set<string>;
};

/** Übliche Endungen (SR-24 Ergänzung D), längste zuerst. */
const ENDUNGEN = ["ern", "en", "er", "es", "e", "n", "s"];
/** Mindestlänge eines Fachworts, das in einem zusammengesetzten Wort erkannt wird. */
const TEIL_MIN = 5;
/** Mindestens so viele Buchstaben muss der Rest eines zusammengesetzten Worts haben. */
const REST_MIN = 3;
/**
 * Bekannte Fehltreffer in zusammengesetzten Wörtern (klein); diese Wörter
 * werden nie über Endung oder Zusammensetzung markiert. Pflege bis zur
 * Import-Spalte hier (Entscheidung 14.12.2026).
 */
export const AUSSCHLUSS = new Set<string>([]);

const ARTIKEL = /^(der|die|das)\s+/i;
const FORMEL = /\$\$|\\\(|\\\[/;

function klein(s: string): string {
  return s.toLocaleLowerCase("de");
}

function regexText(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
}

/** Begriffe, unter denen ein Wort im Text steht: Wort ohne Artikel und alle Formen. */
export function begriffe(v: Pick<Vokabel, "wort" | "formen">): string[] {
  const alle = [v.wort.trim().replace(ARTIKEL, ""), ...v.formen.map((f) => f.trim().replace(ARTIKEL, ""))];
  return [...new Set(alle.filter((b) => b.length >= 2))];
}

/**
 * Suchmuster für alle Vokabeln. Kommt derselbe Begriff bei mehreren Vokabeln
 * vor, gilt die erste. Ohne Begriffe ist das Muster null.
 */
export function sucheAus(vokabeln: Vokabel[]): Suche {
  const jeBegriff = new Map<string, string>();
  for (const v of vokabeln) for (const b of begriffe(v)) if (!jeBegriff.has(klein(b))) jeBegriff.set(klein(b), v.id);
  const sortiert = [...jeBegriff.keys()].sort((a, b) => b.length - a.length);
  if (sortiert.length === 0) return { muster: null, jeBegriff };
  const muster = new RegExp(`(?<![\\p{L}\\p{N}])(${sortiert.map(regexText).join("|")})(?![\\p{L}\\p{N}])`, "giu");
  const einzeln = new Map([...jeBegriff].filter(([b]) => /^[\p{L}\p{N}]+$/u.test(b)));
  const teile = [...einzeln].filter(([b]) => [...b].length >= TEIL_MIN).sort((a, b) => b[0].length - a[0].length);
  const nomen = new Set(vokabeln.filter((v) => /^\p{Lu}/u.test(v.wort.trim().replace(ARTIKEL, ""))).map((v) => v.id));
  return { muster, jeBegriff, einzeln, teile, nomen };
}

/**
 * Text in Abschnitte teilen: Fachwörter, die in diesem Schritt noch nicht
 * markiert sind, werden eigene Abschnitte mit `vokabelId`; `gesehen` wird
 * dabei ergänzt. Texte mit Formeln bleiben unverändert.
 */
/**
 * SR-24 Ergänzung D: Fachwort zu einem einzelnen Wort über die Endung
 * („Läufers“ → „Läufer“) oder als Teil eines zusammengesetzten Worts
 * („Strangspannung“ → „Spannung“, „Spannungsquelle“ → „Spannung“). Das
 * Grundwort am Ende geht vor dem Bestimmungswort am Anfang, längere Begriffe
 * vor kürzeren. Wörter auf der Ausschlussliste: null.
 */
export function formTreffer(wort: string, suche: Suche): string | null {
  return formTrefferMitRang(wort, suche)?.id ?? null;
}

/** Rang 1 = über die Endung, 2 = im zusammengesetzten Wort (genaue Treffer haben Rang 0). */
function formTrefferMitRang(wort: string, suche: Suche): { id: string; rang: 1 | 2 } | null {
  const t = formTrefferRoh(wort, suche);
  // Nomen nur bei großgeschriebenem Wort: „schützen“ (Verb) ist nicht „das Schütz“.
  return t && suche.nomen?.has(t.id) && !/^\p{Lu}/u.test(wort) ? null : t;
}

function formTrefferRoh(wort: string, suche: Suche): { id: string; rang: 1 | 2 } | null {
  const w = klein(wort);
  if (!suche.einzeln || AUSSCHLUSS.has(w)) return null;
  const ohneEndung = [w, ...ENDUNGEN.filter((e) => w.length > e.length + 1 && w.endsWith(e)).map((e) => w.slice(0, -e.length))];
  for (const stamm of ohneEndung.slice(1)) {
    const id = suche.einzeln.get(stamm);
    if (id) return { id, rang: 1 };
  }
  for (const [teil, id] of suche.teile ?? []) {
    if (ohneEndung.some((stamm) => stamm.length - teil.length >= REST_MIN && stamm.endsWith(teil))) return { id, rang: 2 };
  }
  for (const [teil, id] of suche.teile ?? []) {
    if (!w.startsWith(teil)) continue;
    const rest = w.slice(teil.length).replace(/^s(?=\p{L})/u, "");
    if (rest.length >= REST_MIN) return { id, rang: 2 };
  }
  return null;
}

type Treffer = { start: number; ende: number; id: string; rang: number };

export function markieren(text: string, suche: Suche, gesehen: Set<string>): Abschnitt[] {
  if (!suche.muster || text === "" || FORMEL.test(text)) return [{ text }];
  // 1. genaue Treffer (Wort und Formen); 2. übrige einzelne Wörter über Endung oder Zusammensetzung.
  const treffer: Treffer[] = [];
  for (const t of text.matchAll(suche.muster)) {
    const id = suche.jeBegriff.get(klein(t[0]).replace(/\s+/g, " "));
    if (id) treffer.push({ start: t.index ?? 0, ende: (t.index ?? 0) + t[0].length, id, rang: 0 });
  }
  if (suche.einzeln) {
    for (const t of text.matchAll(/[\p{L}\p{N}]+/gu)) {
      const start = t.index ?? 0;
      const ende = start + t[0].length;
      if (treffer.some((x) => start < x.ende && ende > x.start)) continue;
      const f = formTrefferMitRang(t[0], suche);
      if (f) treffer.push({ start, ende, ...f });
    }
  }
  // Je Wort zählt im Text der beste Treffer (genau vor Endung vor Zusammensetzung, sonst der erste).
  const beste = new Map<string, Treffer>();
  for (const t of treffer) {
    const b = beste.get(t.id);
    if (!b || t.rang < b.rang || (t.rang === b.rang && t.start < b.start)) beste.set(t.id, t);
  }
  const abschnitte: Abschnitt[] = [];
  let rest = 0;
  for (const t of [...beste.values()].sort((a, b) => a.start - b.start)) {
    if (gesehen.has(t.id)) continue;
    gesehen.add(t.id);
    if (t.start > rest) abschnitte.push({ text: text.slice(rest, t.start) });
    abschnitte.push({ text: text.slice(t.start, t.ende), vokabelId: t.id });
    rest = t.ende;
  }
  if (abschnitte.length === 0) return [{ text }];
  if (rest < text.length) abschnitte.push({ text: text.slice(rest) });
  return abschnitte;
}

/** Abkürzungen, nach deren Punkt der Satz weitergeht (klein, ohne Punkt). */
const ABKUERZUNGEN = new Set("abb abs art bsp bspw bzw ca dr evtl ggf inkl kap max min nr od sog std tab usw vgl zzgl".split(" "));

/**
 * Ende des Satzes, in dem die Stelle `ab` liegt (Position nach dem Satzzeichen
 * oder vor dem Zeilenumbruch); null, wenn der Satz im Text nicht endet. Punkte
 * nach Abkürzungen („z. B.“), einzelnen Buchstaben und Zahlen beenden keinen Satz,
 * außer sie stehen ganz am Textende.
 */
export function satzEnde(text: string, ab: number): number | null {
  for (const t of text.slice(ab).matchAll(/\n|[.!?…]+["“”»)]*(?=\s|$)/gu)) {
    const start = ab + (t.index ?? 0);
    if (t[0] === "\n") return start;
    const ende = start + t[0].length;
    const rest = text.slice(ende).trimStart();
    // Leerzeichen am Ende: Der Satz kann im nächsten Textstück weitergehen (fette Stelle, Link).
    if (rest === "" && ende === text.length) return ende;
    if (rest !== "" && !/^["„“»(]*[\p{Lu}\p{N}]/u.test(rest)) continue;
    const davor = /[\p{L}\p{N}]+$/u.exec(text.slice(0, start))?.[0] ?? "";
    if (t[0].startsWith(".") && (/^(\p{L}|\p{N}+)$/u.test(davor) || ABKUERZUNGEN.has(klein(davor)))) continue;
    return ende;
  }
  return null;
}

/** Knoten eines Lektionstexts (wie TextKnoten in src/lib/lernkurs.ts). */
type Knoten<T extends string> = string | { tag: T; kinder: Knoten<T>[] };

/** Markierter Textbaum: Textstellen sind in Abschnitte geteilt. */
export type MarkKnoten<T extends string> = { abschnitte: Abschnitt[] } | { tag: T; kinder: MarkKnoten<T>[] };

/** Ganzen Textbaum in Lesereihenfolge markieren; `gesehen` gilt für den Schritt. */
export function knotenMarkieren<T extends string>(knoten: Knoten<T>[], suche: Suche, gesehen: Set<string>): MarkKnoten<T>[] {
  return knoten.map((k) =>
    typeof k === "string" ? { abschnitte: markieren(k, suche, gesehen) } : { tag: k.tag, kinder: knotenMarkieren(k.kinder, suche, gesehen) }
  );
}
