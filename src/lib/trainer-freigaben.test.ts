// Tests für Freigaben im Trainer-Bereich (SR-67, SR-89; 0105).
// Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { punkteAusFormular, wartetSeit } from "./trainer-freigaben.ts";

const JETZT = new Date("2027-01-18T10:00:00Z");

test("wartetSeit: Minuten, Stunden, Tage", () => {
  assert.equal(wartetSeit("2027-01-18T09:59:40Z", JETZT), "gerade eben");
  assert.equal(wartetSeit("2027-01-18T09:47:00Z", JETZT), "seit 13 Min.");
  assert.equal(wartetSeit("2027-01-18T07:30:00Z", JETZT), "seit 2 Std.");
  assert.equal(wartetSeit("2027-01-17T09:00:00Z", JETZT), "seit 1 Tag");
  assert.equal(wartetSeit("2027-01-15T09:00:00Z", JETZT), "seit 3 Tagen");
});

const BOGEN = [
  { id: "funktion", skala: [10, 0] },
  { id: "ausfuehrung", skala: [10, 9, 7, 5, 3, 0] },
];

test("punkteAusFormular: alle Kriterien mit Werten der Skala", () => {
  assert.deepEqual(punkteAusFormular({ funktion: "10", ausfuehrung: "7" }, BOGEN), { funktion: 10, ausfuehrung: 7 });
  assert.deepEqual(punkteAusFormular({ funktion: "0", ausfuehrung: "0" }, BOGEN), { funktion: 0, ausfuehrung: 0 });
});

test("punkteAusFormular: fehlend, leer oder außerhalb der Skala ergibt null", () => {
  assert.equal(punkteAusFormular({ funktion: "10" }, BOGEN), null);
  assert.equal(punkteAusFormular({ funktion: "10", ausfuehrung: "" }, BOGEN), null);
  assert.equal(punkteAusFormular({ funktion: "5", ausfuehrung: "7" }, BOGEN), null);
  assert.equal(punkteAusFormular({ funktion: "10", ausfuehrung: "-3" }, BOGEN), null);
});
