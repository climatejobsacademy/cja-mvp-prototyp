// Test gegen das Veralten der Hilfe-Seite (15.12.2026). Ausführen mit `npm test`.
// 1) Jeder Name in <Ui>…</Ui> (Knopf, Reiter, Bereich) muss noch irgendwo im Code stehen.
// 2) „Kohorte“ darf nicht im Text der Hilfe stehen (für Lernende heißt es „Gruppe“).
// 3) Jede Bilddatei, die die Hilfe nennt, muss in public/hilfe liegen.

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const SRC = join(import.meta.dirname, "..");
const HILFE_DATEI = join(SRC, "app/(learner)/hilfe/inhalte.tsx");
const inhalte = readFileSync(HILFE_DATEI, "utf8");

function dateien(ordner: string): string[] {
  return readdirSync(ordner).flatMap((n) => {
    const pfad = join(ordner, n);
    if (statSync(pfad).isDirectory()) return dateien(pfad);
    return /\.(ts|tsx)$/.test(n) && !/\.test\./.test(n) && !pfad.includes("/hilfe/") ? [pfad] : [];
  });
}

test("Hilfe: jeder Name aus <Ui> steht noch im Code der Plattform", () => {
  const namen = [...inhalte.matchAll(/<Ui>([^<]+)<\/Ui>/g)].map((m) => m[1].replace(/\s+/g, " ").trim());
  assert.ok(namen.length > 20, "zu wenige <Ui>-Namen gefunden, Test prüft nichts");
  const code = dateien(SRC).map((d) => readFileSync(d, "utf8")).join("\n");
  const fehlen = [...new Set(namen)].filter((n) => !code.includes(n));
  assert.deepEqual(fehlen, [], `In der Hilfe genannt, im Code nicht mehr gefunden: ${fehlen.join(", ")}. Hilfe anpassen (inhalte.tsx).`);
});

test("Hilfe: kein „Kohorte“ im Text (heißt für Lernende „Gruppe“)", () => {
  // Kommentare und Importzeilen (Dateipfade wie kohorten-chat) zählen nicht als Text.
  const ohneKommentare = inhalte
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/^import[\s\S]*?from\s+"[^"]+";$/gm, "");
  assert.ok(!/Kohort/i.test(ohneKommentare), "„Kohorte“ in inhalte.tsx gefunden: „Gruppe“ verwenden");
});

test("Hilfe: genannte Bilder liegen in public/hilfe", () => {
  const bilder = [...inhalte.matchAll(/datei:\s*"([^"]+)"/g)].map((m) => m[1]);
  for (const b of bilder) assert.ok(existsSync(join(SRC, "../public/hilfe", b)), `public/hilfe/${b} fehlt`);
});
