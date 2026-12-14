// scripts/import-plan/uebungen.mjs
// Wandelt die Tabs „Übungen“ und „Stationen“ der Prüfungs-Excel in Übungen mit
// Stationen für die Selbstlern-Lektion um (Migration 0083, SR-114, SR-115).
// Reine Funktion ohne Datenbank und ohne Uhr; getestet in uebungen.test.mjs.
// Anleitung: docs/import-plan.md, Abschnitt „Übungen“.
//
// Regeln:
// - Termin wie bei den Prüfungsfragen: Kennung eines Theorie-Termins im Tab
//   Stundenplan der Plan-Excel; die Übung hängt an der Selbstlern-Lektion
//   seines Kurses.
// - Tab „Übungen“: Übungs-ID (eindeutig, stabil), Termin, Format, Titel;
//   optional Position (Reihenfolge der Abschnitte in der Lektion, sonst
//   Zeilenreihenfolge je Kurs), Anleitung, Bild, Bildbeschreibung, Bildquelle,
//   Text (nur Lückentext, Platzhalter {Stations-ID}), Ablenker (weitere falsche
//   Auswahl, mit „;“ getrennt; bei Schaltplan „Name | datei.png“).
// - Tab „Stationen“: Stations-ID (eindeutig, stabil), Übungs-ID, Teilschritt
//   (Kennung eines theoretischen Teilschritts), optional Erklärung (sonst
//   Standardtext in der App); je Format weitere Spalten (siehe unten).
// - Teilschritt: steht er im Plan (Tab Teilschritte), muss er theoretisch sein;
//   sonst prüft der SQL-Teil in der Datenbank.
// - Unbekannte Spalten und Tabs und leere Zeilen sind kein Fehler.

import { teilschrittFehler } from "./pruefungen.mjs";
import { ZEILE } from "./xlsx.mjs";

export const UEBUNG_TABS = ["Übungen", "Stationen"];
export const RADIUS_STANDARD = 8;

const KENNUNG_MUSTER = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/;
const BILD_MUSTER = /^[A-Za-z0-9][A-Za-z0-9._ -]{0,119}\.(png|jpe?g|webp)$/i;

/**
 * Übungs-Tabs aus der Plan-Excel, sonst aus der eigenen Datei (--pruefung-datei,
 * dieselbe Datei wie die Prüfungsfragen).
 */
export function waehleUebungTabs(planTabs, dateiTabs) {
  const imPlan = UEBUNG_TABS.filter((n) => planTabs?.[n]);
  if (imPlan.length) {
    const fehlt = UEBUNG_TABS.filter((n) => !planTabs[n]);
    if (fehlt.length) throw new Error(`Übungen: In der Plan-Excel fehlen die Tabs ${fehlt.map((n) => `"${n}"`).join(", ")}.`);
    return { tabs: planTabs, quelle: "plan" };
  }
  if (!dateiTabs) {
    throw new Error("Übungen: Die Tabs Übungen und Stationen stehen nicht in der Plan-Excel; --pruefung-datei <pfad.xlsx> angeben.");
  }
  const fehlt = UEBUNG_TABS.filter((n) => !dateiTabs[n]);
  if (fehlt.length) throw new Error(`Übungen: In der Datei fehlen die Tabs ${fehlt.map((n) => `"${n}"`).join(", ")}.`);
  return { tabs: dateiTabs, quelle: "datei" };
}

/** Anzeige in der Excel -> Wert in uebung.format */
export const FORMATE = {
  "beschriften im bild": "beschriften",
  "fehler im bild": "fehler",
  "fehler im bild finden": "fehler",
  reihenfolge: "reihenfolge",
  "reihenfolge bringen": "reihenfolge",
  zuordnen: "zuordnen",
  lückentext: "lueckentext",
  "schaltplan ergänzen": "schaltplan",
};
const MIT_AUSWAHL = new Set(["beschriften", "schaltplan", "zuordnen", "lueckentext"]);
const MIT_BILD = new Set(["beschriften", "fehler", "schaltplan"]);

