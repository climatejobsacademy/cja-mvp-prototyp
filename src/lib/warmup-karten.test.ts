// Tests für das Blättern durch die Flashcards (SR-84, ergänzt 02.12.2026).
// Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { KARTEN_START, kartenSchritt, type KartenAktion, type KartenZustand } from "./warmup-karten.ts";

const lauf = (anzahl: number, ...aktionen: KartenAktion["typ"][]): KartenZustand =>
  aktionen.reduce((z: KartenZustand, typ) => kartenSchritt(z, { typ } as KartenAktion, anzahl), KARTEN_START);

test("SR-84 Flashcards: Start auf der Vorderseite der ersten Karte", () => {
  assert.deepEqual(KARTEN_START, { nr: 0, umgedreht: false, fertig: false });
});

test("SR-84 Flashcards: Umdrehen wechselt die Seite, hin und zurück", () => {
  assert.equal(lauf(3, "umdrehen").umgedreht, true);
  assert.equal(lauf(3, "umdrehen", "umdrehen").umgedreht, false);
});

test("SR-84 Flashcards: Weiter zeigt die nächste Karte von vorne, ohne Umdrehen zu verlangen", () => {
  assert.deepEqual(lauf(3, "umdrehen", "weiter"), { nr: 1, umgedreht: false, fertig: false });
  assert.deepEqual(lauf(3, "weiter", "weiter"), { nr: 2, umgedreht: false, fertig: false });
});

test("SR-84 Flashcards: nach der letzten Karte kommt der Abschluss, erst dann", () => {
  assert.equal(lauf(3, "weiter", "weiter").fertig, false);
  assert.equal(lauf(3, "weiter", "weiter", "weiter").fertig, true);
  assert.equal(lauf(1, "weiter").fertig, true);
});

test("SR-84 Flashcards: Zurück auf der ersten Karte bleibt, vom Abschluss zur letzten Karte", () => {
  assert.deepEqual(lauf(3, "zurueck"), KARTEN_START);
  assert.deepEqual(lauf(3, "weiter", "umdrehen", "zurueck"), { nr: 0, umgedreht: false, fertig: false });
  assert.deepEqual(lauf(3, "weiter", "weiter", "weiter", "zurueck"), { nr: 2, umgedreht: false, fertig: false });
});

test("SR-84 Flashcards: im Abschluss ändern Umdrehen und Weiter nichts, Nochmal beginnt von vorn", () => {
  const fertig = lauf(2, "weiter", "weiter");
  assert.deepEqual(kartenSchritt(fertig, { typ: "umdrehen" }, 2), fertig);
  assert.deepEqual(kartenSchritt(fertig, { typ: "weiter" }, 2), fertig);
  assert.deepEqual(kartenSchritt(fertig, { typ: "nochmal" }, 2), KARTEN_START);
});
