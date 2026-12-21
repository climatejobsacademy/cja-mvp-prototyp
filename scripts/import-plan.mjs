#!/usr/bin/env node
// scripts/import-plan.mjs
//
// Importiert Module, Wochen, Kompetenzen, Teilschritte, Aufträge, Theorietage
// und Termine aus der Importvorlage von Content & Learning (Excel) in
// Supabase. Erstes Paket: Modul I (Rest) und Modul II (Entscheidungen
// 2026-10-13; SR-05, SR-71, SR-78). Anleitung: docs/import-plan.md.
//
//   node scripts/import-plan.mjs --datei <pfad.xlsx> --nur-analyse
//   node scripts/import-plan.mjs --datei <pfad.xlsx> --ziel staging \
//        --trainer-datei <trainer-staging.csv> --kohorte "Energiehelden 28.09.26"
//   node scripts/import-plan.mjs ... --ausfuehren                       (speichert)
//   node scripts/import-plan.mjs --datei <pfad.xlsx> --ziel staging --trainer-datei <…staging.csv> --nur-trainer
//        (nur Trainer-Konten verknüpfen: alle aus dem Tab Trainer, sonst nichts)
//   node scripts/import-plan.mjs ... --ziel production --production-freigabe [--ausfuehren]
//   node scripts/import-plan.mjs --datei <plan.xlsx> --fachsprache-datei <fachsprache.xlsx> --ziel staging --nur-fachsprache
//        (nur Fachsprache-Einheiten: Termin-Kennungen aus dem Stundenplan der Plan-Excel,
//         Tabs Einheit/Wörter/Fragen/Sätze aus der zweiten Datei; --fachsprache = zusätzlich zum Plan)
//   node scripts/import-plan.mjs --datei <plan.xlsx> --module IV --vokabel-datei <vokabeln.xlsx> --ziel staging --nur-vokabeln
//        (nur Vokabelquelle und Warm-ups, SR-104: Tabs Vokabeln/Warm-up aus der zweiten Datei,
//         Termin-Kennungen aus dem Stundenplan der Plan-Excel; --vokabeln = zusätzlich zum Plan)
//   node scripts/import-plan.mjs --datei <plan.xlsx> --module IV --pruefung-datei <pruefungen.xlsx> --ziel staging --nur-pruefungen
//        (nur Prüfungsfragen, SR-105: Tabs Fragen/Durchgang aus der zweiten Datei;
//         --pruefungen = zusätzlich zum Plan)
//   node scripts/import-plan.mjs --datei <plan.xlsx> --module IV --pruefung-datei <pruefungen.xlsx> --ziel staging --nur-pruefungen --nur-uebungen
//        (Übungen, SR-114/115: Tabs Übungen/Stationen aus derselben Datei wie die Prüfungsfragen;
//         die Teilschritt-Kennungen müssen in der Datenbank stehen (Plan-Import ab 0082); --uebungen = zusätzlich zum Plan)
//
// Standard ist der Probelauf: alles läuft in einer Transaktion, die am Ende
// zurückgerollt wird (ROLLBACK). Im selben Lauf wird der Import ein zweites
// Mal ausgeführt; ändert der zweite Durchgang etwas, bricht das Skript ab
// (Idempotenz). Erst mit --ausfuehren wird gespeichert (COMMIT).
//
// Die Excel-Datei enthält Trainer-Namen, die Trainer-Datei E-Mail-Adressen:
// beide nicht ins Repo kopieren. Das Skript liest sie nur über die Parameter,
// gibt keine Adressen aus und schreibt den Plan nirgends auf die Platte (psql
// bekommt ihn über stdin). Auf Staging nur eine Trainer-Datei mit "staging"
// im Namen (Test-Adressen), weil Staging echte Mails über Brevo verschickt. Das Datenbank-Passwort kommt aus PGPASSWORD
// oder dem macOS-Schlüsselbund und wird nie ausgegeben.

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { randomBytes } from "node:crypto";

