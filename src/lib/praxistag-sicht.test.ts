// SR-120, SR-121 (Pool-Karte, Schritt C): Lernende sehen zugewiesene Aufträge
// erst ab dem Praxistag; ein Praxistag mit Zuweisung steht auch ohne Auftrag im Plan.
import assert from "node:assert/strict";
import { test } from "node:test";

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { leererZuweisungstag, vorDemPraxistag, zuweisungsTage } from "./praxistag-sicht.ts";
// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { fortschrittKurz, fortschrittText, praxistagFortschritt, praxistagTitel } from "./praxistag-kachel.ts";
// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { getDayState } from "./home-tag.ts";

const tag = (id: string, zuweisung: boolean) => ({
  id,
  datum: "2027-01-18",
  start: "08:00:00",
  ende: "17:00:00",
  standort: null,
  labor: false,
  zuweisung,
  trainerIds: ["t1", "t2"],
});

test("SR-121: Auftrag an künftigem Zuweisungstag ist verborgen, ab dem Tag sichtbar", () => {
  const tage = zuweisungsTage([tag("z", true), tag("p", false)]);
  const job = { datum: "2027-01-18", praxistag_id: "z" };
  assert.equal(vorDemPraxistag(job, "2027-01-17", tage), true);
  assert.equal(vorDemPraxistag(job, "2027-01-18", tage), false);
  assert.equal(vorDemPraxistag(job, "2027-01-19", tage), false);
});

test("SR-121: feste Aufträge (Plan-Modul oder ohne Praxistag) bleiben vorab sichtbar", () => {
  const tage = zuweisungsTage([tag("z", true), tag("p", false)]);
  assert.equal(vorDemPraxistag({ datum: "2027-01-18", praxistag_id: "p" }, "2027-01-01", tage), false);
  assert.equal(vorDemPraxistag({ datum: "2027-01-18", praxistag_id: null }, "2027-01-01", tage), false);
});

test("SR-120: Zuweisungstag ohne Auftrag zählt als leerer Praxistag, Plan-Tag nicht", () => {
  assert.equal(leererZuweisungstag(tag("z", true), 0)?.id, "z");
  assert.equal(leererZuweisungstag(tag("z", true), 2), null);
  assert.equal(leererZuweisungstag(tag("p", false), 0), null);
  assert.equal(leererZuweisungstag(null, 0), null);
});

test("SR-120: Kachel ohne Auftrag heißt „Praxistag“ mit „Aufträge vor Ort“", () => {
  const f = praxistagFortschritt([]);
  assert.equal(praxistagTitel([]), "Praxistag");
  assert.equal(fortschrittText(f), "Aufträge vor Ort");
  assert.equal(fortschrittKurz(f), "vor Ort");
});

test("SR-121: Home zeigt am Zuweisungstag ohne Auftrag Zustand P, mit Auftrag E", () => {
  const praxistag = { start: "08:00:00", ende: "17:00:00", standort: null, trainerId: "t1", zweitTrainerId: null };
  const leer = getDayState("2027-01-18T09:00", { datum: "2027-01-18", live: [], flex: [], praxis: [], praxistag });
  assert.equal(leer.zustand, "P");
  const auftrag = { id: "s", fieldJobId: "j", titel: "Auftrag", standort: null, start: null, ende: null, durchgefuehrt: false, trainerId: "t1", phase: "informieren" };
  const voll = getDayState("2027-01-18T09:00", { datum: "2027-01-18", live: [], flex: [], praxis: [auftrag], praxistag: null });
  assert.equal(voll.zustand, "E");
});
