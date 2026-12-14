// Tests für scripts/import-plan/uebungen.mjs (SR-114, SR-115) mit erfundenen
// Übungen (keine echten Inhalte, keine Namen).
// Ausführen: node --test scripts/import-plan/uebungen.test.mjs

import assert from "node:assert/strict";
import { test } from "node:test";

import { erstelleUebungen, gemischt, prozent, waehleUebungTabs, RADIUS_STANDARD } from "./uebungen.mjs";
import { ZEILE } from "./xlsx.mjs";

const plan = () => ({
  module: [{ modul: "IV", reihenfolge: 4, titel: "Testmodul" }],
  kurse: [
    { schluessel: "IV|Kurs A", modul: "IV", woche: 1, name: "Kurs A" },
    { schluessel: "IV|Kurs B", modul: "IV", woche: 2, name: "Kurs B" },
  ],
  teilschritte: [
    { kennung: "M04-K01-T01", typ: "theoretisch" },
    { kennung: "M04-K01-T09", typ: "praktisch" },
  ],
  termine: [
    { kennung: "M04-S002", art: "kurs", kurs: "IV|Kurs A" },
    { kennung: "M04-S010", art: "kurs", kurs: "IV|Kurs B" },
    { kennung: "M04-S004", art: "praxis", auftraege: ["M04-A01"] },
  ],
});

let zeilenNr = 2;
const z = (felder) => ({ ...felder, [ZEILE]: zeilenNr++ });

const uebung = (kennung, format, extra = {}) =>
  z({ "Übungs-ID": kennung, Termin: "M04-S002", Format: format, Titel: `Titel ${kennung}`, ...extra });
const station = (kennung, uKennung, extra = {}) =>
  z({ "Stations-ID": kennung, "Übungs-ID": uKennung, Teilschritt: "M04-K01-T01", Erklärung: `Weil ${kennung}.`, ...extra });

function tabs(uebungen, stationen) {
  return { Übungen: uebungen, Stationen: stationen, Anleitung: [{ x: "Text" }] };
}

const fehlerVon = (t) => {
  try {
    erstelleUebungen(t, plan());
  } catch (e) {
    return e.message;
  }
  assert.fail("kein Fehler geworfen");
};

test("SR-115: Beschriften im Bild mit Ablenkern, Auswahl alphabetisch", () => {
  zeilenNr = 2;
  const { uebungen, bilder } = erstelleUebungen(
    tabs(
      [uebung("U1", "Beschriften im Bild", { Bild: "plan.png", Bildbeschreibung: "Ein Plan", Ablenker: "Zange; Klemme" })],
      [
        station("S2", "U1", { Nr: "2", "X (%)": "50", "Y (%)": "12,5", Lösung: "Schalter" }),
        station("S1", "U1", { Nr: "1", "X (%)": "10", "Y (%)": "20", Lösung: "Klemme" }),
      ]
    ),
    plan()
  );
  assert.equal(uebungen.length, 1);
  const u = uebungen[0];
  assert.equal(u.format, "beschriften");
  assert.equal(u.position, 1);
  assert.equal(u.kursName, "Kurs A");
  assert.equal(u.modulReihenfolge, 4);
  assert.deepEqual(u.stationen.map((s) => [s.kennung, s.position]), [["S1", 1], ["S2", 2]]);
  assert.deepEqual(u.stationen[1].aufgabe, { x: 50, y: 12.5 });
  assert.deepEqual(u.stationen[1].loesung, { wert: "Schalter" });
  // Klemme ist Lösung und Ablenker: nur einmal
  assert.deepEqual(u.optionen.map((o) => o.wert), ["Klemme", "Schalter", "Zange"]);
  assert.deepEqual(bilder, [{ kurs: "IV|Kurs A", dateien: ["plan.png"] }]);
});