import { erstelleFachsprache, waehleFachspracheTabs } from "./import-plan/fachsprache.mjs";
import { erstelleVokabeln, waehleVokabelTabs } from "./import-plan/vokabeln.mjs";
import { erstellePruefungen, waehlePruefungTabs } from "./import-plan/pruefungen.mjs";
import { erstelleUebungen, waehleUebungTabs } from "./import-plan/uebungen.mjs";
import { erstellePlan } from "./import-plan/plan.mjs";
import { leseXlsx } from "./import-plan/xlsx.mjs";

const HIER = dirname(fileURLToPath(import.meta.url));

const ZIELE = {
  staging: {
    ref: "keijrwvegmwgpvprpoxa",
    label: "Staging (Irland)",
    host: "aws-1-eu-west-1.pooler.supabase.com",
    schluesselbund: "cja-db-irl",
  },
  production: {
    ref: "vqfnmkcfjsudsujiuoqm",
    label: "Production (Frankfurt)",
    host: "aws-1-eu-central-1.pooler.supabase.com",
    schluesselbund: "cja-db-fra",
  },
};

const NUTZUNG = `Nutzung:
  node scripts/import-plan.mjs --datei <pfad.xlsx> --nur-analyse
  node scripts/import-plan.mjs --datei <pfad.xlsx> --ziel staging|production
       [--trainer-datei <pfad.csv>] [--kohorte "Name" | --kohorte "Name@+7"]...
       [--module I,II] [--ohne-praxis II] [--zuweisung IV] [--production-freigabe]
       [--ohne-zuordnung-erlauben] [--nur-trainer] [--ausfuehren]
  Fachsprache (Migration 0051): --fachsprache | --nur-fachsprache
       [--fachsprache-datei <pfad.xlsx>] [--bilder-spaeter] [--migration-vorab <0051.sql>]
  Vokabelquelle und Warm-ups (Migration 0076, SR-104): --vokabeln | --nur-vokabeln
       [--vokabel-datei <pfad.xlsx>] [--bilder-spaeter] [--migration-vorab <0076.sql>]
  Prüfungsfragen (Migrationen 0077, 0080, 0081, 0082, SR-105): --pruefungen | --nur-pruefungen
       [--pruefung-datei <pfad.xlsx>] [--bilder-spaeter] [--migration-vorab <0082.sql>]
  Übungen (Migration 0083, SR-114/115): --uebungen | --nur-uebungen
       [--pruefung-datei <pfad.xlsx>] [--bilder-spaeter] [--migration-vorab <0083.sql>]`;

function abbruch(text) {
  console.error(text);
  process.exit(1);
}

const { values: arg } = parseArgs({
  options: {
    datei: { type: "string" },
    ziel: { type: "string" },
    kohorte: { type: "string", multiple: true, default: [] },
    module: { type: "string", default: "I,II" },
    "trainer-datei": { type: "string" },
    "ohne-praxis": { type: "string", default: "" },
    zuweisung: { type: "string", default: "" },
    "ohne-zuordnung-erlauben": { type: "boolean", default: false },
    "nur-trainer": { type: "boolean", default: false },
    fachsprache: { type: "boolean", default: false },
    "nur-fachsprache": { type: "boolean", default: false },
    "fachsprache-datei": { type: "string" },
    vokabeln: { type: "boolean", default: false },
    "nur-vokabeln": { type: "boolean", default: false },
    "vokabel-datei": { type: "string" },
    pruefungen: { type: "boolean", default: false },
    "nur-pruefungen": { type: "boolean", default: false },
    "pruefung-datei": { type: "string" },
    uebungen: { type: "boolean", default: false },
    "nur-uebungen": { type: "boolean", default: false },
    "bilder-spaeter": { type: "boolean", default: false },
    "migration-vorab": { type: "string" },
    "nur-analyse": { type: "boolean", default: false },
    ausfuehren: { type: "boolean", default: false },
    "production-freigabe": { type: "boolean", default: false },
    hilfe: { type: "boolean", default: false },
  },
});

if (arg.hilfe) {
  console.log(NUTZUNG);
  process.exit(0);
}
if (!arg.datei) abbruch(`--datei fehlt.\n${NUTZUNG}`);
if (!existsSync(arg.datei)) abbruch(`Datei nicht gefunden: ${arg.datei}`);

