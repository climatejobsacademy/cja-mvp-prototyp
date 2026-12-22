// Tests für das neue Lektionslayout: Kachel-Texte, Übungsstand, Teststand,
// Übergänge und Ring-Anteile. Ohne Datenbank. `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  empfehlungLabel,
  teilschrittAuswertung,
  fragenFalschText,
  ordneEmpfehlungen,
  ersterUngeoeffneter,
  geoeffnetKachelStatus,
  geoeffnetStatus,
  materialInfo,
  naechsterSchritt,
  nebenwege,
  nummerAusPfad,
  ringAnteile,
  testMachbar,
  testStand,
  uebenKachelStatus,
  uebungStand,
  zielHref,
  // @ts-expect-error TS5097: .ts-Endung für node:test nötig
} from "./lektion-layout.ts";
import type { Durchgang } from "./pruefung.ts";

const st = (zuletztRichtig: boolean | null, versuche = zuletztRichtig === null ? 0 : 1) => ({ zuletztRichtig, versuche });

test("Kachel Lesen: nur PDFs → PDFs, sonst Dateien", () => {
  assert.equal(materialInfo(["PDF"]), "1 PDF");
  assert.equal(materialInfo(["pdf", "PDF"]), "2 PDFs");
  assert.equal(materialInfo(["PDF", "DOCX"]), "2 Dateien");
  assert.equal(materialInfo(["PDF", null]), "2 Dateien");
});

test("Übungsstand: offen, begonnen, erledigt mit richtigen Stationen", () => {
  assert.deepEqual(uebungStand([st(null), st(null)]), { art: "offen", richtig: 0, gesamt: 2 });
  assert.deepEqual(uebungStand([st(true), st(null)]), { art: "begonnen", richtig: 1, gesamt: 2 });
  assert.deepEqual(uebungStand([st(true), st(false)]), { art: "erledigt", richtig: 1, gesamt: 2 });
});

test("Kachel Üben: Noch offen, x von y, Erledigt", () => {
  const offen = uebungStand([st(null)]);
  const fertig = uebungStand([st(true)]);
  assert.deepEqual(uebenKachelStatus([offen, offen]), { art: "offen", text: "Noch offen" });
  assert.deepEqual(uebenKachelStatus([fertig, offen]), { art: "begonnen", text: "1 von 2" });
  assert.deepEqual(uebenKachelStatus([fertig, fertig]), { art: "erledigt", text: "Erledigt" });
});

function d(nummer: number, richtig: number | null, gewertet: boolean | null, anzahl = 10): Durchgang {
  return {
    id: `d${nummer}`,
    nummer,
    anzahlFragen: anzahl,
    richtig,
    gewertet,
    bestanden: richtig === null ? null : richtig >= 7,
  };
}

test("Teststand: offen, läuft, nicht bestanden, verbraucht, bestanden", () => {
  assert.deepEqual(testStand([]), { art: "offen" });
  assert.deepEqual(testStand([d(1, null, null)]), { art: "laeuft" });
  assert.deepEqual(testStand([d(1, 5, true)]), { art: "nicht_bestanden", richtig: 5, gesamt: 10, versuch: 1 });
  assert.deepEqual(testStand([d(1, 5, true), d(2, 4, true), d(3, 6, true)]), { art: "verbraucht", richtig: 6, gesamt: 10 });
  // Bestanden geht vor, auch wenn danach noch geübt wird.
  assert.deepEqual(testStand([d(1, 5, true), d(2, 8, true), d(3, null, null)]), { art: "bestanden", richtig: 8, gesamt: 10 });
});

test("Übergänge: gleiche Tätigkeit, dann Übungen, dann Test, sonst Lektion", () => {
  const anzahl = { ansehen: 2, ueben: 3 };
  assert.deepEqual(naechsterSchritt("ansehen", 1, anzahl, true), { label: "Weiter zu Video 2", ziel: { art: "ansehen", nr: 2 } });
  assert.deepEqual(naechsterSchritt("ansehen", 2, anzahl, true), { label: "Weiter zu den Übungen", ziel: { art: "ueben", nr: 1 } });
  assert.deepEqual(naechsterSchritt("ueben", 3, anzahl, true), { label: "Weiter zum Abschlusstest", ziel: { art: "test" } });
  assert.deepEqual(naechsterSchritt("ueben", 3, anzahl, false), { label: "Zurück zur Lektion", ziel: { art: "lektion" } });
  assert.deepEqual(naechsterSchritt("ansehen", 2, { ansehen: 2, ueben: 0 }, true).ziel, { art: "test" });
  assert.equal(zielHref("L", { art: "ueben", nr: 2 }), "/content/L/ueben/2");
  assert.equal(zielHref("L", { art: "test" }), "/content/L/test");
});

test("SR-114: Nebenwege, überspringen und direkt zum Test, kein Ziel doppelt", () => {
  const labels = (...a: Parameters<typeof nebenwege>) => nebenwege(...a).map((w) => w.label);
  const video2 = { art: "ansehen", nr: 2 } as const;
  assert.deepEqual(labels(video2, true, false), ["Überspringen", "Direkt zum Test"]);
  assert.deepEqual(labels(video2, true, true), ["Direkt zum Test"]);
  assert.deepEqual(labels({ art: "test" }, true, false), ["Direkt zum Test"]);
  assert.deepEqual(labels({ art: "test" }, true, true), []);
  assert.deepEqual(labels({ art: "lektion" }, false, false), ["Überspringen"]);
  assert.deepEqual(labels({ art: "lektion" }, false, true), []);
});

