// Tests für Ergebnis, Stufe und Gesamtstand der Prüfungsfragen (SR-105).
// Ohne Datenbank. Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  ANERKENNUNG_DRANGEBLIEBEN,
  ANERKENNUNG_ERSTER,
  bestanden,
  bildPfade,
  durchgangText,
  ergebnisFest,
  ersteOffene,
  frageAus,
  gesamtstand,
  geschlossenePruefungen,
  mindestRichtig,
  optionName,
  prozent,
  rueckmeldung,
  type Durchgang,
  type FrageZeile,
  // @ts-expect-error TS5097: .ts-Endung für node:test nötig
} from "./pruefung.ts";

const d = (nummer: number, richtig: number | null, gewertet: boolean | null, anzahl = 10): Durchgang => ({
  id: `d${nummer}`,
  nummer,
  anzahlFragen: anzahl,
  richtig,
  gewertet,
  bestanden: richtig === null ? null : richtig * 10 >= 7 * anzahl,
});

test("SR-105: Bestehen ab 70 %, aufgerundet auf ganze Fragen", () => {
  assert.equal(bestanden(7, 10), true);
  assert.equal(bestanden(6, 10), false);
  assert.equal(mindestRichtig(10), 7);
  assert.equal(mindestRichtig(4), 3);
  assert.equal(bestanden(3, 4), true);
  assert.equal(mindestRichtig(5), 4);
  assert.equal(bestanden(3, 5), false);
  assert.equal(bestanden(0, 0), false);
});

test("SR-105: Prozent ganzzahlig", () => {
  assert.equal(prozent(7, 10), 70);
  assert.equal(prozent(2, 3), 67);
  assert.equal(prozent(0, 0), 0);
});

test("SR-105: Stufen nach Ergebnis", () => {
  const alle = [d(1, 10, true)];
  assert.equal(rueckmeldung(d(1, 10, true), alle).stufe, "perfekt");
  assert.equal(rueckmeldung(d(1, 9, true), [d(1, 9, true)]).stufe, "sehr_gut");
  assert.equal(rueckmeldung(d(1, 8, true), [d(1, 8, true)]).stufe, "sehr_gut");
  assert.equal(rueckmeldung(d(1, 7, true), [d(1, 7, true)]).stufe, "gut");
  assert.equal(rueckmeldung(d(1, 6, true), [d(1, 6, true)]).stufe, "nochmal");
});

test("SR-105: Stufen in Prozent auch bei anderer Fragenzahl", () => {
  assert.equal(rueckmeldung(d(1, 4, true, 5), [d(1, 4, true, 5)]).stufe, "sehr_gut");
  assert.equal(rueckmeldung(d(1, 3, true, 4), [d(1, 3, true, 4)]).stufe, "gut");
});

test("SR-105: nach dem dritten nicht bestandenen Durchgang steht das Ergebnis fest", () => {
  const alle = [d(1, 5, true), d(2, 6, true), d(3, 4, true)];
  assert.equal(rueckmeldung(alle[1], alle.slice(0, 2)).stufe, "nochmal");
  assert.equal(rueckmeldung(alle[2], alle).stufe, "fest");
  assert.equal(ergebnisFest(alle), true);
  assert.equal(rueckmeldung(d(4, 2, false), [...alle, d(4, 2, false)]).stufe, "fest");
});

test("SR-105: Anerkennung bei Bestehen im ersten bzw. späteren Durchgang", () => {
  assert.equal(rueckmeldung(d(1, 8, true), [d(1, 8, true)]).anerkennung, ANERKENNUNG_ERSTER);
  const alle = [d(1, 5, true), d(2, 7, true)];
  assert.equal(rueckmeldung(alle[1], alle).anerkennung, ANERKENNUNG_DRANGEBLIEBEN);
  assert.equal(rueckmeldung(alle[0], alle).anerkennung, null);
  const uebung = [d(1, 8, true), d(2, 10, false)];
  assert.equal(rueckmeldung(uebung[1], uebung).anerkennung, null);
});

test("SR-105: Abschlussergebnis ist der Durchschnitt der gewerteten Durchgänge", () => {
  const g = gesamtstand([d(1, 5, true), d(2, 8, true), d(3, 2, false)]);
  assert.equal(g.bestanden, true);
  assert.equal(g.gewertet, 2);
  assert.equal(g.abschlussProzent, 65);
  assert.equal(g.naechsterZaehlt, false);
});

test("SR-105: offener Durchgang und ob der nächste zählt", () => {
  const g = gesamtstand([d(1, 5, true), d(2, null, null)]);
  assert.equal(g.offen?.id, "d2");
  assert.equal(g.naechsterZaehlt, true);
  assert.equal(g.abschlussProzent, 50);
  assert.equal(gesamtstand([]).abschlussProzent, null);
});

