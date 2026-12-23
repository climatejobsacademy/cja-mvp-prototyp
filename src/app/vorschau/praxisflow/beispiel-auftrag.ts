import type { PraxisFortschritt } from "@/lib/database.types";
import { BEWERTUNGSBOGEN_STANDARD as BOGEN, PRUEFLISTE_STANDARD } from "@/lib/praxisflow-inhalte";
import type { PraxisflowDaten } from "@/lib/praxisflow-shared";
import type { Phase } from "@/lib/praxisflow-weg";

// Erfundener Praxisauftrag für die Vorschau: je Schritt ein passender Stand.

const am = (uhr: string) => `2027-01-18T${uhr}:00+01:00`;
const datei = (id: string, art: PraxisflowDaten["dateien"][number]["art"], dateiname: string, vonAfcj = false): PraxisflowDaten["dateien"][number] => ({
  id,
  art,
  dateiname,
  mimeType: "application/pdf",
  storagePfad: "",
  url: null,
  vonAfcj,
});

const AUFTRAG = datei("d1", "auftrag", "Arbeitsauftrag.pdf");
// Erfundenes Blatt als Bild, damit die Vorschau eines Fotos etwas zeigt.
const FOTO = {
  ...datei("d5", "auftrag", "Foto vom Auftrag.jpg"),
  mimeType: "image/svg+xml",
  url: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><rect width="600" height="800" fill="#fff"/><text x="50" y="90" font-size="40" font-family="sans-serif">Arbeitsauftrag</text><path d="M50 150h500M50 200h500M50 250h380M50 330h500M50 380h500" stroke="#666" stroke-width="10"/><path d="M330 690c40-60 50 40 85-20s40 30 100-10" stroke="#222" stroke-width="8" fill="none"/></svg>')}`,
};
const HILFE = datei("d2", "hilfe", "Schaltplan Stern-Dreieck.pdf", true);
const PLAN = datei("d3", "plan", "Mein Schaltplan.pdf");
const PROTOKOLL = datei("d4", "protokoll", "Prüfprotokoll.pdf");

const PUNKTE = [...PRUEFLISTE_STANDARD.spannungsfrei, ...PRUEFLISTE_STANDARD.unterSpannung];
const alle = (punkte: number) => Object.fromEntries(BOGEN.map((k) => [k.id, k.skala.includes(punkte) ? punkte : 10]));

const PLANUNG: PraxisFortschritt = {
  version: 2,
  notizen: "Leitungen vorher ablängen. Nach dem Auslösewert fragen.",
  materialplan: [
    { id: "m1", pos: 1, bezeichnung: "Leistungsschütz 230 V", stueck: "3 Stück" },
    { id: "m2", pos: 2, bezeichnung: "Leitung H07V-K", stueck: "12 m", masse: "1,5 mm²" },
  ],
  arbeitsplan: [
    { id: "s1", schritt: "Betriebsmittel auf der Platte anordnen", hilfsmittel: "Schaltplan, Schraubendreher" },
    { id: "s2", schritt: "Hauptstromkreis verdrahten", hilfsmittel: "Abisolierzange" },
    { id: "s3", schritt: "Steuerstromkreis verdrahten" },
  ],
};
const FREI = { ...PLANUNG, plan_freigegeben_am: am("09:40") };
const GEMESSEN = {
  ...FREI,
  zuschalten_freigegeben_am: am("13:10"),
  kontrolle: PUNKTE.map((p) => ({ id: p.id, am: am("13:30") })),
};
const EINGESCHALTET = { ...GEMESSEN, kontrolle: PRUEFLISTE_STANDARD.spannungsfrei.map((p) => ({ id: p.id, am: am("12:50") })) };
const GEDEUTET = {
  ...GEMESSEN,
  rueckblick_am: am("14:00"),
  deutungen: PUNKTE.map((p) => ({ id: p.id, text: "Der Messwert liegt unter dem Grenzwert, die Anlage ist in Ordnung.", am: am("14:20") })),
};

