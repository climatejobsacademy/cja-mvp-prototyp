// Tests für die Übungsansicht (SR-114, SR-115): Umformen, Standardtexte,
// „Lösung zeigen“, Reihenfolge und Klickpunkt. Ohne Datenbank. `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  STANDARD_FALSCH,
  STANDARD_RICHTIG,
  erklaerungText,
  geschafft,
  naechsteOffene,
  istPunktLoesung,
  istReihenfolgeLoesung,
  istWertLoesung,
  loesungZeigbar,
  prozentPunkt,
  startStation,
  uebungBildPfade,
  uebungenAus,
  verschiebe,
  type UebungZeile,
  // @ts-expect-error TS5097: .ts-Endung für node:test nötig
} from "./uebung.ts";

const L = "lektion-1";

type StationZeile = NonNullable<UebungZeile["stationen"]>[number];

function station(id: string, extra: Partial<StationZeile> = {}): StationZeile {
  return {
    id,
    aufgabe: { text: "Finde den Fehler" },
    versuche: 0,
    fehlversuche: 0,
    zuletzt_richtig: null,
    loesung_gesehen: false,
    ...extra,
  };
}

function zeile(extra: Partial<UebungZeile>): UebungZeile {
  return {
    id: "u",
    format: "reihenfolge",
    titel: "T",
    anleitung: null,
    bild: null,
    bild_alt: null,
    bild_quelle: null,
    stationen: [station("s1")],
    ...extra,
  };
}

test("Standardtext ohne Erklärung, sonst die Erklärung", () => {
  assert.equal(erklaerungText(true, null), STANDARD_RICHTIG);
  assert.equal(erklaerungText(false, "  "), STANDARD_FALSCH);
  assert.equal(
    erklaerungText(false, "Erst freischalten."),
    "Erst freischalten.",
  );
  assert.equal(
    STANDARD_FALSCH,
    "Noch nicht richtig. Versuch es nochmal oder lass dir die Lösung zeigen.",
  );
});

test("Lösung zeigen erst ab dem zweiten Fehlversuch", () => {
  assert.equal(loesungZeigbar(0), false);
  assert.equal(loesungZeigbar(1), false);
  assert.equal(loesungZeigbar(2), true);
});

test("uebungenAus: nur anzeigbare Formate, Fehler im Bild nur mit Bildlink, keine leeren Übungen", () => {
  const links = new Map([[`${L}/a.png`, "https://signiert/a"]]);
  const zeilen = [
    zeile({
      id: "r",
      stationen: [
        station("s1", {
          aufgabe: { schritte: ["B", "A"] },
          versuche: 3,
          fehlversuche: 2,
          zuletzt_richtig: true,
        }),
      ],
    }),
    zeile({
      id: "f",
      format: "fehler",
      bild: "a.png",
      bild_alt: "Schaltschrank",
      bild_quelle: "Foto: AfCJ",
    }),
    zeile({ id: "f2", format: "fehler", bild: "fehlt.png", bild_alt: "x" }),
    zeile({ id: "z", format: "zuordnen" }),
    zeile({ id: "leer", stationen: [] }),
  ];
  const u = uebungenAus(L, zeilen, links);
  assert.deepEqual(
    u.map((x) => x.id),
    ["r", "f"],
  );
  assert.deepEqual(u[0].stationen[0], {
    id: "s1",
    text: null,
    schritte: ["B", "A"],
    versuche: 3,
    fehlversuche: 2,
    zuletztRichtig: true,
    loesungGesehen: false,
    stelle: null,
    geloestMit: null,
  });
  assert.deepEqual(u[1].bild, {
    url: "https://signiert/a",
    alt: "Schaltschrank",
    quelle: "Foto: AfCJ",
  });
  assert.equal(u[1].stationen[0].text, "Finde den Fehler");
});

test("uebungBildPfade: je Lektion, ohne Dubletten, nur anzeigbare Formate", () => {
  const zeilen = [
    zeile({ format: "fehler", bild: "a.png" }),
    zeile({ format: "fehler", bild: "a.png" }),
    zeile({ format: "schaltplan", bild: "b.png", optionen: [{ wert: "Schütz", bild: "k.png" }, { wert: "Taster" }] }),
    zeile({ format: "zuordnen", bild: "z.png" }),
  ];
  assert.deepEqual(uebungBildPfade(L, zeilen), [`${L}/a.png`, `${L}/b.png`, `${L}/k.png`]);
});

