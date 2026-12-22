// Tests für die Tageszustände der Home-Seite (Brief Abschnitt 3, SR-73).
// Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { begruessungText, festigtAmTag, freieLage, getDayState, istWochenende, weitereHeute, zeitspanne, type TagesAktivitaeten } from "./home-tag.ts";

const DATUM = "2026-10-09";
const jetzt = (hhmm: string) => `${DATUM}T${hhmm}:00`;

const live = { id: "l1", titel: "Grundschaltungen", thema: null, start: "13:00:00", ende: "14:30:00", joinLink: null, lessonId: "les-1", trainerId: null };
const flexOffen = { id: "f1", titel: "Wissen festigen", thema: null, lessonId: "les-2", erledigt: false, begonnen: false, festigt: true };
const flexErledigt = { ...flexOffen, erledigt: true };
const praxis = { id: "p1", fieldJobId: "fj-1", titel: "Schuko-Verlängerung", standort: null, start: null, ende: null, durchgefuehrt: false, trainerId: null };

function tag(teil: Partial<TagesAktivitaeten>): TagesAktivitaeten {
  return { datum: DATUM, live: [], flex: [], praxis: [], ...teil };
}

test("A: Live-Session steht bevor, offene Selbstlernlektion steht darunter", () => {
  const z = getDayState(jetzt("09:00"), tag({ live: [live], flex: [flexOffen] }));
  assert.equal(z.zustand, "A");
  assert.ok(z.zustand === "A" && z.live.id === "l1");
});

test("B: zwischen Start und Ende läuft die Live-Session", () => {
  assert.equal(getDayState(jetzt("13:00"), tag({ live: [live], flex: [flexOffen] })).zustand, "B");
  assert.equal(getDayState(jetzt("14:29"), tag({ live: [live] })).zustand, "B");
});

test("C: nach dem Unterricht wird die offene Selbstlernlektion zum Fokus", () => {
  const z = getDayState(jetzt("14:30"), tag({ live: [live], flex: [flexOffen] }));
  assert.equal(z.zustand, "C");
  assert.ok(z.zustand === "C" && z.fokus.id === "f1");
});

test("C: auch an einem Tag nur mit Selbstlernen", () => {
  assert.equal(getDayState(jetzt("10:00"), tag({ flex: [flexOffen] })).zustand, "C");
});

test("D: alles von heute erledigt", () => {
  const z = getDayState(jetzt("18:00"), tag({ live: [live], flex: [flexErledigt] }));
  assert.equal(z.zustand, "D");
});

test("E: Praxistag ohne Uhrzeit läuft den ganzen Tag, vor kommendem Live-Unterricht", () => {
  const z = getDayState(jetzt("07:00"), tag({ praxis: [praxis], live: [live], flex: [flexOffen] }));
  assert.equal(z.zustand, "E");
});

test("Durchgeführter Praxistag bleibt die Praxistag-Karte (E)", () => {
  const z = getDayState(jetzt("16:00"), tag({ praxis: [{ ...praxis, durchgefuehrt: true }] }));
  assert.ok(z.zustand === "E" && z.praxis.durchgefuehrt);
});

test("F: nichts geplant", () => {
  const z = getDayState(jetzt("10:00"), tag({}));
  assert.ok(z.zustand === "F" && z.nachholen === null);
});

const nachholen = { lessonId: "les-alt", titel: "Ohmsches Gesetz", begonnen: false, datum: "2026-10-08" };

test("F: offene Lektion von früher wird zum Weiterlernen angeboten", () => {
  const z = getDayState(jetzt("10:00"), tag({ nachholen }));
  assert.ok(z.zustand === "F" && z.nachholen?.lessonId === "les-alt");
});

test("Offenes von früher gibt es nur am freien Tag", () => {
  for (const z of [
    getDayState(jetzt("09:00"), tag({ live: [live], nachholen })),
    getDayState(jetzt("18:00"), tag({ live: [live], nachholen })),
    getDayState(jetzt("07:00"), tag({ praxis: [praxis], nachholen })),
  ]) {
    assert.ok(!("nachholen" in z));
  }
});