const daten = (teil: Partial<PraxisflowDaten>): PraxisflowDaten => ({
  fieldJobId: "vorschau",
  learnerId: "vorschau",
  organisationId: "vorschau",
  titel: "Stern-Dreieck-Schaltung (SPS)",
  beschreibung: "Baue eine Stern-Dreieck-Schaltung auf und nimm sie in Betrieb.",
  datum: "2027-01-18",
  phase: "informieren",
  fortschritt: { version: 2 },
  dateien: [AUFTRAG, HILFE],
  hilfeLinks: [],
  trainer: { name: "Alex", fotoUrl: null },
  trainer2: null,
  pruefliste: PRUEFLISTE_STANDARD,
  ablauf: "v2",
  angefragt: [],
  nichtFreigegeben: {},
  naechster: null,
  ...teil,
});

const planen = daten({ phase: "planen", fortschritt: PLANUNG, dateien: [AUFTRAG, HILFE, PLAN] });
const entscheiden = daten({ ...planen, phase: "entscheiden" });
const kontrollieren = daten({ ...planen, phase: "kontrollieren", fortschritt: FREI });
const bewerten = daten({ ...planen, phase: "bewerten", fortschritt: { ...GEMESSEN, rueckblick_am: am("14:00") }, dateien: [AUFTRAG, HILFE, PLAN, PROTOKOLL] });
const reflexion = daten({ ...bewerten, phase: "reflexion", fortschritt: GEDEUTET });
const bewertet = { selbst: alle(9), peer: alle(9), trainer: alle(7) };
const ERSTER_A = PRUEFLISTE_STANDARD.spannungsfrei[1].id;
const ERSTER_C = PRUEFLISTE_STANDARD.unterSpannung[0].id;
const KRITERIUM = BOGEN[0].id;
const KO = BOGEN.find((k) => k.ko)?.id ?? KRITERIUM;

