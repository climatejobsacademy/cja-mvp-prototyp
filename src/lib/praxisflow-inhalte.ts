// Inhalte des Praxisflows (SR-64, SR-65, SR-88, SR-89): Phasen, Formate,
// Prüfliste, Bewertungsbogen und Texte. Übernommen aus dem Prototyp auf
// `demo`; Platzhalter sind gekennzeichnet, bis die Fachliche Leitung Praxis
// sie festlegt. Die ids der Prüfliste und des Bewertungsbogens müssen zu
// fn_praxis_pruefliste() (0060) und fn_praxis_bewertungsbogen() (0061)
// passen (Test praxisflow-inhalte.test.ts). Kein Codewort in diesem Code
// (SR-65): die Prüfung läuft nur auf dem Server.

import type { PraxisDateiArt, PraxisPhase } from "./database.types";

/** Sechs Phasen der vollständigen Handlung, ids wie field_job.phase. */
export const PHASEN: { id: Exclude<PraxisPhase, "abgeschlossen">; name: string }[] = [
  { id: "informieren", name: "Informieren" },
  { id: "planen", name: "Planen" },
  { id: "entscheiden", name: "Entscheiden" },
  { id: "ausfuehren", name: "Durchführen" },
  { id: "kontrollieren", name: "Kontrollieren" },
  { id: "bewerten", name: "Bewerten" },
];

const TABELLEN = ".csv,.xls,.xlsx,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** accept-Attribut je Art (Entscheidung 06.11.2026: Formate wie demo, 50 MB). */
export const UPLOAD_FORMATE: Record<PraxisDateiArt, string> = {
  auftrag: "image/*,application/pdf",
  hilfe: `image/*,application/pdf,${TABELLEN}`,
  plan: `image/*,application/pdf,.dwg,.dxf,.glb,${TABELLEN}`,
  protokoll: `application/pdf,image/*,${TABELLEN}`,
};

export const MAX_DATEI_BYTES = 52428800;

/** Erlaubte Typen wie Bucket praxis-dateien und field_job_datei (0059). */
const ERLAUBT = new Set([
  "image/jpeg", "image/png", "image/webp", "image/heic", "image/heif",
  "application/pdf",
  "text/csv", "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/vnd.dwg", "image/vnd.dxf", "model/gltf-binary",
]);

const NACH_ENDUNG: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic", heif: "image/heif",
  pdf: "application/pdf", csv: "text/csv", xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  dwg: "image/vnd.dwg", dxf: "image/vnd.dxf", glb: "model/gltf-binary",
};

/**
 * Typ einer Datei für den Upload: CAD- und 3D-Formate nach der Endung, weil
 * Browser dafür oft keinen Typ liefern. null = nicht erlaubt.
 */
export function dateiTyp(name: string, browserTyp: string, art: PraxisDateiArt): string | null {
  const endung = name.toLowerCase().split(".").pop() ?? "";
  const typ = ERLAUBT.has(browserTyp) ? browserTyp : NACH_ENDUNG[endung];
  if (!typ || !ERLAUBT.has(typ)) return null;
  const cad = typ === "image/vnd.dwg" || typ === "image/vnd.dxf" || typ === "model/gltf-binary";
  if (cad && art !== "plan") return null;
  return typ;
}

/** Diktat in Planen: aus (Schreiben übt Fachdeutsch, viele Personen in einem Raum). */
export const DIKTAT_AN = false;

/** Punkteskala der Bewertung (keine Schulnoten). */
export const PUNKTE_SKALA = [10, 9, 7, 5, 3, 0] as const;

/** Datei zu einem Kontrollschritt (SR-124, 0112), z. B. Grenzwert-Tabelle; Link kurz gültig. */
export type PruefpunktDatei = { id: string; titel: string; url: string | null };

export type Pruefpunkt = { id: string; titel: string; text: string; punkte?: string[]; hinweis?: string; dateien?: PruefpunktDatei[] };

