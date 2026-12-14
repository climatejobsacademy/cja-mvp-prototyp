// scripts/import-plan/pruefungen.mjs
// Wandelt die Tabs „Fragen“ und (optional) „Durchgang“ der Prüfungsfragen-Excel
// in Fragenpools für die Selbstlern-Lektion um (Migrationen 0077, 0080, 0081 und 0082,
// SR-105). Reine Funktion ohne Datenbank und ohne Uhr;
// getestet in pruefungen.test.mjs.
// Anleitung: docs/import-plan.md, Abschnitt „Prüfungsfragen“.
//
// Regeln:
// - Termin = Kennung eines Termins im Tab Stundenplan der Plan-Excel (Art
//   Theorie mit Kurs). Aufgelöst über den Kurs zu dessen Selbstlern-Lektion;
//   ein Fragenpool je Kurs. Mehrere Termine desselben Kurses füllen denselben
//   Pool.
// - Tab „Fragen“: Fragen-ID (eindeutig, stabil), Termin, Teilschritt
//   (Kennung eines theoretischen Teilschritts aus dem Tab Teilschritte der
//   Plan-Excel; Pflicht für die Auswertung je Teilschritt, 0082), Fragetyp,
//   Frage, Option A bis E (A bis C Pflicht, D und E optional, E nur mit D;
//   0080), Richtig (Buchstabe einer gefüllten Option), Erklärung je gefüllter
//   Option, Lösungsweg, Quelle; optional Bild (Dateiname PNG/JPG/WebP, dann
//   mit Bildbeschreibung) und Bildquelle (nur mit Bild, höchstens 300
//   Zeichen), ergänzt 03.12.2026. Je Option ebenso „Bild A“ bis „Bild E“,
//   „Bildbeschreibung A“ bis „E“, „Bildquelle A“ bis „E“ (0081); eine Option
//   hat Text, Bild oder beides.
// - Tab „Durchgang“ (optional): Termin, Fragen je Durchgang (1 bis 100;
//   ohne Angabe 10).
// - Unbekannte Spalten und Tabs und leere Zeilen sind kein Fehler.

import { ZEILE } from "./xlsx.mjs";

export const PRUEFUNG_TABS = ["Fragen"];
export const ZIEHGROESSE_STANDARD = 10;

const KENNUNG_MUSTER = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/;
const BUCHSTABEN = ["A", "B", "C", "D", "E"];
/** Wie bei Vokabeln (vokabeln.mjs) und den Checks in 0080. */
const BILD_MUSTER = /^[a-z0-9][a-z0-9._-]{0,99}\.(png|jpe?g|webp)$/i;
export const BILDQUELLE_MAX = 300;

/** Anzeige in der Excel -> Wert in pruefungsfrage.fragetyp */
export const FRAGETYPEN = {
  "wissen und begriffe": "wissen_begriffe",
  rechnen: "rechnen",
  "verständnis und ablauf": "verstaendnis_ablauf",
  anwendung: "anwendung",
};

const text = (wert) => (wert ?? "").toString().trim();

/** Prüft ein Bild mit Beschreibung und Quelle; gibt den Fehlertext oder null zurück. `zu` z. B. "" oder " zu Option B". */
function bildFehler(bild, alt, quelle, zu) {
  if (!bild && alt) return `Bildbeschreibung${zu} ohne Bild.`;
  if (bild && (!BILD_MUSTER.test(bild) || bild.includes("..")))
    return `Bild${zu} „${bild}“ ungültig (nur Dateiname, PNG/JPG/WebP, keine Pfadanteile).`;
  if (bild && !alt) return `Bild${zu} ohne Bildbeschreibung.`;
  if (quelle && !bild) return `Bildquelle${zu} ohne Bild.`;
  if ([...quelle].length > BILDQUELLE_MAX) return `Bildquelle${zu} länger als ${BILDQUELLE_MAX} Zeichen.`;
  return null;
}
const leer = (z, spalten) => spalten.every((s) => !text(z[s]));

/** "3", "3.0", "3,0" -> 3; sonst null. */
function ganzeZahl(wert) {
  const m = /^(\d+)(?:[.,]0+)?$/.exec(text(wert));
  return m ? Number(m[1]) : null;
}

/**
 * Prüft die Teilschritt-Kennung einer Frage oder Station (SR-105, SR-115).
 * Steht der Teilschritt im Plan (Tab Teilschritte, importierte Module), muss er
 * theoretisch sein; sonst prüft der SQL-Teil in der Datenbank.
 * @returns Fehlertext oder null
 */
