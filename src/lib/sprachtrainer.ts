// Sprachtrainer (SR-101, umgeschrieben 02.12.2026): je Modul alle Wörter der
// veröffentlichten Warm-ups aus der Vokabelquelle (0076), zum freien Üben als
// Flashcards und als alphabetische Druckliste. Reine Funktionen ohne Next und
// ohne Supabase, getestet in src/lib/sprachtrainer.test.ts. Welche Warm-ups an
// welchem Tag liegen, kommt aus dem Stundenplan der Kohorte (warmupsJeTag);
// die Daten liest src/lib/queries/sprachtrainer.ts mit dem Client der
// angemeldeten Person (RLS).
//
// Reiter (SR-110): „Heute“, „Diese Woche“, „Modul“; ohne Reiter in der
// Adresse wählt startReiter. Üben speichert nichts außer „erledigt“ für das
// Warm-up des Tages, wenn jemand im Reiter „Heute“ bis zur letzten Karte kommt
// (wie das Warm-up selbst, 0076); kein Lernstand, keine competency_evidence
// (Regel 6); es wird nicht erfasst, wer welche Karte ansieht oder druckt.

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { montagDerWoche, plusTage } from "./date.ts";
import type { SeitenBild } from "./fachsprache-laden.ts";

/** Eine Karte eines Warm-ups, so wie die Abfrage sie liefert (Bild schon signiert oder null). */
export type WarmupKarte = {
  warmupId: string;
  vokabelId: string;
  wort: string;
  erklaerung: string;
  beispiel: string;
  bild: SeitenBild | null;
};

/** Ein Wort im Sprachtrainer; `tage` sind die Stundenplan-Tage seiner Warm-ups (aufsteigend). */
export type TrainerVokabel = {
  id: string;
  wort: string;
  erklaerung: string;
  beispiel: string;
  bild: SeitenBild | null;
  tage: string[];
};

export type TrainerFilter = { art: "alle" } | { art: "woche"; montag: string } | { art: "tag"; datum: string };

/**
 * Wörter des Moduls: jede Vokabel einmal, mit allen Tagen, an denen eines
 * ihrer Warm-ups im Stundenplan liegt. Karten von Warm-ups ohne Tag fallen weg.
 * Reihenfolge: nach dem ersten Tag, dann nach Wort (die Seite mischt selbst).
 */
export function trainerVokabeln(warmupTage: Map<string, string[]>, karten: WarmupKarte[]): TrainerVokabel[] {
  const jeId = new Map<string, TrainerVokabel>();
  for (const k of karten) {
    const tage = warmupTage.get(k.warmupId) ?? [];
    if (tage.length === 0) continue;
    const da = jeId.get(k.vokabelId);
    if (da) {
      da.tage = [...new Set([...da.tage, ...tage])].sort();
      if (!da.bild && k.bild) da.bild = k.bild;
    } else {
      jeId.set(k.vokabelId, {
        id: k.vokabelId,
        wort: k.wort,
        erklaerung: k.erklaerung,
        beispiel: k.beispiel,
        bild: k.bild,
        tage: [...new Set(tage)].sort(),
      });
    }
  }
  return [...jeId.values()].sort((a, b) => a.tage[0].localeCompare(b.tage[0]) || a.wort.localeCompare(b.wort, "de"));
}

/** Wochen (Montage) und Tage, an denen es Wörter gibt, aufsteigend; für die Filter. */
export function filterOptionen(vokabeln: TrainerVokabel[]): {
  wochen: string[];
  tage: string[];
} {
  const tage = [...new Set(vokabeln.flatMap((v) => v.tage))].sort();
  return { wochen: [...new Set(tage.map(montagDerWoche))].sort(), tage };
}

/** Wörter der Auswahl: alle, die einer Woche (Mo–So) oder die eines Tages. */
export function gefiltert(vokabeln: TrainerVokabel[], filter: TrainerFilter): TrainerVokabel[] {
  if (filter.art === "alle") return vokabeln;
  if (filter.art === "tag") return vokabeln.filter((v) => v.tage.includes(filter.datum));
  const bis = plusTage(filter.montag, 6);
  return vokabeln.filter((v) => v.tage.some((t) => t >= filter.montag && t <= bis));
}

/** Zufällige Reihenfolge (Fisher-Yates); `zufall` liefert Zahlen in [0, 1). Die Eingabe bleibt unverändert. */
export function gemischt<T>(liste: readonly T[], zufall: () => number = Math.random): T[] {
  const kopie = [...liste];
  for (let i = kopie.length - 1; i > 0; i--) {
    const j = Math.floor(zufall() * (i + 1));
    [kopie[i], kopie[j]] = [kopie[j], kopie[i]];
  }
  return kopie;
}

// ---------- Druckliste (früher Glossar der Woche) ----------

export type ListenEintrag = {
  wort: string;
  erklaerung: string;
  beispiel: string;
};

