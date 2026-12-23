// Tests für die Inhalte des Praxisflows: ids müssen zu den Funktionen in der
// Datenbank passen (fn_praxis_pruefliste, 0060; fn_praxis_bewertungsbogen,
// 0061), Dateitypen wie Bucket praxis-dateien (0059, SR-88).
// Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  BEWERTUNGSBOGEN_STANDARD,
  PHASEN,
  PRUEFLISTE_STANDARD,
  TEXTE,
  dateiTyp,
  prueflisteAusFassung,
  punkteVeraenderung,
  // @ts-expect-error TS5097: .ts-Endung für node:test nötig
} from "./praxisflow-inhalte.ts";

test("Phasen in der Reihenfolge von field_job.phase", () => {
  assert.deepEqual(
    PHASEN.map((p: { id: string }) => p.id),
    ["informieren", "planen", "entscheiden", "ausfuehren", "kontrollieren", "bewerten"]
  );
});

test("Prüfliste passt zu fn_praxis_pruefliste (0060)", () => {
  assert.deepEqual(PRUEFLISTE_STANDARD.spannungsfrei.map((p: { id: string }) => p.id), ["a1", "a2", "a3", "a4"]);
  assert.deepEqual(PRUEFLISTE_STANDARD.unterSpannung.map((p: { id: string }) => p.id), ["c1", "c2"]);
});

test("Bewertungsbogen passt zu fn_praxis_bewertungsbogen (0061)", () => {
  assert.deepEqual(
    BEWERTUNGSBOGEN_STANDARD.map((k: { id: string; skala: readonly number[]; ko?: boolean }) => [k.id, [...k.skala], Boolean(k.ko)]),
    [
      ["funktion", [10, 0], true],
      ["ausfuehrung", [10, 9, 7, 5, 3, 0], false],
      ["schutz", [10, 0], true],
      ["protokoll", [10, 9, 7, 5, 3, 0], false],
      ["unterlagen", [10, 9, 7, 5, 3, 0], false],
    ]
  );
});

test("Dateityp: Browser-Typ, sonst nach Endung; CAD nur als Plan; Unbekanntes abgelehnt", () => {
  assert.equal(dateiTyp("foto.jpg", "image/jpeg", "auftrag"), "image/jpeg");
  assert.equal(dateiTyp("plan.dwg", "", "plan"), "image/vnd.dwg");
  assert.equal(dateiTyp("plan.dwg", "", "auftrag"), null);
  assert.equal(dateiTyp("modell.glb", "application/octet-stream", "plan"), "model/gltf-binary");
  assert.equal(dateiTyp("liste.xlsx", "", "hilfe"), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  assert.equal(dateiTyp("archiv.zip", "application/zip", "hilfe"), null);
});

test("Veränderung der Punkte gegenüber dem K.-o.-Durchlauf (SR-90)", () => {
  assert.equal(punkteVeraenderung(0, 10), "+10");
  assert.equal(punkteVeraenderung(9, 7), "−2");
  assert.equal(punkteVeraenderung(7, 7), "±0");
  assert.equal(punkteVeraenderung(undefined, 7), null);
  assert.equal(punkteVeraenderung(7, undefined), null);
});

test("Version 2: Rückblick in Kontrollieren spricht nicht vom Ende der vollständigen Handlung", () => {
  const vorBewerten = [TEXTE.rueckblick.hinweisV2, TEXTE.rueckblick.weiterV2, TEXTE.rueckblick.weiterV2Ansehen];
  for (const t of vorBewerten) {
    assert.doesNotMatch(t, /vollständige Handlung|abgeschlossen ist|geschafft/i);
  }
  assert.match(TEXTE.rueckblick.hinweisV2, /Bewerten/);
  // Das Ende kommt erst nach Bewerten (Moment nach der letzten Deutung).
  assert.match(TEXTE.rueckblick.momentTitel, /Alle 6 Phasen geschafft/);
});

test("Kontrollschritte aus der Fassung (0111): Standard, Aufgabe, Ohne Prüfung", () => {
  assert.equal(prueflisteAusFassung({ art: "standard", schritte: [{ id: "a1", teil: "spannungsfrei", nr: 1 }] }), PRUEFLISTE_STANDARD);
  assert.equal(prueflisteAusFassung(null), PRUEFLISTE_STANDARD);
  assert.deepEqual(prueflisteAusFassung({ art: "ohne_pruefung", schritte: [] }), {
    spannungsfrei: [],
    unterSpannung: [],
    ohnePruefung: true,
  });
  const l = prueflisteAusFassung({
    art: "aufgabe",
    schritte: [
      { id: "k2", teil: "unter_spannung", nr: 2, titel: "RCD", text: "", hinweis: null, punkte: [] },
      { id: "k1", teil: "spannungsfrei", nr: 1, titel: "Besichtigen", text: "Sicht", hinweis: "Achtung", punkte: ["A", " "] },
    ],
  });
  assert.deepEqual(l.spannungsfrei, [{ id: "k1", titel: "Besichtigen", text: "Sicht", punkte: ["A"], hinweis: "Achtung" }]);
  assert.deepEqual(l.unterSpannung, [{ id: "k2", titel: "RCD", text: "" }]);
  assert.equal(l.ohnePruefung, undefined);
});
