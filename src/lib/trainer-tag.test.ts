// Tests für den Bereich der Trainer:innen (SR-81, Paket G2): Rollen-Gate,
// Tageswahl, Terminzustand und Anwesenheit speichern/stornieren.
// Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  anwesenheitAktion,
  bestaetigtZaehlen,
  datumAusParameter,
  heuteKacheln,
  nachtragOffen,
  zumTerminEingeschrieben,
  terminZustand,
  trainerZugang,
  zielOhneEinschreibung,
  // @ts-expect-error TS5097: .ts-Endung für node:test nötig
} from "./trainer-tag.ts";

test("Rollen-Gate: Trainer:in ohne aktive Einschreibung darf /trainer", () => {
  assert.deepEqual(trainerZugang({ istTrainer: true, hatAktiveEinschreibung: false }), { erlaubt: true });
});

test("Rollen-Gate: Lernende sehen /trainer nicht, auch mit Rolle trainer", () => {
  assert.deepEqual(trainerZugang({ istTrainer: false, hatAktiveEinschreibung: true }), { erlaubt: false, ziel: "/home" });
  assert.deepEqual(trainerZugang({ istTrainer: true, hatAktiveEinschreibung: true }), { erlaubt: false, ziel: "/home" });
});

test("Rollen-Gate: ohne Rolle und ohne Einschreibung zum Login", () => {
  assert.deepEqual(trainerZugang({ istTrainer: false, hatAktiveEinschreibung: false }), {
    erlaubt: false,
    ziel: "/login?error=keine-einschreibung",
  });
});

test("Lernenden-Bereich ohne Einschreibung: Trainer:in nach /trainer, sonst Login", () => {
  assert.equal(zielOhneEinschreibung(true), "/trainer");
  assert.equal(zielOhneEinschreibung(false), "/login?error=keine-einschreibung");
});

test("Datum aus dem Parameter, sonst heute", () => {
  assert.equal(datumAusParameter("2026-11-03", "2026-10-14"), "2026-11-03");
  assert.equal(datumAusParameter(undefined, "2026-10-14"), "2026-10-14");
  assert.equal(datumAusParameter("2026-02-30", "2026-10-14"), "2026-10-14");
  assert.equal(datumAusParameter("morgen", "2026-10-14"), "2026-10-14");
});

test("Terminzustand: später, jetzt, vorbei; ganztägig zählt der ganze Tag", () => {
  const d = "2026-11-03";
  assert.equal(terminZustand(`${d}T12:59:00`, d, "13:00:00", "17:00:00"), "spaeter");
  assert.equal(terminZustand(`${d}T13:00:00`, d, "13:00:00", "17:00:00"), "jetzt");
  assert.equal(terminZustand(`${d}T17:00:00`, d, "13:00:00", "17:00:00"), "vorbei");
  assert.equal(terminZustand(`${d}T08:00:00`, d, null, null), "jetzt");
  assert.equal(terminZustand("2026-11-04T08:00:00", d, null, null), "vorbei");
  assert.equal(terminZustand("2026-11-02T20:00:00", d, "13:00:00", "17:00:00"), "spaeter");
});

test("Anwesenheit: neu, unverändert, Storno auf die aktuelle Zeile", () => {
  assert.deepEqual(anwesenheitAktion(null, "anwesend"), { art: "neu" });
  assert.deepEqual(anwesenheitAktion({ id: "a1", status: "anwesend" }, "anwesend"), { art: "unveraendert" });
  assert.deepEqual(anwesenheitAktion({ id: "a1", status: "anwesend" }, "nicht anwesend"), {
    art: "storno",
    korrigiertId: "a1",
  });
});

test("Zählung bestätigt", () => {
  assert.deepEqual(bestaetigtZaehlen([null, { id: "a", status: "anwesend" }, { id: "b", status: "nicht anwesend" }]), {
    bestaetigt: 2,
    gesamt: 3,
  });
});

test("SR-81: Nachtrag-Hinweis nur für vergangene Termine mit fehlender Anwesenheit, ältester zuerst", () => {
  const t = (id: string, datum: string, erfasst: number, gesamt: number, start: string | null = "08:00") => ({ id, datum, start, titel: id, erfasst, gesamt });
  assert.equal(nachtragOffen([], "2027-01-06"), null);
  assert.equal(nachtragOffen([t("heute", "2027-01-06", 0, 12)], "2027-01-06"), null, "heute zählt nicht");
  assert.equal(nachtragOffen([t("voll", "2027-01-05", 12, 12)], "2027-01-06"), null, "alle erfasst");
  assert.equal(nachtragOffen([t("leer", "2027-01-05", 0, 0)], "2027-01-06"), null, "ohne Lernende");
  const stand = nachtragOffen(
    [t("b", "2027-01-05", 9, 12), t("a2", "2027-01-04", 0, 12, "13:00"), t("a1", "2027-01-04", 11, 12, "08:00")],
    "2027-01-06"
  );
  assert.equal(stand?.anzahl, 3);
  assert.equal(stand?.aeltester.id, "a1");
});