const praxisMitZeit = { ...praxis, start: "08:00:00", ende: "16:00:00", phase: "planen" };
const abendLive = { ...live, id: "l9", start: "17:00:00", ende: "18:00:00" };

test("Vorrang (SR-93): läuft, dann kommt, dann offen", () => {
  const t = tag({ praxis: [praxisMitZeit], live: [abendLive], flex: [flexOffen] });
  assert.equal(getDayState(jetzt("07:00"), t).zustand, "E"); // beginnt vor dem Live-Termin
  assert.equal(getDayState(jetzt("10:00"), t).zustand, "E"); // läuft
  assert.equal(getDayState(jetzt("16:30"), t).zustand, "A"); // Live kommt noch
  assert.equal(getDayState(jetzt("17:30"), t).zustand, "B");
  assert.equal(getDayState(jetzt("18:30"), t).zustand, "E"); // offener Auftrag vor Selbstlernen
});

test("Vorrang (SR-93): früher Live-Termin vor dem Praxistag am Nachmittag", () => {
  const t = tag({ praxis: [{ ...praxisMitZeit, start: "14:00:00" }], live: [{ ...live, start: "09:00:00", ende: "10:00:00" }] });
  assert.equal(getDayState(jetzt("08:00"), t).zustand, "A");
  assert.equal(getDayState(jetzt("10:30"), t).zustand, "E");
});

test("Praxisaufträge fertig: kommender Live-Termin geht vor, sonst Erfolgsmoment mit offenem Selbstlernen darunter", () => {
  const t = tag({ praxis: [{ ...praxisMitZeit, phase: "abgeschlossen" }], live: [abendLive], flex: [flexOffen] });
  assert.equal(getDayState(jetzt("12:00"), t).zustand, "A");
  const abends = getDayState(jetzt("19:00"), t);
  assert.ok(abends.zustand === "E" && abends.alleFertig);
  assert.deepEqual(weitereHeute(jetzt("19:00"), t, abends).map((e) => e.art), ["selbstlernen", "nachLive"]);
});

test("Praxistag ohne Auftrag: nach dem Ende wird offenes Selbstlernen zum Fokus", () => {
  const praxistag = { start: "08:00:00", ende: "16:00:00", standort: null, trainerId: null, zweitTrainerId: null };
  assert.equal(getDayState(jetzt("10:00"), tag({ praxistag, flex: [flexOffen] })).zustand, "P");
  assert.equal(getDayState(jetzt("17:00"), tag({ praxistag, flex: [flexOffen] })).zustand, "C");
  assert.equal(getDayState(jetzt("17:00"), tag({ praxistag })).zustand, "D");
});

test("Mehrere Live-Sessions: die nächste bevorstehende wird gewählt", () => {
  const frueh = { ...live, id: "l0", start: "08:00:00", ende: "09:30:00" };
  const z = getDayState(jetzt("10:00"), tag({ live: [live, frueh] }));
  assert.ok(z.zustand === "A" && z.live.id === "l1");
});

test("E (SR-93): mehrere Praxisaufträge, Fokus auf den nächsten offenen", () => {
  const p1 = { ...praxis, id: "p1", fieldJobId: "fj-1", phase: "abgeschlossen" };
  const p2 = { ...praxis, id: "p2", fieldJobId: "fj-2", phase: "planen" };
  const p3 = { ...praxis, id: "p3", fieldJobId: "fj-3", phase: "informieren" };
  const z = getDayState(jetzt("10:00"), tag({ praxis: [p1, p2, p3] }));
  assert.ok(z.zustand === "E" && z.praxis.id === "p2" && z.alle.length === 3 && !z.alleFertig);
});

