// Tests für das Seitenpanel der Programmseite (SR-14; geöffnet über "Inhalte ansehen", SR-111). Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { panelWochen, themenDieserWoche, wochenTitel } from "./programm-inhalte.ts";

const lektion = (id: string, contentType: string, status = "offen") => ({ id, name: `Lektion ${id}`, contentType, status });
const gruppen = [
  {
    id: "w1",
    name: "Woche 1 – Theorie (online), 28.09.–02.10.2026",
    modulId: "m1",
    wochentyp: "theorie",
    lage: "online",
    courses: [{ id: "k1", name: "Grundlagen", lessons: [lektion("l1", "live"), lektion("s1", "scorm", "abgeschlossen")] }],
    praxisTypen: [],
  },
  {
    id: "w2",
    name: "Woche 2 – Theorie (online), 05.–09.10.2026",
    modulId: "m1",
    wochentyp: "theorie",
    lage: "praesenz",
    courses: [
      { id: "k2", name: "Teil 1", lessons: [lektion("l2", "live"), lektion("s2", "scorm", "abgeschlossen")] },
      { id: "k3", name: "Teil 2", lessons: [lektion("l3", "live"), lektion("s3", "scorm")] },
    ],
    praxisTypen: [{ id: "p1", titel: "Montage Außeneinheit", beschreibung: null, vorbereitungText: null, fieldJobId: "f1" }],
  },
];
const theorie = (lessonId: string, live: { id: string; start: string; ende: string } | null) => ({
  kind: "theorie",
  scheduleEntryId: `e-${lessonId}`,
  lessonId,
  art: live ? "live" : "asynchron",
  titel: "",
  contentType: "kurs",
  unitProgressStatus: null,
  liveSession: live ? { ...live, datum: "", joinLink: "https://raum.example" } : null,
});
const plan = [
  { datum: "2026-09-28", istPraxistag: false, feld: [], theorie: [theorie("l1", { id: "ls1", start: "09:00:00", ende: "12:00:00" })], anwesend: new Set(["ls1"]) },
  { datum: "2026-10-06", istPraxistag: false, feld: [], theorie: [theorie("l2", { id: "ls2", start: "09:00:00", ende: "12:00:00" })], anwesend: new Set() },
  {
    datum: "2026-10-07",
    istPraxistag: true,
    feld: [{ kind: "feld", scheduleEntryId: "ef", fieldJobId: "f1", titel: "", beschreibung: null, bildOderIcon: null, standort: null, status: "durchgeführt" }],
    theorie: [],
    anwesend: new Set(),
  },
  { datum: "2026-10-09", istPraxistag: false, feld: [], theorie: [theorie("l3", { id: "ls3", start: "13:00:00", ende: "16:00:00" })], anwesend: new Set() },
];

test("Status: Live nur mit Anwesenheit erledigt, heute, Praxis durchgeführt", () => {
  const [w1, w2] = panelWochen(gruppen as never, plan as never, "2026-10-09", "2026-10-09T10:00:00", true, true);
  assert.equal(w1.erledigt, 2);
  assert.equal(w1.lektionen, 2);
  const [teil1, teil2, praxis] = w2.themen;
  assert.equal(teil1.lektionen[0].status, "offen"); // Live vorbei, Anwesenheit nicht bestätigt
  assert.equal(teil1.erledigt, 1);
  assert.equal(teil2.lektionen[0].status, "heute");
  assert.equal(teil2.lektionen[0].meta, "Heute, 13:00");
  assert.equal(teil2.lektionen[0].href, "https://raum.example"); // läuft noch → Live-Raum
  assert.equal(teil2.lektionen[0].extern, true);
  assert.equal(praxis.titel, "Praxistag");
  assert.equal(praxis.lektionen[0].status, "erledigt");
  assert.equal(praxis.lektionen[0].href, "/praxistag/f1?von=programm");
});

test("Aufgeklappt: aktuelle Woche und Thema mit heutiger Lektion", () => {
  const w = panelWochen(gruppen as never, plan as never, "2026-10-09", "2026-10-09T10:00:00", true);
  assert.deepEqual(w.map((x) => [x.aktuell, x.offen]), [[false, false], [true, true]]);
  assert.deepEqual(w[1].themen.map((t) => t.offen), [false, true, false]);
});

test("Anderes Modul: erste Woche auf; nach Ende Lektionsseite statt Live-Raum", () => {
  const w = panelWochen(gruppen as never, plan as never, "2026-10-09", "2026-10-09T17:00:00", false);
  assert.deepEqual(w.map((x) => x.offen), [true, false]);
  assert.equal(w[1].themen[1].lektionen[0].href, "/content/l3");
});

test("Wochentitel aus Nummer im Modul, Typ und Lage -- ohne Datum aus dem Namen", () => {
  const w = panelWochen(gruppen as never, plan as never, "2026-10-09", "2026-10-09T10:00:00", true);
  assert.deepEqual(
    w.map((x) => x.titel),
    ["Woche 1 · Theorie · online", "Woche 2 · Theorie · Präsenz"]
  );
  assert.equal(wochenTitel(4, "praxis", "betrieb"), "Woche 4 · Praxis · am Praxisort");
  assert.equal(wochenTitel(1, null, null), "Woche 1");
});

test("Woche ohne Termine im Plan ist nicht \"Diese Woche\"; ohne Wochen leer", () => {
  const w = panelWochen(gruppen as never, [] as never, "2026-10-09", "2026-10-09T10:00:00", true);
  assert.deepEqual(w.map((x) => [x.aktuell, x.offen]), [[false, true], [false, false]]);
  assert.deepEqual(panelWochen([], [] as never, "2026-10-09", "2026-10-09T10:00:00", true), []);
});