test("uebungenAus: Beschriften und Schaltplan mit Stelle, Auswahl, Symbolbild und gelöster Antwort (0084)", () => {
  const links = new Map([
    [`${L}/plan.png`, "https://signiert/plan"],
    [`${L}/k.png`, "https://signiert/k"],
  ]);
  const optionen = [{ wert: "Schütz", bild: "k.png" }, { wert: "Taster", bild: "fehlt.png" }];
  const zeilen = [
    zeile({
      id: "sp",
      format: "schaltplan",
      bild: "plan.png",
      bild_alt: "Schaltplan",
      optionen,
      stationen: [
        station("s1", { aufgabe: { x: 10, y: 20 }, zuletzt_richtig: true, letzte_richtige_antwort: { wert: "Schütz" } }),
        station("s2", { aufgabe: { x: 30 } }),
      ],
    }),
    zeile({ id: "b-ohne-bild", format: "beschriften", optionen, stationen: [station("s3", { aufgabe: { x: 1, y: 1 } })] }),
    zeile({ id: "b-eine-option", format: "beschriften", bild: "plan.png", optionen: [{ wert: "A1" }], stationen: [station("s4", { aufgabe: { x: 1, y: 1 } })] }),
  ];
  const u = uebungenAus(L, zeilen, links);
  assert.deepEqual(u.map((x) => x.id), ["sp"]);
  assert.deepEqual(u[0].optionen, [
    { wert: "Schütz", bild: { url: "https://signiert/k", alt: "", quelle: null } },
    { wert: "Taster", bild: null },
  ]);
  assert.equal(u[0].stationen.length, 1, "Station ohne gültige Stelle fällt weg");
  assert.deepEqual(u[0].stationen[0].stelle, { x: 10, y: 20 });
  assert.equal(u[0].stationen[0].geloestMit, "Schütz");
  assert.equal(u[0].stationen[0].text, null);
});

test("startStation und geschafft", () => {
  const s = [
    { zuletztRichtig: true },
    { zuletztRichtig: false },
    { zuletztRichtig: null },
  ];
  assert.equal(startStation(s), 1);
  assert.equal(startStation([{ zuletztRichtig: true }]), 0);
  assert.equal(geschafft(s), 1);
});

test("naechsteOffene: überspringt gelöste Stationen", () => {
  const s = [
    { zuletztRichtig: false },
    { zuletztRichtig: true },
    { zuletztRichtig: null },
  ];
  assert.equal(naechsteOffene(s, 0), 2);
  assert.equal(naechsteOffene(s, 2), -1);
});

test("verschiebe: tauscht mit dem Nachbarn, am Rand unverändert", () => {
  assert.deepEqual(verschiebe(["a", "b", "c"], 1, -1), ["b", "a", "c"]);
  assert.deepEqual(verschiebe(["a", "b", "c"], 1, 1), ["a", "c", "b"]);
  const l = ["a", "b"];
  assert.equal(verschiebe(l, 0, -1), l);
  assert.equal(verschiebe(l, 1, 1), l);
});

test("prozentPunkt: relativ zur Bildfläche, begrenzt und gerundet", () => {
  const f = { left: 100, top: 50, width: 200, height: 100 };
  assert.deepEqual(prozentPunkt(150, 75, f), { x: 25, y: 25 });
  assert.deepEqual(prozentPunkt(0, 500, f), { x: 0, y: 100 });
  assert.deepEqual(prozentPunkt(133.33, 50, f), { x: 16.7, y: 0 });
  assert.deepEqual(
    prozentPunkt(1, 1, { left: 0, top: 0, width: 0, height: 0 }),
    { x: 50, y: 50 },
  );
});

test("Lösungsformen erkennen", () => {
  assert.equal(istWertLoesung({ wert: "A1" }), true);
  assert.equal(istWertLoesung({ wert: 1 }), false);
  assert.equal(istReihenfolgeLoesung({ reihenfolge: ["a"] }), true);
  assert.equal(istReihenfolgeLoesung({ x: 1 }), false);
  assert.equal(istPunktLoesung({ x: 1, y: 2, r: 8 }), true);
  assert.equal(istPunktLoesung({ x: 1, y: 2 }), false);
});
