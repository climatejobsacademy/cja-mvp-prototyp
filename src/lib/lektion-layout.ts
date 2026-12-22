// Neues Layout der Selbstlern-Lektion (Lektionslayout, Entscheidungen
// 08.12.2026): Kacheln Lesen · Ansehen · Üben, Panels, Fokus-Seiten und
// Abschlusstest-Box. Hier nur reine Logik (Texte, Stände, Übergänge), damit
// sie ohne Browser testbar ist. Lesen/Ansehen kennen nur „geöffnet“ (0085).

// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { gesamtstand, type Durchgang } from "./pruefung.ts";
// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { geschafft, type Station } from "./uebung.ts";

export type Taetigkeit = "lesen" | "ansehen" | "ueben";

export const TAETIGKEIT_WORT: Record<Taetigkeit, string> = { lesen: "Lesen", ansehen: "Ansehen", ueben: "Üben" };
/** Pfadteil der Fokus-Seiten. */
export const TAETIGKEIT_PFAD: Record<Exclude<Taetigkeit, "lesen">, string> = { ansehen: "ansehen", ueben: "ueben" };

function mehrzahl(n: number, eins: string, viele: string): string {
  return `${n} ${n === 1 ? eins : viele}`;
}

/** Kurzinfo der Kachel „Lesen“: nur PDFs → „2 PDFs“, sonst „3 Dateien“. */
export function materialInfo(formate: (string | null)[]): string {
  const n = formate.length;
  const allePdf = n > 0 && formate.every((f) => f?.toUpperCase() === "PDF");
  return allePdf ? mehrzahl(n, "PDF", "PDFs") : mehrzahl(n, "Datei", "Dateien");
}

export function videoInfo(n: number): string {
  return mehrzahl(n, "Video", "Videos");
}

export function uebungInfo(n: number): string {
  return mehrzahl(n, "Übung", "Übungen");
}

export type UebungStand = {
  art: "offen" | "begonnen" | "erledigt";
  /** Stationen, deren letzte Antwort richtig war */
  richtig: number;
  gesamt: number;
};

/**
 * Stand einer Übung aus den gespeicherten Versuchen: erledigt, wenn jede
 * Station mindestens eine Antwort hat; begonnen, wenn mindestens eine.
 */
export function uebungStand(stationen: Pick<Station, "zuletztRichtig" | "versuche">[]): UebungStand {
  const beantwortet = stationen.filter((s) => s.zuletztRichtig !== null || s.versuche > 0).length;
  const art = stationen.length > 0 && beantwortet === stationen.length ? "erledigt" : beantwortet > 0 ? "begonnen" : "offen";
  return { art, richtig: geschafft(stationen), gesamt: stationen.length };
}

export function uebungStatusText(s: UebungStand): string {
  if (s.art === "erledigt") return `Erledigt · ${s.richtig} von ${s.gesamt} richtig`;
  if (s.art === "begonnen") return "Angefangen";
  return "Noch offen";
}

/** Status der Kachel „Üben“: „Noch offen“, „2 von 5“, „Erledigt“. */
export function uebenKachelStatus(staende: UebungStand[]): { art: UebungStand["art"]; text: string } {
  const erledigt = staende.filter((s) => s.art === "erledigt").length;
  if (staende.length > 0 && erledigt === staende.length) return { art: "erledigt", text: "Erledigt" };
  if (staende.some((s) => s.art !== "offen")) return { art: "begonnen", text: `${erledigt} von ${staende.length}` };
  return { art: "offen", text: "Noch offen" };
}

/** Index der ersten nicht erledigten Übung, sonst 0. */
export function ersteOffeneUebung(staende: UebungStand[]): number {
  const i = staende.findIndex((s) => s.art !== "erledigt");
  return i >= 0 ? i : 0;
}

export type TestStand =
  | { art: "offen" }
  | { art: "laeuft" }
  | { art: "nicht_bestanden"; richtig: number; gesamt: number; versuch: number }
  | { art: "verbraucht"; richtig: number; gesamt: number }
  | { art: "bestanden"; richtig: number; gesamt: number };

/**
 * Zustand der Abschlusstest-Box. Bestanden geht vor (auch wenn danach noch
 * geübt wird), dann ein laufender Durchgang, dann das letzte Ergebnis.
 */
export function testStand(alle: Durchgang[]): TestStand {
  const g = gesamtstand(alle);
  const fertige = alle.filter((d) => d.richtig !== null);
  if (g.bestanden) {
    const d = fertige.find((x) => x.gewertet && x.bestanden)!;
    return { art: "bestanden", richtig: d.richtig ?? 0, gesamt: d.anzahlFragen };
  }
  if (g.offen) return { art: "laeuft" };
  const letzter = fertige.at(-1);
  if (!letzter) return { art: "offen" };
  if (!g.naechsterZaehlt) return { art: "verbraucht", richtig: letzter.richtig ?? 0, gesamt: letzter.anzahlFragen };
  return { art: "nicht_bestanden", richtig: letzter.richtig ?? 0, gesamt: letzter.anzahlFragen, versuch: g.gewertet };
}

