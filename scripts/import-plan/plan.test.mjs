// Tests für scripts/import-plan/plan.mjs mit einer kleinen, erfundenen
// Importvorlage (keine echten Daten, keine Namen aus der Excel).
// Ausführen: node --test scripts/import-plan/plan.test.mjs

import assert from "node:assert/strict";
import { test } from "node:test";

import { datumIso, erstellePlan } from "./plan.mjs";

function vorlage() {
  return {
    Module: [{ Modul: "II", Titel: "Testmodul", Reihenfolge: "2.0" }],
    Kompetenzen: [
      { "Kürzel": "M02-K01", "Bisheriges Kürzel": "M2.01", Kurztitel: "Kompetenz A", Modul: "II", "Reihenfolge im Modul": "1.0" },
    ],
    Teilschritte: [
      { Kennung: "M02-K01-T01", "Kompetenz-Kürzel": "M02-K01", Modul: "II", "Reihenfolge in Kompetenz": "1.0", Titel: "Theorie mit Tag", Typ: "theoretisch", Theorietag: "T01", "Aufträge": "M02-A01" },
      { Kennung: "M02-K01-T02", "Kompetenz-Kürzel": "M02-K01", Modul: "II", "Reihenfolge in Kompetenz": "2.0", Titel: "Praxis mit Auftrag", Typ: "praktisch", Theorietag: "T01", "Aufträge": "M02-A01, M02-A02" },
      { Kennung: "M02-K01-T03", "Kompetenz-Kürzel": "M02-K01", Modul: "II", "Reihenfolge in Kompetenz": "3.0", Titel: "Theorie nur an Auftrag", Typ: "theoretisch", Theorietag: "", "Aufträge": "M02-A02" },
    ],
    "Aufträge": [
      { Nummer: "M02-A01", Titel: "Auftrag 1", Modul: "II", "Teilschritte (Kennungen)": "M02-K01-T01, M02-K01-T02" },
      { Nummer: "M02-A02", Titel: "Auftrag 2", Modul: "II", "Teilschritte (Kennungen)": "M02-K01-T02, M02-K01-T03" },
      { Nummer: "M02-A03", Titel: "Auftrag 3", Modul: "II", "Teilschritte (Kennungen)": "" },
    ],
    Stundenplan: [
      { Kennung: "M02-S001", Datum: "02.11.2026", Modul: "II", "Woche im Modul": "1.0", "Theorie/Praxis": "Theorie", "online/Präsenz": "online", von: "08:00", bis: "12:00", Kurstitel: "Deutsch/Fachdeutsch", Ort: "online" },
      { Kennung: "M02-S002", Datum: "02.11.2026", Modul: "II", "Woche im Modul": "1.0", "Theorie/Praxis": "Theorie", "online/Präsenz": "online", von: "13:00", bis: "17:00", Kurstitel: "Kurs", Thema: "Thema X", Theorietag: "T01", "Trainer:in": "Erste", Ort: "online" },
      { Kennung: "M02-S003", Datum: "03.11.2026", Modul: "II", "Woche im Modul": "1.0", "Theorie/Praxis": "Theorie", "online/Präsenz": "online", von: "13:00", bis: "17:00", Kurstitel: "Kurs", Thema: "Thema X", Theorietag: "T01", "Trainer:in": "Erste" },
      { Kennung: "M02-S004", Datum: "09.11.2026", Modul: "II", "Woche im Modul": "2.0", "Theorie/Praxis": "Praxis", "online/Präsenz": "Präsenz", von: "08:00", bis: "17:00", Kurstitel: "Block", Auftragsnummer: "M02-A01, M02-A02, M02-A03", "Trainer:in": "Zweite, Erste" },
      { Kennung: "M02-S005", Datum: "10.11.2026", Modul: "II", "Woche im Modul": "2.0", "Theorie/Praxis": "Praxis", "online/Präsenz": "Präsenz", von: "08:00", bis: "17:00", Kurstitel: "Block", Auftragsnummer: "M02-A01, M02-A02, M02-A03", "Trainer:in": "Zweite, Erste" },
      { Kennung: "M02-S006", Datum: "", Modul: "II", "Woche im Modul": "2.0", "Theorie/Praxis": "Praxis", "online/Präsenz": "Präsenz", von: "08:00", bis: "17:00", Kurstitel: "Block", Auftragsnummer: "M02-A01" },
      { Kennung: "M03-S001", Datum: "30.11.2026", Modul: "III", "Woche im Modul": "1.0", "Theorie/Praxis": "Theorie", "online/Präsenz": "online", Kurstitel: "Anderes" },
    ],
    Trainer: [
      { Kennung: "TR-01", Anzeigename: "Erste" },
      { Kennung: "TR-02", Anzeigename: "Zweite" },
      { Kennung: "TR-03", Anzeigename: "Dritte" },
    ],
  };
}

