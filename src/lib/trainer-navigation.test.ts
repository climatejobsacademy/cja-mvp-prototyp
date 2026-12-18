import assert from "node:assert/strict";
import { test } from "node:test";

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { bereichAusPfad, bereichReiter, leistenGruppen, praxistagStand, punktAktiv, type RahmenStand } from "./trainer-navigation.ts";

const theorie: RahmenStand = { istAdmin: false, hatPraxistag: false, freigaben: 0, ungelesen: 2, chatKohorten: 1 };
const praxis: RahmenStand = { istAdmin: false, hatPraxistag: true, freigaben: 3, ungelesen: 0, chatKohorten: 1 };
const admin: RahmenStand = { istAdmin: true, hatPraxistag: false, freigaben: 1, ungelesen: 0, chatKohorten: 0 };

test("SR-122: oben nur Heute, Lernende, Inhalte; kein Reiter Freigaben", () => {
  assert.deepEqual(bereichReiter(praxis).map((r) => r.text), ["Heute", "Lernende", "Inhalte"]);
  assert.deepEqual(bereichReiter(admin).map((r) => r.text), ["Heute", "Lernende", "Inhalte"]);
  assert.deepEqual(bereichReiter(theorie).map((r) => r.text), ["Heute", "Lernende"]);
});

test("SR-122: Zahl an Lernende fasst Freigaben und Nachrichten zusammen", () => {
  const l = bereichReiter({ ...praxis, ungelesen: 2 }).find((r) => r.key === "lernende")!;
  assert.equal(l.zahl, 5);
  assert.equal(l.zahlText, "3 offene Freigaben, 2 neue Nachrichten");
  // ohne Praxistag zählen Freigaben nicht
  assert.equal(bereichReiter({ ...theorie, freigaben: 4 }).find((r) => r.key === "lernende")!.zahl, 2);
});

test("SR-122: Theorie und Kommunikation für alle, Praxis nur mit Praxistag oder admin", () => {
  assert.deepEqual(leistenGruppen("lernende", theorie).map((g) => g.titel), ["Theorie", "Kommunikation"]);
  assert.deepEqual(leistenGruppen("lernende", praxis).map((g) => g.titel), ["Theorie", "Praxis", "Kommunikation"]);
  assert.deepEqual(leistenGruppen("lernende", admin).map((g) => g.titel), ["Theorie", "Praxis", "Kommunikation"]);
  const p = leistenGruppen("lernende", praxis).find((g) => g.titel === "Praxis")!;
  assert.deepEqual(p.punkte.map((x) => [x.text, x.zahl]), [["Aufträge", 3], ["Praxistage", 0]]);
});

test("SR-122: Inhalte nur mit Praxistag; Heute ohne Leiste", () => {
  assert.deepEqual(leistenGruppen("inhalte", theorie), []);
  assert.deepEqual(leistenGruppen("inhalte", praxis)[0].punkte.map((x) => x.text), ["Praxisaufträge"]);
  assert.deepEqual(leistenGruppen("heute", praxis), []);
});

test("Chat öffnet das Fenster; ohne freigeschalteten Chat führt er zum Abschnitt", () => {
  const chat = (s: RahmenStand) => leistenGruppen("lernende", s).at(-1)!.punkte[0];
  assert.equal(chat(theorie).href, null);
  assert.equal(chat(theorie).zahl, 2);
  assert.equal(chat(admin).href, "/trainer/lernende#chat");
});

test("Bereich und aktiver Unterpunkt aus dem Pfad", () => {
  assert.equal(bereichAusPfad("/trainer"), "heute");
  assert.equal(bereichAusPfad("/trainer/lernende"), "lernende");
  assert.equal(bereichAusPfad("/trainer/lernende/auftraege/abc"), "lernende");
  assert.equal(bereichAusPfad("/trainer/inhalte"), "inhalte");
  assert.equal(bereichAusPfad("/trainer/lernendexyz"), "heute");
  assert.equal(punktAktiv("/trainer/lernende/auftraege", "/trainer/lernende"), false);
  assert.equal(punktAktiv("/trainer/lernende", "/trainer/lernende"), true);
  assert.equal(punktAktiv("/trainer/lernende/praxistage/x", "/trainer/lernende/praxistage"), true);
  assert.equal(punktAktiv("/trainer/lernende", null), false);
});

test("Stand eines Praxistags", () => {
  const t = { labor: false, zuweisung: true, auftraege: 0, personen: 0 };
  assert.equal(praxistagStand(t), "Noch nichts zugewiesen");
  assert.equal(praxistagStand({ ...t, auftraege: 1, personen: 1 }), "1 Auftrag für 1 Person");
  assert.equal(praxistagStand({ ...t, auftraege: 24, personen: 12 }), "24 Aufträge für 12 Personen");
  assert.equal(praxistagStand({ ...t, zuweisung: false }), "Aufträge fest im Plan");
  assert.equal(praxistagStand({ ...t, labor: true }), "Labortag");
});
