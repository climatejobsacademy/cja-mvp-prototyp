// Tests für den Prüfungstrainer (SR-118). Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  alsFrageZeile,
  ALLE_MODULE,
  gewaehltesModul,
  modulAusParameter,
  pruefungstrainerFreigeschaltet,
  pruefungstrainerHref,
  rundenFazit,
  sicherProzent,
  standText,
  trainerVerweisHref,
  // @ts-expect-error TS5097: .ts-Endung für node:test nötig
} from "./pruefungstrainer.ts";

const ID = "0f6b1c2a-1111-4a2b-9c3d-123456789abc";

test("Modul-Filter nur mit gültiger UUID", () => {
  assert.equal(modulAusParameter(ID), ID);
  assert.equal(modulAusParameter([ID, "x"]), ID);
  assert.equal(modulAusParameter("alle"), null);
  assert.equal(modulAusParameter(undefined), null);
  assert.equal(pruefungstrainerHref(), "/pruefungstrainer");
  assert.equal(pruefungstrainerHref(ID), `/pruefungstrainer?modul=${ID}`);
  assert.equal(pruefungstrainerHref(null, "2027-01-08T09:00"), "/pruefungstrainer?now=2027-01-08T09%3A00");
  assert.equal(pruefungstrainerHref(ID, "2027-01-08T09:00"), `/pruefungstrainer?modul=${ID}&now=2027-01-08T09%3A00`);
});

test("Stand: Prozent und Satz", () => {
  assert.equal(sicherProzent({ gesamt: 0, sicher: 0 }), 0);
  assert.equal(sicherProzent({ gesamt: 200, sicher: 120 }), 60);
  assert.match(standText({ gesamt: 0, sicher: 0, wiederholen: 0 }), /erste Lektion/);
  assert.equal(standText({ gesamt: 5, sicher: 1, wiederholen: 1 }), "1 Frage wartet aufs Wiederholen.");
  assert.equal(standText({ gesamt: 5, sicher: 1, wiederholen: 3 }), "3 Fragen warten aufs Wiederholen.");
  assert.equal(standText({ gesamt: 5, sicher: 5, wiederholen: 0 }), "Alles wiederholt. Stark!");
  assert.match(standText({ gesamt: 5, sicher: 2, wiederholen: 0 }), /neuen Fragen/);
});

test("Fazit nach der Runde", () => {
  assert.match(rundenFazit(10, 10), /Alles richtig/);
  assert.match(rundenFazit(5, 10), /Gut gemacht/);
  assert.match(rundenFazit(2, 10), /Gut, dass du übst/);
});

test("Frage der Runde ist offen und behält Programm und Bild", () => {
  const z = alsFrageZeile({
    position: 1,
    frage_id: "f1",
    programme_id: "p1",
    fragetyp: "rechnen",
    fragetext: "Wie groß ist I?",
    bild: "a.png",
    bild_alt: "Schaltplan",
    bild_quelle: null,
    optionen: [{ nr: 1, text: "2 A" }, { nr: 2, text: "4 A" }, { nr: 3, text: "" , bild: "b.png", bild_alt: "B" }],
  });
  assert.equal(z.programme_id, "p1");
  assert.equal(z.gewaehlte_option, null);
  assert.equal(z.richtige_option, null);
  assert.equal(z.optionen.length, 3);
  assert.equal(z.bild, "a.png");
});

test("SR-107/118: freigeschaltet ab dem Datum der Kohorte, auch ohne Fragen", () => {
  assert.equal(pruefungstrainerFreigeschaltet(null, "2027-01-04"), false);
  assert.equal(pruefungstrainerFreigeschaltet("2027-01-04", "2027-01-03"), false);
  assert.equal(pruefungstrainerFreigeschaltet("2027-01-04", "2027-01-04"), true);
  assert.equal(pruefungstrainerFreigeschaltet("2027-01-04", "2027-01-09"), true);
});

test("SR-118: Verweis aus der Lektion erst ab ihrem Tag im Stundenplan", () => {
  // vorgearbeitet: Lektion kommt erst noch, die Fragen sind noch nicht im Pool
  assert.equal(trainerVerweisHref("2027-01-04", "2027-01-08", "2027-01-05"), null);
  assert.equal(trainerVerweisHref("2027-01-04", "2027-01-05", "2027-01-05"), "/pruefungstrainer");
  assert.equal(trainerVerweisHref("2027-01-04", "2026-12-10", "2027-01-05"), "/pruefungstrainer");
  // Prüfungstrainer noch nicht freigeschaltet, oder Lektion nicht im eigenen Plan
  assert.equal(trainerVerweisHref("2027-01-04", "2026-12-10", "2027-01-03"), null);
  assert.equal(trainerVerweisHref(null, "2026-12-10", "2027-01-05"), null);
  assert.equal(trainerVerweisHref("2027-01-04", null, "2027-01-05"), null);
});

test("SR-118: Einstieg öffnet das aktuelle Modul, „alle“ und Filter aus der Adresse gehen vor", () => {
  const A = "00000000-0000-0000-0000-00000000000a";
  const B = "00000000-0000-0000-0000-00000000000b";
  const zwei = [{ id: A }, { id: B }];
  assert.equal(gewaehltesModul(undefined, zwei, B), B);
  assert.equal(gewaehltesModul(ALLE_MODULE, zwei, B), null);
  assert.equal(gewaehltesModul(A, zwei, B), A);
  // unbekanntes Modul in der Adresse: aktuelles Modul
  assert.equal(gewaehltesModul("00000000-0000-0000-0000-00000000000c", zwei, B), B);
  // ohne aktuelles Modul oder nur ein Modul: kein Filter
  assert.equal(gewaehltesModul(undefined, zwei, null), null);
  assert.equal(gewaehltesModul(undefined, [{ id: A }], A), null);
  assert.equal(gewaehltesModul(undefined, [], null), null);
  assert.equal(pruefungstrainerHref(ALLE_MODULE), "/pruefungstrainer?modul=alle");
});
