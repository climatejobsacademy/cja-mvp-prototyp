// Tests für scripts/import-plan/pruefungen.mjs (SR-105) mit erfundenen Fragen
// (keine echten Inhalte, keine Namen).
// Ausführen: node --test scripts/import-plan/pruefungen.test.mjs

import assert from "node:assert/strict";
import { test } from "node:test";

import { erstellePruefungen, sekunden, waehlePruefungTabs } from "./pruefungen.mjs";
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

const lernziel = (kennung, termin = "M04-S002", extra = {}) =>
  z({
    "Lernziel-ID": kennung,
    Termin: termin,
    Lernziel: `Ziel ${kennung}`,
    "YouTube-Link": "",
    "Start (s)": "",
    "Ende (s)": "",
    Tabellenbuch: "",
    ...extra,
  });

const frage = (kennung, termin = "M04-S002", extra = {}) =>
  z({
    "Fragen-ID": kennung,
    Termin: termin,
    "Lernziel-ID": termin === "M04-S010" ? "LZ2" : "LZ1",
    Fragetyp: "Wissen und Begriffe",
    Frage: `Frage ${kennung}?`,
    "Option A": "eins",
    "Option B": "zwei",
    "Option C": "drei",
    "Option D": "",
    Richtig: "B",
    "Erklärung A": "Nein, weil a.",
    "Erklärung B": "Ja, weil b.",
    "Erklärung C": "Nein, weil c.",
    "Erklärung D": "",
    Lösungsweg: "",
    Quelle: "",
    ...extra,
  });

function tabs({ lernziele, fragen, durchgang } = {}) {
  zeilenNr = 2;
  const t = {
    Lernziele: lernziele ?? [lernziel("LZ1"), lernziel("LZ2", "M04-S010"), lernziel("LZ3", "M04-S010")],
    Fragen: fragen ?? [frage("F1"), frage("F2", "M04-S003"), frage("F3", "M04-S010")],
    Anleitung: [{ x: "Text" }],
  };
  if (durchgang) t.Durchgang = durchgang;
  return t;
}

const fehlerVon = (t) => {
  try {
    erstellePruefungen(t, plan());
  } catch (e) {
    return e.message;
  }
  assert.fail("kein Fehler geworfen");
};

test("SR-105: Fragen eines Kurses landen in einem Pool, Richtig als Index ab 1", () => {
  const { lernziele, pruefungen, meldungen } = erstellePruefungen(tabs(), plan());
  assert.equal(lernziele.length, 3);
  assert.equal(lernziele[0].kursName, "Kurs A");
  assert.equal(pruefungen.length, 2);
  const a = pruefungen.find((p) => p.kursName === "Kurs A");
  assert.deepEqual(a.kennungen, ["M04-S002", "M04-S003"]);
  assert.equal(a.modulReihenfolge, 4);
  assert.equal(a.woche, 1);
  assert.equal(a.ziehgroesse, 10);
  assert.deepEqual(
    a.fragen.map((f) => f.kennung),
    ["F1", "F2"]
  );
  assert.equal(a.fragen[0].richtige_option, 2);
  assert.equal(a.fragen[0].lernziel, "LZ1");
  assert.equal(a.fragen[0].fragetyp, "wissen_begriffe");
  assert.deepEqual(a.fragen[0].optionen, ["eins", "zwei", "drei"]);
  assert.equal(a.fragen[0].erklaerungen.length, 3);
  assert.ok(meldungen.some((m) => m.art === "fragen" && m.text.includes("M04-S002 und M04-S003")));
  assert.ok(meldungen.some((m) => m.art === "pool klein"));
  assert.ok(meldungen.some((m) => m.art === "lernziel ohne frage" && m.text.includes("LZ3")));
});

test("SR-105: Option D mit Erklärung ergibt vier Optionen", () => {
  const { pruefungen } = erstellePruefungen(
    tabs({ fragen: [frage("F1", "M04-S002", { "Option D": "vier", "Erklärung D": "Nein, weil d.", Richtig: "d" })] }),
    plan()
  );
  assert.equal(pruefungen[0].fragen[0].optionen.length, 4);
  assert.equal(pruefungen[0].fragen[0].richtige_option, 4);
});

