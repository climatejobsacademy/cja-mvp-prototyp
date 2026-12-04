// Tests für die Lernhilfen-Leiste (SR-107). Ohne Datenbank, mit erfundenen
// Namen. Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { badgeZahl, chatHinweis, chatLabel, vorname, zeigtLeiste } from "./lernhilfen.ts";

test("SR-107 zeigtLeiste: nur Home, Stundenplan, Kompetenzen und Programm, keine Lektion", () => {
  for (const pfad of ["/home", "/schedule", "/kompetenzen", "/content", "/content/"]) assert.equal(zeigtLeiste(pfad), true, pfad);
  for (const pfad of ["/content/abc-123", "/fachsprache/sprachtrainer", "/praxistag/1", "/", "/homepage"]) {
    assert.equal(zeigtLeiste(pfad), false, pfad);
  }
});

test("SR-107 vorname: erstes Wort ohne Punkt", () => {
  assert.equal(vorname("Anne M."), "Anne");
  assert.equal(vorname("Cem"), "Cem");
  assert.equal(vorname("  "), null);
  assert.equal(vorname(null), null);
});

test("SR-107 chatHinweis: Ankündigung vor Treffpunkt, sonst ruhig", () => {
  const ruhig = [
    { kanal: "ankuendigungen" as const, ungelesen: 0, letzteName: "Anne M." },
    { kanal: "treffpunkt" as const, ungelesen: 0, letzteName: "Cem" },
  ];
  assert.deepEqual(chatHinweis(ruhig), { art: "ruhig" });
  assert.deepEqual(chatHinweis([]), { art: "ruhig" });
  assert.deepEqual(chatHinweis([ruhig[0], { ...ruhig[1], ungelesen: 3 }]), { art: "nachrichten", anzahl: 3 });
  assert.deepEqual(chatHinweis([{ ...ruhig[0], ungelesen: 2 }, { ...ruhig[1], ungelesen: 3 }]), {
    art: "ankuendigung",
    anzahl: 2,
    vorname: "Anne",
  });
});

test("SR-107 chatLabel: Zahl und Anlass im Namen", () => {
  assert.equal(chatLabel({ art: "ruhig" }), "Chat öffnen");
  assert.equal(chatLabel({ art: "nachrichten", anzahl: 1 }), "Chat öffnen, 1 neue Nachricht");
  assert.equal(chatLabel({ art: "nachrichten", anzahl: 3 }), "Chat öffnen, 3 neue Nachrichten");
  assert.equal(chatLabel({ art: "ankuendigung", anzahl: 1, vorname: "Anne" }), "Chat öffnen, neue Ankündigung von Anne");
  assert.equal(chatLabel({ art: "ankuendigung", anzahl: 1, vorname: null }), "Chat öffnen, neue Ankündigung");
  assert.equal(
    chatLabel({ art: "ankuendigung", anzahl: 2, vorname: "Anne" }),
    "Chat öffnen, 2 neue Ankündigungen, die neueste von Anne"
  );
});

test("SR-107 badgeZahl: ab 100 gekürzt", () => {
  assert.equal(badgeZahl(5), "5");
  assert.equal(badgeZahl(99), "99");
  assert.equal(badgeZahl(100), "99+");
});