test("E (SR-93): alle Praxisaufträge abgeschlossen", () => {
  const fertig = { ...praxis, phase: "abgeschlossen" };
  const z = getDayState(jetzt("16:00"), tag({ praxis: [fertig, { ...fertig, id: "p2", fieldJobId: "fj-2" }] }));
  assert.ok(z.zustand === "E" && z.alleFertig && z.praxis.id === "p1");
});

test("Begrüßung nach Tageszeit (SR-93)", () => {
  assert.equal(begruessungText("Kim", jetzt("10:59")), "Guten Morgen Kim");
  assert.equal(begruessungText("Kim", jetzt("11:00")), "Hallo Kim");
  assert.equal(begruessungText("Kim", jetzt("16:59")), "Hallo Kim");
  assert.equal(begruessungText("", jetzt("17:00")), "Guten Abend");
});

test("Wochenende (SR-93)", () => {
  assert.equal(istWochenende("2026-11-14"), true);
  assert.equal(istWochenende("2026-11-15"), true);
  assert.equal(istWochenende("2026-11-16"), false);
});

test("SR-94: Labortag ist Fokus, wenn kein Praxisauftrag offen ist, und nie 'geschafft'", () => {
  const labor = { ...praxis, id: "l1", fieldJobId: "fj-l", titel: "Labor", labor: true, phase: "informieren" };
  const allein = getDayState("2026-11-18T09:00:00", { datum: "2026-11-18", live: [], flex: [], praxis: [labor] });
  assert.equal(allein.zustand, "E");
  if (allein.zustand === "E") {
    assert.equal(allein.praxis.id, "l1");
    assert.equal(allein.alleFertig, false);
  }
  const offen = { ...praxis, phase: "planen" };
  const gemischt = getDayState("2026-11-18T09:00:00", { datum: "2026-11-18", live: [], flex: [], praxis: [labor, offen] });
  if (gemischt.zustand === "E") assert.equal(gemischt.praxis.id, "p1");
  else assert.fail("E erwartet");
});

test("Weiteres von heute: nach Uhrzeit, ohne die Hauptaufgabe, zuletzt der Weg zurück zur Lektion", () => {
  const frueh = { ...live, id: "l0", start: "08:00:00", ende: "09:30:00", hatUnterlagen: true };
  const spaet = { ...live, id: "l2", start: "15:30:00", ende: "16:00:00" };
  const t = tag({ live: [spaet, live, frueh], flex: [flexOffen, { ...flexErledigt, id: "f2" }] });
  const namen = (hhmm: string) =>
    weitereHeute(jetzt(hhmm), t, getDayState(jetzt(hhmm), t)).map((e) =>
      e.art === "live" || e.art === "nachLive" ? `${e.art}:${e.live.id}` : e.art === "selbstlernen" ? e.lektion.id : e.art
    );
  assert.deepEqual(namen("07:00"), ["live:l1", "live:l2", "f1"]);
  assert.deepEqual(namen("10:00"), ["live:l2", "f1", "nachLive:l0"]);
  assert.deepEqual(namen("17:00"), ["nachLive:l2", "nachLive:l1", "nachLive:l0"]);
  assert.equal(zeitspanne("13:00:00", "14:30:00"), "13:00 – 14:30");
});

const pruefung = { id: "s1", art: "pruefung" as const, titel: "Abschlussprüfung", thema: null, start: "14:00:00", ende: "15:30:00", ort: null };

test("S (SR-93, SR-116): Prüfung zählt wie ein Termin, kein 'geschafft' davor", () => {
  const vormittag = { ...live, start: "09:00:00", ende: "10:00:00" };
  const t = tag({ live: [vormittag], sonder: [pruefung] });
  const lage = (hhmm: string) => getDayState(jetzt(hhmm), t).zustand;
  assert.deepEqual([lage("08:00"), lage("09:30"), lage("11:00"), lage("14:30"), lage("15:30")], ["A", "B", "S", "S", "D"]);
  assert.deepEqual(weitereHeute(jetzt("08:00"), t, getDayState(jetzt("08:00"), t)).map((e) => e.art), ["sonder"]);
  assert.deepEqual(weitereHeute(jetzt("16:00"), t, getDayState(jetzt("16:00"), t)).map((e) => e.art), ["nachLive"]);
  // Prüfung vor dem Live-Unterricht: Sie ist zuerst dran.
  assert.equal(getDayState(jetzt("08:00"), tag({ live: [{ ...live, start: "16:00:00", ende: "17:00:00" }], sonder: [pruefung] })).zustand, "S");
});