const ARTIKEL = /^(der|die|das)\s+/i;
const SORTIERUNG = new Intl.Collator("de", {
  sensitivity: "base",
  numeric: true,
});

/** Sortierschlüssel: ohne bestimmten Artikel, damit „die Diode“ unter D steht. */
export function sortierWort(wort: string): string {
  return wort.trim().replace(ARTIKEL, "");
}

/** Gleich, wenn das Wort ohne Groß-/Kleinschreibung und Leerraum gleich ist (der erste Eintrag gewinnt). */
function schluessel(wort: string): string {
  return wort.trim().replace(/\s+/g, " ").toLocaleLowerCase("de");
}

/** Alphabetisch nach Wort ohne Artikel, jedes Wort einmal, leere Wörter fallen weg, ohne Bilder. */
export function druckListe(eintraege: ListenEintrag[]): ListenEintrag[] {
  const gesehen = new Set<string>();
  const ergebnis: ListenEintrag[] = [];
  for (const e of eintraege) {
    const s = schluessel(e.wort);
    if (s === "" || gesehen.has(s)) continue;
    gesehen.add(s);
    ergebnis.push({
      wort: e.wort.trim(),
      erklaerung: e.erklaerung.trim(),
      beispiel: e.beispiel.trim(),
    });
  }
  return ergebnis.sort((a, b) => SORTIERUNG.compare(sortierWort(a.wort), sortierWort(b.wort)) || SORTIERUNG.compare(a.wort, b.wort));
}

// ---------- Adressen und Parameter ----------

const DATUM = /^\d{4}-\d{2}-\d{2}$/;

/** Gültiges Datum aus einem Parameter, sonst null. */
export function datumParam(wert: string | string[] | undefined): string | null {
  return typeof wert === "string" && DATUM.test(wert) && !Number.isNaN(Date.parse(`${wert}T00:00:00Z`)) ? wert : null;
}

/** Filter aus den Parametern `tag` und `woche`; `tag` geht vor, die Woche wird auf ihren Montag gelegt. */
export function filterAus(tag: string | string[] | undefined, woche: string | string[] | undefined): TrainerFilter {
  const t = datumParam(tag);
  if (t) return { art: "tag", datum: t };
  const w = datumParam(woche);
  return w ? { art: "woche", montag: montagDerWoche(w) } : { art: "alle" };
}

/** Adresse der Seite (`ansicht: "liste"` = Druckliste) für Modul und Filter. */
export function sprachtrainerHref(modulId: string, filter: TrainerFilter = { art: "alle" }, ansicht?: "liste", zusatz = ""): string {
  const teile = [`modul=${encodeURIComponent(modulId)}`];
  if (filter.art === "woche") teile.push(`woche=${filter.montag}`);
  if (filter.art === "tag") teile.push(`tag=${filter.datum}`);
  return `/fachsprache/sprachtrainer${ansicht === "liste" ? "/liste" : ""}?${teile.join("&")}${zusatz}`;
}

/** "1 Wort", "12 Wörter". */
export function woerterText(anzahl: number): string {
  return anzahl === 1 ? "1 Wort" : `${anzahl} Wörter`;
}

// ---------- Reiter (SR-110) ----------

export const REITER = ["heute", "woche", "modul"] as const;
export type Reiter = (typeof REITER)[number];
export const REITER_NAME: Record<Reiter, string> = { heute: "Heute", woche: "Diese Woche", modul: "Modul" };

/** Ids für Reiter-Leiste und Inhalt (aria-controls/-labelledby). Hier statt in der
 * Client-Komponente, weil die Server-Seiten sie ebenfalls aufrufen. */
export const REITER_INHALT_ID = "sprachtrainer-reiter-inhalt";

export function reiterTabId(reiter: Reiter): string {
  return `sprachtrainer-reiter-${reiter}`;
}

/** Reiter aus dem Parameter `reiter`; unbekannt oder fehlend: null. */
export function reiterAus(wert: string | string[] | undefined): Reiter | null {
  return typeof wert === "string" && (REITER as readonly string[]).includes(wert) ? (wert as Reiter) : null;
}

/** Auswahl eines Reiters: der Tag `heute`, seine Woche (Mo–So) oder das ganze Modul. */
export function reiterFilter(reiter: Reiter, heute: string): TrainerFilter {
  if (reiter === "heute") return { art: "tag", datum: heute };
  if (reiter === "woche") return { art: "woche", montag: montagDerWoche(heute) };
  return { art: "alle" };
}

/**
 * Startlogik ohne Reiter in der Adresse (Home an Tagen ohne neue Wörter): „Heute“, wenn es
 * heute Wörter gibt und das Warm-up des Tages noch nicht erledigt ist; sonst
 * „Diese Woche“; hat die Woche keine Wörter, „Modul“.
 */
export function startReiter(vokabeln: TrainerVokabel[], heute: string, heuteErledigt: boolean): Reiter {
  if (!heuteErledigt && gefiltert(vokabeln, reiterFilter("heute", heute)).length > 0) return "heute";
  if (gefiltert(vokabeln, reiterFilter("woche", heute)).length > 0) return "woche";
  return "modul";
}

