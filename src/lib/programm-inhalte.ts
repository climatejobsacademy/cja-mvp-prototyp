// Programmseite (docs/design_handoff_programm_v8, Brief 2.5; SR-14, SR-59):
// Inhalt des Seitenpanels der Programmseite ("Inhalte ansehen", SR-111) -- Woche → Thema (= Kurs) →
// Lektion, mit Status je Lektion und welche Woche/welches Thema beim Öffnen
// aufgeklappt ist. Die Wochen eines Moduls kommen über module.modul_id
// (0028), der Wochentitel aus Nummer im Modul, Wochentyp und Lage -- nicht
// aus dem Namen mit Datum. Reine Logik ohne Datenbank und ohne Uhr;
// getestet in src/lib/programm-inhalte.test.ts.

import type { ModuleGroup } from "@/lib/queries/content";
import type { Plantag } from "@/lib/queries/stundenplan";

// @ts-expect-error TS5097: .ts-Endung für node:test nötig (wie die Tests)
import { datumKurz, montagDerWoche } from "./date.ts";
// @ts-expect-error TS5097: .ts-Endung für node:test nötig (wie die Tests)
import { PRAXISAUFGABE_LINK, praxisaufgabeHref, praxistagHref } from "./schalter.ts";

export type LektionsStatus = "offen" | "erledigt" | "heute";
export type LektionsTyp = "live" | "selbstlern" | "dokument" | "praxis";

export type PanelLektion = {
  id: string;
  typ: LektionsTyp;
  label: string;
  /** "Heute, 13:00", "Fr, 09.10., 13:00" -- null ohne Termin */
  meta: string | null;
  status: LektionsStatus;
  /** null = kein Ziel (dann kein Link) */
  href: string | null;
  extern: boolean;
  /** Termine laut Stundenplan, leer ohne Termin */
  tage: string[];
};

export type PanelThema = { id: string; titel: string; lektionen: PanelLektion[]; erledigt: number; offen: boolean };

export type PanelWoche = {
  id: string;
  titel: string;
  lektionen: number;
  erledigt: number;
  aktuell: boolean;
  offen: boolean;
  themen: PanelThema[];
};

const LABEL: Record<string, string | null> = { live: "Live-Unterricht", scorm: "Selbstlern-Lektion", repository: null };

const WOCHENTYP: Record<string, string> = { theorie: "Theorie", praxis: "Praxis" };
const LAGE: Record<string, string> = { online: "online", praesenz: "Präsenz", betrieb: "am Praxisort" };

/** "Woche 2 · Theorie · online" -- Nummer im Modul; fehlt Typ oder Lage, entfällt der Teil. */
export function wochenTitel(nummer: number, wochentyp: string | null, lage: string | null): string {
  return [`Woche ${nummer}`, wochentyp ? WOCHENTYP[wochentyp] : null, lage ? LAGE[lage] : null]
    .filter(Boolean)
    .join(" · ");
}

