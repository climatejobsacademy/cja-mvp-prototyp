import assert from "node:assert/strict";
import { test } from "node:test";

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { kompetenzProzent, ringAnteile, type AnteilSchritt } from "./kompetenz-anteil.ts";

const schritt = (id: string, abgeschlossen: number, gesamt: number, einheit = "Lektionen"): AnteilSchritt => ({
  id,
  status: gesamt > 0 && abgeschlossen === gesamt ? "abgeschlossen" : "offen",
  fortschritt: gesamt > 0 ? { abgeschlossen, gesamt, einheit } : null,
});

test("Kompetenz in Prozent: angefangene Teilschritte zählen anteilig", () => {
  assert.equal(kompetenzProzent([schritt("a", 2, 2), schritt("b", 1, 2), schritt("c", 0, 0), schritt("d", 0, 3)]), 38);
  assert.equal(kompetenzProzent([]), 0);
});

test("Ring der Lektion: gleicher Wert wie die Kompetenz, dazu nur der eigene Anteil", () => {
  const s = [schritt("a", 1, 2), schritt("b", 0, 4)];
  assert.deepEqual(ringAnteile(s, new Set(["a"]), true), { prozent: 25, dazu: 25 });
  assert.deepEqual(ringAnteile(s, new Set(["a", "b"]), true), { prozent: 25, dazu: 38 });
  assert.equal(ringAnteile(s, new Set(["b"]), true).prozent, kompetenzProzent(s));
});

test("Ring der Lektion: nichts dazu bei erledigter Lektion, erreichtem oder praktischem Teilschritt", () => {
  assert.deepEqual(ringAnteile([schritt("a", 1, 2)], new Set(["a"]), false), { prozent: 50, dazu: 0 });
  assert.deepEqual(ringAnteile([schritt("a", 2, 2)], new Set(["a"]), true), { prozent: 100, dazu: 0 });
  assert.deepEqual(ringAnteile([schritt("a", 0, 1, "Praxisaufgaben")], new Set(["a"]), true), { prozent: 0, dazu: 0 });
  assert.deepEqual(ringAnteile([], new Set(), true), { prozent: 0, dazu: 0 });
});
