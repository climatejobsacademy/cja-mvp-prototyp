// Tests für scripts/import-plan/vokabeln.mjs (SR-104) mit erfundenen Wörtern
// (keine echten Inhalte, keine Namen).
// Ausführen: node --test scripts/import-plan/vokabeln.test.mjs

import assert from "node:assert/strict";
import { test } from "node:test";

import { erstelleVokabeln, waehleVokabelTabs } from "./vokabeln.mjs";
import { ZEILE } from "./xlsx.mjs";

const plan = () => ({
  module: [{ modul: "IV", reihenfolge: 4, titel: "Testmodul" }],
  kurse: [
    { schluessel: "IV|Kurs A", modul: "IV", woche: 1, name: "Kurs A" },
    { schluessel: "IV|Kurs B", modul: "IV", woche: 2, name: "Kurs B" },
  ],
  termine: [
    { kennung: "M04-S002", art: "kurs", kurs: "IV|Kurs A" },
    { kennung: "M04-S003", art: "kurs", kurs: "IV|Kurs A" },
    { kennung: "M04-S010", art: "kurs", kurs: "IV|Kurs B" },
    { kennung: "M04-S004", art: "praxis", auftraege: ["M04-A01"] },
  ],
});

let zeilenNr = 2;
const z = (felder) => ({ ...felder, [ZEILE]: zeilenNr++ });

const wort = (kennung, extra = {}) =>
  z({ Kennung: kennung, Wort: `das ${kennung}`, "Erklärung": "Ein Bauteil.", Beispiel: "Ich prüfe es.", Formen: "", Bild: "", Bildbeschreibung: "", ...extra });
const karte = (termin, nr, vokabel) => z({ Termin: termin, Nr: nr, Vokabel: vokabel });

function tabs({ vokabeln, warmup } = {}) {
  zeilenNr = 2;
  return {
    Vokabeln: vokabeln ?? [wort("v1"), wort("v2", { Formen: "Formen1, formen1 ; Form2" }), wort("v3")],
    "Warm-up": warmup ?? [karte("M04-S002", "2.0", "v2"), karte("M04-S002", "1", "v1")],
    Anleitung: [{ x: "Text" }],
  };
}

const fehlertext = (t, p = plan()) => {
  try {
    erstelleVokabeln(t, p);
  } catch (e) {
    return e.message;
  }
  return null;
};

test("gültig: Vokabeln, Reihenfolge nach Nr, Kurs aus dem Termin, Formen bereinigt", () => {
  const { vokabeln, warmups, meldungen } = erstelleVokabeln(tabs(), plan());
  assert.equal(vokabeln.length, 3);
  assert.deepEqual(vokabeln[1], {
    kennung: "v2", wort: "das v2", erklaerung: "Ein Bauteil.", beispiel: "Ich prüfe es.",
    formen: ["Formen1", "Form2"], bild: null, bild_alt: null, bild_quelle: null,
  });
  assert.equal(warmups.length, 1);
  assert.deepEqual(warmups[0], {
    kennungen: ["M04-S002"], kurs: "IV|Kurs A", kursName: "Kurs A", modul: "IV", modulReihenfolge: 4, woche: 1, vokabeln: ["v1", "v2"],
  });
  assert.ok(meldungen.some((m) => m.art === "vokabel ungenutzt" && m.text.includes("v3")));
});

test("leere Zeilen und unbekannte Spalten sind kein Fehler", () => {
  const t = tabs();
  t.Vokabeln.push({ Kennung: " ", Wort: "", [ZEILE]: 99 });
  t["Warm-up"].push({ Termin: "", Nr: "", Vokabel: "", Notiz: "egal", [ZEILE]: 100 });
  assert.equal(fehlertext(t), null);
});

test("Bild nur mit Bildbeschreibung, nur Dateiname", () => {
  const ok = erstelleVokabeln(tabs({ vokabeln: [wort("v1", { Bild: "zange.png", Bildbeschreibung: "Eine Zange" }), wort("v2")] }), plan());
  assert.equal(ok.vokabeln[0].bild, "zange.png");
  assert.equal(ok.vokabeln[0].bild_alt, "Eine Zange");
  assert.match(fehlertext(tabs({ vokabeln: [wort("v1", { Bild: "zange.png" }), wort("v2")] })), /Bild ohne Bildbeschreibung/);
  assert.match(fehlertext(tabs({ vokabeln: [wort("v1", { Bildbeschreibung: "x" }), wort("v2")] })), /Bildbeschreibung ohne Bild/);
  assert.match(fehlertext(tabs({ vokabeln: [wort("v1", { Bild: "../a.png", Bildbeschreibung: "x" }), wort("v2")] })), /ungültig/);
  assert.match(fehlertext(tabs({ vokabeln: [wort("v1", { Bild: "a.gif", Bildbeschreibung: "x" }), wort("v2")] })), /ungültig/);
});

