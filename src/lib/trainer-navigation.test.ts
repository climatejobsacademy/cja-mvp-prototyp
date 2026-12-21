import assert from "node:assert/strict";
import { test } from "node:test";

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { bereichAusPfad, bereichReiter, leistenGruppen, praxistagStand, punktAktiv } from "./trainer-navigation.ts";

const stand = { freigaben: 3, ungelesen: 2 };
const titel = (gruppen: { titel: string }[]) => gruppen.map((g) => g.titel);

test("SR-122: oben nur Heute, Lernende, Inhalte; kein Reiter Freigaben", () => {
  assert.deepEqual(bereichReiter(stand).map((r: { text: string }) => r.text), ["Heute", "Lernende", "Inhalte"]);
});

test("SR-122: Zahl an Lernende fasst Freigaben und Nachrichten zusammen", () => {
  const l = bereichReiter(stand).find((r: { key: string }) => r.key === "lernende")!;
  assert.equal(l.zahl, 5);
  assert.equal(l.zahlText, "3 offene Freigaben, 2 neue Nachrichten");
  assert.equal(bereichReiter({ freigaben: 1, ungelesen: 0 }).find((r: { key: string }) => r.key === "lernende")!.zahlText, "1 offene Freigabe");
});

test("SR-122: vorerst sehen alle alles; Gruppen in Lernende und Inhalte", () => {
  assert.deepEqual(titel(leistenGruppen("lernende", stand)), ["Allgemein", "Theorie", "Praxis", "Kommunikation"]);
  assert.deepEqual(titel(leistenGruppen("inhalte", stand)), ["Theorie", "Praxis"]);
  assert.deepEqual(leistenGruppen("heute", stand), []);
  const punkte = leistenGruppen("lernende", stand).flatMap((g: { punkte: { text: string; zahl: number }[] }) => g.punkte);
  assert.deepEqual(
    punkte.map((p: { text: string; zahl: number }) => [p.text, p.zahl]),
    [["Anwesenheit", 0], ["Selbstlernen & Prüfungen", 0], ["Aufträge", 3], ["Praxistage", 0], ["Chat", 2]]
  );
});

test("SR-122: jeder Unterpunkt ist eine Seite, auch der Chat", () => {
  const hrefs = [...leistenGruppen("lernende", stand), ...leistenGruppen("inhalte", stand)].flatMap((g: { punkte: { href: string }[] }) => g.punkte.map((p) => p.href));
  assert.deepEqual(hrefs, [
    "/trainer/lernende/anwesenheit",
    "/trainer/lernende/selbstlernen",
    "/trainer/lernende/auftraege",
    "/trainer/lernende/praxistage",
    "/trainer/lernende/chat",
    "/trainer/inhalte/unterlagen",
    "/trainer/inhalte/praxisauftraege",
  ]);
});

test("Bereich und aktiver Unterpunkt aus dem Pfad", () => {
  assert.equal(bereichAusPfad("/trainer"), "heute");
  assert.equal(bereichAusPfad("/trainer/lernende/auftraege/abc"), "lernende");
  assert.equal(bereichAusPfad("/trainer/inhalte/unterlagen"), "inhalte");
  assert.equal(bereichAusPfad("/trainer/lernendexyz"), "heute");
  assert.equal(punktAktiv("/trainer/lernende/auftraege/abc", "/trainer/lernende/auftraege"), true);
  assert.equal(punktAktiv("/trainer/lernende/auftraege", "/trainer/lernende/praxistage"), false);
  assert.equal(punktAktiv("/trainer/lernende", "/trainer"), false);
});

test("Stand eines Praxistags", () => {
  const t = { labor: false, zuweisung: true, auftraege: 0, personen: 0 };
  assert.equal(praxistagStand(t), "Noch nichts zugewiesen");
  assert.equal(praxistagStand({ ...t, auftraege: 1, personen: 1 }), "1 Auftrag für 1 Person");
  assert.equal(praxistagStand({ ...t, auftraege: 24, personen: 12 }), "24 Aufträge für 12 Personen");
  assert.equal(praxistagStand({ ...t, zuweisung: false }), "Aufträge fest im Plan");
  assert.equal(praxistagStand({ ...t, labor: true }), "Labortag");
});
