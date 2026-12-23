// Tests für den Weg durch den Praxisauftrag (SR-64): Reihenfolge der Schritte
// und wo es nach dem Laden weitergeht. Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

import type { PraxisflowDaten } from "./praxisflow-shared";
// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { alleSchritte, startPosition } from "./praxisflow-weg.ts";

const punkt = (id: string) => ({ id, titel: id, text: "" });
const LISTE = { spannungsfrei: [punkt("a1"), punkt("a2")], unterSpannung: [punkt("c1")] };
const OHNE_SPANNUNG = { spannungsfrei: [punkt("a1")], unterSpannung: [] };
const OHNE_PRUEFUNG = { spannungsfrei: [], unterSpannung: [], ohnePruefung: true };
const AM = "2027-01-18T08:00:00Z";

const daten = (teil: Partial<PraxisflowDaten>): PraxisflowDaten =>
  ({ phase: "informieren", fortschritt: {}, dateien: [], angefragt: [], pruefliste: LISTE, ...teil }) as PraxisflowDaten;
const datei = (art: string, vonAfcj = false) => ({ id: art, art, vonAfcj }) as PraxisflowDaten["dateien"][number];
const ids = (liste: PraxisflowDaten["pruefliste"], phase: string) =>
  alleSchritte(liste).filter((s: { id: string; phase: string }) => s.phase === phase).map((s: { id: string }) => s.id);

test("Kontrollieren: Freigabe steht zwischen Messen ohne und unter Spannung", () => {
  assert.deepEqual(ids(LISTE, "kontrollieren"), ["start-kontrolle", "a:a1", "a:a2", "freigabe", "c:c1", "protokoll", "handlung"]);
});

test("Kontrollieren: ohne Schritt unter Spannung keine Freigabe, ohne Prüfung nur der Rückblick", () => {
  assert.ok(!ids(OHNE_SPANNUNG, "kontrollieren").includes("freigabe"));
  assert.deepEqual(ids(OHNE_PRUEFUNG, "kontrollieren"), ["handlung"]);
  assert.deepEqual(ids(OHNE_PRUEFUNG, "bewerten"), ["start-deuten"]);
});

test("Start: jede Phase beginnt bei ihrem ersten offenen Schritt", () => {
  assert.equal(startPosition(daten({})), "auftrag");
  assert.equal(startPosition(daten({ dateien: [datei("auftrag")] })), "hilfen");
  // Das Auftragsblatt von AfCJ zählt nicht als eigener Upload.
  assert.equal(startPosition(daten({ dateien: [datei("auftrag", true)] })), "auftrag");
  assert.equal(startPosition(daten({ phase: "planen" })), "plaene");
  assert.equal(startPosition(daten({ phase: "entscheiden" })), "plan-pruefen");
  assert.equal(startPosition(daten({ phase: "ausfuehren" })), "durchfuehren");
  assert.equal(startPosition(daten({ phase: "abgeschlossen" })), "fertig");
});

test("Start in Kontrollieren: ohne Freigabe geht es nicht unter Spannung weiter", () => {
  const kontrolle = [{ id: "a1", am: AM }, { id: "a2", am: AM }];
  const phase = "kontrollieren" as const;
  assert.equal(startPosition(daten({ phase })), "start-kontrolle");
  assert.equal(startPosition(daten({ phase, fortschritt: { kontrolle: kontrolle.slice(0, 1) } })), "a:a2");
  assert.equal(startPosition(daten({ phase, fortschritt: { kontrolle } })), "freigabe");
  assert.equal(startPosition(daten({ phase, fortschritt: { kontrolle, zuschalten_freigegeben_am: AM } })), "c:c1");
  const alle = { kontrolle: [...kontrolle, { id: "c1", am: AM }], zuschalten_freigegeben_am: AM };
  assert.equal(startPosition(daten({ phase, fortschritt: alle })), "protokoll");
  assert.equal(startPosition(daten({ phase, fortschritt: alle, dateien: [datei("protokoll")] })), "handlung");
});

test("Start in Bewerten und Reflexion", () => {
  assert.equal(startPosition(daten({ phase: "bewerten" })), "start-deuten");
  assert.equal(startPosition(daten({ phase: "bewerten", fortschritt: { deutungen: [{ id: "a1", text: "x", am: AM }] } })), "deuten:a2");
  assert.equal(startPosition(daten({ phase: "reflexion" })), "uebergabe-selbst");
  assert.equal(startPosition(daten({ phase: "reflexion", fortschritt: { einschaetzung: { selbst: {} } } })), "uebergabe-peer");
  assert.equal(startPosition(daten({ phase: "reflexion", angefragt: ["bewertung"] })), "uebergabe-trainer");
  assert.equal(startPosition(daten({ phase: "reflexion", fortschritt: { einschaetzung: { trainer: {} } } })), "ergebnis");
});

test("Jeder Startschritt gehört zum Weg", () => {
  for (const pruefliste of [LISTE, OHNE_SPANNUNG, OHNE_PRUEFUNG]) {
    const alle = new Set(alleSchritte(pruefliste).map((s: { id: string }) => s.id));
    for (const phase of ["informieren", "planen", "entscheiden", "ausfuehren", "kontrollieren", "bewerten", "reflexion", "abgeschlossen"] as const) {
      assert.ok(alle.has(startPosition(daten({ phase, pruefliste }))), `${phase} startet außerhalb des Weges`);
    }
  }
});
