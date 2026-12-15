// Tests für Zeitraum-Texte und Modul-Status (Modul-Ebene, 0028). Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  aktuellerModulIndex,
  datumPunkt,
  uebungsModulIndex,
  modulStatus,
  waehleModul,
  zeitraumPunkt,
  // @ts-expect-error TS5097: .ts-Endung für node:test nötig
} from "./programm.ts";

test("datumPunkt und zeitraumPunkt", () => {
  assert.equal(datumPunkt("2026-09-28"), "28.09.2026");
  assert.equal(zeitraumPunkt("2026-09-28", "2026-10-23"), "28.09. – 23.10.2026");
  assert.equal(zeitraumPunkt("2026-12-14", "2027-01-08"), "14.12.2026 – 08.01.2027");
  assert.equal(zeitraumPunkt("2026-09-28", "2026-09-28"), "28.09.2026");
});

const geplant = [
  { von: "2026-09-28", bis: "2026-10-30" },
  { von: "2026-11-02", bis: "2026-11-28" },
  { von: "2026-11-30", bis: "2026-12-19" },
];

test("modulStatus: vorbei, aktuell (auch in der Pause davor), kommend", () => {
  assert.deepEqual(modulStatus(geplant, "2026-09-01"), ["aktuell", "kommend", "kommend"]);
  assert.deepEqual(modulStatus(geplant, "2026-10-09"), ["aktuell", "kommend", "kommend"]);
  assert.deepEqual(modulStatus(geplant, "2026-10-30"), ["aktuell", "kommend", "kommend"]);
  assert.deepEqual(modulStatus(geplant, "2026-10-31"), ["abgeschlossen", "aktuell", "kommend"]);
  assert.deepEqual(modulStatus(geplant, "2027-01-01"), ["abgeschlossen", "abgeschlossen", "abgeschlossen"]);
});

test("modulStatus: ungeplante Module sind kommend, nie aktuell oder abgeschlossen", () => {
  // Heute auf Staging: nur Modul I hat Wochen, II bis Abschluss noch nicht.
  const m = [{ von: "2026-09-28", bis: "2026-10-16" }, ...Array.from({ length: 5 }, () => ({ von: null, bis: null }))];
  assert.deepEqual(modulStatus(m, "2026-10-13"), ["aktuell", "kommend", "kommend", "kommend", "kommend", "kommend"]);
  // Modul I vorbei, der Rest noch nicht geplant: kein aktuelles Modul.
  assert.deepEqual(modulStatus(m, "2026-10-20"), [
    "abgeschlossen",
    "kommend",
    "kommend",
    "kommend",
    "kommend",
    "kommend",
  ]);
  assert.equal(aktuellerModulIndex(m, "2026-10-20"), -1);
});

test("modulStatus (SR-111): ungeplantes Modul ist erledigt, sobald ein späteres begonnen hat", () => {
  const m = [geplant[0], { von: null, bis: null }, geplant[2]];
  // Pause vor Modul III (Änderung 15.12.2026): Modul I ist vorbei, das ungeplante Modul liegt dazwischen, gilt als erledigt.
  assert.deepEqual(modulStatus(m, "2026-11-10"), ["abgeschlossen", "abgeschlossen", "aktuell"]);
  // Solange Modul I noch läuft, bleibt es kommend.
  assert.deepEqual(modulStatus(m, "2026-10-09"), ["aktuell", "kommend", "kommend"]);
  // Modul III läuft: das ungeplante Modul davor ist erledigt.
  assert.deepEqual(modulStatus(m, "2026-12-01"), ["abgeschlossen", "abgeschlossen", "aktuell"]);
  // Programm vorbei: ebenfalls erledigt.
  assert.deepEqual(modulStatus(m, "2027-01-10"), ["abgeschlossen", "abgeschlossen", "abgeschlossen"]);
  // Ungeplant nach dem letzten begonnenen Modul (z. B. Abschluss): kommend.
  assert.deepEqual(modulStatus([...m, { von: null, bis: null }], "2026-12-01"), ["abgeschlossen", "abgeschlossen", "aktuell", "kommend"]);
});

test("aktuellerModulIndex: ohne Module oder ohne Planung -1", () => {
  assert.equal(aktuellerModulIndex([], "2026-10-13"), -1);
  assert.equal(aktuellerModulIndex([{ von: null, bis: null }], "2026-10-13"), -1);
  assert.equal(aktuellerModulIndex(geplant, "2026-11-01"), 1);
});

test("waehleModul: Adresse, dann Kompetenz (aktuelles Modul bevorzugt), dann aktuelles, dann erstes", () => {
  const m = [
    { id: "m1", kompetenzIds: new Set(["k1", "k2"]) },
    { id: "m2", kompetenzIds: new Set(["k2", "k3"]) },
    { id: "m3", kompetenzIds: new Set<string>() },
  ];
  assert.equal(waehleModul(m, "m2", "m3", "k1")?.id, "m3");
  assert.equal(waehleModul(m, "m2", undefined, "k2")?.id, "m2");
  assert.equal(waehleModul(m, "m2", undefined, "k1")?.id, "m1");
  assert.equal(waehleModul(m, "m2", "unbekannt", undefined)?.id, "m2");
  assert.equal(waehleModul(m, null, undefined, "k9")?.id, "m1");
  assert.equal(waehleModul([], null, undefined, undefined), null);
});

test("SR-108 uebungsModulIndex: aktuelles Modul, nach Programmende das letzte geplante", () => {
  const m = [
    { von: "2026-10-01", bis: "2026-10-10" },
    { von: "2026-10-11", bis: "2026-10-20" },
    { von: null, bis: null },
  ];
  assert.equal(uebungsModulIndex(m, "2026-09-01"), 0);
  assert.equal(uebungsModulIndex(m, "2026-10-15"), 1);
  assert.equal(uebungsModulIndex(m, "2026-11-01"), 1);
  assert.equal(uebungsModulIndex([], "2026-11-01"), -1);
  assert.equal(uebungsModulIndex([{ von: null, bis: null }], "2026-11-01"), -1);
});

test("modulStatus: Modul ohne Termine zwischen zwei geplanten Modulen gilt als erledigt, sobald das davor vorbei ist", () => {
  const mitLuecke = [
    { von: "2026-09-28", bis: "2026-11-27" },
    { von: null, bis: null },
    { von: "2027-01-04", bis: "2027-01-29" },
    { von: null, bis: null },
  ];
  assert.deepEqual(modulStatus(mitLuecke, "2026-12-15"), ["abgeschlossen", "abgeschlossen", "aktuell", "kommend"]);
  assert.deepEqual(modulStatus(mitLuecke, "2026-11-01"), ["aktuell", "kommend", "kommend", "kommend"]);
});