test("datumIso", () => {
  assert.equal(datumIso("02.11.2026"), "2026-11-02");
  assert.equal(datumIso("2.11.2026"), null);
  assert.equal(datumIso(""), null);
});

test("Typ-Regel: theoretisch nur an Lektionen, praktisch nur an Aufträge", () => {
  const plan = erstellePlan(vorlage(), { module: ["II"] });
  assert.deepEqual(
    plan.auftragZuordnungen.map((z) => `${z.teilschritt}>${z.auftrag}`).sort(),
    ["M02-K01-T02>M02-A01", "M02-K01-T02>M02-A02"]
  );
  assert.ok(plan.lektionZuordnungen.every((z) => z.teilschritt === "M02-K01-T01"));
  assert.deepEqual(
    plan.analyse.typregel.theoretischAnAuftrag.map((z) => `${z.teilschritt}>${z.auftrag}`),
    ["M02-K01-T01>M02-A01", "M02-K01-T03>M02-A02"]
  );
  assert.deepEqual(plan.analyse.typregel.praktischAnTheorietag, [{ teilschritt: "M02-K01-T02", theorietag: "M02-T01" }]);
  assert.deepEqual(plan.analyse.ohneZuordnung.map((o) => o.teilschritt), ["M02-K01-T03"]);
});

test("Gleicher Kurs zweimal im Modul: Teil 1 und Teil 2, Theorietag an beide", () => {
  const plan = erstellePlan(vorlage(), { module: ["II"] });
  assert.deepEqual(plan.kurse.map((k) => k.name), ["Kurs (Thema X) – Teil 1", "Kurs (Thema X) – Teil 2"]);
  assert.deepEqual(plan.kurse.map((k) => k.lektion), ["Kurs – Teil 1", "Kurs – Teil 2"]);
  assert.equal(plan.lektionZuordnungen.length, 2);
});

test("Eine Trainer:in je Termin, nur benutzte werden angelegt", () => {
  const plan = erstellePlan(vorlage(), { module: ["II"] });
  const praxis = plan.termine.filter((t) => t.art === "praxis");
  assert.ok(praxis.every((t) => t.trainer === "TR-02"));
  assert.deepEqual(plan.trainer.map((t) => t.kennung), ["TR-01", "TR-02"]);
});

test("SR-13, SR-64: mehrere Aufträge an einem Tag im Zeitslot, Reihenfolge wie in der Spalte", () => {
  const plan = erstellePlan(vorlage(), { module: ["II"] });
  const praxis = plan.termine.filter((t) => t.art === "praxis");
  assert.deepEqual(praxis.map((t) => [t.datum, t.auftraege, t.start, t.ende]), [
    ["2026-11-09", ["M02-A01", "M02-A02", "M02-A03"], "08:00", "17:00"],
    ["2026-11-10", ["M02-A01", "M02-A02", "M02-A03"], "08:00", "17:00"],
  ]);
  assert.ok(!plan.meldungen.some((m) => m.art === "praxisblock"));
});

test("SR-78: zweite Trainer:in an Praxistagen nur zur Anzeige", () => {
  const plan = erstellePlan(vorlage(), { module: ["II"] });
  const praxis = plan.termine.filter((t) => t.art === "praxis");
  assert.ok(praxis.every((t) => t.trainer === "TR-02" && t.trainer2 === "TR-01"));
  assert.ok(plan.termine.filter((t) => t.art !== "praxis").every((t) => !t.trainer2));
});

test("SR-94: Termintyp Labor macht die Aufträge zu Labortagen", () => {
  const v = vorlage();
  v.Stundenplan[3]["Theorie/Praxis"] = "Labor";
  v.Stundenplan[4]["Theorie/Praxis"] = "Labor";
  const plan = erstellePlan(v, { module: ["II"] });
  assert.ok(plan.termine.filter((t) => t.art === "praxis").every((t) => t.labor === true));
  assert.ok(plan.auftraege.every((a) => a.labor === true));
  v.Stundenplan[4]["Theorie/Praxis"] = "Praxis";
  assert.throws(() => erstellePlan(v, { module: ["II"] }), /Praxis- und an Labor-Terminen/);
});

test("Ohne Datum und außerhalb des Umfangs: übersprungen und gemeldet", () => {
  const plan = erstellePlan(vorlage(), { module: ["II"] });
  assert.ok(!plan.termine.some((t) => t.kennung === "M02-S006" || t.kennung === "M03-S001"));
  assert.ok(plan.meldungen.some((m) => m.art === "ohne-datum" && m.text.startsWith("M02-S006")));
  assert.ok(plan.meldungen.some((m) => m.art === "ausser-umfang" && m.text.startsWith("Modul III")));
});