export const LAGEN: { id: string; titel: string; daten: PraxisflowDaten; start?: string; moment?: { von: Phase; ziel: string } }[] = [
  { id: "auftrag", titel: "Informieren: Auftrag hochladen", daten: daten({ dateien: [HILFE] }) },
  { id: "auftrag-foto", titel: "Informieren: Foto prüfen", daten: daten({ dateien: [FOTO, HILFE] }), start: "auftrag" },
  { id: "auftrag-pdf", titel: "Informieren: Auftrag als PDF", daten: daten({}), start: "auftrag" },
  { id: "auftrag-mehrere", titel: "Informieren: Auftrag mit zwei Seiten", daten: daten({ dateien: [AUFTRAG, FOTO, HILFE] }), start: "auftrag" },
  { id: "auftragsblatt", titel: "Informieren: Auftragsblatt der Trainer:in", daten: daten({ dateien: [{ ...AUFTRAG, vonAfcj: true }, HILFE] }) },
  { id: "hilfen", titel: "Informieren: Hilfsunterlagen", daten: daten({}) },
  { id: "notizen", titel: "Informieren: Notizen", daten: daten({}), start: "notizen" },
  { id: "ende-informieren", titel: "Ende einer Phase: Informieren", daten: planen, moment: { von: "informieren", ziel: "plaene" } },
  { id: "ende-bewerten", titel: "Ende einer Phase: Bewerten, alle geschafft", daten: reflexion, moment: { von: "bewerten", ziel: "uebergabe-selbst" } },
  { id: "plaene", titel: "Planen: Pläne", daten: planen },
  { id: "plaene-leer", titel: "Planen: noch keine Zeichnung", daten: daten({ phase: "planen" }), start: "plaene" },
  { id: "materialplan", titel: "Planen: Material", daten: planen, start: "materialplan" },
  { id: "materialplan-leer", titel: "Planen: noch kein Material", daten: daten({ phase: "planen" }), start: "materialplan" },
  { id: "arbeitsplan", titel: "Planen: Arbeitsschritte", daten: planen, start: "arbeitsplan" },
  { id: "arbeitsplan-leer", titel: "Planen: noch keine Arbeitsschritte", daten: daten({ phase: "planen" }), start: "arbeitsplan" },
  { id: "plan-pruefen", titel: "Entscheiden: Plan prüfen", daten: entscheiden },
  { id: "material-wartet", titel: "Planen: gesperrt, wartet auf Freigabe", daten: { ...entscheiden, angefragt: ["plan"] }, start: "materialplan" },
  { id: "plan-wartet", titel: "Entscheiden: wartet auf Freigabe", daten: { ...entscheiden, angefragt: ["plan"] } },
  {
    id: "plan-nicht-frei",
    titel: "Entscheiden: nicht freigegeben",
    daten: { ...entscheiden, nichtFreigegeben: { plan: { kommentar: "Beim Material fehlt das Motorschutzrelais." } } },
  },
  { id: "plan-frei", titel: "Entscheiden: freigegeben", daten: { ...entscheiden, fortschritt: FREI } },
  { id: "durchfuehren", titel: "Durchführen", daten: { ...kontrollieren, phase: "ausfuehren" } },
  { id: "material-lesen", titel: "Durchführen: Material nachlesen", daten: { ...kontrollieren, phase: "ausfuehren" }, start: "materialplan" },
  { id: "messen-start", titel: "Kontrollieren: Start", daten: kontrollieren },
  { id: "messen-start-ohne", titel: "Kontrollieren: Start, nichts unter Spannung", daten: { ...kontrollieren, pruefliste: { ...PRUEFLISTE_STANDARD, unterSpannung: [] } } },
  { id: "messen-ohne", titel: "Kontrollieren: ohne Spannung", daten: kontrollieren, start: `a:${ERSTER_A}` },
  { id: "zuschalten", titel: "Kontrollieren: Zuschalten anfragen", daten: kontrollieren, start: "freigabe" },
  { id: "zuschalten-wartet", titel: "Kontrollieren: wartet auf Freigabe", daten: { ...kontrollieren, angefragt: ["zuschalten"] }, start: "freigabe" },
  {
    id: "zuschalten-nicht-frei",
    titel: "Kontrollieren: Zuschalten nicht freigegeben",
    daten: { ...kontrollieren, nichtFreigegeben: { zuschalten: { kommentar: "Schutzleiter an der Klemme prüfen." } } },
    start: "freigabe",
  },
  { id: "zuschalten-frei", titel: "Kontrollieren: Zuschalten freigegeben", daten: { ...kontrollieren, fortschritt: EINGESCHALTET }, start: "freigabe" },
  {
    id: "messen-datei",
    titel: "Kontrollieren: Prüfschritt mit Datei",
    daten: {
      ...kontrollieren,
      pruefliste: { ...PRUEFLISTE_STANDARD, spannungsfrei: PRUEFLISTE_STANDARD.spannungsfrei.map((p) => ({ ...p, dateien: [{ id: `t-${p.id}`, titel: "Grenzwerte", url: "#" }] })) },
    },
    start: `a:${PRUEFLISTE_STANDARD.spannungsfrei[2].id}`,
  },
  { id: "messen-unter", titel: "Kontrollieren: unter Spannung", daten: { ...kontrollieren, fortschritt: EINGESCHALTET }, start: `c:${ERSTER_C}` },
  { id: "zuschalten-vorbei", titel: "Kontrollieren: Freigabe noch einmal ansehen", daten: { ...kontrollieren, fortschritt: GEMESSEN }, start: "freigabe" },
  { id: "protokoll", titel: "Kontrollieren: Prüfprotokoll", daten: { ...kontrollieren, fortschritt: GEMESSEN } },
  { id: "protokoll-da", titel: "Kontrollieren: Prüfprotokoll hochgeladen", daten: { ...kontrollieren, fortschritt: GEMESSEN, dateien: [AUFTRAG, HILFE, PLAN, PROTOKOLL] }, start: "protokoll" },
  { id: "rueckblick", titel: "Kontrollieren: Rückblick", daten: { ...kontrollieren, fortschritt: GEMESSEN, dateien: [AUFTRAG, HILFE, PLAN, PROTOKOLL] }, start: "handlung" },
  {
    id: "rueckblick-ohne",
    titel: "Kontrollieren: Auftrag ohne Prüfung",
    daten: { ...kontrollieren, pruefliste: { spannungsfrei: [], unterSpannung: [], ohnePruefung: true } },
  },
  { id: "rueckblick-fertig", titel: "Kontrollieren: Rückblick noch einmal ansehen", daten: bewerten, start: "handlung" },
  { id: "deuten-start", titel: "Bewerten: Start", daten: bewerten },
  { id: "deuten", titel: "Bewerten: Messwert deuten", daten: bewerten, start: `deuten:${ERSTER_A}` },
  {
    id: "deuten-ohne",
    titel: "Bewerten: Auftrag ohne Prüfung",
    daten: { ...bewerten, pruefliste: { spannungsfrei: [], unterSpannung: [], ohnePruefung: true } },
  },
  { id: "reflexion-du", titel: "Reflexion: du", daten: reflexion },
  { id: "reflexion-kriterium", titel: "Reflexion: ein Kriterium", daten: reflexion, start: `selbst:${KRITERIUM}` },
  { id: "reflexion-gruppe", titel: "Reflexion: Gruppe", daten: reflexion, start: "uebergabe-peer" },
  { id: "reflexion-gruppe-kriterium", titel: "Reflexion: Gruppe, ein Kriterium", daten: reflexion, start: `peer:${KRITERIUM}` },
  { id: "reflexion-trainer", titel: "Reflexion: wartet auf Trainer:in", daten: { ...reflexion, angefragt: ["bewertung"] } },
  {
    id: "reflexion-uebersprungen",
    titel: "Reflexion: wartet auf eine von zwei Trainer:innen",
    daten: { ...reflexion, angefragt: ["bewertung"], trainer2: { name: "Kim", fotoUrl: null } },
  },
  { id: "reflexion-da", titel: "Reflexion: Einschätzung ist da", daten: { ...reflexion, fortschritt: { ...GEDEUTET, einschaetzung: bewertet } }, start: "uebergabe-trainer" },
  { id: "ergebnis-allein", titel: "Reflexion: Ergebnis nur von der Trainer:in", daten: { ...reflexion, fortschritt: { ...GEDEUTET, einschaetzung: { trainer: bewertet.trainer } } } },
  { id: "ergebnis", titel: "Reflexion: Ergebnis", daten: { ...reflexion, fortschritt: { ...GEDEUTET, einschaetzung: bewertet } } },
  {
    id: "ergebnis-ko",
    titel: "Reflexion: K.-o.-Kriterium nicht erfüllt",
    daten: { ...reflexion, fortschritt: { ...GEDEUTET, einschaetzung: { ...bewertet, trainer: { ...bewertet.trainer, [KO]: 0 } } } },
  },
  {
    id: "fertig",
    titel: "Abschluss und Auftragsakte",
    daten: {
      ...reflexion,
      phase: "abgeschlossen",
      fortschritt: { ...GEDEUTET, einschaetzung: bewertet, abgeschlossen_am: am("15:10"), ergebnis: "angerechnet", verlauf: [{ zeit: am("08:20"), ereignis: "phase:planen" }] },
      naechster: { fieldJobId: "vorschau", titel: "Schützschaltung Tippbetrieb" },
    },
  },
  {
    id: "fertig-wiederholt",
    titel: "Abschluss nach K.-o., kein weiterer Auftrag",
    daten: {
      ...reflexion,
      phase: "abgeschlossen",
      fortschritt: {
        ...GEDEUTET,
        einschaetzung: bewertet,
        abgeschlossen_am: am("15:10"),
        ergebnis: "angerechnet",
        durchlaeufe: [{ nr: 1, ergebnis: "ko", am: am("11:00"), einschaetzung: { trainer: { ...bewertet.trainer, [KO]: 0 } } }],
      },
    },
  },
  {
    id: "alt-lesen",
    titel: "Alter Ablauf: nur noch lesen",
    daten: daten({ ablauf: "alt", phase: "ausfuehren", fortschritt: { werkzeuge: [{ id: "w1", text: "Zange" }], materialien: [], schritte: [{ id: "s1", text: "Verdrahten" }] } }),
  },
  {
    id: "alt-fertig",
    titel: "Alter Ablauf: abgeschlossen",
    daten: daten({
      ablauf: "alt",
      phase: "abgeschlossen",
      fortschritt: { werkzeuge: [{ id: "w1", text: "Zange" }], schritte: [{ id: "s1", text: "Verdrahten" }], einschaetzung: bewertet, naechstes_mal: "Früher messen.", ergebnis: "angerechnet", abgeschlossen_am: am("15:10") },
    }),
  },
];