export type Ziel = { art: "ansehen" | "ueben"; nr: number } | { art: "test" } | { art: "lektion" };

/**
 * Hauptknopf am Ende einer Fokus-Seite (Übergänge D): nächster Inhalt
 * derselben Tätigkeit, sonst die nächste vorhandene Tätigkeit, sonst der Test,
 * sonst zurück in die Lektion. `nr` zählt ab 1.
 */
export function naechsterSchritt(
  t: Exclude<Taetigkeit, "lesen">,
  nr: number,
  anzahl: { ansehen: number; ueben: number },
  mitTest: boolean
): { label: string; ziel: Ziel } {
  if (nr < anzahl[t]) {
    return t === "ansehen"
      ? { label: `Weiter zu Video ${nr + 1}`, ziel: { art: "ansehen", nr: nr + 1 } }
      : { label: `Weiter zu Übung ${nr + 1}`, ziel: { art: "ueben", nr: nr + 1 } };
  }
  if (t === "ansehen" && anzahl.ueben > 0) {
    return { label: anzahl.ueben === 1 ? "Weiter zur Übung" : "Weiter zu den Übungen", ziel: { art: "ueben", nr: 1 } };
  }
  if (mitTest) return { label: "Weiter zum Abschlusstest", ziel: { art: "test" } };
  return { label: "Zurück zur Lektion", ziel: { art: "lektion" } };
}

/** Lässt sich der Abschlusstest noch machen? Nicht mehr nach „bestanden“ und nach dem dritten Versuch. */
export function testMachbar(stand: TestStand | null): boolean {
  return stand !== null && stand.art !== "bestanden" && stand.art !== "verbraucht";
}

/**
 * Nebenwege im Fuß einer Fokus-Seite: Videos und Übungen sind freiwillig, man
 * kommt immer weiter. `fertig`: Der Hauptknopf führt schon zu `weiter`. Kein
 * Ziel steht doppelt da.
 */
export function nebenwege(weiter: Ziel, mitTest: boolean, fertig: boolean): { label: string; ziel: Ziel }[] {
  const wege: { label: string; ziel: Ziel }[] = [];
  if (!fertig && weiter.art !== "test") wege.push({ label: "Überspringen", ziel: weiter });
  if (mitTest && !(fertig && weiter.art === "test")) wege.push({ label: "Direkt zum Test", ziel: { art: "test" } });
  return wege;
}

export function zielHref(lessonId: string, z: Ziel): string {
  const basis = `/content/${lessonId}`;
  if (z.art === "lektion") return basis;
  if (z.art === "test") return `${basis}/test`;
  return `${basis}/${TAETIGKEIT_PFAD[z.art]}/${z.nr}`;
}

/** Nummer aus der Adresse (ab 1); null bei allem, was keine gültige Nummer ist. */
export function nummerAusPfad(wert: string, anzahl: number): number | null {
  if (!/^[1-9][0-9]{0,2}$/.test(wert)) return null;
  const n = Number(wert);
  return n <= anzahl ? n : null;
}

/** Ring-Anteile in Prozent: erreicht (dunkel) und kommt mit der Lektion dazu (hell). */
export function ringAnteile(erreicht: number, dazu: number, gesamt: number): { prozent: number; dazu: number } {
  if (gesamt <= 0) return { prozent: 0, dazu: 0 };
  const prozent = Math.round((erreicht / gesamt) * 100);
  const bis = Math.round(((erreicht + dazu) / gesamt) * 100);
  return { prozent, dazu: Math.max(0, Math.min(100, bis) - prozent) };
}

/** Format einer Übung als kurze Info in Panel und Liste. */
export const FORMAT_NAME: Record<string, string> = {
  beschriften: "Beschriften im Bild",
  fehler: "Fehler im Bild",
  reihenfolge: "Reihenfolge",
  zuordnen: "Zuordnen",
  lueckentext: "Lückentext",
  schaltplan: "Schaltplan ergänzen",
};

/** Status eines Eintrags in „Lesen“ und „Ansehen“ (0085: nur „geöffnet“). */
export function geoeffnetStatus(geoeffnet: boolean): { art: "offen" | "erledigt"; text: string } {
  return geoeffnet ? { art: "erledigt", text: "Geöffnet" } : { art: "offen", text: "Neu" };
}

/**
 * Status der Kachel „Lesen“ bzw. „Ansehen“: „Neu“, „1 von 2“, am Ende
 * „Geöffnet“ (Lesen) bzw. „Erledigt“ (Ansehen). Ein Eintrag: wie die Zeile.
 */
export function geoeffnetKachelStatus(geoeffnet: boolean[], t: "lesen" | "ansehen"): { art: UebungStand["art"]; text: string } {
  const n = geoeffnet.filter(Boolean).length;
  if (geoeffnet.length === 1) return geoeffnetStatus(n === 1);
  if (n === 0) return { art: "offen", text: "Neu" };
  if (n === geoeffnet.length) return { art: "erledigt", text: t === "lesen" ? "Geöffnet" : "Erledigt" };
  return { art: "begonnen", text: `${n} von ${geoeffnet.length}` };
}