test("Deutsch/Fachdeutsch wird Begleitkurs, Woche bekommt Typ und Lage", () => {
  const plan = erstellePlan(vorlage(), { module: ["II"] });
  assert.deepEqual(plan.begleitkurse, ["Deutsch/Fachdeutsch"]);
  assert.deepEqual(plan.wochen, [
    { modul: "II", nummer: 1, wochentyp: "theorie", lage: "online" },
    { modul: "II", nummer: 2, wochentyp: "praxis", lage: "praesenz" },
  ]);
});

test("Unbekannter Typ bricht ab", () => {
  const v = vorlage();
  v.Teilschritte[0].Typ = "gemischt";
  assert.throws(() => erstellePlan(v, { module: ["II"] }), /weder theoretisch noch praktisch/);
});

test("Option ohnePraxis: Praxistermine des Moduls entfallen, Aufträge bleiben", () => {
  const plan = erstellePlan(vorlage(), { module: ["II"], ohnePraxis: ["II"] });
  assert.ok(!plan.termine.some((t) => t.art === "praxis"));
  assert.equal(plan.auftraege.length, 3);
  assert.ok(plan.meldungen.some((m) => m.art === "ohne-praxis"));
  assert.ok(!plan.meldungen.some((m) => m.art === "praxisblock"));
});

test("Option zuweisung: Praxistage ohne Aufträge, Labortage behalten feste Aufträge (SR-120)", () => {
  const v = vorlage();
  v.Stundenplan[3].Auftragsnummer = "M02-A01, M02-A02";
  v.Stundenplan[4]["Theorie/Praxis"] = "Labor";
  v.Stundenplan[4].Auftragsnummer = "M02-A03";
  const plan = erstellePlan(v, { module: ["II"], zuweisung: ["II"] });
  const praxis = plan.termine.filter((t) => t.art === "praxis");
  const tag = praxis.find((t) => t.kennung === "M02-S004");
  assert.equal(tag.zuweisung, true);
  assert.deepEqual(tag.auftraege, []);
  assert.equal(tag.trainer2 !== undefined, true);
  const labor = praxis.find((t) => t.kennung === "M02-S005");
  assert.equal(labor.zuweisung, false);
  assert.equal(labor.labor, true);
  assert.deepEqual(labor.auftraege, ["M02-A03"]);
  assert.deepEqual(plan.zuweisung, ["II"]);
  assert.ok(plan.meldungen.some((m) => m.art === "zuweisung" && m.text.startsWith("M02-S004")));
  assert.equal(plan.auftraege.length, 3);
});

test("Ohne Option zuweisung bleiben die Aufträge fest", () => {
  const plan = erstellePlan(vorlage(), { module: ["II"] });
  assert.ok(plan.termine.filter((t) => t.art === "praxis").every((t) => !t.zuweisung && t.auftraege.length));
  assert.deepEqual(plan.zuweisung, []);
});

test("Option zuweisung außerhalb des Umfangs wird gemeldet", () => {
  const plan = erstellePlan(vorlage(), { module: ["II"], zuweisung: ["IV"] });
  assert.deepEqual(plan.zuweisung, []);
  assert.ok(plan.meldungen.some((m) => m.art === "zuweisung" && m.text.includes("IV")));
});

test("Kann-Satz wird übernommen", () => {
  const v = vorlage();
  v.Kompetenzen[0]["Titel (Kann …)"] = "Kann etwas.";
  assert.equal(erstellePlan(v, { module: ["II"] }).kompetenzen[0].kannSatz, "Kann etwas.");
});

test("Team-Termine werden gelistet, 'prüfen' in Offen als offen gemeldet, Liste nicht importiert", () => {
  const v = vorlage();
  v.Trainer[1].Anzeigename = "Zweite & Dritte";
  v.Stundenplan[3]["Trainer:in"] = "Zweite & Dritte";
  v.Stundenplan[1].Offen = "Fehlt: SCORM. Zuordnung prüfen.";
  v.Module[0].Modulabschluss = "Test";
  const plan = erstellePlan(v, { module: ["II"] });
  assert.ok(plan.meldungen.some((m) => m.art === "trainer-team" && m.text.includes("M02-S004")));
  assert.ok(plan.meldungen.some((m) => m.art === "offen" && m.text.startsWith("M02-S002")));
  assert.ok(plan.analyse.nichtImportiert.some((z) => z.startsWith("Modulabschluss Modul II")));
  assert.equal(plan.termine.find((t) => t.kennung === "M02-S004").trainer, "TR-02");
});

