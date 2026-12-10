// Tests für die Lernhilfen-Leiste (SR-107). Ohne Datenbank, mit erfundenen
// Namen. Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { badgeZahl, chatHinweis, chatKnopfLabel, sprachtrainerLabel, sprachtrainerZahl, ungelesenGesamt, vorname } from "./lernhilfen.ts";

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

test("Lernhilfen 10.12.2026 chatKnopfLabel: Zahl und Ankündigung in Worten", () => {
  assert.equal(chatKnopfLabel({ art: "ruhig" }, 0), "Chat, alles gelesen");
  assert.equal(chatKnopfLabel({ art: "nachrichten", anzahl: 1 }, 1), "Chat, 1 neue Nachricht");
  assert.equal(chatKnopfLabel({ art: "nachrichten", anzahl: 3 }, 3), "Chat, 3 neue Nachrichten");
  assert.equal(chatKnopfLabel({ art: "ankuendigung", anzahl: 1, vorname: "Mia" }, 1), "Chat, 1 neue Ankündigung");
  assert.equal(chatKnopfLabel({ art: "ankuendigung", anzahl: 2, vorname: null }, 2), "Chat, 2 neue Ankündigungen");
  assert.equal(
    chatKnopfLabel({ art: "ankuendigung", anzahl: 1, vorname: "Mia" }, 4),
    "Chat, 4 neue Nachrichten, davon 1 neue Ankündigung"
  );
});

test("Lernhilfen 10.12.2026 Sprachtrainer: Zahl nur für offene Wörter von heute", () => {
  assert.equal(sprachtrainerZahl(null), 0);
  assert.equal(sprachtrainerZahl({ woerter: 10, erledigt: false }), 10);
  assert.equal(sprachtrainerZahl({ woerter: 10, erledigt: true }), 0);
  assert.equal(sprachtrainerLabel(0), "Sprachtrainer, alle Wörter des Moduls");
  assert.equal(sprachtrainerLabel(1), "Sprachtrainer, alle Wörter des Moduls, 1 Wort von heute offen");
  assert.equal(sprachtrainerLabel(10), "Sprachtrainer, alle Wörter des Moduls, 10 Wörter von heute offen");
});

test("SR-107 badgeZahl: ab 100 gekürzt", () => {
  assert.equal(badgeZahl(5), "5");
  assert.equal(badgeZahl(99), "99");
  assert.equal(badgeZahl(100), "99+");
});