test("SR-115: Fehler im Bild mit Standardradius", () => {
  zeilenNr = 2;
  const { uebungen } = erstelleUebungen(
    tabs(
      [uebung("U1", "Fehler im Bild", { Bild: "f.jpg", Bildbeschreibung: "Verdrahtung" })],
      [
        station("S1", "U1", { Aufgabe: "Finde den Fehler", "X (%)": "30", "Y (%)": "40" }),
        station("S2", "U1", { Aufgabe: "Noch einer", "X (%)": "70", "Y (%)": "80", "Radius (%)": "5" }),
      ]
    ),
    plan()
  );
  const [s1, s2] = uebungen[0].stationen;
  assert.deepEqual(s1.aufgabe, { text: "Finde den Fehler" });
  assert.deepEqual(s1.loesung, { x: 30, y: 40, r: RADIUS_STANDARD });
  assert.deepEqual(s2.loesung, { x: 70, y: 80, r: 5 });
  assert.equal(uebungen[0].optionen, null);
});

test("SR-115: Reihenfolge wird gemischt, nie richtig, und bleibt bei jedem Import gleich", () => {
  zeilenNr = 2;
  const t = () =>
    tabs([uebung("U1", "Reihenfolge")], [station("S1", "U1", { Aufgabe: "Ordne", Lösung: "eins\ndrei\nzwei\nvier" })]);
  const a = erstelleUebungen(t(), plan()).uebungen[0].stationen[0];
  zeilenNr = 2;
  const b = erstelleUebungen(t(), plan()).uebungen[0].stationen[0];
  assert.deepEqual(a.loesung, { reihenfolge: ["eins", "drei", "zwei", "vier"] });
  assert.deepEqual(a.aufgabe, b.aufgabe);
  assert.equal(a.aufgabe.text, "Ordne");
  assert.notDeepEqual(a.aufgabe.schritte, a.loesung.reihenfolge);
  assert.deepEqual([...a.aufgabe.schritte].sort(), [...a.loesung.reihenfolge].sort());
  for (const salz of ["x", "y", "z", "S9"]) assert.notDeepEqual(gemischt(["a", "b"], salz), ["a", "b"]);
});

test("SR-115: Schaltplan mit Symbolbildern, Zuordnen mit Bild, Lückentext mit Platzhaltern", () => {
  zeilenNr = 2;
  const { uebungen, bilder } = erstelleUebungen(
    tabs(
      [
        uebung("U1", "Schaltplan ergänzen", { Bild: "plan.png", Bildbeschreibung: "Plan", Ablenker: "Lampe | lampe.png" }),
        uebung("U2", "Zuordnen", { Termin: "M04-S010" }),
        uebung("U3", "Lückentext", { Termin: "M04-S010", Text: "Vor {L2} schützt der {L1}.", Ablenker: "Wasser" }),
      ],
      [
        station("S1", "U1", { "X (%)": "1", "Y (%)": "2", Lösung: "schalter.png", Symbolname: "Schalter" }),
        station("Z1", "U2", { Aufgabe: "RCD", Lösung: "Fehlerstrom" }),
        station("Z2", "U2", { Bild: "sicherung.webp", Bildbeschreibung: "Sicherung", Lösung: "Überstrom" }),
        station("L1", "U3", { Lösung: "FI" }),
        station("L2", "U3", { Lösung: "Stromschlag" }),
      ]
    ),
    plan()
  );
  const [u1, u2, u3] = uebungen;
  assert.deepEqual(u1.optionen, [{ wert: "Lampe", bild: "lampe.png" }, { wert: "Schalter", bild: "schalter.png" }]);
  assert.deepEqual(u1.stationen[0].loesung, { wert: "Schalter" });
  assert.deepEqual(u2.stationen[1].aufgabe, { bild: "sicherung.webp", bild_alt: "Sicherung" });
  assert.deepEqual(u2.optionen.map((o) => o.wert), ["Fehlerstrom", "Überstrom"]);
  assert.deepEqual(u3.stationen[0].aufgabe, {});
  assert.equal(u3.lueckentext, "Vor {L2} schützt der {L1}.");
  assert.deepEqual(u3.stationen.map((s) => [s.kennung, s.position]), [["L2", 1], ["L1", 2]], "Reihenfolge der Lücken im Text");
  assert.deepEqual(u3.optionen.map((o) => o.wert), ["FI", "Stromschlag", "Wasser"]);
  // Positionen je Kurs: U2 und U3 teilen sich Kurs B
  assert.deepEqual(uebungen.map((u) => [u.kennung, u.position]), [["U1", 1], ["U2", 1], ["U3", 2]]);
  assert.deepEqual(bilder, [
    { kurs: "IV|Kurs A", dateien: ["lampe.png", "plan.png", "schalter.png"] },
    { kurs: "IV|Kurs B", dateien: ["sicherung.webp"] },
  ]);
});