export function teilschrittFehler(kennung, plan) {
  if (!kennung) return "Teilschritt fehlt (Pflicht: Kennung eines theoretischen Teilschritts, z. B. M04-K02-T03).";
  if (!KENNUNG_MUSTER.test(kennung)) return `Teilschritt „${kennung}“ ist keine gültige Kennung.`;
  const s = (plan.teilschritte ?? []).find((t) => t.kennung === kennung);
  if (s && s.typ !== "theoretisch") return `Teilschritt ${kennung} ist praktisch; Prüfungsfragen und Übungen nur zu theoretischen Teilschritten.`;
  return null;
}

function fragetypAus(wert) {
  const schluessel = text(wert).toLowerCase().replace(/&/g, "und").replace(/\s+/g, " ");
  return FRAGETYPEN[schluessel] ?? null;
}

/**
 * Wählt die Quelle der Tabs: aus der Plan-Excel, wenn dort vorhanden, sonst
 * aus der zweiten Datei (--pruefung-datei).
 */
export function waehlePruefungTabs(planTabs, dateiTabs) {
  const imPlan = PRUEFUNG_TABS.filter((n) => planTabs?.[n]);
  if (imPlan.length) {
    const fehlt = PRUEFUNG_TABS.filter((n) => !planTabs[n]);
    if (fehlt.length) throw new Error(`Prüfungsfragen: In der Plan-Excel fehlen die Tabs ${fehlt.map((n) => `"${n}"`).join(", ")}.`);
    return { tabs: planTabs, quelle: "plan" };
  }
  if (!dateiTabs) {
    throw new Error("Prüfungsfragen: Der Tab Fragen steht nicht in der Plan-Excel; --pruefung-datei <pfad.xlsx> angeben.");
  }
  const fehlt = PRUEFUNG_TABS.filter((n) => !dateiTabs[n]);
  if (fehlt.length) throw new Error(`Prüfungsfragen: In der Datei fehlen die Tabs ${fehlt.map((n) => `"${n}"`).join(", ")}.`);
  return { tabs: dateiTabs, quelle: "datei" };
}

/**
 * @param tabs  { Fragen, Durchgang? } (Zeilen-Objekte aus xlsx.mjs)
 * @param plan  Ergebnis von erstellePlan (nutzt plan.termine, plan.kurse, plan.module, plan.teilschritte)
 * @returns     { pruefungen, meldungen } -- wirft einen Error mit allen Fehlern
 */
