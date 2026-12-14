// scripts/import-plan/vokabeln.mjs
// Wandelt die Tabs „Vokabeln“ und „Warm-up“ der Vokabel-Excel in Vokabeln und
// Warm-ups für die Vokabelquelle (Migration 0076, SR-104, SR-84) um. Reine
// Funktion ohne Datenbank und ohne Uhr; getestet in vokabeln.test.mjs.
// Anleitung: docs/import-plan.md, Abschnitt „Vokabelquelle und Warm-ups“.
//
// Regeln:
// - Tab „Vokabeln“: je Zeile ein Wort mit Kennung (eindeutig in der Datei,
//   stabil über Importe: gleiche Kennung = dasselbe Wort, wird geändert statt
//   verdoppelt). Wort, Erklärung und Beispiel sind Pflicht; Bild nur als
//   Dateiname PNG/JPG/WebP, dann mit Bildbeschreibung; Bildquelle optional,
//   nur mit Bild, höchstens 300 Zeichen (0079, ergänzt 03.12.2026); Formen
//   optional, kommagetrennt (Vokabelklick, SR-24).
// - Tab „Warm-up“: je Zeile eine Karte. Termin = Kennung eines Termins im Tab
//   Stundenplan der Plan-Excel; aufgelöst über den Kurs des Termins zu dessen
//   erster Live-Lektion (wie Fachsprache). Nr = Reihenfolge, lückenlos ab 1 je
//   Termin. Vokabel = Kennung aus dem Tab „Vokabeln“ derselben Datei.
// - Zwei Termine desselben Kurses müssen dieselbe Kartenliste haben (ein
//   Warm-up je Lektion).
// - Der Status kommt hier nie vor: der Import setzt nie „veröffentlicht“.
// - Unbekannte Spalten und Tabs und leere Zeilen sind kein Fehler.

import { formenAus } from "./fachsprache.mjs";
import { ZEILE } from "./xlsx.mjs";

export const VOKABEL_TABS = ["Vokabeln", "Warm-up"];

/** Höchstlänge der Bildquelle, wie der Check in 0079. */
export const BILDQUELLE_MAX = 300;

const KENNUNG_MUSTER = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/;
const BILD_MUSTER = /^[a-z0-9][a-z0-9._-]{0,99}\.(png|jpe?g|webp)$/i;

const text = (wert) => (wert ?? "").toString().trim();
const leer = (z, spalten) => spalten.every((s) => !text(z[s]));

/** "3", "3.0", "3,0" -> 3; sonst null. */
function ganzeZahl(wert) {
  const m = /^(\d+)(?:[.,]0+)?$/.exec(text(wert));
  return m ? Number(m[1]) : null;
}

/**
 * Wählt die Quelle der beiden Tabs: aus der Plan-Excel, wenn dort vorhanden,
 * sonst aus der zweiten Datei (--vokabel-datei).
 */
export function waehleVokabelTabs(planTabs, dateiTabs) {
  const imPlan = VOKABEL_TABS.filter((n) => planTabs?.[n]);
  if (imPlan.length) {
    const fehlt = VOKABEL_TABS.filter((n) => !planTabs[n]);
    if (fehlt.length) throw new Error(`Vokabeln: In der Plan-Excel fehlen die Tabs ${fehlt.map((n) => `"${n}"`).join(", ")}.`);
    return { tabs: planTabs, quelle: "plan" };
  }
  if (!dateiTabs) {
    throw new Error("Vokabeln: Die Tabs Vokabeln und Warm-up stehen nicht in der Plan-Excel; --vokabel-datei <pfad.xlsx> angeben.");
  }
  const fehlt = VOKABEL_TABS.filter((n) => !dateiTabs[n]);
  if (fehlt.length) throw new Error(`Vokabeln: In der Vokabel-Datei fehlen die Tabs ${fehlt.map((n) => `"${n}"`).join(", ")}.`);
  return { tabs: dateiTabs, quelle: "datei" };
}

/**
 * @param tabs  { Vokabeln, "Warm-up" } (Zeilen-Objekte aus xlsx.mjs)
 * @param plan  Ergebnis von erstellePlan (nutzt plan.termine, plan.kurse, plan.module)
 * @returns     { vokabeln, warmups, meldungen } -- wirft einen Error mit allen Fehlern, einer je Zeile
 */
