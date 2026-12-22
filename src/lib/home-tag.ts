// Home (SR-73, SR-93): welche Lage gilt und was darunter steht. Reine Funktion ohne Datenbank und ohne Uhr, damit
// sie mit beliebigem "jetzt" testbar ist (src/lib/home-tag.test.ts).
// "jetzt" kommt aus jetztInBerlin() bzw. dem Test-Parameter ?now
// (parseNowParameter in src/lib/stundenplan.ts, nie auf Production).

import type { SonderEintrag } from "@/lib/queries/schedule";

export type LiveAktivitaet = {
  id: string;
  /** Lektionstitel ohne Klammer (lektionTitel, 0029) */
  titel: string;
  /** Thema der Lektion (lesson.thema), sonst null */
  thema: string | null;
  /** "HH:MM:SS", Berliner Ortszeit */
  start: string;
  ende: string;
  joinLink: string | null;
  lessonId: string | null;
  /** live_session.trainer_id (SR-78), sonst null */
  trainerId: string | null;
  /** Lektion hat Unterlagen (SR-68, ergänzt 26.11.2026) */
  hatUnterlagen?: boolean;
};

export type FlexAktivitaet = {
  id: string;
  titel: string;
  thema: string | null;
  lessonId: string;
  erledigt: boolean;
  /** Status "in Bearbeitung" (beim ersten Öffnen gesetzt, 0029/Nr. 9): "Weiterlernen" statt "Starten" */
  begonnen: boolean;
  /** Gehört zu einer Live-Lektion (lesson.live_lektion_id, 0029/Nr. 8): "Wissen festigen" */
  festigt: boolean;
};

export type PraxisAktivitaet = {
  id: string;
  fieldJobId: string;
  titel: string;
  standort: string | null;
  /** Uhrzeit des Praxistags (field_job.start/ende, 0026); beide null = ganztägig */
  start: string | null;
  ende: string | null;
  durchgefuehrt: boolean;
  /** field_job.instructor_id (SR-78), sonst null */
  trainerId: string | null;
  /** field_job.zweit_trainer_id (SR-78, 0071), sonst null */
  zweitTrainerId?: string | null;
  /** Phase im Praxisflow (0058); "abgeschlossen" = fertig (SR-93) */
  phase?: string;
  /** Ergebnis beim Abschluss (angerechnet, ohne_trainer), sonst null */
  ergebnis?: string | null;
  /** Labortag (SR-94): kein Praxisflow, wird nie „abgeschlossen“ */
  labor?: boolean;
};

/** Praxisauftrag fertig (SR-93): im Praxisflow abgeschlossen. */
export const praxisFertig = (p: PraxisAktivitaet) => p.phase === "abgeschlossen";

/** Offene Selbstlern-Lektion von einem früheren Tag (getNachholLektion). */
export type NachholLektion = {
  lessonId: string;
  titel: string;
  begonnen: boolean;
  /** Geplanter Tag "JJJJ-MM-TT" */
  datum: string;
};

export type TagesAktivitaeten = {
  /** "JJJJ-MM-TT" */
  datum: string;
  live: LiveAktivitaet[];
  flex: FlexAktivitaet[];
  praxis: PraxisAktivitaet[];
  /** Zuletzt geplante, noch offene Selbstlern-Lektion vor heute */
  nachholen?: NachholLektion | null;
  /** Praxistag mit Zuweisung (SR-121), an dem noch kein Auftrag zugewiesen ist */
  praxistag?: PraxistagVorOrt | null;
  /** Prüfungen, Veranstaltungen, Feier- und Puffertage (SR-116) */
  sonder?: SonderEintrag[];
};

/** Feier- und Puffertag: Da ist nichts zu tun, sie sind nie Hauptaufgabe. */
const ruhig = (e: SonderEintrag) => e.art === "feiertag" || e.art === "puffertag";

/** Praxistag ohne Auftrag (SR-120): Die Aufträge folgen mit der Zuweisung. */
export type PraxistagVorOrt = {
  start: string | null;
  ende: string | null;
  standort: string | null;
  trainerId: string | null;
  zweitTrainerId: string | null;
};