// ---------- Excel lesen und Plan bauen ----------
let plan;
let tabsPlan;
try {
  const kommaListe = (wert) => wert.split(",").map((m) => m.trim()).filter(Boolean);
  tabsPlan = leseXlsx(arg.datei);
  plan = erstellePlan(tabsPlan, { module: kommaListe(arg.module), ohnePraxis: kommaListe(arg["ohne-praxis"]), zuweisung: kommaListe(arg.zuweisung) });
} catch (fehler) {
  abbruch(`Abbruch beim Lesen der Excel: ${fehler.message}`);
}

// ---------- Fachsprache-Einheiten (optional) ----------
const nurFachsprache = arg["nur-fachsprache"];
const mitFachsprache = arg.fachsprache || nurFachsprache;
if (nurFachsprache && arg["nur-trainer"]) abbruch("Abbruch: --nur-fachsprache und --nur-trainer schließen sich aus.");
let fachsprache = null;
let fachspracheQuelle = null;
if (mitFachsprache) {
  try {
    if (arg["fachsprache-datei"] && !existsSync(arg["fachsprache-datei"])) throw new Error(`Fachsprache-Datei nicht gefunden: ${arg["fachsprache-datei"]}`);
    const dateiTabs = arg["fachsprache-datei"] ? leseXlsx(arg["fachsprache-datei"]) : null;
    const { tabs, quelle } = waehleFachspracheTabs(tabsPlan, dateiTabs);
    fachspracheQuelle = quelle;
    fachsprache = erstelleFachsprache(tabs, plan);
  } catch (fehler) {
    abbruch(`Abbruch bei den Fachsprache-Tabs: ${fehler.message}`);
  }
}

// ---------- Vokabelquelle und Warm-ups (optional, SR-104) ----------
const nurVokabeln = arg["nur-vokabeln"];
const mitVokabeln = arg.vokabeln || nurVokabeln;
if (nurVokabeln && arg["nur-trainer"]) abbruch("Abbruch: --nur-vokabeln und --nur-trainer schließen sich aus.");
let vokabeln = null;
let vokabelQuelle = null;
if (mitVokabeln) {
  try {
    if (arg["vokabel-datei"] && !existsSync(arg["vokabel-datei"])) throw new Error(`Vokabel-Datei nicht gefunden: ${arg["vokabel-datei"]}`);
    const dateiTabs = arg["vokabel-datei"] ? leseXlsx(arg["vokabel-datei"]) : null;
    const { tabs, quelle } = waehleVokabelTabs(tabsPlan, dateiTabs);
    vokabelQuelle = quelle;
    vokabeln = erstelleVokabeln(tabs, plan);
  } catch (fehler) {
    abbruch(`Abbruch bei den Vokabel-Tabs: ${fehler.message}`);
  }
}

// ---------- Prüfungsfragen (optional, SR-105) ----------
const nurPruefungen = arg["nur-pruefungen"];
const mitPruefungen = arg.pruefungen || nurPruefungen;
if (nurPruefungen && arg["nur-trainer"]) abbruch("Abbruch: --nur-pruefungen und --nur-trainer schließen sich aus.");
let pruefungen = null;
let pruefungQuelle = null;
if (mitPruefungen) {
  try {
    if (arg["pruefung-datei"] && !existsSync(arg["pruefung-datei"])) throw new Error(`Prüfungs-Datei nicht gefunden: ${arg["pruefung-datei"]}`);
    const dateiTabs = arg["pruefung-datei"] ? leseXlsx(arg["pruefung-datei"]) : null;
    const { tabs, quelle } = waehlePruefungTabs(tabsPlan, dateiTabs);
    pruefungQuelle = quelle;
    pruefungen = erstellePruefungen(tabs, plan);
  } catch (fehler) {
    abbruch(`Abbruch bei den Prüfungs-Tabs: ${fehler.message}`);
  }
}