test("S: ganztägige Prüfung hinter Terminen mit Uhrzeit, Feiertag bleibt frei", () => {
  const ganztags = { ...pruefung, start: null, ende: null };
  assert.equal(getDayState(jetzt("09:00"), tag({ live: [live], sonder: [ganztags] })).zustand, "A");
  assert.equal(getDayState(jetzt("15:00"), tag({ live: [live], flex: [flexOffen], sonder: [ganztags] })).zustand, "S");
  const feiertag = tag({ sonder: [{ ...ganztags, art: "feiertag" as const }] });
  const z = getDayState(jetzt("09:00"), feiertag);
  assert.equal(z.zustand, "F");
  assert.deepEqual(weitereHeute(jetzt("09:00"), feiertag, z), []);
});

test("SR-94: Labortag ist mit seinem Ende vorbei, Unterlagen bleiben erreichbar", () => {
  const labor = { ...praxis, id: "l1", labor: true, phase: "informieren", start: "08:00:00", ende: "16:00:00" };
  const allein = tag({ praxis: [labor] });
  const abends = getDayState(jetzt("20:00"), allein);
  assert.equal(abends.zustand, "D");
  assert.deepEqual(weitereHeute(jetzt("20:00"), allein, abends).map((e) => e.art), ["nachLabor"]);
  // Mit fertigem Auftrag am selben Tag bleibt abends der Erfolgsmoment.
  const gemischt = getDayState(jetzt("20:00"), tag({ praxis: [labor, { ...praxis, phase: "abgeschlossen" }] }));
  assert.ok(gemischt.zustand === "E" && gemischt.alleFertig && gemischt.alle.length === 1);
});

test("Weiteres von heute: die anderen Praxisaufträge neben dem Fokus", () => {
  const t = tag({ praxis: [{ ...praxis, id: "p1", phase: "abgeschlossen" }, { ...praxis, id: "p2", phase: "planen" }] });
  const z = getDayState(jetzt("10:00"), t);
  assert.deepEqual(weitereHeute(jetzt("10:00"), t, z).map((e) => e.art === "praxis" && e.praxis.id), ["p1"]);
});

test("Freier Tag (SR-79, SR-109): Vorrang der Einladung", () => {
  const samstag = "2026-10-10";
  const montag = "2026-10-12";
  const neu = { mitFragen: true, erledigt: false };
  assert.equal(freieLage(samstag, nachholen, neu, true), "offen");
  assert.equal(freieLage(samstag, { ...nachholen, datum: "2026-10-01" }, neu, true), "pruefungstrainer");
  assert.equal(freieLage(montag, nachholen, neu, true), "pruefungstrainer");
  assert.equal(freieLage(montag, null, { mitFragen: true, erledigt: true }, true), "geuebt");
  assert.equal(freieLage(montag, null, { mitFragen: false, erledigt: false }, true), "woerter");
  assert.equal(freieLage(montag, null, null, true), "woerter");
  assert.equal(freieLage(montag, null, null, false), "frei");
});

test("SR-109 „Wissen festigen“: nur zur Live-Lektion desselben Tages (wie im Stundenplan)", () => {
  const heute = new Set(["live-a"]);
  assert.equal(festigtAmTag("live-a", heute), true);
  assert.equal(festigtAmTag("live-b", heute), false);
  assert.equal(festigtAmTag(null, heute), false);
  assert.equal(festigtAmTag("live-a", new Set()), false);
});
