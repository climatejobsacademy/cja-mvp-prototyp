// Prüfungsfragen als Lektionsabschluss (SR-105): Ergebnis, Stufe und Lobtext
// je Durchgang und der Gesamtstand einer Prüfung. Reine Funktionen ohne Next
// und ohne Supabase, getestet in src/lib/pruefung.test.ts.
//
// Gewertet, bestanden und der Lektionsabschluss entstehen in der Datenbank
// (fn_pruefung_antworten, Migration 0077); hier wird nur angezeigt. Die
// Bestehensgrenze steht deshalb an beiden Stellen gleich: richtig * 10 >=
// 7 * Fragenzahl (70 %, aufgerundet auf ganze Fragen).
// Texte nach der Notion-Seite „Prüfungsfragen Modul 4“ (Stand 02.12.2026);
// die Themen-Empfehlungen kommen mit einer eigenen SR.

import type { Database } from "@/lib/database.types";
import type { SeitenBild } from "@/lib/fachsprache-laden";

/** Höchstzahl gewerteter Durchgänge. */
export const GEWERTETE_DURCHGAENGE = 3;

export type Durchgang = {
  id: string;
  nummer: number;
  anzahlFragen: number;
  /** null, solange der Durchgang offen ist */
  richtig: number | null;
  gewertet: boolean | null;
  bestanden: boolean | null;
};

export type Stufe = "perfekt" | "sehr_gut" | "gut" | "nochmal" | "fest";

export type Rueckmeldung = {
  stufe: Stufe;
  prozent: number;
  titel: string;
  /** persönlicher Satz bei Bestehen in einem gewerteten Durchgang, sonst null */
  anerkennung: string | null;
  text: string;
};

/** Bestanden ab 70 %, aufgerundet auf ganze Fragen (10 Fragen: 7 richtige). */
export function bestanden(richtig: number, anzahl: number): boolean {
  return anzahl > 0 && richtig * 10 >= 7 * anzahl;
}

/** Mindestzahl richtiger Antworten zum Bestehen. */
export function mindestRichtig(anzahl: number): number {
  return Math.ceil((7 * anzahl) / 10);
}

/** Ergebnis in ganzen Prozent. */
export function prozent(richtig: number, anzahl: number): number {
  return anzahl > 0 ? Math.round((richtig / anzahl) * 100) : 0;
}

const TEXTE: Record<Stufe, { titel: string; text: string }> = {
  perfekt: { titel: "Perfekt", text: "Alle Fragen richtig. Das Thema sitzt, richtig stark!" },
  sehr_gut: { titel: "Sehr gut", text: "Sehr gut gemacht, fast alles sitzt!" },
  gut: { titel: "Gut gemacht", text: "Gut gemacht, du hast bestanden!" },
  nochmal: {
    titel: "Noch nicht bestanden",
    text: "Das war noch nicht ganz es, und das ist völlig in Ordnung. Schau dir die Erklärungen an und versuch es nochmal.",
  },
  fest: {
    titel: "Ergebnis steht fest",
    text: "Dein Ergebnis steht jetzt fest. Weiterüben kannst du trotzdem jederzeit mit den Videos und Übungen. Deine Trainerin oder dein Trainer sieht das und unterstützt dich.",
  },
};

export const ANERKENNUNG_ERSTER = "Stark, gleich beim ersten Mal!";
export const ANERKENNUNG_DRANGEBLIEBEN = "Du bist drangeblieben, und das zahlt sich aus.";

/**
 * Rückmeldung zu einem abgeschlossenen Durchgang. `alle` sind alle Durchgänge
 * der Person in dieser Prüfung (für „steht fest“ und die Anerkennung).
 */
