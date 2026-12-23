import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DieseWoche } from "@/app/(learner)/content/inhalte-panel";
import { MitWemDuLernst } from "@/app/(learner)/content/mit-wem-du-lernst";
import { WegListe, type WegModul } from "@/app/(learner)/content/weg-liste";
import { Titel } from "@/components/lernen/text";
import { ProgrammZeile } from "@/components/programm-zeile";
import type { PanelLektion, PanelWoche } from "@/lib/programm-inhalte";
import { themenDieserWoche } from "@/lib/programm-inhalte";

// Programmseite (SR-14, SR-111 bis SR-113) mit erfundenen Beispieldaten, siehe
// ../page.tsx. ?inhalte=1 öffnet die Inhalte; Links führen ins Leere.

export const metadata: Metadata = { title: "Vorschau Programm", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const lektion = (id: string, typ: PanelLektion["typ"], status: PanelLektion["status"], meta: string | null = null, label = "Lektion"): PanelLektion => ({
  id,
  typ,
  label,
  meta,
  status,
  href: "/vorschau/programm",
  extern: false,
  tage: status === "heute" ? ["2027-01-05"] : meta ? ["2027-01-07"] : [],
});

const thema = (id: string, titel: string, lektionen: PanelLektion[]) => ({
  id,
  titel,
  lektionen,
  erledigt: lektionen.filter((l) => l.status === "erledigt").length,
  offen: false,
});

const WOCHEN: PanelWoche[] = [
  {
    id: "w1",
    titel: "Woche 1 · Theorie · online",
    lektionen: 7,
    erledigt: 2,
    aktuell: true,
    offen: true,
    themen: [
      thema("t1", "Steuerungstechnik Grundlagen", [lektion("a", "live", "erledigt", "Mo, 04.01., 09:00"), lektion("b", "selbstlern", "erledigt")]),
      thema("t2", "Schütz- und Relaisschaltungen", [lektion("c", "live", "heute", "Heute, 09:00"), lektion("d", "selbstlern", "heute")]),
      thema("t3", "Schutzeinrichtungen auswählen", [lektion("e", "live", "offen", "Do, 07.01., 09:00"), lektion("f", "selbstlern", "offen")]),
      thema("praxis-w1", "Praxistag", [lektion("g", "praxis", "offen", "Fr, 08.01.", "Schütz anschließen")]),
    ],
  },
  { id: "w2", titel: "Woche 2 · Praxis · Präsenz", lektionen: 1, erledigt: 0, aktuell: false, offen: false, themen: [thema("t4", "Fehler suchen", [lektion("h", "dokument", "offen")])] },
];

const modul = (nummer: number, name: string, status: WegModul["status"], teil: Partial<WegModul> = {}): WegModul => ({
  id: `m${nummer}`,
  nummer,
  ueberzeile: `Modul ${["I", "II", "III", "IV", "V"][nummer - 1]}`,
  name,
  status,
  zeitraum: status === "kommend" ? null : "04.01. – 29.01.2027",
  ziel: false,
  kacheln: [],
  kompetenzenHref: null,
  wochen: [],
  ...teil,
});

const MODULE: WegModul[] = [
  modul(1, "Grundlagen der Elektrotechnik", "abgeschlossen", { zeitraum: "28.09. – 30.10.2026" }),
  modul(2, "Elektrische Anlagen", "abgeschlossen", { zeitraum: "02.11. – 18.12.2026" }),
  modul(3, "Steuerungstechnik", "aktuell", {
    kacheln: [
      { wert: "4", label: "Kompetenzen" },
      { wert: "3 / 18", label: "Kompetenzschritte erreicht", kurz: "Schritte erreicht", anteil: 3 / 18 },
      { wert: "2 / 19", label: "Lerntage erledigt", anteil: 2 / 19 },
    ],
    kompetenzenHref: "/vorschau/kompetenzen",
    wochen: WOCHEN,
    lerntageAnteil: 2 / 19,
  }),
  modul(4, "Photovoltaik, Speicher und Wärmepumpen", "kommend"),
  modul(5, "Prüfungsvorbereitung", "kommend", { ueberzeile: "Abschluss", ziel: true }),
];

const person = (nr: number, name: string) => ({ personId: `p${nr}`, anzeigename: name, fotoUrl: null });

export default async function VorschauProgrammPage({ searchParams }: { searchParams: Promise<{ inhalte?: string }> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const { inhalte } = await searchParams;
  return (
    <main className="mx-auto w-full max-w-[1168px] px-4 py-6 md:px-6">
      <div className="flex flex-col gap-10 text-ink">
        <section className="flex flex-col gap-1">
          <ProgrammZeile name="Dein Programm" />
          <Titel>Elektrofachkraft Erneuerbare Energien</Titel>
          <span className="text-[16px]">Start 28.09.2026 · Ende 30.06.2027 · 4 Module</span>
        </section>
        <DieseWoche themen={themenDieserWoche(WOCHEN, "2027-01-05")} />
        <WegListe module={MODULE} startId="m3" inhalteOffen={inhalte === "1"} />
        <MitWemDuLernst
          kohortenName="Beispielgruppe"
          mitglieder={["Person A", "Person B", "Person C", "Person D", "Person E", "Person F"].map((n, i) => person(i, n))}
          trainer={[{ personId: "t1", name: "Beispiel Person", rufname: "Alex", fotoUrl: null }]}
          chat={{ neu: null, ankuendigung: null, darfSchreiben: true }}
        />
      </div>
    </main>
  );
}