export function erstelleVokabeln(tabs, plan) {
  const fehler = [];
  const meldungen = [];
  const fehl = (t) => fehler.push(t);
  const ort = (tab, z) => `${tab}, Zeile ${z[ZEILE] ?? "?"}`;

  // ---------- Vokabeln ----------
  const vokabelSpalten = ["Kennung", "Wort", "Erklärung", "Beispiel", "Formen", "Bild", "Bildbeschreibung"];
  const vokabeln = new Map();
  for (const z of tabs["Vokabeln"] ?? []) {
    if (leer(z, vokabelSpalten)) continue;
    const kennung = text(z["Kennung"]);
    if (!kennung) {
      fehl(`Vokabeln, Zeile ${z[ZEILE]}: Kennung fehlt.`);
      continue;
    }
    if (!KENNUNG_MUSTER.test(kennung)) {
      fehl(`Vokabel ${kennung}: Kennung nur aus Buchstaben, Ziffern, Punkt, Binde- und Unterstrich, höchstens 80 Zeichen (${ort("Vokabeln", z)}).`);
      continue;
    }
    if (vokabeln.has(kennung)) {
      fehl(`Vokabel ${kennung}: Kennung steht mehrfach im Tab Vokabeln (Zeilen ${vokabeln.get(kennung).zeile} und ${z[ZEILE]}).`);
      continue;
    }
    const wort = text(z["Wort"]);
    const erklaerung = text(z["Erklärung"]);
    const beispiel = text(z["Beispiel"]);
    if (!wort || !erklaerung || !beispiel) {
      fehl(`Vokabel ${kennung}: Wort, Erklärung oder Beispiel leer (${ort("Vokabeln", z)}).`);
      continue;
    }
    const bild = text(z["Bild"]);
    const alt = text(z["Bildbeschreibung"]);
    if (!bild && alt) {
      fehl(`Vokabel ${kennung}: Bildbeschreibung ohne Bild (${ort("Vokabeln", z)}).`);
      continue;
    }
    if (bild && (!BILD_MUSTER.test(bild) || bild.includes(".."))) {
      fehl(`Vokabel ${kennung}: Bild „${bild}“ ungültig (nur Dateiname, PNG/JPG/WebP, keine Pfadanteile; ${ort("Vokabeln", z)}).`);
      continue;
    }
    if (bild && !alt) {
      fehl(`Vokabel ${kennung}: Bild ohne Bildbeschreibung (${ort("Vokabeln", z)}).`);
      continue;
    }
    const quelle = text(z["Bildquelle"]);
    if (quelle && !bild) {
      fehl(`Vokabel ${kennung}: Bildquelle ohne Bild (${ort("Vokabeln", z)}).`);
      continue;
    }
    if ([...quelle].length > BILDQUELLE_MAX) {
      fehl(`Vokabel ${kennung}: Bildquelle länger als ${BILDQUELLE_MAX} Zeichen (${ort("Vokabeln", z)}).`);
      continue;
    }
    vokabeln.set(kennung, {
      zeile: z[ZEILE],
      eintrag: { kennung, wort, erklaerung, beispiel, formen: formenAus(z["Formen"]), bild: bild || null, bild_alt: bild ? alt : null, bild_quelle: quelle || null },
    });
  }

  // ---------- Warm-up ----------
  const warmupSpalten = ["Termin", "Nr", "Vokabel"];
  const jeTermin = new Map();
  for (const z of tabs["Warm-up"] ?? []) {
    if (leer(z, warmupSpalten)) continue;
    const termin = text(z["Termin"]);
    if (!termin) {
      fehl(`Warm-up, Zeile ${z[ZEILE]}: Termin fehlt.`);
      continue;
    }
    const nr = ganzeZahl(z["Nr"]);
    if (nr === null || nr < 1) {
      fehl(`Warm-up ${termin}: Nr fehlt oder ist keine ganze Zahl ab 1 (${ort("Warm-up", z)}).`);
      continue;
    }
    const kennung = text(z["Vokabel"]);
    if (!kennung) {
      fehl(`Warm-up ${termin} Nr ${nr}: Vokabel fehlt (${ort("Warm-up", z)}).`);
      continue;
    }
    if (!vokabeln.has(kennung)) {
      fehl(`Warm-up ${termin} Nr ${nr}: Vokabel „${kennung}“ steht nicht im Tab Vokabeln (${ort("Warm-up", z)}).`);
      continue;
    }
    const liste = jeTermin.get(termin) ?? [];
    const gleicheNr = liste.find((k) => k.nr === nr);
    if (gleicheNr) {
      fehl(`Warm-up ${termin}: Nr ${nr} steht doppelt (Zeilen ${gleicheNr.zeile} und ${z[ZEILE]}).`);
      continue;
    }
    const gleichesWort = liste.find((k) => k.kennung === kennung);
    if (gleichesWort) {
      fehl(`Warm-up ${termin}: Vokabel „${kennung}“ steht doppelt (Zeilen ${gleichesWort.zeile} und ${z[ZEILE]}).`);
      continue;
    }
    liste.push({ nr, kennung, zeile: z[ZEILE] });
    jeTermin.set(termin, liste);
  }

  // ---------- Termin -> Kurs; gleiche Lektion zusammenfassen ----------
  const termine = new Map((plan.termine ?? []).map((t) => [t.kennung, t]));
  const kurse = new Map((plan.kurse ?? []).map((k) => [k.schluessel, k]));
  const modulReihenfolge = new Map((plan.module ?? []).map((m) => [m.modul, m.reihenfolge]));
  const nachKurs = new Map();
  for (const [termin, liste] of jeTermin) {
    const sortiert = [...liste].sort((a, b) => a.nr - b.nr);
    const luecke = sortiert.findIndex((k, i) => k.nr !== i + 1);
    if (luecke >= 0) {
      fehl(`Warm-up ${termin}: Nr müssen lückenlos ab 1 laufen (erwartet ${luecke + 1}, gefunden ${sortiert[luecke].nr}).`);
      continue;
    }
    const t = termine.get(termin);
    if (!t) {
      fehl(`Warm-up ${termin}: Termin nicht im Tab Stundenplan (oder ohne Datum bzw. außerhalb der importierten Module).`);
      continue;
    }
    if (t.art !== "kurs") {
      fehl(`Warm-up ${termin}: Der Termin hat keine Lektion (Art „${t.art}“); nur Theorie-Termine mit Kurs sind möglich.`);
      continue;
    }
    const k = kurse.get(t.kurs);
    if (!k) {
      fehl(`Warm-up ${termin}: Kurs „${t.kurs}“ des Termins steht nicht im Plan.`);
      continue;
    }
    const eintrag = {
      kennungen: [termin],
      kurs: k.schluessel,
      kursName: k.name,
      modul: k.modul,
      modulReihenfolge: modulReihenfolge.get(k.modul),
      woche: k.woche,
      vokabeln: sortiert.map((x) => x.kennung),
    };
    const bisher = nachKurs.get(k.schluessel);
    if (!bisher) {
      nachKurs.set(k.schluessel, eintrag);
    } else if (JSON.stringify(bisher.vokabeln) === JSON.stringify(eintrag.vokabeln)) {
      bisher.kennungen.push(termin);
      meldungen.push({ art: "warm-up", text: `Warm-up ${bisher.kennungen.join(" und ")}: gleicher Kurs „${k.name}“, gleiche Karten, wird einmal importiert.` });
    } else {
      fehl(`Warm-up ${bisher.kennungen[0]} und ${termin}: dieselbe Lektion (Kurs „${k.name}“), aber unterschiedliche Karten. Ein Warm-up je Kurs.`);
    }
  }

  const genutzt = new Set([...nachKurs.values()].flatMap((w) => w.vokabeln));
  const ungenutzt = [...vokabeln.keys()].filter((k) => !genutzt.has(k));
  if (ungenutzt.length) {
    meldungen.push({
      art: "vokabel ungenutzt",
      text: `${ungenutzt.length} Vokabel(n) in keinem Warm-up dieser Datei (werden angelegt, für Lernende erst sichtbar in einem veröffentlichten Warm-up): ${ungenutzt.join(", ")}`,
    });
  }

  if (fehler.length) {
    throw new Error(`${fehler.length} Fehler in den Vokabel-Tabs:\n  - ${fehler.join("\n  - ")}`);
  }
  return { vokabeln: [...vokabeln.values()].map((v) => v.eintrag), warmups: [...nachKurs.values()], meldungen };
}
