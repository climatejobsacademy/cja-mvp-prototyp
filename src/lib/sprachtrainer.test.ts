// Tests für den Sprachtrainer (SR-101, umgeschrieben 02.12.2026). Ohne
// Datenbank, mit erfundenen Wörtern. Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  datumParam,
  druckListe,
  filterAus,
  filterOptionen,
  gefiltert,
  gemischt,
  sortierWort,
  sprachtrainerHref,
  trainerVokabeln,
  woerterText,
  type TrainerVokabel,
  type WarmupKarte,
  // @ts-expect-error TS5097: .ts-Endung für node:test nötig
} from "./sprachtrainer.ts";

const k = (warmupId: string, vokabelId: string, wort: string, bild: WarmupKarte["bild"] = null): WarmupKarte => ({
  warmupId,
  vokabelId,
  wort,
  erklaerung: `Erklärung ${wort}`,
  beispiel: `Beispiel ${wort}`,
  bild,
});

// Mo 04.01.2027 und Di 05.01.2027 in Woche 1, Mo 11.01.2027 in Woche 2.
const TAGE = new Map([
  ["w1", ["2027-01-04"]],
  ["w2", ["2027-01-05"]],
  ["w3", ["2027-01-11"]],
]);

const woerter = (l: TrainerVokabel[]) => l.map((v) => v.wort);

test("SR-101 Sprachtrainer: jedes Wort einmal, mit allen Tagen seiner Warm-ups; Warm-ups ohne Tag fallen weg", () => {
  const liste = trainerVokabeln(TAGE, [
    k("w1", "v1", "die Spule"),
    k("w3", "v1", "die Spule", { url: "u", alt: "a" }),
    k("w2", "v2", "der Anker"),
    k("w9", "v3", "ohne Tag"),
  ]);
  assert.deepEqual(woerter(liste), ["die Spule", "der Anker"]);
  assert.deepEqual(liste[0].tage, ["2027-01-04", "2027-01-11"]);
  assert.deepEqual(liste[0].bild, { url: "u", alt: "a" });
});

test("SR-101 Sprachtrainer: Bildquelle kommt mit dem Bild auf die Karte (ergänzt 03.12.2026)", () => {
  const liste = trainerVokabeln(TAGE, [k("w1", "v1", "die Spule", { url: "u", alt: "a", quelle: "Foto: X, CC BY-SA 4.0" })]);
  assert.equal(liste[0].bild?.quelle, "Foto: X, CC BY-SA 4.0");
});

test("SR-101 Sprachtrainer: Filter nach Woche und Tag, ohne Filter alle Wörter", () => {
  const liste = trainerVokabeln(TAGE, [k("w1", "v1", "eins"), k("w2", "v2", "zwei"), k("w3", "v3", "drei")]);
  assert.equal(gefiltert(liste, { art: "alle" }).length, 3);
  assert.deepEqual(woerter(gefiltert(liste, { art: "woche", montag: "2027-01-04" })), ["eins", "zwei"]);
  assert.deepEqual(woerter(gefiltert(liste, { art: "woche", montag: "2027-01-11" })), ["drei"]);
  assert.deepEqual(woerter(gefiltert(liste, { art: "tag", datum: "2027-01-05" })), ["zwei"]);
  assert.deepEqual(filterOptionen(liste), {
    wochen: ["2027-01-04", "2027-01-11"],
    tage: ["2027-01-04", "2027-01-05", "2027-01-11"],
  });
});

test("SR-101 Sprachtrainer: Filter aus Parametern, Tag geht vor, Woche auf Montag", () => {
  assert.deepEqual(filterAus(undefined, undefined), { art: "alle" });
  assert.deepEqual(filterAus(undefined, "2027-01-07"), {
    art: "woche",
    montag: "2027-01-04",
  });
  assert.deepEqual(filterAus("2027-01-05", "2027-01-11"), {
    art: "tag",
    datum: "2027-01-05",
  });
  assert.deepEqual(filterAus("05.01.2027", ["x"]), { art: "alle" });
  assert.equal(datumParam("2027-13-45"), null);
});

test("SR-101 Sprachtrainer: Mischen ändert nur die Reihenfolge, nicht die Eingabe", () => {
  const ein = [1, 2, 3, 4, 5];
  let i = 0;
  const folge = [0.1, 0.9, 0.5, 0.3];
  const aus = gemischt(ein, () => folge[i++ % folge.length]);
  assert.deepEqual(ein, [1, 2, 3, 4, 5]);
  assert.deepEqual([...aus].sort(), [1, 2, 3, 4, 5]);
  assert.notDeepEqual(aus, ein);
  assert.deepEqual(gemischt([], Math.random), []);
});

test("SR-101 Sprachtrainer: Druckliste alphabetisch ohne Artikel, jedes Wort einmal, ohne Bild", () => {
  const e = (wort: string, erklaerung = "E") => ({
    wort,
    erklaerung,
    beispiel: " B ",
  });
  const liste = druckListe([e("der Wechselrichter"), e("die Diode", "erste"), e("Die  Diode ", "zweite"), e("das Amperemeter"), e("  ")]);
  assert.deepEqual(
    liste.map((x: { wort: string }) => x.wort),
    ["das Amperemeter", "die Diode", "der Wechselrichter"]
  );
  assert.equal(liste[1].erklaerung, "erste");
  assert.equal(liste[0].beispiel, "B");
  assert.equal(Object.hasOwn(liste[0], "bild"), false);
  assert.equal(sortierWort("die Diode"), "Diode");
  assert.equal(sortierWort("Dieselgenerator"), "Dieselgenerator");
});

test("SR-101 Sprachtrainer: Adressen und Wortzahl", () => {
  assert.equal(sprachtrainerHref("m1"), "/fachsprache/sprachtrainer?modul=m1");
  assert.equal(sprachtrainerHref("m1", { art: "woche", montag: "2027-01-04" }), "/fachsprache/sprachtrainer?modul=m1&woche=2027-01-04");
  assert.equal(
    sprachtrainerHref("m1", { art: "tag", datum: "2027-01-05" }, "liste"),
    "/fachsprache/sprachtrainer/liste?modul=m1&tag=2027-01-05"
  );
  assert.equal(woerterText(1), "1 Wort");
  assert.equal(woerterText(12), "12 Wörter");
});
