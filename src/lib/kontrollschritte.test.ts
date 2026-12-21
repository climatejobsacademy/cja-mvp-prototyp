import assert from "node:assert/strict";
import test from "node:test";

import type { SchrittAnsicht } from "./kontrollschritte";
import {
  aufgabeDateiPfad,
  fehlerText,
  gruppiere,
  standAufgabe,
  unterpunkteAusText,
  unterpunkteText,
  verschiebe,
  // @ts-expect-error TS5097: .ts-Endung für node:test nötig
} from "./kontrollschritte.ts";

function schritt(p: Partial<SchrittAnsicht> & { id: string }): SchrittAnsicht {
  return {
    teil: "spannungsfrei",
    nr: 1,
    titel: p.id,
    anweisung: null,
    unterpunkte: [],
    hinweis: null,
    herkunft: "vorlage",
    status: "entwurf",
    ausgeblendet: false,
    ...p,
  };
}

test("SR-123: gruppiere trennt die Teile, sortiert nach Nummer und setzt Ausgeblendete beiseite", () => {
  const g = gruppiere([
    schritt({ id: "b", nr: 2 }),
    schritt({ id: "a", nr: 1 }),
    schritt({ id: "c", teil: "unter_spannung", nr: 1 }),
    schritt({ id: "x", nr: 3, ausgeblendet: true }),
  ]);
  assert.deepEqual(g.spannungsfrei.map((s) => s.id), ["a", "b"]);
  assert.deepEqual(g.unterSpannung.map((s) => s.id), ["c"]);
  assert.deepEqual(g.ausgeblendet.map((s) => s.id), ["x"]);
});

test("SR-123: Stand wie in der Datenbank – Ohne Prüfung, geprüft, Entwurf, keine", () => {
  assert.equal(standAufgabe([], true), "ohne_pruefung");
  assert.equal(standAufgabe([schritt({ id: "a", status: "geprueft" })], true), "ohne_pruefung");
  assert.equal(standAufgabe([schritt({ id: "a", status: "geprueft" }), schritt({ id: "b" })], false), "geprueft");
  assert.equal(standAufgabe([schritt({ id: "a" })], false), "entwurf");
  assert.equal(standAufgabe([], false), "keine");
  // Ausgeblendete zählen nicht
  assert.equal(standAufgabe([schritt({ id: "a", status: "geprueft", ausgeblendet: true })], false), "keine");
});

test("SR-123: verschiebe tauscht Nachbarn und lehnt den Rand ab", () => {
  assert.deepEqual(verschiebe(["a", "b", "c"], "b", -1), ["b", "a", "c"]);
  assert.deepEqual(verschiebe(["a", "b", "c"], "b", 1), ["a", "c", "b"]);
  assert.equal(verschiebe(["a", "b", "c"], "a", -1), null);
  assert.equal(verschiebe(["a", "b", "c"], "c", 1), null);
  assert.equal(verschiebe(["a"], "z", 1), null);
});

test("SR-123: Unterpunkte als Zeilen hin und zurück", () => {
  assert.deepEqual(unterpunkteAusText("  Sicht \r\n\n Schutzleiter  \n"), ["Sicht", "Schutzleiter"]);
  assert.equal(unterpunkteText(["A", "B"]), "A\nB");
  assert.deepEqual(unterpunkteAusText(""), []);
});

test("SR-123: Fehlertexte nennen keine Inhalte und haben eine Rückfallmeldung", () => {
  assert.match(fehlerText("42501"), /Berechtigung/);
  assert.match(fehlerText("22023"), /neu/);
  assert.match(fehlerText(undefined), /nicht geklappt/);
  assert.match(fehlerText("XX000"), /nicht geklappt/);
});

test("SR-124: Speicherpfad im Ordner der Aufgabe, Endung bereinigt", () => {
  const a = "00000000-0000-0000-0000-0000000000a1";
  assert.equal(aufgabeDateiPfad(a, "Grenzwerte.XLSX", "id1"), `aufgabe/${a}/id1.xlsx`);
  assert.equal(aufgabeDateiPfad(a, "ohne", "id2"), `aufgabe/${a}/id2`);
  assert.equal(aufgabeDateiPfad(a, "../x.p/df", "id3"), `aufgabe/${a}/id3.pdf`);
});