// ---------- Übungen (optional, SR-114/115) ----------
const nurUebungen = arg["nur-uebungen"];
const mitUebungen = arg.uebungen || nurUebungen;
if (nurUebungen && arg["nur-trainer"]) abbruch("Abbruch: --nur-uebungen und --nur-trainer schließen sich aus.");
let uebungen = null;
let uebungQuelle = null;
if (mitUebungen) {
  try {
    if (arg["pruefung-datei"] && !existsSync(arg["pruefung-datei"])) throw new Error(`Prüfungs-Datei nicht gefunden: ${arg["pruefung-datei"]}`);
    const dateiTabs = arg["pruefung-datei"] ? leseXlsx(arg["pruefung-datei"]) : null;
    const { tabs, quelle } = waehleUebungTabs(tabsPlan, dateiTabs);
    uebungQuelle = quelle;
    uebungen = erstelleUebungen(tabs, plan);
  } catch (fehler) {
    abbruch(`Abbruch bei den Übungs-Tabs: ${fehler.message}`);
  }
}

// Nur Inhalte (Fachsprache, Vokabeln, Prüfungsfragen und/oder Übungen): der Plan selbst wird nicht importiert.
const nurInhalte = nurFachsprache || nurVokabeln || nurPruefungen || nurUebungen;
if (nurInhalte && (arg.fachsprache || arg.vokabeln || arg.pruefungen || arg.uebungen)) {
  abbruch("Abbruch: --nur-… nicht mit --fachsprache, --vokabeln, --pruefungen oder --uebungen mischen (für mehrere Inhalte ohne Plan jeweils --nur-… angeben).");
}

if (arg["migration-vorab"] && (arg.ausfuehren || arg.ziel === "production")) {
  abbruch("Abbruch: --migration-vorab nur im Probelauf auf Staging (die Migration wird in der Probe-Transaktion mit zurückgerollt).");
}

const kohorten = arg.kohorte.map((eintrag) => {
  const m = /^(.+?)(?:@([+-]\d+))?$/.exec(eintrag.trim());
  return { name: m[1].trim(), versatz: m[2] ? Number(m[2]) : 0 };
});

function zeigeAnalyse() {
  const { typregel, ohneZuordnung } = plan.analyse;
  const schritte = (liste) => new Set(liste.map((x) => x.teilschritt)).size;
  console.log("\n== Excel ==");
  console.log(
    `Module ${plan.module.length}, Wochen ${plan.wochen.length}, Kompetenzen ${plan.kompetenzen.length}, ` +
      `Teilschritte ${plan.teilschritte.length}, Aufträge ${plan.auftraege.length}, Theorietag-Kurse ${plan.kurse.length}, ` +
      `Begleitkurse ${plan.begleitkurse.length}, Termine ${plan.termine.length}, Sondertermine ${plan.sondertermine.length}, Trainer:innen ${plan.trainer.length}`
  );
  console.log(
    `Zuordnungen: Lektion ↔ theoretisch ${plan.lektionZuordnungen.length}, Auftrag ↔ praktisch ${plan.auftragZuordnungen.length}`
  );
  console.log(`\n== Typ-Regel SR-71: nicht importiert ==`);
  console.log(
    `Theoretische Teilschritte an Aufträgen: ${schritte(typregel.theoretischAnAuftrag)} Teilschritte, ${typregel.theoretischAnAuftrag.length} Zuordnungen`
  );
  for (const [k, z] of gruppiere(typregel.theoretischAnAuftrag, "auftrag")) console.log(`  ${k}: ${z.join(", ")}`);
  console.log(
    `Praktische Teilschritte an Theorietagen: ${schritte(typregel.praktischAnTheorietag)} Teilschritte, ${typregel.praktischAnTheorietag.length} Zuordnungen`
  );
  for (const [k, z] of gruppiere(typregel.praktischAnTheorietag, "theorietag")) console.log(`  ${k}: ${z.join(", ")}`);
  console.log(`\n== Teilschritte ohne jede Zuordnung (${ohneZuordnung.length}) ==`);
  for (const o of ohneZuordnung) {
    console.log(`  ${o.teilschritt} (${o.typ}) – Theorietag: ${o.theorietage.join(", ") || "–"}; Aufträge: ${o.auftraege.join(", ") || "–"}`);
  }
  console.log(`\n== Nicht importiert (${plan.analyse.nichtImportiert.length}) ==`);
  for (const z of plan.analyse.nichtImportiert) console.log(`  - ${z}`);
  console.log(`\n== Meldungen aus der Excel (${plan.meldungen.length}) ==`);
  for (const m of plan.meldungen) console.log(`  [${m.art}] ${m.text}`);
}