export const PRUEFLISTE_STANDARD: { spannungsfrei: Pruefpunkt[]; unterSpannung: Pruefpunkt[] } = {
  spannungsfrei: [
    {
      id: "a1",
      titel: "Übungswand vom Netz getrennt",
      text: "Die Zuleitung ist nicht angeschlossen (Stecker gezogen) und gegen versehentliches Einstecken gesichert.",
      hinweis: "Später auf der Baustelle gelten an dieser Stelle die 5 Sicherheitsregeln, inklusive Spannungsfreiheit feststellen.",
    },
    {
      id: "a2",
      titel: "Besichtigung durchgeführt",
      text: "Prüfe die Anlage mit den Augen. Trage jeden Punkt im Prüfprotokoll mit i.O. oder n.i.O. ein:",
      punkte: [
        "Betriebsmittel richtig ausgewählt und unbeschädigt",
        "Leiterverbindungen fest",
        "N und PE richtig gekennzeichnet",
        "Stromkreise beschriftet",
        "Schutz gegen direktes Berühren vorhanden",
      ],
    },
    {
      id: "a3",
      titel: "Durchgängigkeit des Schutzleiters gemessen (R_PE)",
      text: "Von der PE-Schiene bis zu jedem Schutzkontakt und Körper.",
      punkte: [
        "Messstrom mindestens 200 mA",
        "Der Wert muss zur Leitungslänge und zum Querschnitt passen: Cu 1,5 mm² hat etwa 0,012 Ω je Meter",
        "Ein fester Grenzwert ist dafür nicht festgelegt",
      ],
    },
    {
      id: "a4",
      titel: "Isolationswiderstand gemessen (R_iso)",
      text: "Die Verbraucher sind abgeklemmt.",
      punkte: [
        "Messspannung 500 V DC",
        "Grenzwert mindestens 1 MΩ",
        "Messen zwischen allen aktiven Leitern und PE",
        "Messen zwischen den aktiven Leitern untereinander (L–N)",
      ],
    },
  ],
  unterSpannung: [
    {
      id: "c1",
      titel: "Schleifenimpedanz und RCD gemessen (Z_s, I_k, I_Δ, t_A)",
      text: "Erst messen, dann die Funktion erproben.",
      punkte: [
        "Schleifenimpedanz: Z_s × I_a ≤ U_0. Beispiel B16: I_a = 80 A, also Z_s ≤ 2,87 Ω",
        "RCD 30 mA: löst zwischen 15 und 30 mA aus",
        "Auslösezeit bei I_Δn höchstens 300 ms",
        "Berührungsspannung U_B höchstens 50 V",
      ],
    },
    {
      id: "c2",
      titel: "Funktion erprobt",
      text: "Die gesamte Messung ist bestanden. Jetzt prüfst du die Funktion:",
      punkte: [
        "Die Anlage schaltet wie geplant",
        "Der RCD löst über die Prüftaste aus",
        "Steckdosen sind richtig gepolt",
        "Drehstromsteckdosen haben ein Rechtsdrehfeld",
      ],
    },
  ],
};


export type BogenKriterium = {
  id: string;
  titel: string;
  /** Kurzer Name für Tabellen am Handy */
  kurz: string;
  /** Frage für Lernende; passt für die eigene Einschätzung und die der Gruppe */
  frage: string;
  skala: readonly number[];
  ko?: boolean;
};

const GESTUFT = [10, 9, 7, 5, 3, 0] as const;
const JA_NEIN = [10, 0] as const;

export const BEWERTUNGSBOGEN_STANDARD: BogenKriterium[] = [
  { id: "funktion", titel: "Funktion: Die Anlage funktioniert wie vorgesehen", kurz: "Funktion", frage: "Funktioniert die Anlage?", skala: JA_NEIN, ko: true },
  { id: "ausfuehrung", titel: "Fachgerechte Ausführung: Bauteile richtig montiert und angeschlossen", kurz: "Ausführung", frage: "Ist alles richtig montiert und angeschlossen?", skala: GESTUFT },
  { id: "schutz", titel: "Schutzmaßnahmen sind erfüllt", kurz: "Schutz", frage: "Sind die Schutzmaßnahmen erfüllt?", skala: JA_NEIN, ko: true },
  { id: "protokoll", titel: "Prüfprotokoll: Messungen dokumentiert, Werte plausibel", kurz: "Protokoll", frage: "Stimmt das Prüfprotokoll?", skala: GESTUFT },
  { id: "unterlagen", titel: "Unterlagen vollständig: Pläne, Protokolle, Materialliste", kurz: "Unterlagen", frage: "Sind alle Unterlagen da?", skala: GESTUFT },
];

/** Texte der Stufen bei Ja/Nein-Kriterien. */
export const JA_NEIN_BESCHREIBUNGEN: Record<number, string> = {
  10: "Erfüllt.",
  0: "Nicht erfüllt.",
};

export const NOTEN_BESCHREIBUNGEN: Record<number, string> = {
  10: "Alles richtig, ohne Hilfe",
  9: "Fast alles richtig",
  7: "Das meiste richtig",
  5: "Mehrere Fehler oder Hilfe nötig",
  3: "Nur ein Anfang",
  0: "Nicht erfüllt",
};