test("Praxisaufgabe ohne Link, wenn der Schalter aus ist", () => {
  const [, w2] = panelWochen(gruppen as never, plan as never, "2026-10-09", "2026-10-09T10:00:00", true, false);
  const praxis = w2.themen.find((t) => t.titel === "Praxistag");
  assert.equal(praxis?.lektionen[0].href, null);
});

test("Mehrtägiger Praxisauftrag: eine Zeile mit allen Tagen, erledigt erst nach dem letzten Tag", () => {
  const tage = ["2026-10-19", "2026-10-20", "2026-10-21", "2026-10-22", "2026-10-23"];
  const woche = {
    ...gruppen[0],
    id: "w4",
    courses: [],
    praxisTypen: [
      {
        id: "pA4",
        titel: "Große Messplatine",
        beschreibung: null,
        vorbereitungText: null,
        fieldJobId: "j3",
        praxistage: tage.map((datum, i) => ({ datum, durchgefuehrt: i < 2 })),
      },
    ],
  };
  const [w] = panelWochen([woche] as never, [] as never, "2026-10-21", "2026-10-21T10:00:00", true, true);
  const zeile = w.themen[0].lektionen[0];
  assert.equal(zeile.meta, "5 Praxistage, 19.10. – 23.10. · 2 von 5 erledigt");
  assert.equal(zeile.status, "heute");
  assert.equal(w.aktuell, true);
  assert.equal(zeile.href, "/praxistag/j3?von=programm");
});

test("SR-120/121: Praxistage mit Zuweisung als eigene Gruppe, „Praxistag“ bis zur Zuweisung, dann Auftragstitel", () => {
  const tag = { id: "pt", start: "08:00:00", ende: "17:00:00", standort: "Werkstatt", labor: false, zuweisung: true, trainerIds: [] };
  const praxisPlan = [
    { datum: "2027-01-18", istPraxistag: true, feld: [], theorie: [], anwesend: new Set(), praxistag: { ...tag, datum: "2027-01-18" } },
    {
      datum: "2027-01-19",
      istPraxistag: true,
      feld: [{ kind: "feld", scheduleEntryId: "e1", fieldJobId: "j1", titel: "Zählerplatz", status: "geplant", phase: "abgeschlossen", labor: false }],
      theorie: [],
      anwesend: new Set(),
      praxistag: { ...tag, datum: "2027-01-19" },
    },
    { datum: "2027-01-25", istPraxistag: true, feld: [], theorie: [], anwesend: new Set(), praxistag: { ...tag, datum: "2027-01-25" } },
    // Plan-Modul: kein Teil der Gruppe
    { datum: "2027-01-26", istPraxistag: true, feld: [], theorie: [], anwesend: new Set(), praxistag: { ...tag, datum: "2027-01-26", zuweisung: false } },
  ];
  const wochen = panelWochen([] as never, praxisPlan as never, "2027-01-18", "2027-01-18T09:00:00", true, true);
  assert.equal(wochen.length, 1);
  const [gruppe] = wochen;
  assert.equal(gruppe.titel, "Praxistage · vor Ort");
  assert.equal(gruppe.lektionen, 3);
  assert.equal(gruppe.themen.length, 2);
  const [leer, zugewiesen] = gruppe.themen[0].lektionen;
  assert.equal(leer.label, "Praxistag");
  assert.equal(leer.status, "heute");
  assert.match(leer.meta ?? "", /08:00 · Werkstatt$/);
  assert.equal(leer.href, "/praxistag/tag/2027-01-18");
  assert.equal(zugewiesen.label, "Zählerplatz");
  assert.equal(zugewiesen.status, "erledigt");
  assert.equal(gruppe.offen, true);
});

test("SR-14: „Diese Woche“ nach Terminen, zugewiesene Praxisaufträge nur einmal", () => {
  const l = (id: string, tage: string[], status = "offen") => ({ id, typ: "live", label: id, meta: null, status, href: null, extern: false, tage });
  const thema = (id: string, lektionen: unknown[]) => ({ id, titel: id, lektionen, erledigt: 0, offen: false });
  const wochen = [
    {
      themen: [
        thema("kurs", [l("live", ["2027-01-19"], "erledigt"), l("selbst", [])]),
        thema("spaeter", [l("live2", ["2027-01-26"]), l("selbst2", [])]),
        thema("ohne-termin", [l("selbst3", [])]),
        // Pool: j1 am 19.01. zugewiesen, j2 nicht zugewiesen; j3 fest im Plan am 21.01.
        thema("praxis-w1", [l("j1", ["2027-01-19"]), l("j2", []), l("j3", ["2027-01-21"])]),
      ],
    },
    { themen: [thema("praxistage-2027-01-18", [l("praxistag-2027-01-19", ["2027-01-19"])]), thema("praxistage-2027-01-25", [l("praxistag-2027-01-25", ["2027-01-25"])])] },
  ];
  const themen = themenDieserWoche(wochen as never, "2027-01-20");
  assert.deepEqual(
    themen.map((t) => [t.id, t.lektionen.map((x) => x.id), t.erledigt]),
    [
      ["kurs", ["live", "selbst"], 1],
      ["praxis-w1", ["j3"], 0],
      ["praxistage-2027-01-18", ["praxistag-2027-01-19"], 0],
    ]
  );
  assert.deepEqual(themenDieserWoche(wochen as never, "2027-02-10"), []);
});