/** Index des ersten noch nicht geöffneten Eintrags, sonst 0. */
export function ersterUngeoeffneter(geoeffnet: boolean[]): number {
  const i = geoeffnet.indexOf(false);
  return i >= 0 ? i : 0;
}

/** Treffer aus fn_lektion_empfehlung (0086), schon auf Video- bzw. Übungsnummer (ab 1) abgebildet. */
export type Treffer = { art: "ansehen" | "ueben"; nr: number; falsche: number };

/**
 * Empfehlungen nach nicht bestandenem Test: Hauptempfehlung ist der Treffer
 * mit den meisten falschen Fragen (bei Gleichstand Video vor Übung, dann die
 * kleinere Nummer); je Tätigkeit der beste Treffer für die Kachel.
 */
export function ordneEmpfehlungen(treffer: Treffer[]): {
  haupt: Treffer | null;
  jeTaetigkeit: Partial<Record<Treffer["art"], Treffer>>;
} {
  const sortiert = [...treffer].sort(
    (a, b) => b.falsche - a.falsche || (a.art === b.art ? 0 : a.art === "ansehen" ? -1 : 1) || a.nr - b.nr
  );
  const jeTaetigkeit: Partial<Record<Treffer["art"], Treffer>> = {};
  for (const t of sortiert) jeTaetigkeit[t.art] ??= t;
  return { haupt: sortiert[0] ?? null, jeTaetigkeit };
}

export function fragenFalschText(n: number): string {
  return `${n} ${n === 1 ? "Frage" : "Fragen"} falsch`;
}

/** Hauptknopf zur Empfehlung: „Video 2 ansehen“, „Übung 3 starten“. */
export function empfehlungLabel(t: Treffer): string {
  return t.art === "ansehen" ? `Video ${t.nr} ansehen` : `Übung ${t.nr} starten`;
}

/** Zeile aus fn_lektion_teilschritt_auswertung (0089). */
export type TeilschrittZeile = { titel: string; gefragt: number; falsche: number; videos: string[]; uebungen: string[] };

/** Verweis auf Video bzw. Übung der Lektion, Nummer ab 1. */
export type Verweis = { art: "ansehen" | "ueben"; nr: number; titel: string };

export type TeilschrittStand = { titel: string; richtig: number; gefragt: number; verweise: Verweis[] };

/** Höchstens so viele Teilschritte mit Verweisen und so viele Verweise je Teilschritt (Story 09.12.2026). */
export const MAX_TEILSCHRITTE = 3;
export const MAX_VERWEISE = 3;

/**
 * Auswertung je Teilschritt nach dem Abschlusstest (Story „Empfehlungen nach
 * Prüfungsfragen“): „noch üben“ ab einer falschen Frage, die mit den meisten
 * falschen zuerst, höchstens drei; je Teilschritt abwechselnd Video und Übung,
 * höchstens drei Verweise. „sitzt“ = alle Fragen des Teilschritts richtig.
 * Verweise auf Inhalte, die die Lektion nicht (mehr) zeigt, fallen weg.
 */
export function teilschrittAuswertung(
  zeilen: TeilschrittZeile[],
  videos: { id: string; titel: string }[],
  uebungen: { id: string; titel: string }[]
): { ueben: TeilschrittStand[]; sitzt: TeilschrittStand[] } {
  const verweis = (art: Verweis["art"], liste: { id: string; titel: string }[], id: string): Verweis[] => {
    const i = liste.findIndex((x) => x.id === id);
    return i < 0 ? [] : [{ art, nr: i + 1, titel: liste[i].titel }];
  };
  const stand = (z: TeilschrittZeile): TeilschrittStand => {
    const v = z.videos.flatMap((id) => verweis("ansehen", videos, id));
    const u = z.uebungen.flatMap((id) => verweis("ueben", uebungen, id));
    const verweise: Verweis[] = [];
    for (let i = 0; verweise.length < MAX_VERWEISE && (i < v.length || i < u.length); i++) {
      if (v[i]) verweise.push(v[i]);
      if (u[i] && verweise.length < MAX_VERWEISE) verweise.push(u[i]);
    }
    return { titel: z.titel, richtig: z.gefragt - z.falsche, gefragt: z.gefragt, verweise };
  };
  const ueben = zeilen
    .map((z, i) => ({ z, i }))
    .filter(({ z }) => z.falsche > 0)
    .sort((a, b) => b.z.falsche - a.z.falsche || a.i - b.i)
    .slice(0, MAX_TEILSCHRITTE)
    .map(({ z }) => stand(z));
  const sitzt = zeilen.filter((z) => z.falsche === 0).map((z) => ({ ...stand(z), verweise: [] }));
  return { ueben, sitzt };
}