export function rueckmeldung(d: Durchgang, alle: Durchgang[]): Rueckmeldung {
  const richtig = d.richtig ?? 0;
  const p = prozent(richtig, d.anzahlFragen);
  let stufe: Stufe;
  if (richtig === d.anzahlFragen) stufe = "perfekt";
  else if (richtig * 10 >= 8 * d.anzahlFragen) stufe = "sehr_gut";
  else if (bestanden(richtig, d.anzahlFragen)) stufe = "gut";
  else stufe = ergebnisFest(alle) && !gesamtstand(alle).bestanden ? "fest" : "nochmal";

  let anerkennung: string | null = null;
  if (d.gewertet && d.bestanden) {
    anerkennung = d.nummer === ersteGewerteteNummer(alle) ? ANERKENNUNG_ERSTER : ANERKENNUNG_DRANGEBLIEBEN;
  }
  return { stufe, prozent: p, ...TEXTE[stufe], anerkennung };
}

function ersteGewerteteNummer(alle: Durchgang[]): number | null {
  const gewertete = alle.filter((x) => x.gewertet).map((x) => x.nummer);
  return gewertete.length > 0 ? Math.min(...gewertete) : null;
}

/** Ergebnis steht fest: bestanden oder drei gewertete Durchgänge. */
export function ergebnisFest(alle: Durchgang[]): boolean {
  const g = gesamtstand(alle);
  return g.bestanden || g.gewertet >= GEWERTETE_DURCHGAENGE;
}

/**
 * Prüfungen, bei denen alle gewerteten Durchgänge ohne Bestehen aufgebraucht
 * sind. Die Lektion ist damit geschlossen, wird aber nicht angerechnet
 * (Produkt-Lead 22.12.2026). `gewertete`: nur gewertete Durchgänge einer Person.
 */
export function geschlossenePruefungen(gewertete: { pruefungId: string; bestanden: boolean | null }[]): string[] {
  return [...new Set(gewertete.map((d) => d.pruefungId))].filter((id) => {
    const eigene = gewertete.filter((d) => d.pruefungId === id);
    return eigene.length >= GEWERTETE_DURCHGAENGE && !eigene.some((d) => d.bestanden);
  });
}

export type Gesamtstand = {
  /** in einem gewerteten Durchgang bestanden (= Lektion abgeschlossen) */
  bestanden: boolean;
  /** Zahl gewerteter Durchgänge */
  gewertet: number;
  /** Durchschnitt der gewerteten Durchgänge in Prozent, null ohne gewertete */
  abschlussProzent: number | null;
  /** der offene Durchgang, falls einer läuft */
  offen: Durchgang | null;
  /** zählt der nächste Durchgang noch? */
  naechsterZaehlt: boolean;
};

export function gesamtstand(alle: Durchgang[]): Gesamtstand {
  const gewertete = alle.filter((d) => d.gewertet && d.richtig !== null);
  const bestandenJa = gewertete.some((d) => d.bestanden);
  const anteil = gewertete.reduce((s, d) => s + (d.richtig ?? 0) / d.anzahlFragen, 0);
  return {
    bestanden: bestandenJa,
    gewertet: gewertete.length,
    abschlussProzent: gewertete.length > 0 ? Math.round((anteil / gewertete.length) * 100) : null,
    offen: alle.find((d) => d.richtig === null) ?? null,
    naechsterZaehlt: !bestandenJa && gewertete.length < GEWERTETE_DURCHGAENGE,
  };
}

/** "Durchgang 2 von 3" für gewertete, "Übung" danach. */
export function durchgangText(d: Durchgang, alle: Durchgang[]): string {
  const vorher = alle.filter((x) => x.nummer < d.nummer);
  const zaehlt = d.gewertet ?? gesamtstand(vorher).naechsterZaehlt;
  if (!zaehlt) return "Übung";
  const n = vorher.filter((x) => x.gewertet).length + 1;
  return `Durchgang ${n} von ${GEWERTETE_DURCHGAENGE}`;
}

/**
 * Antwortoption in Anzeigereihenfolge; nr = Index der Option in der Frage (ab 1).
 * Text, Bild oder beides (0081); ohne Text trägt die Bildbeschreibung die Option.
 */
export type Option = { nr: number; text: string; bild: SeitenBild | null };