const text = (wert) => (wert ?? "").toString().trim();
const leer = (z, spalten) => spalten.every((s) => !text(z[s]));

/** "3", "3.0", "3,0" -> 3; sonst null. */
function ganzeZahl(wert) {
  const m = /^(\d+)(?:[.,]0+)?$/.exec(text(wert));
  return m ? Number(m[1]) : null;
}

/** "12", "12,5", "12.5" -> 12.5 (0 bis 100); "" -> undefined; sonst null. */
export function prozent(wert) {
  const t = text(wert).replace(",", ".");
  if (!t) return undefined;
  if (!/^\d+(?:\.\d+)?$/.test(t)) return null;
  const n = Number(t);
  return n >= 0 && n <= 100 ? n : null;
}

/** Stabiler kleiner Hash (FNV-1a) für eine feste, aber gemischte Reihenfolge. */
function hash(s) {
  let h = 0x811c9dc5;
  for (const ch of s) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/** Schritte gemischt, aber bei jedem Import gleich und nie in der richtigen Reihenfolge. */
export function gemischt(schritte, salz) {
  const neu = [...schritte].sort((a, b) => hash(`${salz}|${a}`) - hash(`${salz}|${b}`) || a.localeCompare(b));
  if (neu.every((s, i) => s === schritte[i])) neu.push(neu.shift());
  return neu;
}

/**
 * @param tabs  { Übungen, Stationen } (Zeilen-Objekte aus xlsx.mjs)
 * @param plan  Ergebnis von erstellePlan (nutzt plan.termine, plan.kurse, plan.module)
 * @returns     { uebungen, bilder, meldungen } -- wirft einen Error mit allen Fehlern
 */
export function erstelleUebungen(tabs, plan) {
  const fehler = [];
  const meldungen = [];
  const fehl = (t) => fehler.push(t);
  const ort = (tab, z) => `${tab}, Zeile ${z[ZEILE] ?? "?"}`;

  const termine = new Map((plan.termine ?? []).map((t) => [t.kennung, t]));
  const kurse = new Map((plan.kurse ?? []).map((k) => [k.schluessel, k]));
  const modulReihenfolge = new Map((plan.module ?? []).map((m) => [m.modul, m.reihenfolge]));

  const kursVon = (termin, wo) => {
    const t = termine.get(termin);
    if (!t) {
      fehl(`${wo}: Termin ${termin} nicht im Tab Stundenplan (oder ohne Datum bzw. außerhalb der importierten Module).`);
      return null;
    }
    if (t.art !== "kurs") {
      fehl(`${wo}: Termin ${termin} hat keine Lektion (Art „${t.art}“); nur Theorie-Termine mit Kurs sind möglich.`);
      return null;
    }
    const k = kurse.get(t.kurs);
    if (!k) {
      fehl(`${wo}: Kurs „${t.kurs}“ des Termins ${termin} steht nicht im Plan.`);
      return null;
    }
    return k;
  };

  const bildPruefen = (wert, wo, spalte) => {
    if (!BILD_MUSTER.test(wert)) {
      fehl(`${wo}: ${spalte} „${wert}“ ungültig (nur Dateiname, PNG/JPG/WebP, keine Pfadanteile).`);
      return false;
    }
    return true;
  };

  // ---------- Übungen ----------
  const uSpalten = ["Übungs-ID", "Termin", "Position", "Format", "Titel", "Anleitung", "Bild", "Bildbeschreibung", "Bildquelle", "Text", "Ablenker"];
  const uebungen = new Map();
  const uZeilen = new Map();
  for (const z of tabs["Übungen"] ?? []) {
    if (leer(z, uSpalten)) continue;
    const kennung = text(z["Übungs-ID"]);
    if (!kennung) {
      fehl(`${ort("Übungen", z)}: Übungs-ID fehlt.`);
      continue;
    }
    const wo = `Übung ${kennung} (${ort("Übungen", z)})`;
    if (!KENNUNG_MUSTER.test(kennung)) {
      fehl(`${wo}: Übungs-ID nur aus Buchstaben, Ziffern, Punkt, Binde- und Unterstrich, höchstens 80 Zeichen.`);
      continue;
    }
    if (uZeilen.has(kennung)) {
      fehl(`Übung ${kennung}: Übungs-ID steht mehrfach im Tab Übungen (Zeilen ${uZeilen.get(kennung)} und ${z[ZEILE]}).`);
      continue;
    }
    uZeilen.set(kennung, z[ZEILE]);

    const termin = text(z["Termin"]);
    const titel = text(z["Titel"]);
    if (!termin || !titel) {
      fehl(`${wo}: Termin oder Titel leer.`);
      continue;
    }
    const format = FORMATE[text(z["Format"]).toLowerCase().replace(/\s+/g, " ")];
    if (!format) {
      fehl(`${wo}: Format „${text(z["Format"])}“ unbekannt (erlaubt: Beschriften im Bild, Fehler im Bild, Reihenfolge, Zuordnen, Lückentext, Schaltplan ergänzen).`);
      continue;
    }
    const positionText = text(z["Position"]);
    const position = positionText ? ganzeZahl(positionText) : null;
    if (positionText && (position === null || position < 1)) {
      fehl(`${wo}: Position muss eine ganze Zahl ab 1 sein.`);
      continue;
    }

    const bild = text(z["Bild"]);
    const alt = text(z["Bildbeschreibung"]);
    const quelle = text(z["Bildquelle"]);
    if (bild && !bildPruefen(bild, wo, "Bild")) continue;
    if (MIT_BILD.has(format) && !bild) {
      fehl(`${wo}: Format braucht ein Bild (Spalte Bild).`);
      continue;
    }
    if (bild && !alt) {
      fehl(`${wo}: Bildbeschreibung fehlt (Pflicht mit Bild, für Screenreader).`);
      continue;
    }
    if (!bild && (alt || quelle)) {
      fehl(`${wo}: Bildbeschreibung oder Bildquelle ohne Bild.`);
      continue;
    }
    if (quelle.length > 300) {
      fehl(`${wo}: Bildquelle höchstens 300 Zeichen.`);
      continue;
    }
    const lueckentext = text(z["Text"]);
    if ((format === "lueckentext") !== Boolean(lueckentext)) {
      fehl(format === "lueckentext" ? `${wo}: Lückentext braucht die Spalte Text mit Platzhaltern {Stations-ID}.` : `${wo}: Spalte Text gibt es nur beim Lückentext.`);
      continue;
    }

    // Ablenker: weitere falsche Auswahl
    const ablenker = [];
    let ablenkerOk = true;
    for (const teil of text(z["Ablenker"]).split(";").map((s) => s.trim()).filter(Boolean)) {
      if (!MIT_AUSWAHL.has(format)) {
        fehl(`${wo}: Ablenker gibt es nur bei Beschriften, Schaltplan, Zuordnen und Lückentext.`);
        ablenkerOk = false;
        break;
      }
      if (format === "schaltplan") {
        const [name, datei] = teil.split("|").map((s) => s.trim());
        if (!name || !datei || !bildPruefen(datei, wo, "Ablenker-Bild")) {
          if (!name || !datei) fehl(`${wo}: Ablenker beim Schaltplan als „Name | datei.png“.`);
          ablenkerOk = false;
          break;
        }
        ablenker.push({ wert: name, bild: datei });
      } else {
        ablenker.push({ wert: teil });
      }
    }
    if (!ablenkerOk) continue;

    const k = kursVon(termin, wo);
    if (!k) continue;

    uebungen.set(kennung, {
      zeile: z[ZEILE],
      ablenker,
      eintrag: {
        kennung,
        kurs: k.schluessel,
        kursName: k.name,
        modul: k.modul,
        modulReihenfolge: modulReihenfolge.get(k.modul),
        woche: k.woche,
        position,
        format,
        titel,
        anleitung: text(z["Anleitung"]) || null,
        bild: bild || null,
        bild_alt: bild ? alt : null,
        bild_quelle: quelle || null,
        lueckentext: lueckentext || null,
        optionen: null,
        stationen: [],
      },
    });
  }

  // ---------- Stationen ----------
  const sSpalten = ["Stations-ID", "Übungs-ID", "Teilschritt", "Nr", "Aufgabe", "Bild", "Bildbeschreibung", "X (%)", "Y (%)", "Radius (%)", "Lösung", "Symbolname", "Erklärung"];
  const sZeilen = new Map();
  for (const z of tabs["Stationen"] ?? []) {
    if (leer(z, sSpalten)) continue;
    const kennung = text(z["Stations-ID"]);
    if (!kennung) {
      fehl(`${ort("Stationen", z)}: Stations-ID fehlt.`);
      continue;
    }
    const wo = `Station ${kennung} (${ort("Stationen", z)})`;
    if (!KENNUNG_MUSTER.test(kennung)) {
      fehl(`${wo}: Stations-ID nur aus Buchstaben, Ziffern, Punkt, Binde- und Unterstrich, höchstens 80 Zeichen.`);
      continue;
    }
    if (sZeilen.has(kennung)) {
      fehl(`Station ${kennung}: Stations-ID steht mehrfach im Tab Stationen (Zeilen ${sZeilen.get(kennung)} und ${z[ZEILE]}).`);
      continue;
    }
    sZeilen.set(kennung, z[ZEILE]);

    const uKennung = text(z["Übungs-ID"]);
    const u = uebungen.get(uKennung);
    if (!u) {
      fehl(`${wo}: Übungs-ID „${uKennung}“ steht nicht (fehlerfrei) im Tab Übungen.`);
      continue;
    }
    const teilschritt = text(z["Teilschritt"]);
    const tsFehler = teilschrittFehler(teilschritt, plan);
    if (tsFehler) {
      fehl(`${wo}: ${tsFehler}`);
      continue;
    }
    const erklaerung = text(z["Erklärung"]) || null;
    const nrText = text(z["Nr"]);
    const nr = nrText ? ganzeZahl(nrText) : null;
    if (nrText && (nr === null || nr < 1)) {
      fehl(`${wo}: Nr muss eine ganze Zahl ab 1 sein.`);
      continue;
    }

    const format = u.eintrag.format;
    const aufgabeText = text(z["Aufgabe"]);
    const loesungText = text(z["Lösung"]);
    const x = prozent(z["X (%)"]);
    const y = prozent(z["Y (%)"]);
    let aufgabe;
    let loesung;

    if (format === "beschriften" || format === "schaltplan" || format === "fehler") {
      if (x === undefined || y === undefined || x === null || y === null) {
        fehl(`${wo}: X (%) und Y (%) sind Pflicht, Zahlen von 0 bis 100 (Position im Bild).`);
        continue;
      }
    }
    if (format === "beschriften") {
      if (!loesungText) {
        fehl(`${wo}: Lösung fehlt (der Begriff für diese Stelle).`);
        continue;
      }
      aufgabe = { x, y };
      loesung = { wert: loesungText };
    } else if (format === "schaltplan") {
      const symbol = text(z["Symbolname"]);
      if (!loesungText || !symbol) {
        fehl(`${wo}: Lösung (Dateiname des Symbols) und Symbolname sind Pflicht.`);
        continue;
      }
      if (!bildPruefen(loesungText, wo, "Lösung")) continue;
      aufgabe = { x, y };
      loesung = { wert: symbol };
      u.symbole = u.symbole ?? new Map();
      const vorher = u.symbole.get(symbol);
      if (vorher && vorher !== loesungText) {
        fehl(`${wo}: Symbolname „${symbol}“ steht schon mit Bild „${vorher}“; ein Name, ein Bild.`);
        continue;
      }
      u.symbole.set(symbol, loesungText);
    } else if (format === "fehler") {
      const r = prozent(z["Radius (%)"]);
      if (r === null || r === 0) {
        fehl(`${wo}: Radius (%) als Zahl über 0 bis 100 (leer = ${RADIUS_STANDARD}).`);
        continue;
      }
      if (!aufgabeText) {
        fehl(`${wo}: Aufgabe fehlt (z. B. „Finde den falsch angeschlossenen Kontakt“).`);
        continue;
      }
      aufgabe = { text: aufgabeText };
      loesung = { x, y, r: r ?? RADIUS_STANDARD };
    } else if (format === "reihenfolge") {
      const schritte = loesungText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      if (schritte.length < 2) {
        fehl(`${wo}: Lösung mit mindestens zwei Schritten in der richtigen Reihenfolge, je Schritt eine Zeile (Alt+Enter).`);
        continue;
      }
      if (new Set(schritte.map((s) => s.toLowerCase())).size !== schritte.length) {
        fehl(`${wo}: Ein Schritt steht doppelt.`);
        continue;
      }
      aufgabe = { ...(aufgabeText ? { text: aufgabeText } : {}), schritte: gemischt(schritte, kennung) };
      loesung = { reihenfolge: schritte };
    } else if (format === "zuordnen") {
      const bild = text(z["Bild"]);
      const alt = text(z["Bildbeschreibung"]);
      if (!loesungText) {
        fehl(`${wo}: Lösung fehlt (der passende Begriff).`);
        continue;
      }
      if (!aufgabeText && !bild) {
        fehl(`${wo}: Aufgabe oder Bild ist Pflicht (das, was zugeordnet wird).`);
        continue;
      }
      if (bild && !bildPruefen(bild, wo, "Bild")) continue;
      if (bild && !alt) {
        fehl(`${wo}: Bildbeschreibung fehlt (Pflicht mit Bild).`);
        continue;
      }
      aufgabe = { ...(aufgabeText ? { text: aufgabeText } : {}), ...(bild ? { bild, bild_alt: alt } : {}) };
      loesung = { wert: loesungText };
    } else {
      // lueckentext
      if (!loesungText) {
        fehl(`${wo}: Lösung fehlt (das Wort für die Lücke).`);
        continue;
      }
      if (!u.eintrag.lueckentext.includes(`{${kennung}}`)) {
        fehl(`${wo}: Platzhalter {${kennung}} steht nicht im Text der Übung ${uKennung}.`);
        continue;
      }
      aufgabe = {};
      loesung = { wert: loesungText };
    }

    u.eintrag.stationen.push({ kennung, teilschritt, nr, zeile: z[ZEILE], aufgabe, loesung, erklaerung });
  }

  // ---------- Abschluss je Übung: Reihenfolge, Auswahl, Prüfungen ----------
  const bilder = new Map();
  const bildMerken = (kurs, datei) => {
    const liste = bilder.get(kurs) ?? new Set();
    liste.add(datei);
    bilder.set(kurs, liste);
  };
  const jeKurs = new Map();
  for (const [kennung, u] of uebungen) {
    const e = u.eintrag;
    if (e.stationen.length === 0) {
      fehl(`Übung ${kennung} (Übungen, Zeile ${u.zeile}): keine Station im Tab Stationen.`);
      continue;
    }
    if (e.format === "lueckentext") {
      const platzhalter = [...e.lueckentext.matchAll(/\{([^{}]+)\}/g)].map((m) => m[1]);
      const fremd = platzhalter.filter((p) => !e.stationen.some((s) => s.kennung === p));
      const doppelt = platzhalter.filter((p, i) => platzhalter.indexOf(p) !== i);
      if (fremd.length || doppelt.length) {
        fehl(`Übung ${kennung}: Platzhalter ${[...new Set([...fremd, ...doppelt])].map((p) => `{${p}}`).join(", ")} ohne eigene Station oder doppelt im Text.`);
        continue;
      }
    }

    e.stationen.sort((a, b) => (a.nr ?? Infinity) - (b.nr ?? Infinity) || a.zeile - b.zeile);
    // Lückentext: Stationen in der Reihenfolge der Lücken im Text, damit Lücke N die N-te im Text ist.
    if (e.format === "lueckentext") {
      const ort = (k) => e.lueckentext.indexOf(`{${k}}`);
      e.stationen.sort((a, b) => ort(a.kennung) - ort(b.kennung));
    }
    e.stationen = e.stationen.map((s, i) => ({
      kennung: s.kennung,
      teilschritt: s.teilschritt,
      aufgabe: s.aufgabe,
      loesung: s.loesung,
      erklaerung: s.erklaerung,
      position: i + 1,
    }));

    if (MIT_AUSWAHL.has(e.format)) {
      const optionen = new Map();
      for (const s of e.stationen) {
        const w = s.loesung.wert;
        if (!optionen.has(w)) optionen.set(w, e.format === "schaltplan" ? { wert: w, bild: u.symbole.get(w) } : { wert: w });
      }
      for (const a of u.ablenker) {
        if (optionen.has(a.wert)) {
          meldungen.push({ art: "ablenker doppelt", text: `Übung ${kennung}: Ablenker „${a.wert}“ ist schon eine Lösung, steht nur einmal in der Auswahl.` });
          continue;
        }
        optionen.set(a.wert, a);
      }
      if (optionen.size < 2) {
        fehl(`Übung ${kennung}: Die Auswahl hat nur einen Eintrag; mehr Stationen oder Ablenker ergänzen.`);
        continue;
      }
      e.optionen = [...optionen.values()].sort((a, b) => a.wert.localeCompare(b.wert, "de"));
    }

    if (e.bild) bildMerken(e.kurs, e.bild);
    for (const o of e.optionen ?? []) if (o.bild) bildMerken(e.kurs, o.bild);
    for (const s of e.stationen) if (s.aufgabe.bild) bildMerken(e.kurs, s.aufgabe.bild);

    const liste = jeKurs.get(e.kurs) ?? [];
    liste.push(u);
    jeKurs.set(e.kurs, liste);
  }

  // Position je Kurs: angegebene bleiben, leere füllen Lücken; doppelte Position ist ein Fehler.
  for (const liste of jeKurs.values()) {
    const belegt = new Map();
    for (const u of liste) {
      const p = u.eintrag.position;
      if (p === null) continue;
      if (belegt.has(p)) fehl(`Übungen ${belegt.get(p)} und ${u.eintrag.kennung}: gleiche Position ${p} in derselben Lektion.`);
      belegt.set(p, u.eintrag.kennung);
    }
    // Leere Positionen bekommen in Zeilenreihenfolge die kleinsten freien Nummern;
    // angegebene bleiben, damit Lücken für andere Abschnitte (Video, Material) frei bleiben.
    let frei = 1;
    for (const u of [...liste].sort((a, b) => a.zeile - b.zeile)) {
      if (u.eintrag.position !== null) continue;
      while (belegt.has(frei)) frei++;
      u.eintrag.position = frei;
      belegt.set(frei, u.eintrag.kennung);
    }
    liste.sort((a, b) => a.eintrag.position - b.eintrag.position);
  }

  if (fehler.length) {
    throw new Error(`${fehler.length} Fehler in den Übungs-Tabs:\n  - ${fehler.join("\n  - ")}`);
  }
  const fertig = [...jeKurs.values()].flat().map((u) => u.eintrag);
  return {
    uebungen: fertig,
    bilder: [...bilder].map(([kurs, dateien]) => ({ kurs, dateien: [...dateien].sort() })),
    meldungen,
  };
}
