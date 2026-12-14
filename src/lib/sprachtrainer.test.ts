// Tests für den Sprachtrainer (SR-101, umgeschrieben 02.12.2026). Ohne
// Datenbank, mit erfundenen Wörtern. Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  auswahlAus,
  zurueckZiel,
  vokabelEinstieg,
  datumParam,
  druckListe,
  filterAus,
  filterOptionen,
  gefiltert,
  gemischt,
  mitReiterHeute,
  reiterAus,
  reiterFilter,
  reiterHref,
  sortierWort,
  sprachtrainerHref,
  startReiter,
  trainerVokabeln,
  woerterText,
  woerterVonHeute,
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

test("SR-110 Sprachtrainer: Reiter aus der Adresse und ihre Auswahl", () => {
  assert.equal(reiterAus("heute"), "heute");
  assert.equal(reiterAus("woche"), "woche");
  assert.equal(reiterAus("modul"), "modul");
  assert.equal(reiterAus("x"), null);
  assert.equal(reiterAus(undefined), null);
  assert.equal(reiterAus(["heute"]), null);
  assert.deepEqual(reiterFilter("heute", "2027-01-05"), { art: "tag", datum: "2027-01-05" });
  assert.deepEqual(reiterFilter("woche", "2027-01-07"), { art: "woche", montag: "2027-01-04" });
  assert.deepEqual(reiterFilter("modul", "2027-01-05"), { art: "alle" });
  assert.equal(reiterHref("m1", "heute"), "/fachsprache/sprachtrainer?modul=m1&reiter=heute");
  assert.equal(reiterHref("m1", "woche", "liste"), "/fachsprache/sprachtrainer/liste?modul=m1&reiter=woche");
});

test("SR-110 Sprachtrainer: Startlogik Heute, sonst Diese Woche, sonst Modul", () => {
  const v = trainerVokabeln(TAGE, [k("w1", "v1", "die Diode"), k("w2", "v2", "das Kabel"), k("w3", "v3", "der Strom")]);
  // Di 05.01.: heute Wörter, nicht erledigt -> Heute; erledigt -> Diese Woche
  assert.equal(startReiter(v, "2027-01-05", false), "heute");
  assert.equal(startReiter(v, "2027-01-05", true), "woche");
  // Mi 06.01.: heute keine Wörter, die Woche schon -> Diese Woche
  assert.equal(startReiter(v, "2027-01-06", false), "woche");
  // Mo 18.01.: Woche ohne Wörter -> Modul
  assert.equal(startReiter(v, "2027-01-18", false), "modul");
  assert.equal(startReiter([], "2027-01-05", false), "modul");
});

test("SR-110 Sprachtrainer: Reiter geht vor, alte Adressen mit tag/woche bleiben, sonst Startlogik", () => {
  const v = trainerVokabeln(TAGE, [k("w1", "v1", "die Diode"), k("w2", "v2", "das Kabel")]);
  assert.deepEqual(auswahlAus({ reiter: "modul", tag: "2027-01-04" }, v, "2027-01-05", false), {
    reiter: "modul",
    filter: { art: "alle" },
  });
  assert.deepEqual(auswahlAus({ woche: "2027-01-06" }, v, "2027-01-05", false), {
    reiter: null,
    filter: { art: "woche", montag: "2027-01-04" },
  });
  assert.deepEqual(auswahlAus({}, v, "2027-01-05", false), { reiter: "heute", filter: { art: "tag", datum: "2027-01-05" } });
  assert.deepEqual(auswahlAus({ reiter: "quatsch" }, v, "2027-01-05", true), {
    reiter: "woche",
    filter: { art: "woche", montag: "2027-01-04" },
  });
});

test("SR-109 Wörter von heute: heutige Warm-ups führen auf den Reiter Heute, andere Tage und Einheiten nicht", () => {
  const e = (art: "einheit" | "warmup", href: string, karten: number | null = null, erledigt = false) => ({ art, href, karten, erledigt });
  const einstiege = new Map([
    ["2027-01-05", [e("warmup", "/w/1", 8), e("einheit", "/e/1")]],
    ["2027-01-06", [e("warmup", "/w/2", 5)]],
  ]);
  const neu = mitReiterHeute(einstiege, "2027-01-05", "m1");
  assert.deepEqual(neu.get("2027-01-05")!.map((x) => x.href), ["/fachsprache/sprachtrainer?modul=m1&reiter=heute", "/e/1"]);
  assert.equal(neu.get("2027-01-06")![0].href, "/w/2");
  assert.equal(einstiege.get("2027-01-05")![0].href, "/w/1");
  assert.equal(mitReiterHeute(einstiege, "2027-01-05", null), einstiege);
  // Simuliertes Datum zum Testen bleibt im Link erhalten.
  assert.equal(
    mitReiterHeute(einstiege, "2027-01-05", "m1", "&now=2027-01-05T08%3A00").get("2027-01-05")![0].href,
    "/fachsprache/sprachtrainer?modul=m1&reiter=heute&now=2027-01-05T08%3A00"
  );

  const zusammen = woerterVonHeute([e("warmup", "/a", 8, true), e("warmup", "/a", 4, false), e("einheit", "/e")]);
  assert.deepEqual(zusammen.warmup, { woerter: 12, erledigt: false, href: "/a" });
  assert.equal(zusammen.einheiten.length, 1);
  assert.deepEqual(woerterVonHeute([e("warmup", "/a", 3, true)]).warmup, { woerter: 3, erledigt: true, href: "/a" });
  assert.equal(woerterVonHeute([e("einheit", "/e")]).warmup, null);
});


test("vokabelEinstieg: frühester Tag des Worts, sonst das ganze Modul (SR-24 Ergänzung E)", () => {
  const v = [
    { id: "a", wort: "A", erklaerung: "", beispiel: "", bild: null, tage: ["2027-01-05", "2027-01-07"] },
    { id: "b", wort: "B", erklaerung: "", beispiel: "", bild: null, tage: [] },
  ];
  assert.deepEqual(vokabelEinstieg(v, "a"), { reiter: null, filter: { art: "tag", datum: "2027-01-05" } });
  assert.deepEqual(vokabelEinstieg(v, "b"), { reiter: "modul", filter: { art: "alle" } });
  assert.deepEqual(vokabelEinstieg(v, "unbekannt"), { reiter: "modul", filter: { art: "alle" } });
});

test("zurueckZiel: nur Lektionsseiten, nie fremde Adressen", () => {
  const id = "e91305ce-1e45-4035-afab-d51a3a2843a5";
  assert.deepEqual(zurueckZiel(`/content/${id}/ueben/5`), { href: `/content/${id}/ueben/5`, label: "Zurück zur Übung" });
  assert.deepEqual(zurueckZiel(`/content/${id}`), { href: `/content/${id}`, label: "Zurück zur Lektion" });
  assert.equal(zurueckZiel("https://example.com"), null);
  assert.equal(zurueckZiel("//example.com"), null);
  assert.equal(zurueckZiel(`/content/${id}/../../x`), null);
  assert.equal(zurueckZiel(`/content/${id}?a=b`), null);
  assert.equal(zurueckZiel(undefined), null);
});