test("SR-105: Test machbar, nicht ohne Test, nicht nach bestanden oder drittem Versuch", () => {
  assert.equal(testMachbar(null), false);
  assert.equal(testMachbar({ art: "offen" }), true);
  assert.equal(testMachbar({ art: "laeuft" }), true);
  assert.equal(testMachbar({ art: "nicht_bestanden", richtig: 5, gesamt: 10, versuch: 1 }), true);
  assert.equal(testMachbar({ art: "verbraucht", richtig: 5, gesamt: 10 }), false);
  assert.equal(testMachbar({ art: "bestanden", richtig: 8, gesamt: 10 }), false);
});

test("Nummer aus der Adresse: nur 1 bis Anzahl", () => {
  assert.equal(nummerAusPfad("2", 3), 2);
  assert.equal(nummerAusPfad("0", 3), null);
  assert.equal(nummerAusPfad("4", 3), null);
  assert.equal(nummerAusPfad("1a", 3), null);
  assert.equal(nummerAusPfad("01", 3), null);
});

test("Ring: erreicht und kommt dazu in Prozent, nie über 100", () => {
  assert.deepEqual(ringAnteile(3, 2, 8), { prozent: 38, dazu: 25 });
  assert.deepEqual(ringAnteile(8, 2, 8), { prozent: 100, dazu: 0 });
  assert.deepEqual(ringAnteile(0, 0, 0), { prozent: 0, dazu: 0 });
});

test("Geöffnet: Zeile Neu/Geöffnet, Kachel Neu, x von y, Geöffnet bzw. Erledigt", () => {
  assert.deepEqual(geoeffnetStatus(false), { art: "offen", text: "Neu" });
  assert.deepEqual(geoeffnetStatus(true), { art: "erledigt", text: "Geöffnet" });
  assert.deepEqual(geoeffnetKachelStatus([false, false], "lesen"), { art: "offen", text: "Neu" });
  assert.deepEqual(geoeffnetKachelStatus([true, false], "ansehen"), { art: "begonnen", text: "1 von 2" });
  assert.deepEqual(geoeffnetKachelStatus([true, true], "lesen"), { art: "erledigt", text: "Geöffnet" });
  assert.deepEqual(geoeffnetKachelStatus([true, true], "ansehen"), { art: "erledigt", text: "Erledigt" });
  assert.deepEqual(geoeffnetKachelStatus([true], "ansehen"), { art: "erledigt", text: "Geöffnet" });
  assert.equal(ersterUngeoeffneter([true, false, false]), 1);
  assert.equal(ersterUngeoeffneter([true, true]), 0);
});

test("Empfehlung: meiste falsche Fragen, bei Gleichstand Video vor Übung", () => {
  const v2 = { art: "ansehen" as const, nr: 2, falsche: 3 };
  const u3 = { art: "ueben" as const, nr: 3, falsche: 3 };
  const u1 = { art: "ueben" as const, nr: 1, falsche: 1 };
  const r = ordneEmpfehlungen([u1, u3, v2]);
  assert.deepEqual(r.haupt, v2);
  assert.deepEqual(r.jeTaetigkeit, { ansehen: v2, ueben: u3 });
  assert.deepEqual(ordneEmpfehlungen([]), { haupt: null, jeTaetigkeit: {} });
  assert.equal(empfehlungLabel(v2), "Video 2 ansehen");
  assert.equal(empfehlungLabel(u1), "Übung 1 starten");
  assert.equal(fragenFalschText(1), "1 Frage falsch");
  assert.equal(fragenFalschText(3), "3 Fragen falsch");
});

test("Empfehlungen je Teilschritt: noch üben ab einer falschen, höchstens drei, meiste falsche zuerst", () => {
  const z = (titel: string, gefragt: number, falsche: number, videos: string[] = [], uebungen: string[] = []) => ({ titel, gefragt, falsche, videos, uebungen });
  const { ueben, sitzt } = teilschrittAuswertung(
    [z("A", 3, 1), z("B", 2, 0), z("C", 3, 2), z("D", 2, 1), z("E", 2, 1)],
    [],
    []
  );
  assert.deepEqual(ueben.map((t) => t.titel), ["C", "A", "D"]);
  assert.deepEqual(sitzt.map((t) => [t.titel, t.richtig, t.gefragt]), [["B", 2, 2]]);
});

test("Empfehlungen je Teilschritt: abwechselnd Video und Übung, höchstens drei, unbekannte fallen weg", () => {
  const videos = [{ id: "v1", titel: "Drehfeld" }, { id: "v2", titel: "Schlupf" }];
  const uebungen = [{ id: "u1", titel: "Stern oder Dreieck?" }, { id: "u2", titel: "Leistungsschild" }];
  const { ueben } = teilschrittAuswertung(
    [{ titel: "A", gefragt: 3, falsche: 2, videos: ["v2", "weg", "v1"], uebungen: ["u2", "u1"] }],
    videos,
    uebungen
  );
  assert.deepEqual(ueben[0].verweise, [
    { art: "ansehen", nr: 2, titel: "Schlupf" },
    { art: "ueben", nr: 2, titel: "Leistungsschild" },
    { art: "ansehen", nr: 1, titel: "Drehfeld" },
  ]);
  assert.equal(ueben[0].richtig, 1);
});
