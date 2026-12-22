// Tests für Chat-Knopf und Prüfungstrainer-Knopf (SR-107). Ohne Datenbank, mit erfundenen
// Namen. Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { badgeZahl, chatHinweis, chatKnopfLabel, inLektion, ungelesenGesamt, vorname } from "./lernhilfen.ts";

test("SR-107 vorname: erstes Wort ohne Punkt", () => {
  assert.equal(vorname("Mia K."), "Mia");
  assert.equal(vorname("Cem"), "Cem");
  assert.equal(vorname("  "), null);
  assert.equal(vorname(null), null);
});

test("SR-107 chatHinweis: Ankündigung vor Treffpunkt, sonst ruhig", () => {
  const ruhig = [
    { kanal: "ankuendigungen" as const, ungelesen: 0, letzteName: "Mia K." },
    { kanal: "treffpunkt" as const, ungelesen: 0, letzteName: "Cem" },
  ];
  assert.deepEqual(chatHinweis(ruhig), { art: "ruhig" });
  assert.deepEqual(chatHinweis([]), { art: "ruhig" });
  assert.deepEqual(chatHinweis([ruhig[0], { ...ruhig[1], ungelesen: 3 }]), { art: "nachrichten", anzahl: 3 });
  assert.deepEqual(chatHinweis([{ ...ruhig[0], ungelesen: 2 }, { ...ruhig[1], ungelesen: 3 }]), {
    art: "ankuendigung",
    anzahl: 2,
    vorname: "Mia",
  });
});

test("Lernhilfen 10.12.2026 ungelesenGesamt: Ankündigungen zählen mit", () => {
  const k = (kanal: "ankuendigungen" | "treffpunkt", ungelesen: number) => ({ kanal, ungelesen, letzteName: null });
  assert.equal(ungelesenGesamt([]), 0);
  assert.equal(ungelesenGesamt([k("ankuendigungen", 1), k("treffpunkt", 3)]), 4);
  assert.equal(ungelesenGesamt([k("ankuendigungen", -1), k("treffpunkt", 2)]), 2);
});

test("SR-107 chatKnopfLabel: Zahl, Ankündigung und Vorname in Worten", () => {
  const a = (anzahl: number, vorname: string | null) => ({ art: "ankuendigung" as const, anzahl, vorname });
  assert.equal(chatKnopfLabel({ art: "ruhig" }, 0), "Chat öffnen");
  assert.equal(chatKnopfLabel({ art: "nachrichten", anzahl: 1 }, 1), "Chat öffnen, 1 neue Nachricht");
  assert.equal(chatKnopfLabel({ art: "nachrichten", anzahl: 3 }, 3), "Chat öffnen, 3 neue Nachrichten");
  assert.equal(chatKnopfLabel(a(1, "Mia"), 1), "Chat öffnen, neue Ankündigung von Mia");
  assert.equal(chatKnopfLabel(a(1, null), 1), "Chat öffnen, neue Ankündigung");
  assert.equal(chatKnopfLabel(a(2, "Mia"), 2), "Chat öffnen, 2 neue Ankündigungen, zuletzt von Mia");
  assert.equal(chatKnopfLabel(a(2, null), 2), "Chat öffnen, 2 neue Ankündigungen");
  assert.equal(chatKnopfLabel(a(1, "Mia"), 4), "Chat öffnen, 4 neue Nachrichten, davon 1 neue Ankündigung von Mia");
});

test("SR-107: Prüfungstrainer-Knopf nicht in Lektionen", () => {
  assert.equal(inLektion("/content/00000000-0000-0000-0000-000000000001"), true);
  assert.equal(inLektion("/content/00000000-0000-0000-0000-000000000001/test"), true);
  assert.equal(inLektion("/content"), false);
  assert.equal(inLektion("/home"), false);
  assert.equal(inLektion("/pruefungstrainer"), false);
  assert.equal(inLektion(null), false);
});

test("SR-107 badgeZahl: ab 100 gekürzt", () => {
  assert.equal(badgeZahl(5), "5");
  assert.equal(badgeZahl(99), "99");
  assert.equal(badgeZahl(100), "99+");
});