/** Name einer Option für Screenreader: der Text, sonst die Bildbeschreibung. */
export function optionName(o: Option): string {
  return o.text || o.bild?.alt || "";
}

/** Rückmeldung zu einer beantworteten Frage (SR-105). */
export type Antwort = {
  gewaehlt: number;
  richtig: boolean;
  richtigeOption: number;
  erklaerungRichtig: string;
  /** nur bei falscher Antwort */
  erklaerungGewaehlt: string | null;
  loesungsweg: string | null;
  quelle: string | null;
};

export type Frage = {
  position: number;
  id: string;
  rechnen: boolean;
  text: string;
  /** Bild über dem Fragetext (ergänzt 03.12.2026, 0080); null ohne Bild oder ohne Link */
  bild: SeitenBild | null;
  optionen: Option[];
  /** null, solange die Frage offen ist */
  antwort: Antwort | null;
};

export type FrageZeile = Database["public"]["Functions"]["fn_pruefung_durchgang_fragen"]["Returns"][number];

/** Pfad eines Bilds zur Frage im Bucket fachsprache-bilder (0080, Policy pruefung_bilder_lesen). */
export function pruefungBildPfad(programmeId: string, datei: string): string {
  return `pruefungen/${programmeId}/${datei}`;
}

/**
 * Gültigkeit der signierten Bildlinks: Alle Fragen eines Durchgangs werden
 * beim Start geladen, ein Bild aber erst bei seiner Frage angezeigt; zwei
 * Stunden reichen für einen Durchgang mit Pausen. Danach lädt die Seite neu.
 */
export const PRUEFUNG_BILD_GUELTIGKEIT_SEKUNDEN = 2 * 60 * 60;

/** Bildpfade der Zeilen, Frage- und Optionsbilder (ohne Doppelte), zum Signieren. */
export function bildPfade(zeilen: FrageZeile[]): string[] {
  return [
    ...new Set(
      zeilen.flatMap((z) =>
        [z.bild, ...(z.optionen ?? []).map((o) => o.bild)].flatMap((b) => (b ? [pruefungBildPfad(z.programme_id, b)] : []))
      )
    ),
  ];
}

/** Zeile aus fn_pruefung_durchgang_fragen -> Frage; links: Pfad -> signierter Link. Ohne Link kein Bild. */
export function frageAus(z: FrageZeile, links: Map<string, string> = new Map()): Frage {
  const link = (datei: string | null | undefined) => (datei ? links.get(pruefungBildPfad(z.programme_id, datei)) : undefined);
  const url = link(z.bild);
  return {
    position: z.position,
    id: z.frage_id,
    rechnen: z.fragetyp === "rechnen",
    text: z.fragetext,
    bild: url ? { url, alt: z.bild_alt ?? "", quelle: z.bild_quelle } : null,
    optionen: (z.optionen ?? []).map((o) => {
      const oUrl = link(o.bild);
      // Ohne Link (Bild fehlt im Speicher) bleibt die Beschreibung als Text, damit die Option nicht leer ist.
      const textOderAlt = o.text || (oUrl ? "" : (o.bild_alt ?? ""));
      return { nr: o.nr, text: textOderAlt, bild: oUrl ? { url: oUrl, alt: o.bild_alt ?? "", quelle: o.bild_quelle ?? null } : null };
    }),
    antwort:
      z.gewaehlte_option === null || z.richtig === null || z.richtige_option === null
        ? null
        : {
            gewaehlt: z.gewaehlte_option,
            richtig: z.richtig,
            richtigeOption: z.richtige_option,
            erklaerungRichtig: z.erklaerung_richtig ?? "",
            erklaerungGewaehlt: z.erklaerung_gewaehlt,
            loesungsweg: z.loesungsweg,
            quelle: z.quelle,
          },
  };
}

/** Index der ersten offenen Frage, sonst die Länge (alle beantwortet). */
export function ersteOffene(fragen: Frage[]): number {
  const i = fragen.findIndex((f) => f.antwort === null);
  return i < 0 ? fragen.length : i;
}
