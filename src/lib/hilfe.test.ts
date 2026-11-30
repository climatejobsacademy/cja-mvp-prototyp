// Tests für die Hilfe-Seite (SR-103). Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { hilfeLinkSichtbar } from "./hilfe.ts";

test("SR-103: Hilfe-Link im Lernenden-Bereich sichtbar", () => {
  for (const pfad of ["/", "/home", "/schedule", "/content/1", "/hilfe", "/kompetenzen"]) {
    assert.equal(hilfeLinkSichtbar(pfad), true, pfad);
  }
});

test("SR-103: kein Hilfe-Link auf Login, Anmelde-Rückweg und im Trainer-Bereich", () => {
  for (const pfad of ["/login", "/auth/callback", "/trainer", "/trainer/chat/stand"]) {
    assert.equal(hilfeLinkSichtbar(pfad), false, pfad);
  }
});