test("SR-105: Beschriftung des Durchgangs", () => {
  const alle = [d(1, 5, true), d(2, null, null)];
  assert.equal(durchgangText(alle[0], alle), "Durchgang 1 von 3");
  assert.equal(durchgangText(alle[1], alle), "Durchgang 2 von 3");
  const nach = [d(1, 9, true), d(2, null, null)];
  assert.equal(durchgangText(nach[1], nach), "Übung");
});

test("SR-105: Fortsetzen bei der ersten offenen Frage", () => {
  const f = (position: number, beantwortet: boolean) => ({
    position,
    id: `f${position}`,
    rechnen: false,
    text: "?",
    bild: null,
    optionen: [],
    antwort: beantwortet
      ? { gewaehlt: 1, richtig: true, richtigeOption: 1, erklaerungRichtig: "", erklaerungGewaehlt: null, loesungsweg: null, quelle: null }
      : null,
  });
  assert.equal(ersteOffene([f(1, true), f(2, false), f(3, false)]), 1);
  assert.equal(ersteOffene([f(1, true), f(2, true)]), 2);
  assert.equal(ersteOffene([]), 0);
});

test("SR-105: Bild zur Frage mit signiertem Link aus pruefungen/<programm>/, ohne Link kein Bild; fünf Optionen", () => {
  const zeile = (frage_id: string, bild: string | null, extra: Partial<FrageZeile> = {}): FrageZeile => ({
    position: 1,
    frage_id,
    fragetyp: "anwendung",
    fragetext: "Welche Schaltung zeigt das Bild?",
    optionen: [1, 2, 3, 4, 5].map((nr) => ({ nr, text: `O${nr}` })),
    gewaehlte_option: null,
    richtig: null,
    richtige_option: null,
    erklaerung_richtig: null,
    erklaerung_gewaehlt: null,
    loesungsweg: null,
    quelle: null,
    programme_id: "P1",
    bild,
    bild_alt: bild ? "Ein Schaltplan" : null,
    bild_quelle: bild ? "Grafik: Team" : null,
    ...extra,
  });
  const zeilen = [zeile("a", "plan.png"), zeile("b", "plan.png"), zeile("c", null), zeile("d", "fehlt.png")];
  assert.deepEqual(bildPfade(zeilen), ["pruefungen/P1/plan.png", "pruefungen/P1/fehlt.png"]);
  const links = new Map([["pruefungen/P1/plan.png", "https://signiert/plan"]]);
  const [a, , c, d] = zeilen.map((z) => frageAus(z, links));
  assert.deepEqual(a.bild, { url: "https://signiert/plan", alt: "Ein Schaltplan", quelle: "Grafik: Team" });
  assert.equal(a.optionen.length, 5);
  assert.equal(c.bild, null);
  assert.equal(d.bild, null);
});

test("SR-105: Bilder in Antwortoptionen mit signiertem Link; Option nur mit Bild heißt wie ihre Bildbeschreibung", () => {
  const zeile: FrageZeile = {
    position: 1,
    frage_id: "f",
    fragetyp: "anwendung",
    fragetext: "Welches Schaltzeichen zeigt ein Schütz?",
    optionen: [
      { nr: 2, text: "", bild: "zeichen-b.png", bild_alt: "Schaltzeichen B", bild_quelle: "Grafik: Team" },
      { nr: 1, text: "Text A", bild: null, bild_alt: null, bild_quelle: null },
      { nr: 3, text: "", bild: "fehlt.png", bild_alt: "Schaltzeichen C", bild_quelle: null },
    ],
    gewaehlte_option: null,
    richtig: null,
    richtige_option: null,
    erklaerung_richtig: null,
    erklaerung_gewaehlt: null,
    loesungsweg: null,
    quelle: null,
    programme_id: "P1",
    bild: null,
    bild_alt: null,
    bild_quelle: null,
  };
  assert.deepEqual(bildPfade([zeile]), ["pruefungen/P1/zeichen-b.png", "pruefungen/P1/fehlt.png"]);
  const f = frageAus(zeile, new Map([["pruefungen/P1/zeichen-b.png", "https://signiert/b"]]));
  assert.deepEqual(f.optionen[0], { nr: 2, text: "", bild: { url: "https://signiert/b", alt: "Schaltzeichen B", quelle: "Grafik: Team" } });
  assert.equal(optionName(f.optionen[0]), "Schaltzeichen B");
  assert.deepEqual(f.optionen[1], { nr: 1, text: "Text A", bild: null });
  // Bild fehlt im Speicher: die Beschreibung bleibt als Text stehen
  assert.deepEqual(f.optionen[2], { nr: 3, text: "Schaltzeichen C", bild: null });
});

test("SR-93 geschlossen: drei gewertete Durchgänge ohne Bestehen, sonst nicht", () => {
  const d = (pruefungId: string, ...bestanden: boolean[]) => bestanden.map((b) => ({ pruefungId, bestanden: b }));
  assert.deepEqual(
    geschlossenePruefungen([...d("a", false, false, false), ...d("b", false, false), ...d("c", false, false, true), ...d("e", true)]),
    ["a"]
  );
  assert.deepEqual(geschlossenePruefungen([]), []);
});
