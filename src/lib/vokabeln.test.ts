// Tests für den Vokabelklick (SR-24). Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { begriffe, knotenMarkieren, markieren, satzEnde, sucheAus, type Vokabel } from "./vokabeln.ts";

const v = (id: string, wort: string, formen: string[] = []): Vokabel => ({
  id, wort, erklaerung: "E", beispiel: "B", bildUrl: null, bildAlt: null, formen,
});

const markiert = (text: string, vokabeln: Vokabel[], gesehen = new Set<string>()) =>
  markieren(text, sucheAus(vokabeln), gesehen).map((a: { text: string; vokabelId?: string }) => ("vokabelId" in a ? `[${a.text}]` : a.text)).join("");

test("SR-24 Begriffe: Wort ohne Artikel plus Formen", () => {
  assert.deepEqual(begriffe(v("1", "die Diode", ["Dioden"])), ["Diode", "Dioden"]);
  assert.deepEqual(begriffe(v("1", "Leiter", ["Leiter"])), ["Leiter"]);
});

test("SR-24 Markieren: ganzes Wort, ohne Groß-/Kleinschreibung, nicht mitten im Wort", () => {
  assert.equal(markiert("Die Diode sperrt. Diodenlaser nicht.", [v("1", "die Diode")]), "Die [Diode] sperrt. Diodenlaser nicht.");
  assert.equal(markiert("diode", [v("1", "die Diode")]), "[diode]");
});

test("SR-24 Markieren: Formen werden gefunden", () => {
  assert.equal(markiert("Zwei Leitern liegen hier.", [v("1", "der Leiter", ["Leitern"])]), "Zwei [Leitern] liegen hier.");
});

test("SR-24 Markieren: je Schritt nur das erste Vorkommen, auch über mehrere Texte", () => {
  const gesehen = new Set<string>();
  const vok = [v("1", "die Diode")];
  assert.equal(markiert("Diode und Diode.", vok, gesehen), "[Diode] und Diode.");
  assert.equal(markiert("Noch eine Diode.", vok, gesehen), "Noch eine Diode.");
});

test("SR-24 Markieren: längerer Begriff vor kürzerem, Umlaute und Bindestrich", () => {
  const vok = [v("1", "der Leiter"), v("2", "der PE-Leiter"), v("3", "der Wärmeübertrager")];
  assert.equal(markiert("Der PE-Leiter und der Leiter am Wärmeübertrager.", vok), "Der [PE-Leiter] und der [Leiter] am [Wärmeübertrager].");
});

test("SR-24 Markieren: Texte mit Formeln und ohne Vokabeln bleiben unverändert", () => {
  assert.equal(markiert("Die Diode: $$U = R \\cdot I$$", [v("1", "die Diode")]), "Die Diode: $$U = R \\cdot I$$");
  assert.equal(markiert("Die Diode.", []), "Die Diode.");
});

test("SR-24 Markieren: Sonderzeichen in Begriffen werden nicht als Muster gelesen", () => {
  assert.equal(markiert("Ein RCD (FI) schützt.", [v("1", "RCD (FI)")]), "Ein [RCD (FI)] schützt.");
});

test("SR-24 Textbaum: Lesereihenfolge über verschachtelte Knoten, erstes Vorkommen je Schritt", () => {
  const suche = sucheAus([v("1", "die Diode")]);
  const baum = knotenMarkieren([{ tag: "p", kinder: ["Eine ", { tag: "strong", kinder: ["Diode"] }] }, "Die Diode."], suche, new Set());
  assert.deepEqual(baum, [
    { tag: "p", kinder: [{ abschnitte: [{ text: "Eine " }] }, { tag: "strong", kinder: [{ abschnitte: [{ text: "Diode", vokabelId: "1" }] }] }] },
    { abschnitte: [{ text: "Die Diode." }] },
  ]);
});

test("SR-24 D: Endungen finden die Grundform", () => {
  const vs = [v("l", "der Läufer"), v("s", "der Ständer")];
  assert.equal(markiert("Die Welle des Läufers dreht sich.", vs), "Die Welle des [Läufers] dreht sich.");
  assert.equal(markiert("Zwischen den Ständern", vs), "Zwischen den [Ständern]");
});