export const TEXTE = {
  hastDuAllesTitel: "Hast du alles?",
  informieren: {
    auftragTitel: "Hast du deinen Auftrag?",
    auftragText: "Fotografiere das ganze Blatt mit Unterschrift.",
    lesbarTitel: "Kann man alles lesen?",
    lesbarJa: "Ja, weiter",
    lesbarNein: "Nein, neues Foto",
    lesbarNeinDatei: "Nein, neue Datei",
    // SR-124, SR-88 (0112): Auftragsblatt von der Trainer:in statt eigenem Upload
    blattTitel: "Dein Auftrag ist da",
    blattText: "Du brauchst kein Foto. Lies dein Blatt in Ruhe durch.",
    hilfenTitel: "Das hilft dir bei der Arbeit",
    eigeneHilfen: "Hast du noch etwas?",
    eigeneHilfenText: "Zum Beispiel das Handbuch von einem Schalter.",
    notizenTitel: "Was willst du dir merken?",
    notizenText: "Schreib auf, was dir wichtig ist. Das ist freiwillig.",
  },
  planen: {
    zeichnungTitel: "Zeichne deinen Plan",
    zeichnungText: "Auf Papier oder am Computer. Dann lade ihn hier hoch.",
    zeichnungDa: "Deine Zeichnung ist gespeichert",
    materialTitel: "Welches Material brauchst du?",
    materialText: "Schreib dazu, wie viel: zum Beispiel 3\u00a0Stück oder 12\u00a0m.",
    arbeitTitel: "Wie gehst du vor?",
    arbeitText: "Schreib deine Arbeitsschritte in der richtigen Reihenfolge auf.",
    // SR-64, SR-119: gesperrt, solange die Anfrage offen ist, und nach der Freigabe
    gesperrtWartet: "Deine Trainer:in prüft den Plan gerade. Solange kannst du ihn nicht ändern.",
    gesperrtFrei: "Dein Plan ist freigegeben. Du kannst ihn nicht mehr ändern.",
  },
  // Eingabezeile in Planen (Tippen oder Diktat)
  eingabe: {
    hinzufuegen: "Hinzufügen",
    diktieren: "Diktieren",
    stoppen: "Stopp",
    hoertZu: "Hört zu …",
    verweigert: "Mikrofon nicht freigegeben. Du kannst die Einträge weiter tippen.",
    fehler: "Diktat gerade nicht möglich. Du kannst die Einträge weiter tippen.",
  },
  durchfuehren: {
    /** Hinweis an einem noch gesperrten Schritt; nr = Nummer des Vorgängers. */
    gesperrt: (nr: number) => `Zuerst Schritt ${nr} abschließen.`,
    // Wird gerade nicht angezeigt ("Ich komme nicht weiter" ist ausgeblendet,
    // im Prototyp), bleibt für die spätere Wiederverwendung.
    nichtWeiterStandard:
      "Halte kurz an und lies den Schritt noch einmal in deinem Plan nach. Hilft das nicht, frag die Trainer:in. (Platzhalter)",
  },
  kontrolle: {
    startTitel: "Jetzt misst du",
    freigabeTitel: "Noch nicht einschalten",
    wartenAchtung: "Schalte noch nichts ein.",
    wartenText: "Nach der Freigabe geht es hier weiter.",
    nichtFreiText: "Klär das mit deiner Trainer:in. Danach fragst du noch einmal an.",
    freiTitel: "Du darfst jetzt einschalten",
    freiVorbeiTitel: "Deine Anlage ist geprüft",
    protokollTitel: "Lade dein Prüfprotokoll hoch",
    protokollText: "Als PDF aus dem Prüfgerät. Vom Papier machst du ein Foto.",
    protokollDaTitel: "Ist alles ausgefüllt?",
    protokollPflicht: ["Mängel: ja oder nein", "Name der Prüfer:in", "Datum", "Unterschrift"],
    // „Ohne Prüfung“ (SR-123, 0111)
    ohneTitel: "Hier misst du nicht",
    ohneText: "Bei diesem Auftrag gibt es keine Messung und kein Protokoll. Schau nur kurz zurück.",
  },
  deuten: {
    startTitel: "Was zeigen deine Messwerte?",
    startText: "Schreib zu jeder Prüfung ein bis zwei Sätze.",
    text: "Was zeigt dein Messwert? Hältst du den Grenzwert ein? Kein Messwert? Dann schreib, worauf es hier ankommt.",
    leer: "Schreib zuerst ein bis zwei Sätze.",
    // „Ohne Prüfung“ (SR-123, 0111)
    ohnePruefungTitel: "Hier gibt es nichts zu bewerten",
    ohnePruefungText: "Bei diesem Auftrag hast du nichts gemessen.",
    ohnePruefungZeile: "Ohne Messung und ohne Prüfprotokoll",
  },
  // Bewerten (SR-64, geändert 13.11.2026): Rückblick auf die vollständige Handlung.
  rueckblick: {
    fragen: {
      informieren: "Hast du bei Informieren alles gemacht?",
      planen: "Hast du bei Planen alles gemacht?",
      entscheiden: "Hast du richtig entschieden?",
      ausfuehren: "Hast du nach deinem Plan gearbeitet?",
      kontrollieren: "Hast du alles sorgfältig geprüft?",
    },
    frageOhnePruefung: "Bist du mit deiner Arbeit fertig?",
    fertigTitel: "Dein Rückblick ist fertig",
    ansehen: "Du siehst dir diese Phase noch einmal an. Dein Plan bleibt gleich. Dateien kannst du noch hochladen.",
    momentTitel: "Alle 6 Phasen geschafft!",
    momentText: "Als Nächstes schaut ihr zusammen auf deine Arbeit.",
    momentButton: "Weiter: Reflexion",
    reflexion: "Reflexion",
  },
  entscheiden: {
    pruefenTitel: "Stimmt dein Plan?",
    pruefenText: "Schau alles noch einmal an. Nach dem Abschicken ist dein Plan gesperrt.",
    wartenText: "Du musst jetzt nichts tun. Nach der Freigabe geht es hier weiter.",
    nichtFreiTitel: "Bitte ändere deinen Plan",
    nichtFreiText: "Sprich kurz mit deiner Trainer:in. Danach schickst du den Plan noch einmal.",
    freiTitel: "Dein Plan ist freigegeben",
    button: "Ich fange an",
  },
  einschaetzung: {
    selbstTitel: "Wie gut ist dir der Auftrag gelungen?",
    selbstText: "Drei Personen schätzen deine Arbeit ein. Du fängst an.",
    gruppeTitel: "Gib dein Handy weiter",
    gruppeText: "Eine Person aus deiner Gruppe schätzt deine Arbeit ein. Danach bekommst du dein Handy zurück.",
    zurueckgeben: "Gib das Handy jetzt zurück.",
    trainerText: "Du musst jetzt nichts tun. Danach geht es hier weiter.",
    koTitel: "Noch einmal von vorn",
    koText: "Das muss erfüllt sein. Der Auftrag zählt deshalb noch nicht.",
    koWeiter: "Du beginnst wieder bei Informieren. Dein Plan und deine Dateien bleiben.",
  },
};


