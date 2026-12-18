// Tests für die Tageszustände der Home-Seite (Brief Abschnitt 3, SR-73).
// Ausführen mit `npm test`.

import assert from "node:assert/strict";
import { test } from "node:test";

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { begruessungText, festigtAmTag, getDayState, heuteNoch, istAbend, istWochenende, zeitspanne, type TagesAktivitaeten } from "./home-tag.ts";

const DATUM = "2026-10-09";
const jetzt = (hhmm: string) => `${DATUM}T${hhmm}:00`;

const live = { id: "l1", titel: "Grundschaltungen", thema: null, start: "13:00:00", ende: "14:30:00", joinLink: null, lessonId: "les-1", trainerId: null };
const flexOffen = { id: "f1", titel: "Wissen festigen", thema: null, lessonId: "les-2", erledigt: false, begonnen: false, festigt: true };
const flexErledigt = { ...flexOffen, erledigt: true };
const praxis = { id: "p1", fieldJobId: "fj-1", titel: "Schuko-Verlängerung", standort: null, start: null, ende: null, durchgefuehrt: false, trainerId: null };

function tag(teil: Partial<TagesAktivitaeten>): TagesAktivitaeten {
  return { datum: DATUM, live: [], flex: [], praxis: [], ...teil };
}

test("A: Live-Session steht bevor, offene Selbstlernlektion ist nur 'danach'", () => {
  const z = getDayState(jetzt("09:00"), tag({ live: [live], flex: [flexOffen] }));
  assert.equal(z.zustand, "A");
  assert.ok(z.zustand === "A" && z.live.id === "l1" && z.danach?.id === "f1");
});

test("B: zwischen Start und Ende läuft die Live-Session", () => {
  assert.equal(getDayState(jetzt("13:00"), tag({ live: [live], flex: [flexOffen] })).zustand, "B");
  assert.equal(getDayState(jetzt("14:29"), tag({ live: [live] })).zustand, "B");
});

test("C: nach dem Unterricht wird die offene Selbstlernlektion zum Fokus", () => {
  const z = getDayState(jetzt("14:30"), tag({ live: [live], flex: [flexOffen] }));
  assert.equal(z.zustand, "C");
  assert.ok(z.zustand === "C" && z.fokus.id === "f1" && z.erledigt[0].typ === "live");
});

test("C: auch an einem Tag nur mit Selbstlernen", () => {
  assert.equal(getDayState(jetzt("10:00"), tag({ flex: [flexOffen] })).zustand, "C");
});

test("D: alles von heute erledigt", () => {
  const z = getDayState(jetzt("18:00"), tag({ live: [live], flex: [flexErledigt] }));
  assert.equal(z.zustand, "D");
  assert.ok(z.zustand === "D" && z.erledigt.length === 2);
});

test("E: offener Praxistag hat Vorrang, auch vor Live-Unterricht", () => {
  const z = getDayState(jetzt("07:00"), tag({ praxis: [praxis], live: [live], flex: [flexOffen] }));
  assert.equal(z.zustand, "E");
  assert.ok(z.zustand === "E" && z.danach?.id === "f1");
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

test("E: 'Noch offen von …' nur, wenn heute nichts Flexibles offen ist", () => {
  const ohneFlex = getDayState(jetzt("07:00"), tag({ praxis: [praxis], nachholen }));
  assert.ok(ohneFlex.zustand === "E" && ohneFlex.nachholen?.lessonId === "les-alt");
  const mitFlex = getDayState(jetzt("07:00"), tag({ praxis: [praxis], flex: [flexOffen], nachholen }));
  assert.ok(mitFlex.zustand === "E" && mitFlex.nachholen === null && mitFlex.danach?.id === "f1");
});

test("A/B/C/D zeigen nie Offenes von früher", () => {
  const a = getDayState(jetzt("09:00"), tag({ live: [live], nachholen }));
  const d = getDayState(jetzt("18:00"), tag({ live: [live], nachholen }));
  assert.equal(a.zustand, "A");
  assert.equal(d.zustand, "D");
  assert.ok(!("nachholen" in a) && !("nachholen" in d));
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
  assert.equal(istAbend(jetzt("17:00")), true);
  assert.equal(istAbend(jetzt("16:59")), false);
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

test("Heute noch (10.12.2026): nur kommende feste Termine ohne den Fokus, nach Uhrzeit", () => {
  const frueh = { ...live, id: "l0", start: "08:00:00", ende: "09:30:00" };
  const spaet = { ...live, id: "l2", start: "15:30:00", ende: "16:00:00", trainerId: "t1" };
  const praxisOhneZeit = { id: "p0", fieldJobId: "f0", titel: "Werkstatt", standort: null, start: null, ende: null, durchgefuehrt: false, trainerId: null };
  const praxisMitZeit = { ...praxisOhneZeit, id: "p1", start: "14:00:00", ende: "15:00:00" };
  const tag: TagesAktivitaeten = { datum: "2027-01-04", live: [spaet, live, frueh], flex: [], praxis: [praxisOhneZeit, praxisMitZeit] };
  const ids = (jetzt: string, fokus: string | null) => heuteNoch(jetzt, tag, fokus).map((e) => e.id);
  assert.deepEqual(ids("2027-01-04T10:00:00", "l1"), ["p1", "l2"]);
  assert.deepEqual(ids("2027-01-04T10:00:00", null), ["l1", "p1", "l2"]);
  assert.deepEqual(ids("2027-01-04T13:30:00", "l1"), ["p1", "l2"]);
  assert.deepEqual(ids("2027-01-04T16:00:00", null), []);
  assert.equal(zeitspanne("13:00:00", "14:30:00"), "13:00 – 14:30");
});

test("SR-109 „Wissen festigen“: nur zur Live-Lektion desselben Tages (wie im Stundenplan)", () => {
  const heute = new Set(["live-a"]);
  assert.equal(festigtAmTag("live-a", heute), true);
  assert.equal(festigtAmTag("live-b", heute), false);
  assert.equal(festigtAmTag(null, heute), false);
  assert.equal(festigtAmTag("live-a", new Set()), false);
});