test("SR-24 D: zusammengesetzte Wörter, Grundwort vor Bestimmungswort, Fugen-s", () => {
  const vs = [v("sp", "die Spannung"), v("st", "der Strang")];
  const treffer = markieren("Die Strangspannung messen", sucheAus(vs), new Set()).find((a: { text: string; vokabelId?: string }) => "vokabelId" in a) as { vokabelId: string } | undefined;
  assert.equal(treffer?.vokabelId, "sp");
  assert.equal(markiert("eine Spannungsquelle", [v("sp", "die Spannung")]), "eine [Spannungsquelle]");
  assert.equal(markiert("Ein Leistungsschütz", [v("x", "das Schütz")]), "Ein [Leistungsschütz]");
});

test("SR-24 D: kurze Wörter nicht in Zusammensetzungen, Nomen nur großgeschrieben, genau vor Form", () => {
  assert.equal(markiert("Ein Lastwagen", [v("l", "die Last")]), "Ein Lastwagen");
  assert.equal(markiert("Teile vor Wasser schützen", [v("s", "das Schütz")]), "Teile vor Wasser schützen");
  assert.equal(markiert("Mit Schützen schalten", [v("s", "das Schütz")]), "Mit [Schützen] schalten");
  assert.equal(markiert("Wendeschütz und Schütz", [v("s", "das Schütz")]), "Wendeschütz und [Schütz]");
});

/** Text bis zum Ende des Satzes mit `wort`; null, wenn er nicht endet. */
const bisSatzende = (text: string, wort: string) => {
  const ende = satzEnde(text, text.indexOf(wort) + wort.length);
  return ende === null ? null : text.slice(0, ende);
};

test("SR-24 Satzende: Erklärung steht nach dem Satz mit dem Wort", () => {
  assert.equal(bisSatzende("Die Spule zieht an. Dann schaltet das Schütz. Fertig.", "Spule"), "Die Spule zieht an.");
  assert.equal(bisSatzende("Die Spule zieht an. Dann schaltet das Schütz. Fertig.", "Schütz"), "Die Spule zieht an. Dann schaltet das Schütz.");
  assert.equal(bisSatzende("Prüfe die Spule! „Und dann?“ Weiter.", "Spule"), "Prüfe die Spule!");
  assert.equal(bisSatzende("Er sagt: „Miss die Spule.“ Danach geht es weiter.", "Spule"), "Er sagt: „Miss die Spule.“");
  assert.equal(bisSatzende("1. Spule messen\n2. Schütz prüfen", "Spule"), "1. Spule messen");
});

test("SR-24 Satzende: Abkürzungen, Zahlen und Punkte im Satz beenden ihn nicht", () => {
  assert.equal(bisSatzende("Ein Schütz schaltet z. B. Motoren. Danach mehr.", "Schütz"), "Ein Schütz schaltet z. B. Motoren.");
  assert.equal(bisSatzende("Das Schütz hat ca. 230 V. Es brummt.", "Schütz"), "Das Schütz hat ca. 230 V. Es brummt.");
  assert.equal(bisSatzende("Das Schütz kommt am 5. Januar an. Gut.", "Schütz"), "Das Schütz kommt am 5. Januar an.");
  assert.equal(bisSatzende("Das Schütz braucht 0.5 Ampere. Gut.", "Schütz"), "Das Schütz braucht 0.5 Ampere.");
  assert.equal(bisSatzende("Das Schütz hat Schrauben usw. und Klemmen. Gut.", "Schütz"), "Das Schütz hat Schrauben usw. und Klemmen.");
});

test("SR-24 Satzende: ohne Satzzeichen null, am Textende zählt jeder Punkt", () => {
  assert.equal(bisSatzende("Erst das Freischalten", "Freischalten"), null);
  assert.equal(bisSatzende("Das Schütz hat 230 V.", "Schütz"), "Das Schütz hat 230 V.");
  // Danach folgt eine fette Stelle oder ein Link: „z. B. “ ist kein Satzende, „an. “ schon.
  assert.equal(bisSatzende("Ein Schütz schaltet z. B. ", "Schütz"), null);
  assert.equal(bisSatzende("Das Schütz zieht an. ", "Schütz"), "Das Schütz zieht an.");
});
