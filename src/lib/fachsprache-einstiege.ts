// Einstiege der Fachsprache-Einheit auf Home und im Stundenplan (Etappe 2, SR-84):
// aus den Terminen eines Tages und den veröffentlichten Einheiten zu deren
// Lektionen die Einträge je Tag. Reine Funktionen ohne Next und ohne Datenbank,
// getestet in src/lib/fachsprache-einstiege.test.ts.
//
// "Tagesaktuelle Lektion" ist die Lektion eines Live-Termins des Tages: wie die
// Liste "live" auf Home (aktivitaeten) und getTagesAgenda nur Termine mit
// Live-Sitzung und Lektion (Entscheidung 2026-10-16, O2); Tage nur mit
// Selbstlernen bekommen keinen Einstieg. Ob die Person die Einheit schon
// durchgearbeitet hat (SR-84, „erledigt“, 0074), kommt als Menge hinein;
// kein Ergebnis, keine competency_evidence (Regel 6).
//
// Ab Modul IV (SR-84, ergänzt 02.12.2026): Flashcard-Warm-ups aus der
// Vokabelquelle (0076). Hat ein Tag ein veröffentlichtes Warm-up, erscheint
// dort keine Fachsprache-Einheit alter Form; Tage ohne Warm-up zeigen die
// Einheiten wie bisher.

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { einheitenJeTag, liveLektionIds, type EinheitKurz, type TerminLektion } from "./fachsprache.ts";
// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { einheitHref, type EinheitLink } from "./fachsprache-laden.ts";
// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { warmupHref, type WarmupLink } from "./warmup-laden.ts";

/** Theorie-Eintrag eines Tages, so viel braucht der Einstieg davon (passt zu TheorieEintrag aus queries/schedule). */
export type EinstiegTheorie = {
  art: "live" | "asynchron";
  lessonId: string | null;
  liveSession: { start: string } | null;
};

export type TagMitTerminen = { datum: string; theorie: EinstiegTheorie[] };

export type EinstiegEintrag = {
  /** "einheit": Fachsprache-Einheit alter Form (0051); "warmup": Flashcards (0076) */
  art: "einheit" | "warmup";
  /** Id der Einheit bzw. des Warm-ups (je nach art) */
  einheitId: string;
  lessonId: string;
  titel: string;
  href: string;
  /** Dauer laut Einheit (Minuten), sonst null */
  dauerMinuten: number | null;
  /** Zahl der Karten (nur Warm-up), sonst null */
  karten: number | null;
  /** Von der angemeldeten Person bis zum Ende durchgearbeitet (SR-84, 0074) */
  erledigt: boolean;
};

/** Live-Termine mit Lektion; alles andere (Selbstlernen, Termin ohne Live-Sitzung) zählt nicht. */
export function termineAus(tage: TagMitTerminen[]): TerminLektion[] {
  return tage.flatMap((t) =>
    t.theorie.flatMap((e): TerminLektion[] =>
      e.art === "live" && e.liveSession ? [{ datum: t.datum, start: e.liveSession.start, lessonId: e.lessonId, art: "live" }] : []
    )
  );
}

/** Lektionen, zu denen nach Einheiten gefragt wird. */
export function lektionIdsFuerEinstiege(tage: TagMitTerminen[]): string[] {
  return liveLektionIds(termineAus(tage));
}

/**
 * Einträge je Tag (Datum "YYYY-MM-DD"). `links` sind die veröffentlichten
 * Einheiten je Lektion (queries/fachsprache.ts); mehrere Live-Lektionen mit
 * Einheit an einem Tag ergeben mehrere Einträge in der Reihenfolge der
 * Startzeit, dieselbe Einheit je Tag nur einmal. Tage ohne Einheit fehlen.
 */
export function einstiegeJeTag(
  tage: TagMitTerminen[],
  links: Map<string, EinheitLink>,
  von?: "stundenplan" | "home",
  erledigt: ReadonlySet<string> = new Set()
): Map<string, EinstiegEintrag[]> {
  const ergebnis = new Map<string, EinstiegEintrag[]>();
  if (links.size === 0) return ergebnis;
  const einheiten: EinheitKurz[] = [...links.values()].map((l) => ({
    id: l.einheitId,
    lessonId: l.lessonId,
    titel: l.titel,
    status: "veroeffentlicht",
  }));
  for (const [datum, liste] of einheitenJeTag(termineAus(tage), einheiten)) {
    ergebnis.set(
      datum,
      liste.map((e) => ({
        art: "einheit",
        einheitId: e.einheitId,
        lessonId: e.lessonId,
        titel: e.titel,
        href: einheitHref(e.einheitId, von, datum),
        dauerMinuten: links.get(e.lessonId)?.dauerMinuten ?? null,
        karten: null,
        erledigt: erledigt.has(e.einheitId),
      }))
    );
  }
  return ergebnis;
}

/**
 * Warm-ups je Tag (SR-84, ergänzt 02.12.2026), Regeln wie einstiegeJeTag:
 * Live-Lektionen des Tages, Reihenfolge der Startzeit, je Tag einmal.
 */
export function warmupsJeTag(
  tage: TagMitTerminen[],
  warmups: Map<string, WarmupLink>,
  von?: "stundenplan" | "home",
  erledigt: ReadonlySet<string> = new Set()
): Map<string, EinstiegEintrag[]> {
  const ergebnis = new Map<string, EinstiegEintrag[]>();
  if (warmups.size === 0) return ergebnis;
  const kurz: EinheitKurz[] = [...warmups.values()].map((w) => ({ id: w.warmupId, lessonId: w.lessonId, titel: w.titel, status: "veroeffentlicht" }));
  for (const [datum, liste] of einheitenJeTag(termineAus(tage), kurz)) {
    ergebnis.set(
      datum,
      liste.map((e) => ({
        art: "warmup",
        einheitId: e.einheitId,
        lessonId: e.lessonId,
        titel: e.titel,
        href: warmupHref(e.einheitId, von, datum),
        dauerMinuten: null,
        karten: warmups.get(e.lessonId)?.karten ?? null,
        erledigt: erledigt.has(e.einheitId),
      }))
    );
  }
  return ergebnis;
}

/**
 * Einträge je Tag aus beiden Formen: Ein Tag mit Warm-up zeigt nur seine
 * Warm-ups, keine Einheit alter Form (SR-84, ergänzt 02.12.2026); ein Tag ohne
 * Warm-up zeigt seine Einheiten.
 */
export function einstiegeZusammen(
  einheiten: Map<string, EinstiegEintrag[]>,
  warmups: Map<string, EinstiegEintrag[]>
): Map<string, EinstiegEintrag[]> {
  const ergebnis = new Map(einheiten);
  for (const [datum, liste] of warmups) ergebnis.set(datum, liste);
  return new Map([...ergebnis].sort(([a], [b]) => a.localeCompare(b)));
}