export function panelWochen(
  /** Wochen des Moduls in Programm-Reihenfolge (getContentLibrary, nach modulId gefiltert) */
  gruppen: ModuleGroup[],
  plan: Plantag[],
  heute: string,
  jetzt: string,
  /** Seite des gewählten Moduls ist das aktuelle: Woche von heute aufklappen, sonst die erste */
  aktuellesModul: boolean,
  /** Link zur Praxisaufgabe (Schalter PRAXISAUFGABE_LINK) */
  praxisLink: boolean = PRAXISAUFGABE_LINK
): PanelWoche[] {
  // Termine je Lektion bzw. Praxistag aus dem Stundenplan des Modulzeitraums.
  const termin = new Map<string, { datum: string; start: string | null; ende: string | null; joinLink: string | null; live: string | null }>();
  const anwesend = new Set<string>();
  const praxis = new Map<string, { datum: string; erledigt: boolean }>();
  for (const tag of plan) {
    for (const id of tag.anwesend) anwesend.add(id);
    for (const e of tag.theorie) {
      if (!e.lessonId || termin.has(e.lessonId)) continue;
      termin.set(e.lessonId, {
        datum: tag.datum,
        start: e.liveSession?.start ?? null,
        ende: e.liveSession?.ende ?? null,
        joinLink: e.liveSession?.joinLink ?? null,
        live: e.liveSession?.id ?? null,
      });
    }
    for (const f of tag.feld) praxis.set(f.fieldJobId, { datum: tag.datum, erledigt: f.status === "durchgeführt" });
  }

  const metaText = (datum: string, start: string | null) =>
    `${datum === heute ? "Heute" : datumKurz(datum)}${start ? `, ${start.slice(0, 5)}` : ""}`;

  const ergebnis = gruppen.flatMap((gruppe, index): PanelWoche[] => {
    if (!gruppe.id) return [];
    const wochenId = gruppe.id;
    // Termine dieser Woche im Stundenplan -- für "Diese Woche".
    const daten: string[] = [];

    const themen: PanelThema[] = gruppe.courses.map((kurs) => {
      const lektionen = kurs.lessons.map((l): PanelLektion => {
        const t = termin.get(l.id);
        if (t) daten.push(t.datum);
        const typ: LektionsTyp = l.contentType === "live" ? "live" : l.contentType === "scorm" ? "selbstlern" : "dokument";
        // Entscheidung Geschäftsführung 2026-10-11: Live erst mit bestätigter Anwesenheit
        // erledigt (wie im Stundenplan), sonst die abgeschlossene Lektion.
        const erledigt = typ === "live" ? !!t?.live && anwesend.has(t.live) : l.status === "abgeschlossen";
        const laeuftNoch = !!t && t.datum === heute && !!t.ende && `${t.datum}T${t.ende}` > jetzt;
        const zumRaum = typ === "live" && laeuftNoch && !!t?.joinLink;
        return {
          id: l.id,
          typ,
          label: LABEL[l.contentType] ?? l.name,
          meta: t ? metaText(t.datum, t.start) : null,
          status: erledigt ? "erledigt" : t?.datum === heute ? "heute" : "offen",
          href: zumRaum ? t!.joinLink : `/content/${l.id}`,
          extern: zumRaum,
          tage: t ? [t.datum] : [],
        };
      });
      return { id: kurs.id, titel: kurs.name, lektionen, erledigt: lektionen.filter((l) => l.status === "erledigt").length, offen: false };
    });

    // Praxisaufgaben der Woche als eigenes Thema "Praxistag" (Brief-Referenz).
    if (gruppe.praxisTypen.length > 0) {
      const lektionen = gruppe.praxisTypen.map((p): PanelLektion => {
        const t = p.fieldJobId ? praxis.get(p.fieldJobId) : undefined;
        if (t) daten.push(t.datum);
        // Mehrtägiger Auftrag (Geschäftsführung 2026-10-28, Variante b): eine Zeile mit
        // allen Tagen, "5 Praxistage, 19.10. – 23.10. · 2 von 5 erledigt";
        // erledigt erst, wenn alle Tage durchgeführt sind.
        const tage = p.praxistage ?? [];
        for (const d of tage) daten.push(d.datum);
        const mehrtaegig = tage.length > 1;
        const fertigTage = tage.filter((d) => d.durchgefuehrt).length;
        const meta = mehrtaegig
          ? `${tage.length} Praxistage, ${datumKurz(tage[0].datum).slice(4)} – ${datumKurz(tage[tage.length - 1].datum).slice(4)} · ${fertigTage} von ${tage.length} erledigt`
          : t
            ? metaText(t.datum, null)
            : null;
        const erledigt = mehrtaegig ? fertigTage === tage.length : !!t?.erledigt;
        const heuteDran = mehrtaegig ? tage.some((d) => d.datum === heute) : t?.datum === heute;
        return {
          id: p.id,
          typ: "praxis",
          label: p.titel,
          meta,
          status: erledigt ? "erledigt" : heuteDran ? "heute" : "offen",
          href: p.fieldJobId ? praxisaufgabeHref(p.fieldJobId, "programm", praxisLink) : null,
          extern: false,
          tage: tage.length > 0 ? tage.map((d) => d.datum) : t ? [t.datum] : [],
        };
      });
      themen.push({
        id: `praxis-${wochenId}`,
        titel: "Praxistag",
        lektionen,
        erledigt: lektionen.filter((l) => l.status === "erledigt").length,
        offen: false,
      });
    }

    const alle = themen.flatMap((t) => t.lektionen);
    return [
      {
        id: wochenId,
        titel: wochenTitel(index + 1, gruppe.wochentyp, gruppe.lage),
        lektionen: alle.length,
        erledigt: alle.filter((l) => l.status === "erledigt").length,
        aktuell: daten.some((d) => montagDerWoche(d) === montagDerWoche(heute)),
        offen: false,
        themen,
      },
    ];
  });

  // Praxistage mit Zuweisung (SR-120, SR-121): Die Inhaltswochen haben keine
  // Kalenderdaten, die Praxistage schon. Darum eine eigene Gruppe
  // „Praxistage · vor Ort“, je Kalenderwoche ein Thema, je Tag eine Zeile:
  // „Praxistag“, solange nichts zugewiesen ist, sonst die Titel der Aufträge.
  const praxistage = plan.filter((t) => t.praxistag?.zuweisung && !t.praxistag.labor);
  if (praxistage.length > 0) {
    const wochen = new Map<string, PanelLektion[]>();
    for (const t of praxistage) {
      const p = t.praxistag!;
      const auftraege = t.feld.filter((f) => !f.labor);
      const fertig = auftraege.length > 0 && auftraege.every((f) => f.phase === "abgeschlossen" || f.status === "durchgeführt");
      const zeile: PanelLektion = {
        id: `praxistag-${t.datum}`,
        typ: "praxis",
        label: auftraege.length > 0 ? auftraege.map((f) => f.titel).join(", ") : "Praxistag",
        meta: `${metaText(t.datum, p.start)}${p.standort ? ` · ${p.standort}` : ""}`,
        status: fertig ? "erledigt" : t.datum === heute ? "heute" : "offen",
        href: praxistagHref(t.datum, praxisLink),
        extern: false,
        tage: [t.datum],
      };
      const montag = montagDerWoche(t.datum);
      wochen.set(montag, [...(wochen.get(montag) ?? []), zeile]);
    }
    const themen: PanelThema[] = [...wochen.entries()].map(([montag, lektionen]) => ({
      id: `praxistage-${montag}`,
      titel: `Woche ab ${datumKurz(montag)}`,
      lektionen,
      erledigt: lektionen.filter((l) => l.status === "erledigt").length,
      offen: false,
    }));
    const alle = themen.flatMap((t) => t.lektionen);
    ergebnis.push({
      id: `praxistage-${praxistage[0].datum}`,
      titel: "Praxistage · vor Ort",
      lektionen: alle.length,
      erledigt: alle.filter((l) => l.status === "erledigt").length,
      aktuell: praxistage.some((t) => montagDerWoche(t.datum) === montagDerWoche(heute)),
      offen: false,
      themen,
    });
  }

  // Brief 2.5: beim Öffnen aktuelle Woche und aktuelles Thema aufgeklappt,
  // sonst (anderes Modul oder keine aktuelle Woche) die erste Woche.
  const offeneWoche = (aktuellesModul ? ergebnis.find((w) => w.aktuell) : undefined) ?? ergebnis[0];
  if (offeneWoche) {
    offeneWoche.offen = true;
    const thema =
      offeneWoche.themen.find((t) => t.lektionen.some((l) => l.status === "heute")) ??
      offeneWoche.themen.find((t) => t.lektionen.some((l) => l.status !== "erledigt")) ??
      offeneWoche.themen[0];
    if (thema) thema.offen = true;
  }
  return ergebnis;
}