/**
 * Was die Seite zeigt: ein Reiter aus der Adresse geht vor; alte Adressen mit
 * `tag` oder `woche` (Lesezeichen) zeigen diese Auswahl ohne gewählten Reiter;
 * sonst die Startlogik.
 */
export function auswahlAus(
  p: { reiter?: string | string[]; tag?: string | string[]; woche?: string | string[] },
  vokabeln: TrainerVokabel[],
  heute: string,
  heuteErledigt: boolean
): { reiter: Reiter | null; filter: TrainerFilter } {
  const ausAdresse = reiterAus(p.reiter);
  if (ausAdresse) return { reiter: ausAdresse, filter: reiterFilter(ausAdresse, heute) };
  const alt = filterAus(p.tag, p.woche);
  if (alt.art !== "alle") return { reiter: null, filter: alt };
  const start = startReiter(vokabeln, heute, heuteErledigt);
  return { reiter: start, filter: reiterFilter(start, heute) };
}

/**
 * Einstieg aus dem Erklärfenster eines Fachworts (SR-24 Ergänzung E): der
 * früheste Tag, an dem das Wort im Stundenplan des Moduls liegt (ohne Reiter,
 * wie ein Tag-Lesezeichen); ohne Tag oder unbekannt das ganze Modul.
 */
export function vokabelEinstieg(vokabeln: TrainerVokabel[], vokabelId: string): { reiter: Reiter | null; filter: TrainerFilter } {
  const tag = vokabeln.find((v) => v.id === vokabelId)?.tage[0];
  return tag ? { reiter: null, filter: { art: "tag", datum: tag } } : { reiter: "modul", filter: { art: "alle" } };
}

/**
 * Rücksprung aus dem Sprachtrainer dorthin, wo man herkam (Erklärfenster, SR-24
 * Ergänzung E): nur Seiten einer Lektion (`/content/<id>` und darunter), nie
 * fremde Adressen. Sonst null, die Seite führt dann zur Startseite.
 */
export function zurueckZiel(wert: string | string[] | undefined): { href: string; label: string } | null {
  if (typeof wert !== "string") return null;
  const m = /^\/content\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(\/[a-z0-9-]+){0,2}$/i.exec(wert);
  if (!m) return null;
  return { href: wert, label: /\/ueben\//.test(wert) ? "Zurück zur Übung" : "Zurück zur Lektion" };
}

/** Adresse eines Reiters (`ansicht: "liste"` = Druckliste). */
/** `zusatz`: weitere Query-Parameter, z. B. "&now=…" zum Testen (nicht auf Production). */
export function reiterHref(modulId: string, reiter: Reiter, ansicht?: "liste", zusatz = ""): string {
  return `/fachsprache/sprachtrainer${ansicht === "liste" ? "/liste" : ""}?modul=${encodeURIComponent(modulId)}&reiter=${reiter}${zusatz}`;
}

// ---------- Einstiege „Sprachtrainer“ (SR-109) ----------

type Einstieg = { art: "einheit" | "warmup"; href: string; karten: number | null; erledigt: boolean };

/**
 * Warm-ups von `heute` führen auf den Reiter „Heute“ des Moduls; Warm-ups
 * anderer Tage (dort zeigt „Heute“ andere Wörter) und Einheiten alter Form
 * behalten ihren Link. Ohne Modul bleibt alles, wie es ist. `zusatz` wie bei reiterHref.
 */
export function mitReiterHeute<T extends Einstieg>(
  einstiege: Map<string, T[]>,
  heute: string,
  modulId: string | null,
  zusatz = ""
): Map<string, T[]> {
  const heutige = einstiege.get(heute);
  if (!modulId || !heutige) return einstiege;
  const neu = new Map(einstiege);
  neu.set(
    heute,
    heutige.map((e) => (e.art === "warmup" ? { ...e, href: reiterHref(modulId, "heute", undefined, zusatz) } : e))
  );
  return neu;
}

/**
 * Home: alle Warm-ups des Tages als eine Zeile „Sprachtrainer“ (Wörter
 * zusammengezählt, erledigt erst, wenn alle erledigt sind); Einheiten alter
 * Form bleiben einzeln.
 */
export function woerterVonHeute<T extends Einstieg>(
  eintraege: T[]
): { warmup: { woerter: number; erledigt: boolean; href: string } | null; einheiten: T[] } {
  const warmups = eintraege.filter((e) => e.art === "warmup");
  return {
    warmup:
      warmups.length > 0
        ? {
            woerter: warmups.reduce((s, e) => s + (e.karten ?? 0), 0),
            erledigt: warmups.every((e) => e.erledigt),
            href: warmups[0].href,
          }
        : null,
    einheiten: eintraege.filter((e) => e.art !== "warmup"),
  };
}