export function erstellePruefungen(tabs, plan) {
  const fehler = [];
  const meldungen = [];
  const fehl = (t) => fehler.push(t);
  const ort = (tab, z) => `${tab}, Zeile ${z[ZEILE] ?? "?"}`;

  const termine = new Map((plan.termine ?? []).map((t) => [t.kennung, t]));
  const kurse = new Map((plan.kurse ?? []).map((k) => [k.schluessel, k]));
  const modulReihenfolge = new Map((plan.module ?? []).map((m) => [m.modul, m.reihenfolge]));

  /** Termin -> Kurs aus dem Plan, oder null mit Fehler. */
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
  const kursFelder = (k) => ({
    kurs: k.schluessel,
    kursName: k.name,
    modul: k.modul,
    modulReihenfolge: modulReihenfolge.get(k.modul),
    woche: k.woche,
  });

  // ---------- Fragen ----------
  const frageSpalten = [
    "Fragen-ID",
    "Termin",
    "Teilschritt",
    "Fragetyp",
    "Frage",
    ...BUCHSTABEN.map((b) => `Option ${b}`),
    "Richtig",
    ...BUCHSTABEN.map((b) => `Erklärung ${b}`),
    "Lösungsweg",
    "Quelle",
    "Bild",
    "Bildbeschreibung",
    "Bildquelle",
    ...BUCHSTABEN.flatMap((b) => [`Bild ${b}`, `Bildbeschreibung ${b}`, `Bildquelle ${b}`]),
  ];
  const fragenIds = new Map();
  const pools = new Map();
  for (const z of tabs["Fragen"] ?? []) {
    if (leer(z, frageSpalten)) continue;
    const kennung = text(z["Fragen-ID"]);
    if (!kennung) {
      fehl(`${ort("Fragen", z)}: Fragen-ID fehlt.`);
      continue;
    }
    const wo = `Frage ${kennung} (${ort("Fragen", z)})`;
    if (!KENNUNG_MUSTER.test(kennung)) {
      fehl(`${wo}: Fragen-ID nur aus Buchstaben, Ziffern, Punkt, Binde- und Unterstrich, höchstens 80 Zeichen.`);
      continue;
    }
    if (fragenIds.has(kennung)) {
      fehl(`Frage ${kennung}: Fragen-ID steht mehrfach im Tab Fragen (Zeilen ${fragenIds.get(kennung)} und ${z[ZEILE]}).`);
      continue;
    }
    fragenIds.set(kennung, z[ZEILE]);

    const termin = text(z["Termin"]);
    const fragetext = text(z["Frage"]);
    if (!termin || !fragetext) {
      fehl(`${wo}: Termin oder Frage leer.`);
      continue;
    }
    const fragetyp = fragetypAus(z["Fragetyp"]);
    if (!fragetyp) {
      fehl(
        `${wo}: Fragetyp „${text(z["Fragetyp"])}“ unbekannt (erlaubt: Wissen und Begriffe, Rechnen, Verständnis und Ablauf, Anwendung).`
      );
      continue;
    }

    const optionen = BUCHSTABEN.map((b) => text(z[`Option ${b}`]));
    const erklaerungen = BUCHSTABEN.map((b) => text(z[`Erklärung ${b}`]));
    const oBild = BUCHSTABEN.map((b) => text(z[`Bild ${b}`]));
    const oAlt = BUCHSTABEN.map((b) => text(z[`Bildbeschreibung ${b}`]));
    const oQuelle = BUCHSTABEN.map((b) => text(z[`Bildquelle ${b}`]));
    // Eine Option gibt es, wenn Text oder Bild gefüllt ist (0081).
    const da = BUCHSTABEN.map((_, i) => Boolean(optionen[i] || oBild[i]));
    if (da.slice(0, 3).some((d) => !d)) {
      fehl(`${wo}: Option A, B und C sind Pflicht (Text oder Bild).`);
      continue;
    }
    if (da[4] && !da[3]) {
      fehl(`${wo}: Option E ohne Option D (Optionen lückenlos ab A).`);
      continue;
    }
    const anzahl = da[4] ? 5 : da[3] ? 4 : 3;
    const bildOhneOption = BUCHSTABEN.slice(anzahl).find((_, i) => oAlt[anzahl + i] || oQuelle[anzahl + i]);
    if (bildOhneOption) {
      fehl(`${wo}: Bildbeschreibung oder Bildquelle ${bildOhneOption} ohne Option ${bildOhneOption}.`);
      continue;
    }
    const optionBildFehler = BUCHSTABEN.slice(0, anzahl)
      .map((b, i) => bildFehler(oBild[i], oAlt[i], oQuelle[i], ` zu Option ${b}`))
      .find(Boolean);
    if (optionBildFehler) {
      fehl(`${wo}: ${optionBildFehler}`);
      continue;
    }
    const erklaerungOhneOption = BUCHSTABEN.slice(anzahl).find((_, i) => erklaerungen[anzahl + i]);
    if (erklaerungOhneOption) {
      fehl(`${wo}: Erklärung ${erklaerungOhneOption} ohne Option ${erklaerungOhneOption}.`);
      continue;
    }
    const ohneErklaerung = BUCHSTABEN.slice(0, anzahl).filter((_, i) => !erklaerungen[i]);
    if (ohneErklaerung.length) {
      fehl(`${wo}: Erklärung fehlt zu Option ${ohneErklaerung.join(", ")} (je Option eine Erklärung).`);
      continue;
    }
    const doppelt = optionen.slice(0, anzahl).find((o, i, a) => o && a.findIndex((x) => x.toLowerCase() === o.toLowerCase()) !== i);
    if (doppelt) {
      fehl(`${wo}: Option „${doppelt}“ steht doppelt.`);
      continue;
    }
    const bildDoppelt = oBild.slice(0, anzahl).find((b, i, a) => b && a.findIndex((x) => x.toLowerCase() === b.toLowerCase()) !== i);
    if (bildDoppelt) {
      fehl(`${wo}: Bild „${bildDoppelt}“ steht bei zwei Optionen.`);
      continue;
    }
    const richtigBuchstabe = text(z["Richtig"]).toUpperCase();
    const richtig = BUCHSTABEN.indexOf(richtigBuchstabe) + 1;
    if (richtig < 1 || richtig > anzahl) {
      fehl(
        `${wo}: Richtig muss ein Buchstabe einer gefüllten Option sein (${BUCHSTABEN.slice(0, anzahl).join(", ")}), gefunden „${text(z["Richtig"])}“.`
      );
      continue;
    }

    const bild = text(z["Bild"]);
    const bildAlt = text(z["Bildbeschreibung"]);
    const bildQuelle = text(z["Bildquelle"]);
    const frageBildFehler = bildFehler(bild, bildAlt, bildQuelle, "");
    if (frageBildFehler) {
      fehl(`${wo}: ${frageBildFehler}`);
      continue;
    }

    const k = kursVon(termin, wo);
    if (!k) continue;

    const teilschritt = text(z["Teilschritt"]);
    const tsFehler = teilschrittFehler(teilschritt, plan);
    if (tsFehler) {
      fehl(`${wo}: ${tsFehler}`);
      continue;
    }

    const pool = pools.get(k.schluessel) ?? { ...kursFelder(k), kennungen: [], ziehgroesse: ZIEHGROESSE_STANDARD, fragen: [] };
    if (!pool.kennungen.includes(termin)) pool.kennungen.push(termin);
    pool.fragen.push({
      kennung,
      teilschritt,
      fragetyp,
      fragetext,
      optionen: optionen.slice(0, anzahl),
      richtige_option: richtig,
      erklaerungen: erklaerungen.slice(0, anzahl),
      loesungsweg: text(z["Lösungsweg"]) || null,
      quelle: text(z["Quelle"]) || null,
      bild: bild || null,
      bild_alt: bild ? bildAlt : null,
      bild_quelle: bildQuelle || null,
      // Optionsbilder nur, wenn mindestens eine Option ein Bild hat (sonst null wie in 0081).
      ...(oBild.slice(0, anzahl).some(Boolean)
        ? {
            optionen_bild: oBild.slice(0, anzahl).map((b) => b || null),
            optionen_bild_alt: oBild.slice(0, anzahl).map((b, i) => (b ? oAlt[i] : null)),
            optionen_bild_quelle: oBild.slice(0, anzahl).map((b, i) => (b ? oQuelle[i] || null : null)),
          }
        : { optionen_bild: null, optionen_bild_alt: null, optionen_bild_quelle: null }),
    });
    pools.set(k.schluessel, pool);
  }

  // ---------- Durchgang (optional) ----------
  const gesetzt = new Map();
  for (const z of tabs["Durchgang"] ?? []) {
    if (leer(z, ["Termin", "Fragen je Durchgang"])) continue;
    const termin = text(z["Termin"]);
    const wo = `Durchgang ${termin || "?"} (${ort("Durchgang", z)})`;
    const n = ganzeZahl(z["Fragen je Durchgang"]);
    if (!termin || n === null || n < 1 || n > 100) {
      fehl(`${wo}: Termin fehlt oder Fragen je Durchgang ist keine ganze Zahl von 1 bis 100.`);
      continue;
    }
    const k = kursVon(termin, wo);
    if (!k) continue;
    const pool = pools.get(k.schluessel);
    if (!pool) {
      fehl(`${wo}: Für Termin ${termin} (Kurs „${k.name}“) stehen keine Fragen im Tab Fragen.`);
      continue;
    }
    const vorher = gesetzt.get(k.schluessel);
    if (vorher && vorher.n !== n) {
      fehl(`${wo}: Für Kurs „${k.name}“ steht schon ${vorher.n} (Termin ${vorher.termin}); ein Wert je Kurs.`);
      continue;
    }
    gesetzt.set(k.schluessel, { n, termin });
    pool.ziehgroesse = n;
  }

  for (const pool of pools.values()) {
    if (pool.kennungen.length > 1) {
      meldungen.push({
        art: "fragen",
        text: `Termine ${pool.kennungen.join(" und ")}: gleicher Kurs „${pool.kursName}“, ein gemeinsamer Fragenpool.`,
      });
    }
    if (pool.fragen.length < pool.ziehgroesse) {
      meldungen.push({
        art: "pool klein",
        text: `${pool.kennungen.join(", ")} (Kurs „${pool.kursName}“): nur ${pool.fragen.length} Fragen im Pool, ein Durchgang hat dann ${pool.fragen.length} statt ${pool.ziehgroesse} Fragen.`,
      });
    }
  }
  if (fehler.length) {
    throw new Error(`${fehler.length} Fehler in den Prüfungs-Tabs:\n  - ${fehler.join("\n  - ")}`);
  }
  return { pruefungen: [...pools.values()], meldungen };
}
