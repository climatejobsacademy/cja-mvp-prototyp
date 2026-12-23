import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  inWochen,
  MobilAnsicht,
  MobilKopf,
  MobilMonat,
  MobilWoche,
  MonatsAnsicht,
  Steuerleiste,
  TagesAnsicht,
  WochenAnsicht,
  type Ansicht,
} from "@/app/(learner)/schedule/ansichten";
import { WochenTypIcon } from "@/app/(learner)/schedule/plan-bausteine";
import type { Block, Chip, TagModell } from "@/app/(learner)/schedule/plan-modell";
import { Titel } from "@/components/lernen/text";
import { ModulZeichen } from "@/components/modul-zeichen";
import { ProgrammZeile } from "@/components/programm-zeile";
import { plusTage } from "@/lib/date";
import { monatsWochen } from "@/lib/stundenplan";

// Stundenplan (SR-13, SR-73) mit erfundenen Beispieldaten, siehe ../page.tsx.
// ?ansicht=tag|woche|monat wie auf der echten Seite; Links führen ins Leere.
// ?hilfe=1 lässt den gleichzeitigen Termin weg, daraus entsteht public/hilfe/stundenplan.jpg.

export const metadata: Metadata = { title: "Vorschau Stundenplan", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const HEUTE = "2027-01-05";
const JETZT = "2027-01-05T10:20:00";
const TRAINER = { personId: "t1", name: "Beispiel Person", rufname: "Alex", fotoUrl: null };

const block = (teil: Partial<Block> & Pick<Block, "id" | "titel" | "datum" | "start" | "ende">): Block => ({
  art: "live",
  volltitel: teil.titel,
  ort: null,
  status: "offen",
  naechster: false,
  href: "/vorschau/stundenplan",
  extern: false,
  liveRaum: null,
  inhalt: "/vorschau/stundenplan",
  lessonId: "l1",
  fieldJobId: null,
  trainer: TRAINER,
  trainer2: null,
  labor: false,
  sammel: null,
  ...teil,
});

const chip = (id: string, titel: string, teil: Partial<Chip> = {}): Chip => ({
  id,
  titel,
  volltitel: titel,
  festigen: false,
  href: "/vorschau/stundenplan",
  erledigt: false,
  begonnen: false,
  ...teil,
});

const leer = (datum: string): TagModell => ({ datum, heute: datum === HEUTE, typ: null, bloecke: [], ganztags: [], chips: [], sonder: [], fachsprache: [] });

const praxis = (datum: string, sammel: Block["sammel"]) =>
  block({ id: `p${datum}`, art: "praxis", titel: "Praxistag", datum, start: "08:00:00", ende: "15:30:00", ort: "Übungshalle", lessonId: null, fieldJobId: "f1", inhalt: null, sammel });

const TAGE: Record<string, Partial<TagModell>> = {
  "2027-01-04": {
    typ: "theorie",
    bloecke: [
      block({ id: "b1", titel: "Steuerungstechnik Grundlagen", datum: "2027-01-04", start: "09:00:00", ende: "12:00:00", status: "erledigt" }),
      block({ id: "b2", titel: "Schaltpläne lesen", datum: "2027-01-04", start: "13:00:00", ende: "15:00:00", status: "vorbei" }),
    ],
    chips: [chip("c1", "Wissen festigen", { festigen: true, erledigt: true })],
  },
  [HEUTE]: {
    typ: "theorie",
    bloecke: [
      block({ id: "b3", titel: "Schütz- und Relaisschaltungen", datum: HEUTE, start: "09:00:00", ende: "12:00:00", naechster: true, liveRaum: "/vorschau/stundenplan" }),
      block({ id: "b4", titel: "Betriebsmittel und Schutzeinrichtungen", datum: HEUTE, start: "13:00:00", ende: "15:00:00" }),
      block({ id: "b5", titel: "Sprechstunde Deutsch im Beruf", datum: HEUTE, start: "14:00:00", ende: "15:30:00", liveRaum: "/vorschau/stundenplan" }),
    ],
    chips: [chip("c2", "Wissen festigen", { festigen: true }), chip("c3", "Schutzeinrichtungen auswählen", { begonnen: true })],
    fachsprache: [
      { art: "warmup", einheitId: "w1", lessonId: "l1", titel: "Schütz und Relais", href: "/vorschau/stundenplan", dauerMinuten: null, karten: 12, erledigt: false },
    ],
  },
  "2027-01-06": { typ: "praxis", bloecke: [praxis("2027-01-06", { anzahl: 3, fertig: 1, erledigt: [true, false, false] })] },
  "2027-01-07": { typ: "praxis", bloecke: [praxis("2027-01-07", { anzahl: 1, fertig: 0, erledigt: [false] })] },
  "2027-01-08": {
    sonder: [{ id: "s1", art: "feiertag", titel: "Kein Unterricht", thema: null, start: null, ende: null, ort: null }],
    chips: [chip("c4", "Elektrische Anlagen prüfen")],
  },
};

export default async function VorschauStundenplanPage({ searchParams }: { searchParams: Promise<{ ansicht?: string; datum?: string; hilfe?: string }> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const { ansicht: a, datum = HEUTE, hilfe } = await searchParams;
  const ansicht: Ansicht | null = a === "tag" || a === "woche" || a === "monat" ? a : null;
  const desktop = ansicht ?? "woche";
  const mobil = ansicht ?? "tag";
  const href = (x: Ansicht, d: string) => `/vorschau/stundenplan?ansicht=${x}&datum=${d}`;
  const tagHref = (d: string) => href("tag", d);
  const montage = monatsWochen(HEUTE);
  const alle = montage.flatMap((m) => Array.from({ length: 7 }, (_, i) => plusTage(m, i))).map((d): TagModell => ({ ...leer(d), ...TAGE[d] }))
    .map((t) => (hilfe ? { ...t, bloecke: t.bloecke.filter((b) => b.id !== "b5") } : t));
  const woche = alle.filter((t) => t.datum >= "2027-01-04" && t.datum <= "2027-01-08");
  const tag = woche.find((t) => t.datum === datum) ?? woche[1];
  const wochen = inWochen(alle, montage);
  const leiste = (x: Ansicht, titel: string) => (
    <Steuerleiste ansicht={x} zurueckHref={href(x, datum)} vorHref={href(x, datum)} zurueckLabel="Zurück" vorLabel="Weiter" titel={titel} zusatz={<WochenTypIcon typ="theorie" />} umschalterHref={(y) => href(y, datum)} />
  );
  const zeit = { jetzt: JETZT, simuliert: true, tagHref };
  return (
    <main className="mx-auto w-full max-w-[1168px] px-4 py-6 md:px-6">
      <div className="hidden flex-col gap-6 md:flex">
        <div className="flex flex-col gap-1 text-ink">
          <ProgrammZeile name="Elektrofachkraft Erneuerbare Energien" />
          <Titel>Stundenplan</Titel>
          <ModulZeichen ueberzeile="Modul IV" name="Steuerungstechnik" />
        </div>
        <div className="flex flex-col gap-6 rounded-karte bg-card p-6 shadow-card">
          {desktop === "woche" && leiste("woche", "4. – 8. Januar")}
          {desktop === "woche" && <WochenAnsicht tage={woche} haupt="theorie" {...zeit} />}
          {desktop === "tag" && leiste("tag", "Dienstag, 5. Januar")}
          {desktop === "tag" && <TagesAnsicht tag={tag} tage={woche} haupt="theorie" wochenText="4. – 8. Januar" {...zeit} />}
          {desktop === "monat" && leiste("monat", "Januar 2027")}
          {desktop === "monat" && <MonatsAnsicht wochen={wochen} monat="2027-01" wocheNr={() => 12} tagHref={tagHref} />}
        </div>
      </div>
      <div className="flex flex-col gap-4 md:hidden">
        {mobil === "tag" ? (
          <MobilAnsicht tag={tag} tage={woche} haupt="theorie" wochenText="Woche 12 · 4. – 8. Jan." heuteHref={tag.heute ? null : tagHref(HEUTE)} zurueckHref={tagHref(datum)} vorHref={tagHref(datum)} umschalterHref={(y) => href(y, datum)} {...zeit} />
        ) : (
          <>
            <MobilKopf ansicht={mobil} heuteHref={null} umschalterHref={(y) => href(y, datum)} zurueckHref={href(mobil, datum)} vorHref={href(mobil, datum)} zurueckLabel="Zurück" vorLabel="Weiter" titel={mobil === "monat" ? "Januar 2027" : "Woche 12 · 4. – 8. Jan."} />
            {mobil === "woche" && <MobilWoche tage={woche} tagHref={tagHref} />}
            {mobil === "monat" && <MobilMonat wochen={wochen} monat="2027-01" tagHref={tagHref} />}
          </>
        )}
      </div>
    </main>
  );
}
