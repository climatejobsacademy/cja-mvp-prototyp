// Home: reine Hilfsfunktionen der Seite -- Termin-Texte, Adressen und die
// Umwandlung der Tagesagenda in die Eingabe von getDayState().

import { tageZwischen, wochentagLang } from "@/lib/date";
import { festigtAmTag, zeitspanne, type PraxisAktivitaet, type TagesAktivitaeten } from "@/lib/home-tag";
import { PHASEN } from "@/lib/praxisflow-inhalte";
import { leererZuweisungstag } from "@/lib/praxistag-sicht";
import type { NaechsterTermin, TagesAgenda } from "@/lib/queries/schedule";

export const TERMIN_NAME: Record<NaechsterTermin["art"], string> = {
  live: "Live-Unterricht",
  feld: "Praxistag",
  asynchron: "Selbstlernen",
};

/** Zeile „Nächster Termin“ (SR-93): "Morgen, 13:00 Uhr", sonst "Donnerstag, 07.01., 13:00 Uhr". */
export function terminWann(t: NaechsterTermin, heute: string): string {
  const morgen = tageZwischen(heute, t.datum) === 1;
  return `${morgen ? "Morgen" : tagMitDatum(t.datum)}${t.start ? `, ${t.start.slice(0, 5)} Uhr` : ""}`;
}

/** Derselbe Termin als Satz in der Hauptkarte: "Weiter geht es morgen um 13:00 Uhr mit Live-Unterricht." */
export function weiterText(t: NaechsterTermin, heute: string): string {
  const wann = tageZwischen(heute, t.datum) === 1 ? "morgen" : `am ${tagMitDatum(t.datum)}`;
  const was = t.art === "feld" ? "einem Praxistag" : TERMIN_NAME[t.art];
  return `Weiter geht es ${wann}${t.start ? ` um ${t.start.slice(0, 5)} Uhr` : ""} mit ${was}.`;
}

const tagMitDatum = (datum: string) => `${wochentagLang(datum)}, ${datum.slice(8, 10)}.${datum.slice(5, 7)}.`;

export const lektionHref = (lessonId: string) => `/content/${lessonId}?von=home`;
export const praxisHref = (fieldJobId: string) => `/praxistag/${fieldJobId}?von=home`;

/** "08:00 – 16:00, Werkstatt"; null ohne beides. */
export function zeitUndOrt(start: string | null, ende: string | null, ort: string | null): string | null {
  const zeit = start && (ende ? zeitspanne(start, ende) : `${start.slice(0, 5)} Uhr`);
  return [zeit, ort].filter(Boolean).join(", ") || null;
}

/** Stand eines Praxisauftrags in Worten (SR-93): "Planen, Phase 2 von 6". */
export function praxisStand(p: PraxisAktivitaet): string {
  if (p.labor) return "Labortag";
  if (p.phase === "abgeschlossen") return p.ergebnis === "angerechnet" ? "Erledigt, angerechnet" : "Erledigt";
  const nr = PHASEN.findIndex((x) => x.id === p.phase);
  return nr >= 0 ? `${PHASEN[nr].name}, Phase ${nr + 1} von ${PHASEN.length}` : "Noch nicht begonnen";
}

/** Tagesagenda → Eingabe für getDayState (Live mit Uhrzeit, Selbstlernen, Praxis). */
export function aktivitaeten(tag: TagesAgenda, geschlossen: ReadonlySet<string>): TagesAktivitaeten {
  const liveLektionen = new Set(tag.theorie.flatMap((e) => (e.art === "live" && e.lessonId ? [e.lessonId] : [])));
  const vorOrt = leererZuweisungstag(tag.praxistag, tag.feld.filter((e) => !e.labor).length);
  return {
    datum: tag.datum,
    live: tag.theorie.flatMap((e) =>
      e.art === "live" && e.liveSession
        ? [
            {
              id: e.scheduleEntryId,
              titel: e.titel,
              thema: e.thema,
              start: e.liveSession.start,
              ende: e.liveSession.ende,
              joinLink: e.liveSession.joinLink,
              lessonId: e.lessonId,
              trainerId: e.liveSession.trainerId,
              hatUnterlagen: e.hatUnterlagen,
            },
          ]
        : []
    ),
    flex: tag.theorie.flatMap((e) =>
      e.art === "asynchron" && e.lessonId
        ? [
            {
              id: e.scheduleEntryId,
              titel: e.titel,
              thema: e.thema,
              lessonId: e.lessonId,
              // Alle Testversuche genutzt: nichts mehr zu tun, aber nicht angerechnet.
              erledigt: e.unitProgressStatus === "abgeschlossen" || geschlossen.has(e.lessonId),
              begonnen: e.unitProgressStatus === "in Bearbeitung",
              // „Wissen festigen“ nur zur Live-Lektion desselben Tages, gleiche Regel
              // wie im Stundenplan (plan-modell.ts, SR-109 geändert 18.12.2026).
              festigt: festigtAmTag(e.liveLektionId, liveLektionen),
            },
          ]
        : []
    ),
    sonder: tag.sonder,
    praxis: tag.feld.map((e) => ({
      id: e.scheduleEntryId,
      fieldJobId: e.fieldJobId,
      titel: e.titel,
      standort: e.standort,
      start: e.start,
      ende: e.ende,
      durchgefuehrt: e.status === "durchgeführt",
      trainerId: e.trainerId,
      zweitTrainerId: e.zweitTrainerId,
      phase: e.phase,
      ergebnis: e.ergebnis,
      labor: e.labor,
    })),
    praxistag: vorOrt
      ? {
          start: vorOrt.start,
          ende: vorOrt.ende,
          standort: vorOrt.standort,
          trainerId: vorOrt.trainerIds[0] ?? null,
          zweitTrainerId: vorOrt.trainerIds[1] ?? null,
        }
      : null,
  };
}
