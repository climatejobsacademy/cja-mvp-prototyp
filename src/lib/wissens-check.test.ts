// Tests für den Wissens-Check (0088). Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { gemischteFragen, mischen, wissensCheckAus, wissensCheckFazit, type WissensCheckZeile } from "./wissens-check.ts";

function zeile(position: number, versuche = 0, zuletztRichtig: boolean | null = null): WissensCheckZeile {
  return {
    position,
    frage_id: `f${position}`,
    fragetyp: "wissen_begriffe",
    fragetext: `Frage ${position}`,
    optionen: [
      { nr: 1, text: "A" },
      { nr: 2, text: "B" },
      { nr: 3, text: "C" },
    ],
    programme_id: "p",
    bild: null,
    bild_alt: null,
    bild_quelle: null,
    versuche,
    zuletzt_richtig: zuletztRichtig,
  };
}

test("wissensCheckAus: zu kleiner Pool ergibt keinen Wissens-Check", () => {
  assert.equal(wissensCheckAus([zeile(1), zeile(2)]), null);
});

test("wissensCheckAus: offene Fragen ohne Lösung, Stand aus den eigenen Antworten", () => {
  const offen = wissensCheckAus([zeile(1), zeile(2), zeile(3)]);
  assert.equal(offen?.fragen.length, 3);
  assert.ok(offen?.fragen.every((f) => f.antwort === null));
  assert.equal(offen?.stand.art, "offen");

  const begonnen = wissensCheckAus([zeile(1, 1, true), zeile(2), zeile(3)]);
  assert.equal(begonnen?.stand.art, "begonnen");

  const fertig = wissensCheckAus([zeile(1, 1, true), zeile(2, 2, false), zeile(3, 1, true)]);
  assert.deepEqual(fertig?.stand, { art: "erledigt", richtig: 2, gesamt: 3 });
});

test("mischen: gleiche Elemente, Eingabe bleibt unverändert", () => {
  const liste = [1, 2, 3, 4, 5];
  const neu = mischen(liste, () => 0);
  assert.deepEqual([...neu].sort(), liste);
  assert.notDeepEqual(neu, liste);
  assert.deepEqual(liste, [1, 2, 3, 4, 5]);
});

test("gemischteFragen: Optionen behalten ihre Nummer, Antworten werden zurückgesetzt", () => {
  const check = wissensCheckAus([zeile(1), zeile(2), zeile(3)])!;
  const fragen = gemischteFragen(check.fragen, () => 0);
  assert.equal(fragen.length, 3);
  for (const f of fragen) {
    assert.deepEqual(f.optionen.map((o) => o.nr).sort(), [1, 2, 3]);
    assert.deepEqual(
      f.optionen.map((o) => o.text),
      f.optionen.map((o) => ["A", "B", "C"][o.nr - 1])
    );
    assert.equal(f.antwort, null);
  }
});

test("wissensCheckFazit: freundlich je nach Ergebnis", () => {
  assert.match(wissensCheckFazit(5, 5), /Alles richtig/);
  assert.match(wissensCheckFazit(3, 5), /Gut gemacht/);
  assert.match(wissensCheckFazit(1, 5), /nochmal/);
});
