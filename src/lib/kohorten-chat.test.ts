// Tests für die Hilfsfunktionen des Kohorten-Chats (SR-83, SR-106). Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { anfang, chatKarteAb, istKanal, istReaktion, KANAELE, keineReaktionen, kuerzel, nachrichtPruefen, REAKTIONEN, reaktionenJeNachricht, reaktionUmschalten, vorschau, vorZeit } from "./kohorten-chat.ts";

test("nachrichtPruefen: wie der Check der Datenbank", () => {
  assert.deepEqual(nachrichtPruefen("  Hallo  "), { ok: true, text: "Hallo" });
  assert.deepEqual(nachrichtPruefen("   "), { ok: false, fehler: "leer" });
  assert.deepEqual(nachrichtPruefen("x".repeat(1001)), { ok: false, fehler: "zu_lang" });
  assert.equal(nachrichtPruefen("☕".repeat(1000)).ok, true);
});

test("kuerzel: Initialen aus dem Anzeigenamen", () => {
  assert.equal(kuerzel("Lea M."), "LM");
  assert.equal(kuerzel("Cem"), "C");
  assert.equal(kuerzel(null), "?");
});

test("vorschau: kürzt lange Nachrichten", () => {
  assert.equal(vorschau("Lea M.", "Hi"), "Lea M.: Hi");
  assert.equal([...vorschau("Lea M.", "x".repeat(100))].length, 60);
  assert.ok(vorschau("Lea M.", "x".repeat(100)).endsWith("…"));
});

test("Kanäle: genau Ankündigungen und Treffpunkt", () => {
  assert.deepEqual(KANAELE.map((k) => k.kanal), ["ankuendigungen", "treffpunkt"]);
  assert.equal(istKanal("treffpunkt"), true);
  assert.equal(istKanal("modul-1"), false);
});

test("SR-106: drei feste Reaktionen in fester Reihenfolge", () => {
  assert.deepEqual(
    REAKTIONEN.map((r) => r.art),
    ["daumen", "danke", "ich_auch"]
  );
  assert.equal(istReaktion("danke"), true);
  assert.equal(istReaktion("herz"), false);
});

test("SR-106: reaktionenJeNachricht füllt fehlende Arten mit 0 und ignoriert Unbekanntes", () => {
  const je = reaktionenJeNachricht([
    { nachricht_id: "a", art: "danke", anzahl: 2, eigene: true },
    { nachricht_id: "a", art: "herz", anzahl: 5, eigene: false },
    { nachricht_id: "b", art: "daumen", anzahl: 1, eigene: false },
  ]);
  assert.deepEqual(je.get("a"), [
    { art: "daumen", anzahl: 0, eigene: false },
    { art: "danke", anzahl: 2, eigene: true },
    { art: "ich_auch", anzahl: 0, eigene: false },
  ]);
  assert.equal(je.get("b")?.[0].anzahl, 1);
  assert.equal(je.has("c"), false);
  assert.deepEqual(
    keineReaktionen().map((r) => r.anzahl),
    [0, 0, 0]
  );
});

test("SR-106: reaktionUmschalten setzt und nimmt die eigene Reaktion zurück", () => {
  const an = reaktionUmschalten(keineReaktionen(), "ich_auch");
  assert.deepEqual(an[2], { art: "ich_auch", anzahl: 1, eigene: true });
  assert.deepEqual(an[0], { art: "daumen", anzahl: 0, eigene: false });
  const aus = reaktionUmschalten(an, "ich_auch");
  assert.deepEqual(aus[2], { art: "ich_auch", anzahl: 0, eigene: false });
});

test("SR-106: anfang kürzt auf eine Zeile", () => {
  assert.equal(anfang("Hallo\n  zusammen"), "Hallo zusammen");
  assert.equal(anfang("x".repeat(100), 10), `${"x".repeat(9)}…`);
});

test("chatKarteAb: später von Lesestand und Altersgrenze (SR-113)", () => {
  const jetzt = Date.parse("2026-12-07T12:00:00Z");
  assert.equal(chatKarteAb(null, jetzt, 24), "2026-12-06T12:00:00.000Z");
  assert.equal(chatKarteAb("2026-12-07T09:30:00+00:00", jetzt, 24), "2026-12-07T09:30:00.000Z");
  assert.equal(chatKarteAb("2026-11-01T09:30:00+00:00", jetzt, 24 * 7), "2026-11-30T12:00:00.000Z");
  assert.equal(chatKarteAb("kaputt", jetzt, 24), "2026-12-06T12:00:00.000Z");
});

test("vorZeit: kurze Zeitangabe (SR-113)", () => {
  const jetzt = Date.parse("2026-12-07T12:00:00Z");
  assert.equal(vorZeit("2026-12-07T11:59:30Z", jetzt), "gerade eben");
  assert.equal(vorZeit("2026-12-07T12:00:30Z", jetzt), "gerade eben");
  assert.equal(vorZeit("2026-12-07T11:48:00Z", jetzt), "vor 12 Min.");
  assert.equal(vorZeit("2026-12-07T09:00:00Z", jetzt), "vor 3 Std.");
  assert.equal(vorZeit("2026-12-06T11:00:00Z", jetzt), "vor 1 Tag");
  assert.equal(vorZeit("2026-12-04T11:00:00Z", jetzt), "vor 3 Tagen");
});