test("SR-104: Bildquelle optional, nur mit Bild, höchstens 300 Zeichen", () => {
  const ok = erstelleVokabeln(
    tabs({ vokabeln: [wort("v1", { Bild: "zange.png", Bildbeschreibung: "Eine Zange", Bildquelle: " Foto: X, CC BY-SA 4.0 " }), wort("v2")] }),
    plan()
  );
  assert.equal(ok.vokabeln[0].bild_quelle, "Foto: X, CC BY-SA 4.0");
  assert.equal(ok.vokabeln[1].bild_quelle, null);
  assert.match(fehlertext(tabs({ vokabeln: [wort("v1", { Bildquelle: "Foto: X" }), wort("v2")] })), /Bildquelle ohne Bild/);
  const lang = "x".repeat(301);
  assert.match(
    fehlertext(tabs({ vokabeln: [wort("v1", { Bild: "a.png", Bildbeschreibung: "x", Bildquelle: lang }), wort("v2")] })),
    /Bildquelle länger als 300 Zeichen/
  );
});

test("Fehler im Tab Vokabeln: Pflichtfelder, Kennung doppelt oder ungültig", () => {
  assert.match(fehlertext(tabs({ vokabeln: [wort("v1", { Beispiel: "" }), wort("v2")] })), /Vokabel v1: Wort, Erklärung oder Beispiel leer/);
  assert.match(fehlertext(tabs({ vokabeln: [wort("v1"), wort("v2"), wort("v1")] })), /v1: Kennung steht mehrfach/);
  assert.match(fehlertext(tabs({ vokabeln: [wort("v 1"), wort("v1"), wort("v2")] })), /Kennung nur aus Buchstaben/);
  assert.match(fehlertext(tabs({ vokabeln: [z({ Wort: "x", "Erklärung": "y", Beispiel: "z" }), wort("v1"), wort("v2")] })), /Kennung fehlt/);
});

test("Fehler im Tab Warm-up: unbekannte Vokabel, Nr doppelt oder lückenhaft, Wort doppelt", () => {
  assert.match(fehlertext(tabs({ warmup: [karte("M04-S002", "1", "vx")] })), /Vokabel „vx“ steht nicht im Tab Vokabeln/);
  assert.match(fehlertext(tabs({ warmup: [karte("M04-S002", "1", "v1"), karte("M04-S002", "1", "v2")] })), /Nr 1 steht doppelt/);
  assert.match(fehlertext(tabs({ warmup: [karte("M04-S002", "1", "v1"), karte("M04-S002", "3", "v2")] })), /lückenlos ab 1/);
  assert.match(fehlertext(tabs({ warmup: [karte("M04-S002", "1", "v1"), karte("M04-S002", "2", "v1")] })), /„v1“ steht doppelt/);
  assert.match(fehlertext(tabs({ warmup: [karte("M04-S002", "0", "v1")] })), /ganze Zahl ab 1/);
  assert.match(fehlertext(tabs({ warmup: [karte("M04-S002", "1.5", "v1")] })), /ganze Zahl ab 1/);
});

test("Termin: unbekannt, ohne Lektion, gleicher Kurs", () => {
  assert.match(fehlertext(tabs({ warmup: [karte("M04-S999", "1", "v1")] })), /Termin nicht im Tab Stundenplan/);
  assert.match(fehlertext(tabs({ warmup: [karte("M04-S004", "1", "v1")] })), /keine Lektion \(Art „praxis“\)/);
  // zwei Termine desselben Kurses, gleiche Liste: zusammengefasst
  const gleich = erstelleVokabeln(tabs({ warmup: [karte("M04-S002", "1", "v1"), karte("M04-S003", "1", "v1")] }), plan());
  assert.equal(gleich.warmups.length, 1);
  assert.deepEqual(gleich.warmups[0].kennungen, ["M04-S002", "M04-S003"]);
  // unterschiedliche Liste: Fehler
  assert.match(
    fehlertext(tabs({ warmup: [karte("M04-S002", "1", "v1"), karte("M04-S003", "1", "v2")] })),
    /dieselbe Lektion \(Kurs „Kurs A“\), aber unterschiedliche Karten/,
  );
});

test("eine Vokabel in mehreren Warm-ups ist erlaubt", () => {
  const { warmups } = erstelleVokabeln(tabs({ warmup: [karte("M04-S002", "1", "v1"), karte("M04-S010", "1", "v1"), karte("M04-S010", "2", "v3")] }), plan());
  assert.equal(warmups.length, 2);
  assert.deepEqual(warmups[1].vokabeln, ["v1", "v3"]);
});

test("alle Fehler auf einmal gemeldet", () => {
  const text = fehlertext(tabs({ vokabeln: [wort("v1", { Wort: "" }), wort("v2")], warmup: [karte("M04-S999", "1", "v2"), karte("M04-S002", "1", "vx")] }));
  assert.match(text, /^3 Fehler/);
});

test("waehleVokabelTabs: Plan-Excel vor zweiter Datei, sonst klare Fehler", () => {
  const voll = { Vokabeln: [], "Warm-up": [] };
  assert.equal(waehleVokabelTabs(voll, null).quelle, "plan");
  assert.equal(waehleVokabelTabs({ Stundenplan: [] }, voll).quelle, "datei");
  assert.throws(() => waehleVokabelTabs({ Vokabeln: [] }, voll), /In der Plan-Excel fehlen die Tabs "Warm-up"/);
  assert.throws(() => waehleVokabelTabs({}, null), /--vokabel-datei/);
  assert.throws(() => waehleVokabelTabs({}, { Vokabeln: [] }), /In der Vokabel-Datei fehlen/);
});
