import { test } from "node:test";
import assert from "node:assert/strict";

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { chatKachel, istInaktiv, kohortenKennzahlen, selbstlernKachel, selbstlernZeile, type SelbstlernStand } from "./trainer-lernende.ts";

const HEUTE = "2027-01-15";
const S = (teil: Partial<SelbstlernStand>): SelbstlernStand => ({
  personId: "p",
  name: "Aylin",
  kohorteId: "k",
  lektionenFertig: 3,
  lektionenGeplant: 6,
  pruefungenBestanden: 2,
  pruefungenVersucht: 3,
  fehlversuche: 3,
  wortTage: 4,
  zuletztAktiv: "2027-01-15T08:00:00Z",
  ...teil,
});

test("selbstlernZeile: Texte je Person", () => {
  const z = selbstlernZeile(S({}), HEUTE);
  assert.equal(z.lektionen, "3 von 6");
  assert.equal(z.pruefungen, "2 von 3 bestanden · 3 Fehlversuche");
  assert.equal(z.woerter, "an 4 Tagen");
  assert.equal(z.zuletzt, "heute");
  assert.equal(z.hinweis, null);

  assert.equal(selbstlernZeile(S({ pruefungenVersucht: 0, pruefungenBestanden: 0, fehlversuche: 0 }), HEUTE).pruefungen, "noch keine");
  assert.equal(selbstlernZeile(S({ fehlversuche: 1 }), HEUTE).pruefungen, "2 von 3 bestanden · 1 Fehlversuch");
  assert.equal(selbstlernZeile(S({ wortTage: 1 }), HEUTE).woerter, "an 1 Tag");
  assert.equal(selbstlernZeile(S({ wortTage: 0 }), HEUTE).woerter, "an keinem Tag");
  // Mitternacht Berlin: 23:30 UTC am 13. ist schon der 14. in Berlin -> gestern
  assert.equal(selbstlernZeile(S({ zuletztAktiv: "2027-01-13T23:30:00Z" }), HEUTE).zuletzt, "gestern");
  assert.equal(selbstlernZeile(S({ zuletztAktiv: "2027-01-12T10:00:00Z" }), HEUTE).zuletzt, "vor 3 Tagen");
  assert.equal(selbstlernZeile(S({ lektionenFertig: 6 }), HEUTE).hinweis, "alle-lektionen");
});

test("istInaktiv: ab 5 Tagen; nie aktiv nur, wenn schon etwas dran war", () => {
  assert.equal(istInaktiv(S({ zuletztAktiv: "2027-01-11T10:00:00Z" }), HEUTE), false, "4 Tage");
  assert.equal(istInaktiv(S({ zuletztAktiv: "2027-01-10T10:00:00Z" }), HEUTE), true, "5 Tage");
  assert.equal(istInaktiv(S({ zuletztAktiv: null }), HEUTE), true);
  assert.equal(istInaktiv(S({ zuletztAktiv: null, lektionenGeplant: 0 }), HEUTE), false, "Kohorte hat gerade erst begonnen");
  assert.equal(selbstlernZeile(S({ zuletztAktiv: null }), HEUTE).zuletzt, "noch nicht");
  assert.equal(selbstlernZeile(S({ zuletztAktiv: null, lektionenFertig: 2 }), HEUTE).hinweis, "inaktiv");
  assert.equal(istInaktiv(S({ zuletztAktiv: "2027-01-01T10:00:00Z", lektionenFertig: 6 }), HEUTE), false, "alles fertig = nicht inaktiv");
});

test("kohortenKennzahlen", () => {
  const k = kohortenKennzahlen(
    [S({ lektionenFertig: 3 }), S({ lektionenFertig: 4, wortTage: 0 }), S({ lektionenFertig: 4, zuletztAktiv: "2027-01-01T10:00:00Z" })],
    HEUTE
  );
  assert.deepEqual(k, { lektionenSchnitt: "3,7", lektionenGeplant: 6, woerterGeuebt: 2, inaktiv: 1, gesamt: 3 });
  assert.equal(kohortenKennzahlen([], HEUTE).gesamt, 0);
});

test("selbstlernKachel und chatKachel", () => {
  const leer = selbstlernKachel([], HEUTE);
  assert.equal(leer.knopf, null);
  assert.equal(leer.fertig, true);

  const achtung = selbstlernKachel([S({}), S({ zuletztAktiv: null })], HEUTE);
  assert.equal(achtung.zahl, "1");
  assert.equal(achtung.ton, "achtung");
  assert.equal(achtung.fertig, false);
  assert.equal(achtung.knopf?.ziel, "lernende");

  const gut = selbstlernKachel([S({}), S({ wortTage: 0 })], HEUTE);
  assert.equal(gut.zahl, "✓ Alle aktiv");
  assert.equal(gut.text, "1 von 2 haben diese Woche Wörter geübt");
  assert.equal(gut.fertig, true);

  assert.equal(chatKachel(0, 0).knopf, null);
  assert.equal(chatKachel(0, 0).fertig, true);
  const neu = chatKachel(1, 3);
  assert.equal(neu.zahl, "3 neu");
  assert.equal(neu.fertig, false);
  assert.equal(neu.knopf?.ziel, "chat");
  assert.equal(chatKachel(2, 0).zahl, "✓ Ruhig");
  assert.equal(chatKachel(2, 0).fertig, true);
});