test("SR-105: Option E ergibt fünf Optionen, E nur mit D, Erklärung E nur mit Option E", () => {
  const { pruefungen } = erstellePruefungen(
    tabs({
      fragen: [
        frage("F1", "M04-S002", {
          "Option D": "vier",
          "Erklärung D": "Nein, weil d.",
          "Option E": "fünf",
          "Erklärung E": "Ja, weil e.",
          Richtig: "e",
        }),
      ],
    }),
    plan()
  );
  assert.deepEqual(pruefungen[0].fragen[0].optionen, ["eins", "zwei", "drei", "vier", "fünf"]);
  assert.equal(pruefungen[0].fragen[0].erklaerungen.length, 5);
  assert.equal(pruefungen[0].fragen[0].richtige_option, 5);
  const m = fehlerVon(
    tabs({
      fragen: [
        frage("F1", "M04-S002", { "Option E": "fünf", "Erklärung E": "x" }),
        frage("F2", "M04-S002", { "Option D": "vier", "Erklärung D": "x", "Erklärung E": "x" }),
        frage("F3", "M04-S002", { "Option D": "vier", "Erklärung D": "x", "Option E": "fünf" }),
        frage("F4", "M04-S002", { "Option D": "vier", "Erklärung D": "x", Richtig: "E" }),
      ],
    })
  );
  assert.match(m, /^4 Fehler/);
  assert.match(m, /F1 .*Option E ohne Option D/);
  assert.match(m, /F2 .*Erklärung E ohne Option E/);
  assert.match(m, /F3 .*Erklärung fehlt zu Option E/);
  assert.match(m, /F4 .*Richtig muss ein Buchstabe einer gefüllten Option sein \(A, B, C, D\)/);
});

test("SR-105: Bild zur Frage nur mit Bildbeschreibung, Bildquelle optional", () => {
  const { pruefungen } = erstellePruefungen(
    tabs({
      fragen: [
        frage("F1", "M04-S002", { Bild: "schaltung.png", Bildbeschreibung: " Ein Schaltplan ", Bildquelle: " Grafik: Team " }),
        frage("F2", "M04-S002"),
      ],
    }),
    plan()
  );
  const [f1, f2] = pruefungen[0].fragen;
  assert.equal(f1.bild, "schaltung.png");
  assert.equal(f1.bild_alt, "Ein Schaltplan");
  assert.equal(f1.bild_quelle, "Grafik: Team");
  assert.deepEqual([f2.bild, f2.bild_alt, f2.bild_quelle], [null, null, null]);
  const m = fehlerVon(
    tabs({
      fragen: [
        frage("F1", "M04-S002", { Bild: "a.png" }),
        frage("F2", "M04-S002", { Bildbeschreibung: "x" }),
        frage("F3", "M04-S002", { Bild: "../a.png", Bildbeschreibung: "x" }),
        frage("F4", "M04-S002", { Bild: "a.gif", Bildbeschreibung: "x" }),
        frage("F5", "M04-S002", { Bildquelle: "Foto: X" }),
        frage("F6", "M04-S002", { Bild: "a.png", Bildbeschreibung: "x", Bildquelle: "q".repeat(301) }),
      ],
    })
  );
  assert.match(m, /^6 Fehler/);
  assert.match(m, /F1 .*Bild ohne Bildbeschreibung/);
  assert.match(m, /F2 .*Bildbeschreibung ohne Bild/);
  assert.match(m, /F3 .*Bild „\.\.\/a\.png“ ungültig/);
  assert.match(m, /F4 .*Bild „a\.gif“ ungültig/);
  assert.match(m, /F5 .*Bildquelle ohne Bild/);
  assert.match(m, /F6 .*Bildquelle länger als 300 Zeichen/);
});