function gruppiere(liste, feld) {
  const karte = new Map();
  for (const x of liste) {
    if (!karte.has(x.teilschritt)) karte.set(x.teilschritt, []);
    karte.get(x.teilschritt).push(x[feld]);
  }
  return karte;
}

function zeigeFachsprache() {
  const quelle = fachspracheQuelle === "plan" ? "Plan-Excel" : `Fachsprache-Datei (${basename(arg["fachsprache-datei"])})`;
  const bilder = fachsprache.einheiten.reduce((n, e) => n + [...JSON.stringify(e.inhalt).matchAll(/"bild":/g)].length, 0);
  console.log(`\n== Fachsprache-Einheiten (${quelle}) ==`);
  console.log(
    `Einheiten ${fachsprache.einheiten.length}` +
      (fachsprache.einheiten.length ? `, Wörter ${fachsprache.einheiten.reduce((n, e) => n + e.inhalt.wortkarten.length, 0)}, Fragen ${fachsprache.einheiten.reduce((n, e) => n + e.inhalt.quiz.length, 0)}, Sätze ${fachsprache.einheiten.reduce((n, e) => n + e.inhalt.saetze.length, 0)}, Bildverweise ${bilder}` : " (keine ausgefüllten Zeilen)")
  );
  for (const e of fachsprache.einheiten) console.log(`  ${e.kennungen.join(" + ")} -> Kurs „${e.kursName}“ (Modul ${e.modul}, Woche ${e.woche}): „${e.titel}“`);
  for (const m of fachsprache.meldungen) console.log(`  [${m.art}] ${m.text}`);
}

function zeigeVokabeln() {
  const quelle = vokabelQuelle === "plan" ? "Plan-Excel" : `Vokabel-Datei (${basename(arg["vokabel-datei"])})`;
  console.log(`\n== Vokabelquelle und Warm-ups (${quelle}) ==`);
  console.log(
    `Vokabeln ${vokabeln.vokabeln.length}, davon mit Bild ${vokabeln.vokabeln.filter((v) => v.bild).length}; Warm-ups ${vokabeln.warmups.length}`
  );
  for (const w of vokabeln.warmups) console.log(`  ${w.kennungen.join(" + ")} -> Kurs „${w.kursName}“ (Modul ${w.modul}, Woche ${w.woche}): ${w.vokabeln.length} Karten`);
  for (const m of vokabeln.meldungen) console.log(`  [${m.art}] ${m.text}`);
}

function zeigePruefungen() {
  const quelle = pruefungQuelle === "plan" ? "Plan-Excel" : `Prüfungs-Datei (${basename(arg["pruefung-datei"])})`;
  console.log(`\n== Prüfungsfragen (${quelle}) ==`);
  console.log(
    `Fragenpools ${pruefungen.pruefungen.length}, Fragen ${pruefungen.pruefungen.reduce((n, p) => n + p.fragen.length, 0)}`
  );
  for (const p of pruefungen.pruefungen) {
    console.log(`  ${p.kennungen.join(" + ")} -> Kurs „${p.kursName}“ (Modul ${p.modul}, Woche ${p.woche}): ${p.fragen.length} Fragen, ${p.ziehgroesse} je Durchgang`);
  }
  for (const m of pruefungen.meldungen) console.log(`  [${m.art}] ${m.text}`);
}