test("SR-81: Kacheln auf „Heute“ – alle Zustände", () => {
  const T = (id: string, start: string, zustand: "vorbei" | "jetzt" | "spaeter", erfasst: number, gesamt: number, unterlagen: number, unterlagenPlatz = true) => ({
    id, titel: id, start, zustand, erfasst, gesamt, unterlagen, unterlagenPlatz,
  });

  // kein Termin
  const frei = heuteKacheln([], { text: "Montag, 11. Januar, 08:00", tag: "Montag" });
  assert.equal(frei.anwesenheit.zahl, "Kein Termin");
  assert.equal(frei.anwesenheit.knopf?.ziel, "naechster");
  assert.equal(frei.unterlagen.knopf?.ziel, "naechster-unterlagen");
  assert.equal(frei.allesErledigt, false);
  assert.equal(heuteKacheln([], null).anwesenheit.knopf, null);

  // künftiger Tag / noch nicht begonnen
  const zukunft = heuteKacheln([T("A", "08:00:00", "spaeter", 0, 12, 0), T("B", "13:00:00", "spaeter", 0, 12, 0)], null);
  assert.equal(zukunft.anwesenheit.zahl, "ab 08:00");
  assert.equal(zukunft.anwesenheit.knopf, null);
  assert.equal(zukunft.unterlagen.zahl, "2 Termine");
  assert.equal(zukunft.unterlagen.knopf?.text, "Vorab hochladen");
  assert.equal(zukunft.unterlagen.fertig, true, "vorab ist kein Handlungsbedarf");

  // offen
  const offen = heuteKacheln([T("Drehfeld", "08:00:00", "jetzt", 9, 12, 2), T("Schütze", "13:00:00", "spaeter", 0, 12, 0)], null);
  assert.equal(offen.anwesenheit.zahl, "9 von 12");
  assert.equal(offen.anwesenheit.text, "08:00 Drehfeld · noch nicht vollständig");
  assert.equal(offen.unterlagen.ton, "ruhig", "Unterlagen für den späteren Termin kommen nach dem Termin");
  assert.equal(offen.unterlagen.fertig, true);
  assert.equal(offen.allesErledigt, false);

  // Unterlagen fehlen erst nach Terminende
  const laufend = heuteKacheln([T("Drehfeld", "08:00:00", "jetzt", 12, 12, 0)], null);
  assert.equal(laufend.unterlagen.ton, "ruhig");
  assert.equal(laufend.allesErledigt, false, "ohne Unterlagen nicht alles erledigt");
  const danach = heuteKacheln([T("Drehfeld", "08:00:00", "vorbei", 12, 12, 0), T("Schütze", "13:00:00", "jetzt", 3, 12, 0)], null);
  assert.equal(danach.unterlagen.ton, "achtung");
  assert.equal(danach.unterlagen.text, "fehlen noch: 08:00 Drehfeld");
  assert.equal(danach.unterlagen.zahl, "1 Termin");

  // erledigt
  const fertig = heuteKacheln([T("Drehfeld", "08:00:00", "vorbei", 12, 12, 2), T("Schütze", "13:00:00", "vorbei", 12, 12, 1)], null);
  assert.equal(fertig.anwesenheit.zahl, "✓ Alle");
  assert.equal(heuteKacheln([T("A", "08:00:00", "vorbei", 12, 12, 1)], null).anwesenheit.zahl, "✓ 12 von 12");
  assert.equal(fertig.anwesenheit.knopf?.text, "Anwesenheit ansehen");
  assert.equal(fertig.unterlagen.zahl, "✓ Alle");
  assert.equal(fertig.allesErledigt, true);

  // erster Termin erledigt, zweiter kommt noch: nicht „alles erledigt“
  const halb = heuteKacheln([T("A", "08:00:00", "vorbei", 12, 12, 1), T("B", "13:00:00", "spaeter", 0, 12, 1)], null);
  assert.equal(halb.anwesenheit.text, "bestätigt · nächster Termin ab 13:00");
  assert.equal(halb.allesErledigt, false);

  // Begleitkurs ohne Platz für Unterlagen
  const kurs = heuteKacheln([T("Kurs", "08:00:00", "vorbei", 12, 12, 0, false)], null);
  assert.equal(kurs.unterlagen.knopf, null);
  assert.equal(kurs.allesErledigt, true);
});

test("zumTerminEingeschrieben: nur wer am Termintag schon eingeschrieben war", () => {
  assert.equal(zumTerminEingeschrieben("2026-10-20", "2026-10-24"), true, "vorher eingeschrieben");
  assert.equal(zumTerminEingeschrieben("2026-10-24", "2026-10-24"), true, "am Termintag eingeschrieben");
  assert.equal(zumTerminEingeschrieben("2026-10-28", "2026-10-24"), false, "erst danach eingeschrieben");
  assert.equal(zumTerminEingeschrieben(undefined, "2026-10-24"), true, "unbekannt zählt wie bisher");
});