/**
 * „Diese Woche“ oben auf der Programmseite, nach den Terminen der laufenden
 * Kalenderwoche. Lektionen ohne eigenen Termin gehören zu ihrem Thema. Tage mit
 * Zuweisung (SR-121) kommen nur aus der Gruppe „Praxistage · vor Ort“, sonst
 * stünde ein zugewiesener Auftrag doppelt da. Leer, wenn nichts geplant ist.
 */
export function themenDieserWoche(wochen: PanelWoche[], heute: string): PanelThema[] {
  const montag = montagDerWoche(heute);
  const inWoche = (d: string) => montagDerWoche(d) === montag;
  const alle = wochen.flatMap((w) => w.themen);
  const mitZuweisung = new Set(alle.filter((t) => t.id.startsWith("praxistage-")).flatMap((t) => t.lektionen.flatMap((l) => l.tage)));
  const gesehen = new Set<string>();
  return alle.flatMap((t): PanelThema[] => {
    if (!t.lektionen.some((l) => l.tage.some(inWoche))) return [];
    const praxis = t.id.startsWith("praxis-");
    const lektionen = t.lektionen.filter((l) => {
      const passt = praxis ? l.tage.some((d) => inWoche(d) && !mitZuweisung.has(d)) : l.tage.length === 0 || l.tage.some(inWoche);
      if (!passt || gesehen.has(l.id)) return false;
      gesehen.add(l.id);
      return true;
    });
    return lektionen.length > 0 ? [{ ...t, lektionen, erledigt: lektionen.filter((l) => l.status === "erledigt").length }] : [];
  });
}