test("SR-114: Position steuert die Reihenfolge, doppelte Position ist ein Fehler", () => {
  zeilenNr = 2;
  const reihe = (p1, p2) =>
    tabs(
      [uebung("U1", "Reihenfolge", { Position: p1 }), uebung("U2", "Reihenfolge", { Position: p2 })],
      [station("S1", "U1", { Lösung: "a\nb" }), station("S2", "U2", { Lösung: "a\nb" })]
    );
  const { uebungen } = erstelleUebungen(reihe("2", "1"), plan());
  assert.deepEqual(uebungen.map((u) => [u.kennung, u.position]), [["U2", 1], ["U1", 2]]);
  // Angegebene Positionen bleiben (Lücken für Video und Material), leere füllen die kleinste freie
  zeilenNr = 2;
  const mitLuecke = erstelleUebungen(
    tabs(
      [uebung("U1", "Reihenfolge", { Position: "2" }), uebung("U2", "Reihenfolge"), uebung("U3", "Reihenfolge", { Position: "5" })],
      [station("S1", "U1", { Lösung: "a\nb" }), station("S2", "U2", { Lösung: "a\nb" }), station("S3", "U3", { Lösung: "a\nb" })]
    ),
    plan()
  );
  assert.deepEqual(mitLuecke.uebungen.map((u) => [u.kennung, u.position]), [["U2", 1], ["U1", 2], ["U3", 5]]);
  assert.match(fehlerVon(reihe("3", "3")), /gleiche Position 3/);
});

test("SR-114/115: Fehler werden gesammelt, je Zeile einer", () => {
  zeilenNr = 2;
  const m = fehlerVon(
    tabs(
      [
        uebung("U1", "Malen"),
        uebung("U2", "Beschriften im Bild"),
        uebung("U3", "Reihenfolge", { Termin: "M04-S004" }),
        uebung("U4", "Fehler im Bild", { Bild: "../x.png", Bildbeschreibung: "x" }),
        uebung("U5", "Reihenfolge", { Text: "Nicht hier" }),
        uebung("U6", "Zuordnen", { Ablenker: "eins" }),
        uebung("U6", "Zuordnen"),
        uebung("U7", "Lückentext", { Text: "Ein {L9} Satz." }),
      ],
      [
        station("S1", "U6", { Lösung: "eins" }),
        station("S2", "U6", { Aufgabe: "x", Lösung: "zwei", Teilschritt: "" }),
        station("S3", "U9", { Lösung: "x" }),
        station("S4", "U7", { Lösung: "Wort" }),
      ]
    )
  );
  assert.match(m, /Format „Malen“ unbekannt/);
  assert.match(m, /U2.*braucht ein Bild/);
  assert.match(m, /M04-S004 hat keine Lektion/);
  assert.match(m, /Bild „\.\.\/x\.png“ ungültig/);
  assert.match(m, /Spalte Text gibt es nur beim Lückentext/);
  assert.match(m, /U6: Übungs-ID steht mehrfach/);
  assert.match(m, /S1.*Aufgabe oder Bild ist Pflicht/);
  assert.match(m, /S2.*Teilschritt fehlt/);
  assert.match(m, /S3.*„U9“ steht nicht/);
  assert.match(m, /S4.*Platzhalter \{S4\} steht nicht im Text/);
});