function zeigeUebungen() {
  const quelle = uebungQuelle === "plan" ? "Plan-Excel" : `Prüfungs-Datei (${basename(arg["pruefung-datei"])})`;
  console.log(`\n== Übungen (${quelle}) ==`);
  console.log(
    `Übungen ${uebungen.uebungen.length}, Stationen ${uebungen.uebungen.reduce((n, u) => n + u.stationen.length, 0)}, Bilder ${uebungen.bilder.reduce((n, b) => n + b.dateien.length, 0)}`
  );
  for (const u of uebungen.uebungen) {
    console.log(`  ${u.kennung} (${u.format}, Abschnitt ${u.position}) -> Kurs „${u.kursName}“ (Modul ${u.modul}, Woche ${u.woche}): ${u.stationen.length} Stationen`);
  }
  for (const m of uebungen.meldungen) console.log(`  [${m.art}] ${m.text}`);
}

if (nurInhalte) {
  console.log(`\n== Plan-Excel: nur der Stundenplan wird für die Termin-Kennungen gelesen (${plan.termine.length} Termine im Umfang) ==`);
} else {
  zeigeAnalyse();
}
if (mitFachsprache) zeigeFachsprache();
if (mitVokabeln) zeigeVokabeln();
if (mitPruefungen) zeigePruefungen();
if (mitUebungen) zeigeUebungen();
if (arg["nur-analyse"]) process.exit(0);

// ---------- Ziel und Freigaben ----------
const ziel = ZIELE[arg.ziel];
if (!ziel) abbruch(`--ziel staging oder --ziel production angeben.\n${NUTZUNG}`);
if (arg.ziel === "production" && !arg["production-freigabe"]) {
  abbruch("Abbruch: Production nur mit --production-freigabe (auch für den Probelauf).");
}
const nurTrainer = arg["nur-trainer"];
if (nurTrainer) {
  if (!arg["trainer-datei"]) abbruch("Abbruch: --nur-trainer braucht --trainer-datei.");
  plan.trainer = plan.trainerAlle;
}
if (!nurTrainer && !nurInhalte && arg.ziel === "production" && plan.analyse.ohneZuordnung.length && !arg["ohne-zuordnung-erlauben"]) {
  abbruch(
    `Abbruch: ${plan.analyse.ohneZuordnung.length} Teilschritte ohne jede Zuordnung (Liste oben). ` +
      "Production erst nach Korrektur in der Excel, oder bewusst mit --ohne-zuordnung-erlauben."
  );
}

// ---------- Trainer-Datei (Kennung, E-Mail[, Anzeigename]) ----------
// Optionale dritte Spalte Anzeigename: ersetzt den Namen aus der Excel beim
// ersten Anlegen der Person (z. B. TR-02 "Trainer:in A & Trainer:in C" in der Excel -> Trainer:in A,
// Entscheidung 2026-10-14: ein Trainer je Termin).
plan.trainerKonten = [];
if (arg["trainer-datei"]) {
  const pfad = arg["trainer-datei"];
  const name = basename(pfad).toLowerCase();
  if (!name.endsWith(".csv")) abbruch(`Abbruch: Trainer-Datei muss reine CSV sein (.csv), nicht ${basename(pfad)}.`);
  if (arg.ziel === "staging" && !name.includes("staging")) {
    abbruch("Abbruch: Auf Staging nur eine Trainer-Datei mit „staging“ im Namen (Test-Adressen, Staging verschickt echte Mails).");
  }
  if (arg.ziel === "production" && name.includes("staging")) abbruch("Abbruch: Staging-Trainer-Datei nicht für Production verwenden.");
  if (!existsSync(pfad)) abbruch(`Trainer-Datei nicht gefunden: ${pfad}`);
  const zeilen = readFileSync(pfad, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/).map((z) => z.trim()).filter(Boolean);
  const kopf = zeilen.shift()?.split(/[,;]/).map((k) => k.trim());
  if (kopf?.[0] !== "Kennung" || kopf?.[1] !== "E-Mail" || (kopf.length > 2 && kopf[2] !== "Anzeigename")) {
    abbruch("Abbruch: Trainer-Datei braucht den Kopf „Kennung,E-Mail“ (optional „,Anzeigename“).");
  }
  const gesehen = new Set();
  for (const zeile of zeilen) {
    const [kennung, email, anzeigename] = zeile.split(/[,;]/).map((w) => w.trim());
    if (gesehen.has(kennung)) abbruch(`Abbruch: Kennung ${kennung} steht mehrfach in der Trainer-Datei.`);
    gesehen.add(kennung);
    if (!/^TR-\d+$/.test(kennung ?? "") || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email ?? "")) {
      abbruch(`Abbruch: Trainer-Datei, ungültige Zeile für ${kennung || "(ohne Kennung)"}.`);
    }
    if (plan.trainer.some((t) => t.kennung === kennung)) plan.trainerKonten.push({ kennung, email, anzeigename: anzeigename || null });
  }
}
const ohneAdresse = plan.trainer.filter((t) => !plan.trainerKonten.some((k) => k.kennung === t.kennung)).map((t) => t.kennung);
if (ohneAdresse.length && !nurInhalte) console.log(`\nHinweis: keine E-Mail für ${ohneAdresse.join(", ")} – deren Termine ohne Trainer:in.`);

