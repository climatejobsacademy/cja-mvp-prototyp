import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import type { KachelDaten, LektionLayout, PanelDaten } from "@/app/(learner)/content/[lessonId]/lektion-daten";
import { LektionUebersicht } from "@/app/(learner)/content/[lessonId]/lektion-uebersicht";
import type { Taetigkeit } from "@/lib/lektion-layout";
import type { Durchgang } from "@/lib/pruefung";

// Die echte Übersicht der Selbstlern-Lektion mit erfundenen Beispieldaten,
// siehe ../page.tsx. ?stand=<Zustand>. Die Links in der Lektion führen ins Leere.

export const metadata: Metadata = { title: "Vorschau Selbstlern-Lektion", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const STAENDE = {
  neu: "Neu",
  laeuft: "Test angefangen",
  bestanden: "Bestanden",
  nicht: "Nicht bestanden",
  verbraucht: "Alle Versuche genutzt",
  "ohne-test": "Ohne Test",
  erledigt: "Ohne Test, erledigt",
  "nur-test": "Nur der Test",
} as const;
type Stand = keyof typeof STAENDE;

const LEKTION = "00000000-0000-0000-0000-000000000000";

function durchgang(nummer: number, richtig: number | null): Durchgang {
  return { id: `d${nummer}`, nummer, anzahlFragen: 10, richtig, gewertet: richtig === null ? null : true, bestanden: richtig === null ? null : richtig >= 7 };
}

const DURCHGAENGE: Record<Stand, Durchgang[]> = {
  neu: [],
  laeuft: [durchgang(1, null)],
  bestanden: [durchgang(1, 8)],
  nicht: [durchgang(1, 5)],
  verbraucht: [durchgang(1, 4), durchgang(2, 5), durchgang(3, 6)],
  "ohne-test": [],
  erledigt: [],
  "nur-test": [],
};

function kachel(t: Taetigkeit, info: string, titel: string[], fertig: number, grund: string | null, haupt = false): KachelDaten {
  const n = titel.length;
  const panel: PanelDaten = {
    taetigkeit: t,
    titel: "Schütz und Relais",
    eintraege: titel.map((name, i) => ({
      id: `${t}${i}`,
      titel: name,
      info: "",
      status: i < fertig ? { art: "erledigt", text: "Geöffnet" } : { art: "offen", text: "Neu" },
      href: "/vorschau/lektion",
      extern: false,
      download: null,
      merken: null,
    })),
    fortschritt: { wert: fertig, von: n, text: `${fertig} von ${n}` },
    knopf: { label: "Weiter", href: "/vorschau/lektion", extern: false, merken: null },
  };
  const status = fertig === 0 ? { art: "offen" as const, text: "Neu" } : fertig === n ? { art: "erledigt" as const, text: "Geöffnet" } : { art: "begonnen" as const, text: `${fertig} von ${n}` };
  return { taetigkeit: t, info, status, panel, empfehlung: grund ? { info: "Video 3 · Selbsthaltung", grund, haupt } : null };
}

function beispiel(stand: Stand): LektionLayout {
  const wiederholen = stand === "nicht" || stand === "verbraucht";
  const mitTest = stand !== "ohne-test" && stand !== "erledigt";
  const kacheln =
    stand === "nur-test"
      ? []
      : [
          kachel("lesen", "1 PDF", ["Skript"], 1, null),
          kachel("ansehen", "4 Videos", ["So schaltet ein Schütz", "Das Relais", "Selbsthaltung", "Schütz im Schaltplan"], stand === "neu" ? 0 : 1, wiederholen ? "3 Fragen falsch" : null, true),
          kachel("ueben", "5 Übungen", ["Bauteile benennen", "Reihenfolge", "Lückentext", "Fehler im Bild", "Wissens-Check"], 0, null),
        ];
  return {
    // Nur die Felder, die die Übersicht liest.
    lesson: { id: LEKTION, name: "Schütz und Relais", thema: null, modul: { ueberzeile: "Modul IV", name: "Steuerungstechnik" }, status: stand === "erledigt" || stand === "bestanden" ? "abgeschlossen" : "begonnen" } as LektionLayout["lesson"],
    kacheln,
    videos: [],
    uebungen: [],
    wissensCheck: null,
    uebenAnzahl: 5,
    pruefung: mitTest ? { id: "p", ziehgroesse: 10, durchgaenge: DURCHGAENGE[stand], offeneFragen: null } : null,
    kompetenz:
      stand === "ohne-test" || stand === "erledigt"
        ? null
        : {
            name: "Steuerungen aufbauen und prüfen",
            prozent: 40,
            dazu: 20,
            teilschritte: [
              { id: "t1", name: "Kann den Aufbau eines Schützes erklären.", erreicht: stand === "laeuft" || stand === "bestanden" },
              { id: "t2", name: "Kann eine Selbsthaltung im Schaltplan erkennen.", erreicht: stand === "bestanden" },
            ],
            weitere: [],
          },
    naechsteLektionId: LEKTION,
    empfehlung: null,
    teilschritte: wiederholen
      ? {
          ueben: [
            {
              titel: "Eine Selbsthaltung im Schaltplan erkennen",
              richtig: 1,
              gefragt: 4,
              verweise: [
                { art: "ansehen", nr: 3, titel: "Selbsthaltung" },
                { art: "ueben", nr: 2, titel: "Reihenfolge" },
              ],
            },
          ],
          sitzt: [{ titel: "Den Aufbau eines Schützes erklären", richtig: 4, gefragt: 4, verweise: [] }],
        }
      : null,
  };
}

export default async function VorschauLektionPage({ searchParams }: { searchParams: Promise<{ stand?: string }> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const { stand } = await searchParams;
  const gewaehlt: Stand = stand && stand in STAENDE ? (stand as Stand) : "neu";
  return (
    <main className="mx-auto w-full max-w-[1120px] px-4 pt-5 pb-24 md:px-10 md:py-10">
      <LektionUebersicht daten={beispiel(gewaehlt)} zurueck={{ href: "/vorschau", label: "Programm" }} />
      <nav aria-label="Zustände der Vorschau" className="mt-16 flex flex-wrap gap-x-5 border-t border-line pt-4">
        {Object.entries(STAENDE).map(([k, name]) => (
          <Link key={k} href={`/vorschau/lektion?stand=${k}`} aria-current={k === gewaehlt ? "page" : undefined} className="flex min-h-11 items-center text-[16px] underline aria-[current=page]:font-bold">
            {name}
          </Link>
        ))}
      </nav>
    </main>
  );
}