test("SR-115: Teilschritt Pflicht und theoretisch, Erklärung optional", () => {
  zeilenNr = 2;
  const m = fehlerVon(
    tabs(
      [uebung("U1", "Reihenfolge")],
      [
        station("S1", "U1", { Lösung: "a\nb" }),
        station("S2", "U1", { Teilschritt: "M04-K01-T09", Lösung: "a\nb" }),
        station("S3", "U1", { Teilschritt: "M04 T", Lösung: "a\nb" }),
        station("S4", "U1", { Teilschritt: "", Lösung: "a\nb" }),
      ]
    )
  );
  assert.doesNotMatch(m, /S1/);
  assert.match(m, /S2.*praktisch/);
  assert.match(m, /S3.*keine gültige Kennung/);
  assert.match(m, /S4.*Teilschritt fehlt/);

  zeilenNr = 2;
  const { uebungen } = erstelleUebungen(
    tabs([uebung("U1", "Reihenfolge")], [station("S1", "U1", { Lösung: "a\nb", Erklärung: "", Teilschritt: "M02-K01-T05" })]),
    plan()
  );
  assert.equal(uebungen[0].stationen[0].erklaerung, null);
  assert.equal(uebungen[0].stationen[0].teilschritt, "M02-K01-T05");
});

test("SR-115: Koordinaten, Reihenfolge-Schritte und Auswahl werden geprüft", () => {
  zeilenNr = 2;
  const m = fehlerVon(
    tabs(
      [
        uebung("U1", "Beschriften im Bild", { Bild: "b.png", Bildbeschreibung: "B" }),
        uebung("U2", "Reihenfolge"),
        uebung("U3", "Fehler im Bild", { Bild: "f.png", Bildbeschreibung: "F" }),
      ],
      [
        station("S1", "U1", { "X (%)": "120", "Y (%)": "5", Lösung: "x" }),
        station("S2", "U2", { Lösung: "nur einer" }),
        station("S3", "U2", { Lösung: "a\nA" }),
        station("S4", "U3", { Aufgabe: "f", "X (%)": "1", "Y (%)": "1", "Radius (%)": "0" }),
      ]
    )
  );
  assert.match(m, /S1.*X \(%\) und Y \(%\) sind Pflicht/);
  assert.match(m, /S2.*mindestens zwei Schritten/);
  assert.match(m, /S3.*Schritt steht doppelt/);
  assert.match(m, /S4.*Radius/);

  zeilenNr = 2;
  const nurEine = fehlerVon(
    tabs([uebung("U1", "Zuordnen")], [station("S1", "U1", { Aufgabe: "a", Lösung: "x" }), station("S2", "U1", { Aufgabe: "b", Lösung: "x" })])
  );
  assert.match(nurEine, /Übung U1: Die Auswahl hat nur einen Eintrag/);
});

test("prozent: Komma, Punkt, Grenzen", () => {
  assert.equal(prozent("12,5"), 12.5);
  assert.equal(prozent(" 100 "), 100);
  assert.equal(prozent(""), undefined);
  assert.equal(prozent("101"), null);
  assert.equal(prozent("-1"), null);
  assert.equal(prozent("abc"), null);
});

test("waehleUebungTabs: Plan-Excel vor eigener Datei, beide Tabs nötig", () => {
  const voll = { Übungen: [], Stationen: [] };
  assert.equal(waehleUebungTabs(voll, null).quelle, "plan");
  assert.equal(waehleUebungTabs({}, voll).quelle, "datei");
  assert.throws(() => waehleUebungTabs({ Übungen: [] }, voll), /fehlen die Tabs "Stationen"/);
  assert.throws(() => waehleUebungTabs({}, null), /--pruefung-datei/);
});