test("SR-105: Bilder in Antwortoptionen, Option nur mit Bild erlaubt", () => {
  const { pruefungen } = erstellePruefungen(
    tabs({
      fragen: [
        frage("F1", "M04-S002", {
          "Option A": "",
          "Bild A": "zeichen-a.png",
          "Bildbeschreibung A": "Schaltzeichen A",
          "Bildquelle A": "Grafik: Team",
          "Bild B": "zeichen-b.png",
          "Bildbeschreibung B": "Schaltzeichen B",
        }),
        frage("F2", "M04-S002"),
      ],
    }),
    plan()
  );
  const [f1, f2] = pruefungen[0].fragen;
  assert.deepEqual(f1.optionen, ["", "zwei", "drei"]);
  assert.deepEqual(f1.optionen_bild, ["zeichen-a.png", "zeichen-b.png", null]);
  assert.deepEqual(f1.optionen_bild_alt, ["Schaltzeichen A", "Schaltzeichen B", null]);
  assert.deepEqual(f1.optionen_bild_quelle, ["Grafik: Team", null, null]);
  assert.deepEqual([f2.optionen_bild, f2.optionen_bild_alt, f2.optionen_bild_quelle], [null, null, null]);
  // Option D nur als Bild zählt als vierte Option
  const d = erstellePruefungen(
    tabs({ fragen: [frage("F1", "M04-S002", { "Bild D": "d.png", "Bildbeschreibung D": "Bild D", "Erklärung D": "Nein, weil d." })] }),
    plan()
  );
  assert.equal(d.pruefungen[0].fragen[0].optionen.length, 4);
  const m = fehlerVon(
    tabs({
      fragen: [
        frage("F1", "M04-S002", { "Option A": "" }),
        frage("F2", "M04-S002", { "Bild A": "a.png" }),
        frage("F3", "M04-S002", { "Bildbeschreibung B": "x" }),
        frage("F4", "M04-S002", { "Bild C": "../c.png", "Bildbeschreibung C": "x" }),
        frage("F5", "M04-S002", { "Bild A": "a.png", "Bildbeschreibung A": "x", "Bild B": "A.png", "Bildbeschreibung B": "y" }),
        frage("F6", "M04-S002", { "Bildbeschreibung E": "x" }),
        frage("F7", "M04-S002", { "Bild A": "a.png", "Bildbeschreibung A": "x", "Bildquelle A": "q".repeat(301) }),
      ],
    })
  );
  assert.match(m, /^7 Fehler/);
  assert.match(m, /F1 .*Option A, B und C sind Pflicht \(Text oder Bild\)/);
  assert.match(m, /F2 .*Bild zu Option A ohne Bildbeschreibung/);
  assert.match(m, /F3 .*Bildbeschreibung zu Option B ohne Bild/);
  assert.match(m, /F4 .*Bild zu Option C „\.\.\/c\.png“ ungültig/);
  assert.match(m, /F5 .*Bild „A\.png“ steht bei zwei Optionen/);
  assert.match(m, /F6 .*Bildbeschreibung oder Bildquelle E ohne Option E/);
  assert.match(m, /F7 .*Bildquelle zu Option A länger als 300 Zeichen/);
});

test("SR-105: Fragetyp-Schreibweisen", () => {
  const typen = ["rechnen", "Verständnis & Ablauf", "  ANWENDUNG ", "Wissen  und Begriffe"];
  const { pruefungen } = erstellePruefungen(tabs({ fragen: typen.map((t, i) => frage(`F${i}`, "M04-S002", { Fragetyp: t })) }), plan());
  assert.deepEqual(
    pruefungen[0].fragen.map((f) => f.fragetyp),
    ["rechnen", "verstaendnis_ablauf", "anwendung", "wissen_begriffe"]
  );
});

test("SR-105: Fehler in Fragen werden gesammelt, je Zeile einer", () => {
  const m = fehlerVon(
    tabs({
      fragen: [
        frage("F1", "M04-S002", { "Option C": "" }),
        frage("F2", "M04-S002", { "Erklärung B": "" }),
        frage("F3", "M04-S002", { Richtig: "D" }),
        frage("F4", "M04-S002", { Fragetyp: "Sonstiges" }),
        frage("F5", "M04-S004"),
        frage("F6", "M04-S999"),
        frage("F7", "M04-S002", { "Lernziel-ID": "LZ2" }),
        frage("F8", "M04-S002", { "Lernziel-ID": "LZ9" }),
        frage("F9", "M04-S002", { "Erklärung D": "ohne Option" }),
        frage("F1", "M04-S002"),
        frage("F 10", "M04-S002"),
        frage("F11", "M04-S002", { "Option B": "EINS" }),
        frage("F12", "M04-S002", { "Lernziel-ID": "" }),
      ],
    })
  );
  assert.match(m, /^13 Fehler/);
  assert.match(m, /F12 .*Lernziel-ID fehlt/);
  assert.match(m, /F1 .*Option A, B und C sind Pflicht/);
  assert.match(m, /F2 .*Erklärung fehlt zu Option B/);
  assert.match(m, /F3 .*Richtig muss ein Buchstabe einer gefüllten Option sein \(A, B, C\)/);
  assert.match(m, /F4 .*Fragetyp „Sonstiges“ unbekannt/);
  assert.match(m, /F5 .*keine Lektion \(Art „praxis“\)/);
  assert.match(m, /F6 .*nicht im Tab Stundenplan/);
  assert.match(m, /F7 .*Lernziel LZ2 gehört zu Termin M04-S010/);
  assert.match(m, /F8 .*„LZ9“ steht nicht/);
  assert.match(m, /F9 .*Erklärung D ohne Option D/);
  assert.match(m, /Frage F1: Fragen-ID steht mehrfach/);
  assert.match(m, /F 10 .*Fragen-ID nur aus/);
  assert.match(m, /F11 .*Option „EINS“ steht doppelt/);
});