/** Welche Lage gilt: genau eine Hauptaufgabe (SR-93, geändert 22.12.2026). */
export type Tageszustand =
  /** A – Live-Unterricht kommt heute noch */
  | { zustand: "A"; live: LiveAktivitaet }
  /** B – Live-Unterricht läuft gerade */
  | { zustand: "B"; live: LiveAktivitaet }
  /** C – kein fester Termin mehr, Selbstlernen offen */
  | { zustand: "C"; fokus: FlexAktivitaet }
  /** D – alles von heute geschafft */
  | { zustand: "D" }
  /**
   * E – Praxistag: alle Praxisaufträge des Tages, Fokus auf den nächsten
   * offenen; `alleFertig`, wenn alle abgeschlossen sind.
   */
  | { zustand: "E"; praxis: PraxisAktivitaet; alle: PraxisAktivitaet[]; alleFertig: boolean }
  /**
   * P – Praxistag mit Zuweisung (SR-121), noch ohne Auftrag: Die Aufträge
   * folgen, sobald die Trainer:innen zuweisen.
   */
  | { zustand: "P"; praxistag: PraxistagVorOrt }
  /** S – Prüfung oder Veranstaltung (SR-116) */
  | { zustand: "S"; sonder: SonderEintrag }
  /** F – heute nichts geplant; ggf. offene Lektion von früher */
  | { zustand: "F"; nachholen: NachholLektion | null };

/**
 * Vorrang (SR-93): was gerade läuft, vor dem, was heute noch kommt, vor dem,
 * was heute offen ist.
 * - Praxistag, Prüfung und Veranstaltung mit Uhrzeit gelten wie ein
 *   Live-Termin. Ein Praxistag ohne Uhrzeit läuft den ganzen Tag; eine Prüfung
 *   ohne Uhrzeit steht hinter den Terminen mit Uhrzeit.
 * - Ein nach dem Praxistag noch offener Auftrag bleibt vor dem Selbstlernen.
 *   Labortag und Praxistag ohne Auftrag sind mit ihrem Ende vorbei.
 * - Sind alle Praxisaufträge fertig und kommt kein Termin mehr, bleibt der
 *   Erfolgsmoment; offenes Selbstlernen steht dann als Zeile darunter (weitereHeute).
 * - Gab es heute etwas und ist alles erledigt: D. Gab es nichts: F.
 * - Offenes von früheren Tagen gibt es nur in F.
 * Ein Live-Termin gilt allein über die Uhrzeit als erledigt (ende <= jetzt).
 */