test("Theorietage M1: Daten je Foliensatz an der Modul-I-Zuordnung", () => {
  const v = vorlage();
  v.Module.push({ Modul: "I", Titel: "Modul I", Reihenfolge: "1.0" });
  v.Kompetenzen.push({ "Kürzel": "M01-K01", Kurztitel: "K", Modul: "I", "Reihenfolge im Modul": "1.0" });
  v.Teilschritte.push({ Kennung: "M01-K01-T01", "Kompetenz-Kürzel": "M01-K01", Modul: "I", "Reihenfolge in Kompetenz": "1.0", Titel: "T", Typ: "theoretisch", Theorietag: "M01-T11" });
  v["Theorietage M1"] = [{ Kennung: "M01-T11", "Datum Lektion": "08.10.2026, 09.10.2026" }];
  const z = erstellePlan(v, { module: ["I", "II"] }).lektionZuordnungen.find((x) => x.teilschritt === "M01-K01-T01");
  assert.deepEqual(z.daten, ["2026-10-08", "2026-10-09"]);
});

test("Sondertermine (0087): Prüfung, Feiertag, Puffertag, Veranstaltung", () => {
  const v = vorlage();
  v.Stundenplan.push(
    { Kennung: "M02-S010", Datum: "04.11.2026", Modul: "II", "Woche im Modul": "1.0", "Theorie/Praxis": "Feiertag", Kurstitel: "Feiertag A (regional)" },
    { Kennung: "M02-S011", Datum: "05.11.2026", Modul: "II", "Woche im Modul": "1.0", "Theorie/Praxis": "Puffertag", "online/Präsenz": "online", Kurstitel: "Puffertag" },
    { Kennung: "M02-S012", Datum: "13.11.2026", Modul: "II", "Woche im Modul": "2.0", "Theorie/Praxis": "Prüfung", "online/Präsenz": "Präsenz", von: "08:00", bis: "17:00", Kurstitel: "Test Modul II", Thema: "Schriftlich, Praktisch" },
    { Kennung: "M02-S013", Datum: "14.11.2026", Modul: "II", "Woche im Modul": "2.0", "Theorie/Praxis": "Veranstaltung", "online/Präsenz": "Präsenz", von: "10:00", Kurstitel: "Feier" },
    { Kennung: "M02-S014", Datum: "15.11.2026", Modul: "II", "Woche im Modul": "2.0", "Theorie/Praxis": "Prüfung", Kurstitel: "" }
  );
  const plan = erstellePlan(v, { module: ["II"] });
  assert.deepEqual(plan.sondertermine, [
    { kennung: "M02-S010", datum: "2026-11-04", art: "feiertag", titel: "Feiertag A (regional)", thema: null, start: null, ende: null, ort: null },
    { kennung: "M02-S011", datum: "2026-11-05", art: "puffertag", titel: "Puffertag", thema: null, start: null, ende: null, ort: "online" },
    { kennung: "M02-S012", datum: "2026-11-13", art: "pruefung", titel: "Test Modul II", thema: "Schriftlich, Praktisch", start: "08:00", ende: "17:00", ort: "Präsenz" },
    { kennung: "M02-S013", datum: "2026-11-14", art: "veranstaltung", titel: "Feier", thema: null, start: null, ende: null, ort: "Präsenz" },
  ]);
  assert.ok(!plan.termine.some((t) => /^M02-S01[0-4]$/.test(t.kennung)), "Sondertermine sind keine Live- oder Praxistermine");
  assert.ok(plan.meldungen.some((m) => m.text.includes("M02-S013") && m.text.includes("ganztägig")));
  assert.ok(plan.meldungen.some((m) => m.text.includes("M02-S014") && m.text.includes("Kurstitel fehlt")));
  assert.ok(!plan.meldungen.some((m) => m.art === "termintyp"));
  assert.equal(plan.wochen.length, 2, "Sondertermine ändern die Wochen nicht");
});

test("Sondertermine: leere Zellen werden null, nicht leerer Text (0087-Check)", () => {
  const v = vorlage();
  v.Stundenplan.push({ Kennung: "M02-S010", Datum: "04.11.2026", Modul: "II", "Woche im Modul": "1.0", "Theorie/Praxis": "Feiertag", "online/Präsenz": "", Ort: " ", Thema: "", Kurstitel: "Feiertag A" });
  const [s] = erstellePlan(v, { module: ["II"] }).sondertermine;
  assert.equal(s.ort, null);
  assert.equal(s.thema, null);
});
