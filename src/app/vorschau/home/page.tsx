import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import type { FreierTag } from "@/app/(learner)/home/hauptaufgabe";
import { HomeAnsicht, type HomeDaten } from "@/app/(learner)/home/home-ansicht";
import { begruessungText, freieLage, getDayState, weitereHeute, type LiveAktivitaet, type NachholLektion, type TagesAktivitaeten } from "@/lib/home-tag";
import type { SonderEintrag } from "@/lib/queries/schedule";

// Die echte Home-Ansicht mit erfundenen Beispieldaten, siehe ../page.tsx.
// ?lage=<Lage>. Die Regeln (getDayState, freieLage) sind die echten.

export const metadata: Metadata = { title: "Vorschau Home", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const MITTWOCH = "2027-01-06";
const SAMSTAG = "2027-01-09";

const live: LiveAktivitaet = {
  id: "l1", titel: "Schütz und Relais", thema: null, start: "13:00:00", ende: "14:30:00",
  joinLink: "https://example.org/live", lessonId: "lektion-live", trainerId: "t1",
};
const lektion = { id: "f1", titel: "Schütz und Relais", thema: null, lessonId: "lektion-1", erledigt: false, begonnen: true, festigt: true };
const auftrag = {
  id: "p1", fieldJobId: "auftrag-1", titel: "Stern-Dreieck-Schaltung", standort: "Werkstatt", start: "08:00:00", ende: "16:00:00",
  durchgefuehrt: false, trainerId: "t1", zweitTrainerId: "t2", phase: "planen", ergebnis: null,
};
const zweiter = { ...auftrag, id: "p2", fieldJobId: "auftrag-2", titel: "Wendeschützschaltung", phase: "informieren" };
const alt: NachholLektion = { lessonId: "lektion-alt", titel: "Leitungsschutzschalter und Fehlerstromschutzschalter", begonnen: true, datum: "2027-01-05" };
const sonder = (art: SonderEintrag["art"], titel: string, zeit = true): SonderEintrag => ({
  id: "s1", art, titel, thema: null, start: zeit ? "09:00:00" : null, ende: zeit ? "11:00:00" : null, ort: null,
});

type Fall = {
  name: string;
  jetzt: string;
  tag?: Partial<TagesAktivitaeten>;
  testOffen?: boolean;
  /** Prüfungstrainer: fehlt, ohne Fragen, mit Fragen (Standard) oder heute schon geübt */
  trainer?: "fehlt" | "leer" | "erledigt";
  /** Wörter von heute, 0 = keine neuen; null = keine Wörter im Modul */
  woerter?: number | null;
  woerterErledigt?: boolean;
};

const FAELLE: Record<string, Fall> = {
  kommt: { name: "Live-Unterricht kommt", jetzt: `${MITTWOCH}T09:00:00`, tag: { live: [live], flex: [lektion] } },
  laeuft: { name: "Live-Unterricht läuft, mit Unterlagen", jetzt: `${MITTWOCH}T13:10:00`, tag: { live: [{ ...live, hatUnterlagen: true }], flex: [lektion] } },
  lernen: { name: "Selbstlernen", jetzt: `${MITTWOCH}T15:00:00`, tag: { live: [{ ...live, hatUnterlagen: true }], flex: [{ ...lektion, begonnen: false }] } },
  test: { name: "Test offen", jetzt: `${MITTWOCH}T15:00:00`, tag: { live: [live], flex: [lektion] }, testOffen: true, woerterErledigt: true },
  geschafft: { name: "Alles geschafft", jetzt: `${MITTWOCH}T18:00:00`, tag: { live: [live], flex: [{ ...lektion, erledigt: true }] }, trainer: "erledigt", woerterErledigt: true },
  praxis: { name: "Praxistag", jetzt: `${MITTWOCH}T09:00:00`, tag: { praxis: [auftrag] }, woerter: 0 },
  "praxis-mehrere": { name: "Praxistag, drei Aufträge", jetzt: `${MITTWOCH}T09:00:00`, tag: { praxis: [{ ...auftrag, id: "p0", titel: "Steckdose setzen", phase: "abgeschlossen" }, auftrag, zweiter] }, woerter: 0 },
  "praxis-fertig": { name: "Praxistag, alles geschafft", jetzt: `${MITTWOCH}T15:30:00`, tag: { praxis: [{ ...auftrag, phase: "abgeschlossen", ergebnis: "angerechnet" }, { ...zweiter, phase: "abgeschlossen" }] }, woerter: 0 },
  "praxis-ohne": { name: "Praxistag ohne Auftrag", jetzt: `${MITTWOCH}T07:30:00`, tag: { praxistag: { start: "08:00:00", ende: "16:00:00", standort: "Werkstatt", trainerId: "t1", zweitTrainerId: null } }, woerter: 0 },
  labor: { name: "Labortag", jetzt: `${MITTWOCH}T09:00:00`, tag: { praxis: [{ ...auftrag, titel: "Messen im Labor", standort: "Labor", labor: true, phase: "informieren" }] }, woerter: 0 },
  "labor-vorbei": { name: "Labortag vorbei", jetzt: `${MITTWOCH}T18:00:00`, tag: { praxis: [{ ...auftrag, titel: "Messen im Labor", labor: true, phase: "informieren" }] }, woerter: 0 },
  frei: { name: "Freier Tag", jetzt: `${MITTWOCH}T10:00:00`, tag: { nachholen: alt }, woerter: 0 },
  "frei-geuebt": { name: "Freier Tag, schon geübt", jetzt: `${MITTWOCH}T18:00:00`, trainer: "erledigt", woerter: 0 },
  "frei-woerter": { name: "Freier Tag ohne Prüfungstrainer", jetzt: `${MITTWOCH}T10:00:00`, trainer: "fehlt", woerter: 0 },
  "frei-nichts": { name: "Freier Tag ohne Übungen", jetzt: `${MITTWOCH}T10:00:00`, trainer: "fehlt", woerter: null },
  feiertag: { name: "Feiertag", jetzt: `${MITTWOCH}T10:00:00`, tag: { sonder: [sonder("feiertag", "Heilige Drei Könige", false)] }, woerter: 0 },
  pruefung: { name: "Prüfung", jetzt: `${MITTWOCH}T08:00:00`, tag: { sonder: [sonder("pruefung", "Abschlussprüfung Modul III")] }, woerter: 0 },
  "pruefung-live": { name: "Prüfung und Live-Unterricht", jetzt: `${MITTWOCH}T08:00:00`, tag: { live: [live], sonder: [sonder("pruefung", "Abschlussprüfung Modul III")] } },
  "wochenende-offen": { name: "Wochenende, Lektion offen", jetzt: `${SAMSTAG}T10:00:00`, tag: { nachholen: alt }, testOffen: true, woerter: 0 },
  wochenende: { name: "Wochenende", jetzt: `${SAMSTAG}T10:00:00`, woerter: 0 },
  "vor-start": { name: "Lerntag ohne Prüfungstrainer", jetzt: `${MITTWOCH}T15:00:00`, tag: { flex: [{ ...lektion, festigt: false }] }, trainer: "fehlt" },
};

const HIER = "/vorschau/home";

function daten(f: Fall): HomeDaten {
  const heute = f.jetzt.slice(0, 10);
  const tag: TagesAktivitaeten = { datum: heute, live: [], flex: [], praxis: [], ...f.tag };
  const zustand = getDayState(f.jetzt, tag);
  const pruefungstrainer =
    f.trainer === "fehlt" ? null : { href: HIER, mitFragen: f.trainer !== "leer", erledigt: f.trainer === "erledigt" };
  const woerter = f.woerter === undefined ? 8 : f.woerter;
  const nachholen = tag.nachholen ?? null;
  const frei: FreierTag | null =
    zustand.zustand === "F"
      ? {
          lage: freieLage(heute, nachholen, pruefungstrainer, woerter !== null),
          anlass: tag.sonder?.[0]?.titel ?? null,
          nachholen,
          pruefungstrainerHref: HIER,
          woerterHref: HIER,
        }
      : null;
  const person = (personId: string, rufname: string) => [personId, { personId, rufname, fotoUrl: null }] as const;
  return {
    gruss: begruessungText("Amal", f.jetzt),
    heute,
    zustand,
    frei,
    testOffen: !!f.testOffen,
    weitere: weitereHeute(f.jetzt, tag, zustand),
    praxisOffen: true,
    offen: frei && frei.lage !== "offen" ? nachholen : null,
    trainer: new Map([person("t1", "Nora"), person("t2", "Kofi")]) as HomeDaten["trainer"],
    pruefungstrainer,
    sprachtrainer: woerter === null ? null : { href: HIER, woerter: woerter || null, erledigt: !!f.woerterErledigt },
    fachsprache: [],
    naechster: heute === SAMSTAG ? { datum: "2027-01-11", art: "feld", start: "08:00:00" } : { datum: "2027-01-07", art: "live", start: "13:00:00" },
    naechsterHref: HIER,
    modul: { ueberzeile: "Modul IV", name: "Steuerungstechnik" },
    ringe: [
      { id: "k1", name: "Schaltungen aufbauen", prozent: 100 },
      { id: "k2", name: "Motoren anschließen", prozent: 40 },
      { id: "k3", name: "Fehler finden", prozent: 10 },
      { id: "k4", name: "Schaltpläne lesen", prozent: 0 },
    ],
  };
}

export default async function VorschauHome({ searchParams }: { searchParams: Promise<{ lage?: string }> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const { lage } = await searchParams;
  const fall = FAELLE[lage ?? ""] ?? FAELLE.kommt;
  return (
    <main className="mx-auto flex w-full max-w-[1120px] flex-col gap-10 px-4 py-5 md:px-10 md:py-10">
      <HomeAnsicht daten={daten(fall)} />
      <nav aria-label="Lagen" className="flex flex-wrap gap-x-4 border-t border-line pt-4">
        {Object.entries(FAELLE).map(([id, f]) => (
          <Link key={id} href={`${HIER}?lage=${id}`} aria-current={f === fall ? "page" : undefined} className="flex min-h-11 items-center text-[16px] underline aria-[current]:font-bold">
            {f.name}
          </Link>
        ))}
      </nav>
    </main>
  );
}