export function getDayState(jetzt: string, tag: TagesAktivitaeten): Tageszustand {
  const lage = (e: { start: string | null; ende: string | null }) => zeitLage(jetzt, tag.datum, e.start, e.ende);
  const offeneLektion = tag.flex.find((f) => !f.erledigt) ?? null;
  const besonderes = (tag.sonder ?? []).filter((e) => !ruhig(e));

  // Fokus auf den nächsten offenen Praxisauftrag. Ein Labortag (SR-94) hat
  // keinen Flow und wird nie abgeschlossen: Fokus nur ohne offenen Auftrag.
  const auftraege = tag.praxis.filter((p) => !p.labor);
  const offen = auftraege.find((p) => !praxisFertig(p)) ?? null;
  const auftrag = offen ?? tag.praxis.find((p) => p.labor && lage(p) !== "vorbei") ?? null;
  const praxistag = tag.praxis.length === 0 && tag.praxistag && lage(tag.praxistag) !== "vorbei" ? tag.praxistag : null;

  // Alles mit fester Zeit; bei gleichem Beginn gilt die Reihenfolge hier.
  const termine: { start: string | null; ende: string | null; z: Tageszustand }[] = [
    ...tag.live.map((l) => ({ start: l.start, ende: l.ende, z: { zustand: "A" as const, live: l } })),
    ...besonderes.filter((e) => e.start).map((e) => ({ start: e.start, ende: e.ende, z: { zustand: "S" as const, sonder: e } })),
    ...(auftrag ? [{ start: auftrag.start, ende: auftrag.ende, z: { zustand: "E" as const, praxis: auftrag, alle: auftraege, alleFertig: false } }] : []),
    ...(praxistag ? [{ start: praxistag.start, ende: praxistag.ende, z: { zustand: "P" as const, praxistag } }] : []),
  ];
  const laufend = termine.find((t) => lage(t) === "laeuft");
  if (laufend) return laufend.z.zustand === "A" ? { zustand: "B", live: laufend.z.live } : laufend.z;
  const kommend = termine.filter((t) => lage(t) === "kommt").sort((a, b) => a.start!.localeCompare(b.start!))[0];
  if (kommend) return kommend.z;

  const ganztags = besonderes.find((e) => !e.start);
  if (ganztags) return { zustand: "S", sonder: ganztags };
  if (offen) return { zustand: "E", praxis: offen, alle: auftraege, alleFertig: false };
  if (auftraege.length > 0) return { zustand: "E", praxis: auftraege[0], alle: auftraege, alleFertig: true };
  if (offeneLektion) return { zustand: "C", fokus: offeneLektion };
  if (tag.live.length + tag.flex.length + tag.praxis.length + besonderes.length > 0 || tag.praxistag) return { zustand: "D" };
  return { zustand: "F", nachholen: tag.nachholen ?? null };
}

/** Ohne Uhrzeit läuft etwas den ganzen Tag. */
function zeitLage(jetzt: string, datum: string, start: string | null, ende: string | null): "kommt" | "laeuft" | "vorbei" {
  if (!start) return "laeuft";
  if (jetzt < `${datum}T${start}`) return "kommt";
  return ende && jetzt >= `${datum}T${ende}` ? "vorbei" : "laeuft";
}

/** Was heute außer der Hauptaufgabe noch ansteht (SR-73, SR-93): ruhige Zeilen darunter. */
export type WeitererEintrag =
  | { art: "live"; live: LiveAktivitaet }
  | { art: "praxis"; praxis: PraxisAktivitaet }
  | { art: "praxistag"; praxistag: PraxistagVorOrt }
  | { art: "selbstlernen"; lektion: FlexAktivitaet }
  | { art: "sonder"; sonder: SonderEintrag }
  /** Live-Unterricht von heute ist vorbei: zu den Unterlagen (SR-68), sonst zur Lektion */
  | { art: "nachLive"; live: LiveAktivitaet & { lessonId: string } }
  /** Der Labortag ist vorbei: Seine Unterlagen bleiben erreichbar */
  | { art: "nachLabor"; praxis: PraxisAktivitaet };

/**
 * Alles von heute, was nicht schon in der Hauptaufgabe steht: Termine nach
 * Uhrzeit, dann ohne Uhrzeit, zuletzt der Weg zurück zu Lektion und
 * Labor-Unterlagen. Vergangene Termine fallen weg, Praxisaufträge bleiben. Der
 * Erfolgsmoment am Praxistag nennt alle Aufträge selbst, der freie Tag den Feiertag.
 */
