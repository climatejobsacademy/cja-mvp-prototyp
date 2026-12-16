import { test } from "node:test";
import assert from "node:assert/strict";

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { empfehlungZiel, lernEreignisPruefen } from "./lern-ereignis.ts";

const ID = "3f2b8c1e-1234-4abc-9def-0123456789ab";

test("lernEreignisPruefen: gültige Ereignisse", () => {
  assert.deepEqual(lernEreignisPruefen({ art: "sprachtrainer_geoeffnet", modulId: ID, ziel: "heute" }), {
    art: "sprachtrainer_geoeffnet",
    modulId: ID,
    ziel: "heute",
  });
  assert.deepEqual(lernEreignisPruefen({ art: "empfehlung_geklickt", lessonId: ID, ziel: "teilschritt:ansehen:2" }), {
    art: "empfehlung_geklickt",
    lessonId: ID,
    ziel: "teilschritt:ansehen:2",
  });
});

test("lernEreignisPruefen: Prüfungstrainer nur mit bekanntem Einstieg", () => {
  assert.deepEqual(lernEreignisPruefen({ art: "pruefungstrainer_geoeffnet", ziel: "stundenplan" }), {
    art: "pruefungstrainer_geoeffnet",
    ziel: "stundenplan",
  });
  assert.equal(lernEreignisPruefen({ art: "pruefungstrainer_geoeffnet", ziel: "chat" }), null);
  assert.equal(lernEreignisPruefen({ art: "pruefungstrainer_geoeffnet" }), null);
});

test("lernEreignisPruefen: verwirft Unbekanntes, Inhalte und falsche Kombinationen", () => {
  assert.equal(lernEreignisPruefen(null), null);
  assert.equal(lernEreignisPruefen({ art: "seite", lessonId: ID, ziel: "x" }), null);
  assert.equal(lernEreignisPruefen({ art: "empfehlung_geklickt", lessonId: ID, ziel: "Video 2 · Titel" }), null);
  assert.equal(lernEreignisPruefen({ art: "empfehlung_geklickt", modulId: ID, ziel: "x" }), null);
  assert.equal(lernEreignisPruefen({ art: "sprachtrainer_geoeffnet", modulId: "kein-uuid", ziel: "heute" }), null);
  assert.equal(lernEreignisPruefen({ art: "sprachtrainer_geoeffnet", modulId: ID, ziel: "a".repeat(41) }), null);
});

test("lernEreignisPruefen: Vokabel geöffnet nur mit Wort-Kennung und bekanntem Ort (0092)", () => {
  assert.deepEqual(lernEreignisPruefen({ art: "vokabel_geoeffnet", vokabelId: ID, ziel: "uebung" }), {
    art: "vokabel_geoeffnet",
    vokabelId: ID,
    ziel: "uebung",
  });
  assert.equal(lernEreignisPruefen({ art: "vokabel_geoeffnet", vokabelId: ID, ziel: "abschlusstest" }), null);
  assert.equal(lernEreignisPruefen({ art: "vokabel_geoeffnet", vokabelId: "der Ständer", ziel: "uebung" }), null);
  assert.equal(lernEreignisPruefen({ art: "vokabel_geoeffnet", lessonId: ID, ziel: "uebung" }), null);
});

test("empfehlungZiel", () => {
  assert.equal(empfehlungZiel("teilschritt", "ueben", 3), "teilschritt:ueben:3");
  assert.equal(empfehlungZiel("haupt", "ansehen", 1), "haupt:ansehen:1");
});

test("Vokabel geöffnet: Orte Video und Teilschritt sind erlaubt (SR-24 Ergänzung F)", () => {
  const id = "e91305ce-1e45-4035-afab-d51a3a2843a5";
  for (const ziel of ["video", "teilschritt"]) {
    assert.deepEqual(lernEreignisPruefen({ art: "vokabel_geoeffnet", vokabelId: id, ziel }), { art: "vokabel_geoeffnet", vokabelId: id, ziel });
  }
  assert.equal(lernEreignisPruefen({ art: "vokabel_geoeffnet", vokabelId: id, ziel: "kompetenz_liste" }), null);
});