/** Veränderung der Punkte gegenüber einem früheren Durchlauf (SR-90), z. B. "+10", "±0", "−2". */
export function punkteVeraenderung(vorher: number | undefined, jetzt: number | undefined): string | null {
  if (vorher === undefined || jetzt === undefined) return null;
  const d = jetzt - vorher;
  return d > 0 ? `+${d}` : d < 0 ? `−${-d}` : "±0";
}

/**
 * SR-123, SR-91: Kontrollschritte eines Auftrags aus fn_praxis_kontrollschritte (0111).
 * art „standard“: Standardliste (Texte hier in der App), „aufgabe“: Schritte mit Inhalt,
 * „ohne_pruefung“: leer, kein Messen und kein Prüfprotokoll. Unbekanntes: Standardliste.
 */
export function prueflisteAusFassung(fassung: unknown): {
  spannungsfrei: Pruefpunkt[];
  unterSpannung: Pruefpunkt[];
  ohnePruefung?: boolean;
} {
  const f = (fassung ?? {}) as { art?: string; schritte?: unknown };
  if (f.art === "ohne_pruefung") return { spannungsfrei: [], unterSpannung: [], ohnePruefung: true };
  if (f.art !== "aufgabe" || !Array.isArray(f.schritte)) return PRUEFLISTE_STANDARD;
  type Roh = { id?: unknown; teil?: unknown; nr?: unknown; titel?: unknown; text?: unknown; hinweis?: unknown; punkte?: unknown };
  const schritte = (f.schritte as Roh[])
    .filter((x) => typeof x?.id === "string" && typeof x?.titel === "string")
    .sort((a, b) => Number(a.nr ?? 0) - Number(b.nr ?? 0));
  const zu = (x: Roh): Pruefpunkt => {
    const punkte = Array.isArray(x.punkte) ? x.punkte.filter((p): p is string => typeof p === "string" && p.trim() !== "") : [];
    return {
      id: x.id as string,
      titel: x.titel as string,
      text: typeof x.text === "string" ? x.text : "",
      ...(punkte.length ? { punkte } : {}),
      ...(typeof x.hinweis === "string" && x.hinweis ? { hinweis: x.hinweis } : {}),
    };
  };
  return {
    spannungsfrei: schritte.filter((x) => x.teil === "spannungsfrei").map(zu),
    unterSpannung: schritte.filter((x) => x.teil === "unter_spannung").map(zu),
  };
}