if (!kohorten.length && !nurTrainer && !nurInhalte) {
  console.log("\nHinweis: keine --kohorte angegeben, es werden nur Inhalte und Kompetenzen importiert, keine Termine.");
}

if (arg.ausfuehren && arg.ziel === "production") {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const eingabe = await rl.question(`\nEchter Import nach ${ziel.label}. Zur Bestätigung die Projekt-Ref eintippen: `);
  rl.close();
  if (eingabe.trim() !== ziel.ref) abbruch("Abbruch: Ref stimmt nicht.");
}

function passwort() {
  if (process.env.PGPASSWORD) return process.env.PGPASSWORD;
  try {
    return execFileSync("security", ["find-generic-password", "-s", ziel.schluesselbund, "-w"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    abbruch(`Kein Passwort: PGPASSWORD setzen oder Schlüsselbund-Eintrag ${ziel.schluesselbund} anlegen.`);
  }
}

function psqlPfad() {
  if (process.env.PSQL) return process.env.PSQL;
  const brew = "/opt/homebrew/opt/postgresql@17/bin/psql";
  if (existsSync(brew)) return brew;
  // Postgres.app (Mac ohne Homebrew), Geschäftsführung 2026-10-18
  const app = "/Applications/Postgres.app/Contents/Versions/latest/bin/psql";
  return existsSync(app) ? app : "psql";
}

// ---------- SQL zusammensetzen ----------
const tag = `plan_${randomBytes(6).toString("hex")}`;
const literal = (wert) => `$${tag}$${JSON.stringify(wert)}$${tag}$::jsonb`;

const sql = `
\\set ON_ERROR_STOP 1
\\pset footer off
set client_min_messages = warning;
begin;
${readFileSync(join(HIER, "import-plan", "import.sql"), "utf8")}
${mitFachsprache ? readFileSync(join(HIER, "import-plan", "fachsprache.sql"), "utf8") : ""}
${mitVokabeln ? readFileSync(join(HIER, "import-plan", "vokabeln.sql"), "utf8") : ""}
${mitPruefungen ? readFileSync(join(HIER, "import-plan", "pruefungen.sql"), "utf8") : ""}
${mitUebungen ? readFileSync(join(HIER, "import-plan", "uebungen.sql"), "utf8") : ""}
${arg["migration-vorab"] ? `-- Probelauf: Migration vorab in dieser Transaktion (wird mit zurückgerollt)\n${readFileSync(arg["migration-vorab"], "utf8")}` : ""}

${nurTrainer
  ? `select pg_temp.trainer_verknuepfen(${literal(plan)}, 1) \\g /dev/null
select pg_temp.trainer_verknuepfen(${literal(plan)}, 2) \\g /dev/null`
  : nurInhalte
    ? ""
    : `select pg_temp.import_plan(${literal(plan)}, ${literal(kohorten)}, 1) \\g /dev/null
select pg_temp.import_plan(${literal(plan)}, ${literal(kohorten)}, 2) \\g /dev/null`}
${mitFachsprache
  ? `select pg_temp.fachsprache_import(${literal(fachsprache)}, 1, ${arg.ausfuehren}, ${arg["bilder-spaeter"]}) \\g /dev/null
select pg_temp.fachsprache_import(${literal(fachsprache)}, 2, ${arg.ausfuehren}, ${arg["bilder-spaeter"]}) \\g /dev/null`
  : ""}
${mitVokabeln
  ? `select pg_temp.vokabel_import(${literal(vokabeln)}, 1, ${arg.ausfuehren}, ${arg["bilder-spaeter"]}) \\g /dev/null
select pg_temp.vokabel_import(${literal(vokabeln)}, 2, ${arg.ausfuehren}, ${arg["bilder-spaeter"]}) \\g /dev/null`
  : ""}
${mitPruefungen
  ? `select pg_temp.pruefung_import(${literal(pruefungen)}, 1, ${arg.ausfuehren}, ${arg["bilder-spaeter"]}) \\g /dev/null
select pg_temp.pruefung_import(${literal(pruefungen)}, 2, ${arg.ausfuehren}, ${arg["bilder-spaeter"]}) \\g /dev/null`
  : ""}
${mitUebungen
  ? `select pg_temp.uebung_import(${literal(uebungen)}, 1, ${arg.ausfuehren}, ${arg["bilder-spaeter"]}) \\g /dev/null
select pg_temp.uebung_import(${literal(uebungen)}, 2, ${arg.ausfuehren}, ${arg["bilder-spaeter"]}) \\g /dev/null`
  : ""}
set constraints all immediate;

\\echo
\\echo '== Ergebnis je Tabelle (erster Durchgang) =='
select tabelle as "Tabelle",
       coalesce(sum(anzahl) filter (where aktion = 'neu'), 0) as "neu",
       coalesce(sum(anzahl) filter (where aktion = 'geändert'), 0) as "geändert",
       coalesce(sum(anzahl) filter (where aktion = 'gelöscht'), 0) as "gelöscht",
       coalesce(sum(anzahl) filter (where aktion = 'unverändert'), 0) as "unverändert"
  from import_bericht where lauf = 1
 group by tabelle order by min(nr);

\\echo '== Meldungen aus der Datenbank =='
select art as "Art", text as "Meldung" from import_meldung where lauf = 1 order by nr;

\\echo '== Zweiter Durchgang (muss leer sein) =='
select tabelle, aktion, anzahl from import_bericht
 where lauf = 2 and aktion <> 'unverändert' and anzahl > 0;
do $$ begin
  if exists (select 1 from import_bericht where lauf = 2 and aktion <> 'unverändert' and anzahl > 0) then
    raise exception 'Abbruch: Der zweite Durchgang hätte etwas geändert -- Import ist nicht idempotent.';
  end if;
end $$;

${arg.ausfuehren ? "commit;\n\\echo '== GESPEICHERT (COMMIT) =='" : "rollback;\n\\echo '== PROBELAUF: nichts gespeichert (ROLLBACK) =='"}
`;

console.log(`\n== Datenbank: ${ziel.label}, ${arg.ausfuehren ? "ECHTER LAUF" : "Probelauf"}${nurTrainer ? ", nur Trainer-Konten" : ""}${nurFachsprache ? ", nur Fachsprache-Einheiten" : ""}${nurVokabeln ? ", nur Vokabeln und Warm-ups" : ""}${nurPruefungen ? ", nur Prüfungsfragen" : ""}${nurUebungen ? ", nur Übungen" : ""}${arg["migration-vorab"] ? `, mit Migration ${basename(arg["migration-vorab"])} vorab (Probe)` : ""} ==`);
console.log(`Kohorten: ${kohorten.map((k) => `${k.name}${k.versatz ? ` (Versatz ${k.versatz > 0 ? "+" : ""}${k.versatz} Tage)` : ""}`).join(", ") || "–"}`);

const ergebnis = spawnSync(
  psqlPfad(),
  [
    `host=${ziel.host} port=5432 dbname=postgres user=postgres.${ziel.ref} sslmode=require`,
    "-X",
    "-q",
    "-P",
    "pager=off",
  ],
  { input: sql, stdio: ["pipe", "inherit", "inherit"], env: { ...process.env, PGPASSWORD: passwort() } }
);
process.exit(ergebnis.status ?? 1);