test("SR-105: Lernziel mit Video, Zeiten in Sekunden oder m:ss", () => {
  const { lernziele } = erstellePruefungen(
    tabs({
      lernziele: [
        lernziel("LZ1", "M04-S002", {
          "YouTube-Link": "https://example.org/v",
          "Start (s)": "1:05",
          "Ende (s)": "130",
          Tabellenbuch: "S. 12",
        }),
      ],
      fragen: [frage("F1")],
    }),
    plan()
  );
  assert.deepEqual(lernziele[0], {
    kennung: "LZ1",
    kurs: "IV|Kurs A",
    kursName: "Kurs A",
    modul: "IV",
    modulReihenfolge: 4,
    woche: 1,
    text: "Ziel LZ1",
    video_url: "https://example.org/v",
    video_start_s: 65,
    video_ende_s: 130,
    tabellenbuch_seite: "S. 12",
  });
  assert.equal(sekunden("1:02:03"), 3723);
  assert.equal(sekunden("1:75"), null);
  assert.equal(sekunden(""), undefined);
});

test("SR-105: Fehler in Lernzielen", () => {
  const m = fehlerVon(
    tabs({
      lernziele: [
        lernziel("LZ1", "M04-S002", { "Start (s)": "10" }),
        lernziel("LZ2", "M04-S002", { "YouTube-Link": "http://example.org" }),
        lernziel("LZ3", "M04-S002", { "YouTube-Link": "https://example.org", "Start (s)": "20", "Ende (s)": "10" }),
        lernziel("LZ4", "M04-S002", { "YouTube-Link": "https://example.org", "Start (s)": "eins" }),
        lernziel("LZ5", "M04-S002", { Lernziel: "" }),
        lernziel("LZ5", "M04-S002"),
        lernziel("LZ0", "M04-S002"),
      ],
      fragen: [frage("F1", "M04-S002", { "Lernziel-ID": "LZ0" })],
    })
  );
  assert.match(m, /^6 Fehler/);
  assert.match(m, /LZ1 .*Start oder Ende ohne YouTube-Link/);
  assert.match(m, /LZ2 .*https:\/\//);
  assert.match(m, /LZ3 .*Ende muss nach dem Start/);
  assert.match(m, /LZ4 .*Sekunden/);
  assert.match(m, /LZ5 .*Termin oder Lernziel leer/);
  assert.match(m, /Lernziel LZ5: Lernziel-ID steht mehrfach/);
});

test("SR-105: Tab Durchgang setzt die Fragenzahl je Kurs", () => {
  const { pruefungen, meldungen } = erstellePruefungen(
    tabs({ durchgang: [z({ Termin: "M04-S003", "Fragen je Durchgang": "2" }), z({ Termin: "M04-S002", "Fragen je Durchgang": "2,0" })] }),
    plan()
  );
  assert.equal(pruefungen.find((p) => p.kursName === "Kurs A").ziehgroesse, 2);
  assert.equal(pruefungen.find((p) => p.kursName === "Kurs B").ziehgroesse, 10);
  assert.ok(!meldungen.some((m) => m.art === "pool klein" && m.text.includes("Kurs A")));

  const m = fehlerVon(
    tabs({
      durchgang: [
        z({ Termin: "M04-S002", "Fragen je Durchgang": "0" }),
        z({ Termin: "M04-S002", "Fragen je Durchgang": "5" }),
        z({ Termin: "M04-S003", "Fragen je Durchgang": "6" }),
      ],
      fragen: [frage("F1")],
    })
  );
  assert.match(m, /^2 Fehler/);
  assert.match(m, /ganze Zahl von 1 bis 100/);
  assert.match(m, /schon 5 \(Termin M04-S002\)/);
  assert.match(
    fehlerVon(tabs({ fragen: [frage("F1")], durchgang: [z({ Termin: "M04-S010", "Fragen je Durchgang": "5" })] })),
    /keine Fragen im Tab Fragen/
  );
});

test("SR-105: Tabs aus der Plan-Excel oder der eigenen Datei", () => {
  const t = tabs();
  assert.equal(waehlePruefungTabs(t, null).quelle, "plan");
  assert.equal(waehlePruefungTabs({ Stundenplan: [] }, t).quelle, "datei");
  assert.throws(() => waehlePruefungTabs({ Fragen: [] }, null), /fehlen die Tabs "Lernziele"/);
  assert.throws(() => waehlePruefungTabs({}, null), /--pruefung-datei/);
  assert.throws(() => waehlePruefungTabs({}, { Fragen: [] }), /In der Datei fehlen/);
});

test("SR-105: leere Zeilen und unbekannte Spalten sind kein Fehler", () => {
  const t = tabs({ fragen: [frage("F1", "M04-S002", { Notiz: "egal" }), z({ "Fragen-ID": "", Frage: " " })] });
  t.Lernziele.push(z({}));
  const { pruefungen } = erstellePruefungen(t, plan());
  assert.equal(pruefungen[0].fragen.length, 1);
});