export function weitereHeute(jetzt: string, tag: TagesAktivitaeten, z: Tageszustand): WeitererEintrag[] {
  const fokusLive = z.zustand === "A" || z.zustand === "B" ? z.live.id : null;
  const mitZeit: { start: string; eintrag: WeitererEintrag }[] = [];
  const ohneZeit: WeitererEintrag[] = [];
  const danach: WeitererEintrag[] = [];
  const dazu = (start: string | null, eintrag: WeitererEintrag) => (start ? mitZeit.push({ start, eintrag }) : ohneZeit.push(eintrag));
  const vorbei = (e: { start: string | null; ende: string | null }) => zeitLage(jetzt, tag.datum, e.start, e.ende) === "vorbei";

  for (const e of tag.sonder ?? []) {
    if (ruhig(e) ? z.zustand === "F" : vorbei(e) || (z.zustand === "S" && z.sonder.id === e.id)) continue;
    dazu(e.start, { art: "sonder", sonder: e });
  }
  for (const l of tag.live) {
    if (l.id === fokusLive) continue;
    if (!vorbei(l)) dazu(l.start, { art: "live", live: l });
    else if (l.lessonId) danach.push({ art: "nachLive", live: { ...l, lessonId: l.lessonId } });
  }
  for (const p of tag.praxis) {
    if (p.labor && vorbei(p)) danach.push({ art: "nachLabor", praxis: p });
    else if (!(z.zustand === "E" && (z.praxis.id === p.id || z.alleFertig))) dazu(p.start, { art: "praxis", praxis: p });
  }
  if (tag.praxistag && tag.praxis.length === 0 && z.zustand !== "P" && !vorbei(tag.praxistag)) {
    dazu(tag.praxistag.start, { art: "praxistag", praxistag: tag.praxistag });
  }
  for (const f of tag.flex) if (!f.erledigt && !(z.zustand === "C" && z.fokus.id === f.id)) ohneZeit.push({ art: "selbstlernen", lektion: f });

  return [...mitZeit.sort((a, b) => a.start.localeCompare(b.start)).map((x) => x.eintrag), ...ohneZeit, ...danach];
}

/** Hauptaufgabe am freien Tag (SR-79, SR-93, SR-109). */
export type FreieLage = "offen" | "geuebt" | "pruefungstrainer" | "woerter" | "frei";

/**
 * Am Wochenende zuerst die offene Lektion der letzten sieben Tage, sonst die
 * Einladung zum Prüfungstrainer, sonst zu den Wörtern dieser Woche, sonst nur
 * „frei“. Wer heute schon eine Runde geübt hat, bekommt keine neue Einladung.
 */
export function freieLage(
  heute: string,
  nachholen: NachholLektion | null,
  pruefungstrainer: { mitFragen: boolean; erledigt: boolean } | null,
  wochenWoerter: boolean
): FreieLage {
  if (nachholen && istWochenende(heute) && tageSeit(nachholen.datum, heute) <= 7) return "offen";
  if (pruefungstrainer?.mitFragen) return pruefungstrainer.erledigt ? "geuebt" : "pruefungstrainer";
  return wochenWoerter ? "woerter" : "frei";
}

const tageSeit = (von: string, bis: string) => Math.round((Date.parse(`${bis}T12:00:00Z`) - Date.parse(`${von}T12:00:00Z`)) / 86_400_000);

/** Stunde aus "JJJJ-MM-TTTHH:MM:SS" (Berliner Zeit). */
const stunde = (jetzt: string) => Number(jetzt.slice(11, 13));

/** SR-93: Begrüßung nach Tageszeit -- bis 11 Uhr Morgen, ab 17 Uhr Abend. */
export function begruessungText(vorname: string, jetzt: string): string {
  const h = stunde(jetzt);
  const gruss = h < 11 ? "Guten Morgen" : h >= 17 ? "Guten Abend" : "Hallo";
  return vorname ? `${gruss} ${vorname}` : gruss;
}

/** SR-93: Samstag oder Sonntag ("JJJJ-MM-TT", Kalenderdatum ohne Zeitzone). */
export function istWochenende(datum: string): boolean {
  const tag = new Date(`${datum}T12:00:00Z`).getUTCDay();
  return tag === 0 || tag === 6;
}

/** "13:00:00", "14:30:00" -> "13:00 – 14:30" */
export function zeitspanne(start: string, ende: string): string {
  return `${start.slice(0, 5)} – ${ende.slice(0, 5)}`;
}

/** „Wissen festigen“ (SR-109): Die Live-Lektion der Selbstlern-Lektion findet am selben Tag statt. */
export function festigtAmTag(liveLektionId: string | null, liveLektionenDesTages: ReadonlySet<string>): boolean {
  return liveLektionId !== null && liveLektionenDesTages.has(liveLektionId);
}
