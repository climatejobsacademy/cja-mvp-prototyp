// Tests für Unterlagen an Live-Terminen (SR-81, ergänzt 16.12.2026).
// Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  ankuendigungText,
  istVerkleinerbar,
  titelAusDateiname,
  unterlagePfad,
  unterlageTyp,
  zielGroesse,
  // @ts-expect-error TS5097: .ts-Endung für node:test nötig
} from "./trainer-unterlagen.ts";

test("SR-81: erlaubte Formate wie im Bucket, Endung entscheidet", () => {
  assert.equal(unterlageTyp("Tafel.JPG", "image/jpeg"), "image/jpeg");
  assert.equal(unterlageTyp("skript.pdf", ""), "application/pdf");
  assert.equal(unterlageTyp("folien.pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation"), "application/vnd.openxmlformats-officedocument.presentationml.presentation");
  assert.equal(unterlageTyp("film.mp4", "video/mp4"), null);
  assert.equal(unterlageTyp("tafel.jpg", "application/pdf"), null, "Endung und Browser-Typ widersprechen sich");
  assert.equal(unterlageTyp("ohne-endung", ""), null);
});

test("SR-81: Titel aus dem Dateinamen", () => {
  assert.equal(titelAusDateiname("Tafelbild_Drehfeld.jpg"), "Tafelbild Drehfeld");
  assert.equal(titelAusDateiname("Skript v2.final.pdf"), "Skript v2.final");
  assert.equal(titelAusDateiname(".pdf"), "Unterlage");
});

test("SR-81: Pfad im Ordner des Termins (Policy 0097)", () => {
  assert.equal(unterlagePfad("s1", "Tafel.JPG", "abc"), "termin/s1/abc.jpg");
  assert.equal(unterlagePfad("s1", "ohne", "abc"), "termin/s1/abc");
});

test("SR-81: nur Fotos werden verkleinert, auf höchstens 1600 px", () => {
  assert.equal(istVerkleinerbar("image/jpeg"), true);
  assert.equal(istVerkleinerbar("application/pdf"), false);
  assert.deepEqual(zielGroesse(4000, 3000), { breite: 1600, hoehe: 1200 });
  assert.deepEqual(zielGroesse(3000, 4000), { breite: 1200, hoehe: 1600 });
  assert.equal(zielGroesse(1200, 900), null);
});

test("SR-81: Standardtext der Ankündigung", () => {
  assert.equal(
    ankuendigungText("Grundschaltungen mit Schützen", "Montag, 4. Januar"),
    "Neue Unterlagen zu „Grundschaltungen mit Schützen“ (Montag, 4. Januar). Du findest sie im Stundenplan beim Termin. Viel Freude beim Nacharbeiten!"
  );
});
