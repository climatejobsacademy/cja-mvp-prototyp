import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { TrainerAnsicht } from "@/app/(learner)/pruefungstrainer/trainer-ansicht";
import { LernhilfenProvider } from "@/components/lernhilfen/chat-hinweis-kontext";
import type { Frage } from "@/lib/pruefung";

import { BeispielStand } from "../kopf/beispiel-stand";

// Der echte Prüfungstrainer mit erfundenen Beispieldaten, siehe ../page.tsx.
// ?art=geuebt|leer|frage|ergebnis. Gespeichert wird nichts, weil es die
// Runde in der Datenbank nicht gibt.

export const metadata: Metadata = { title: "Vorschau Prüfungstrainer", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const TEXTE = [
  "Was passiert, wenn Strom durch die Spule fließt?",
  "Welche Aufgabe hat eine Selbsthaltung?",
  "Welche Farbe hat der Schutzleiter?",
];

function frage(nr: number, gewaehlt: number | null): Frage {
  return {
    id: `f${nr}`,
    position: nr,
    rechnen: false,
    text: TEXTE[(nr - 1) % TEXTE.length],
    bild: null,
    optionen: ["Beispielantwort eins, die richtige.", "Beispielantwort zwei.", "Beispielantwort drei."].map((text, i) => ({ nr: i + 1, text, bild: null })),
    antwort:
      gewaehlt === null
        ? null
        : {
            gewaehlt,
            richtig: gewaehlt === 1,
            richtigeOption: 1,
            erklaerungRichtig: "Hier steht die Erklärung zur richtigen Antwort.",
            erklaerungGewaehlt: gewaehlt === 1 ? null : "Hier steht, warum diese Antwort nicht passt.",
            loesungsweg: null,
            quelle: "Beispielquelle",
          },
  };
}

const RUNDEN: Record<string, (nr: number) => number | null> = {
  frage: () => null,
  ergebnis: (nr) => (nr <= 3 ? 2 : 1),
};

export default async function VorschauPruefungstrainerPage({ searchParams }: { searchParams: Promise<{ art?: string }> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const { art = "" } = await searchParams;
  const antworten = Object.hasOwn(RUNDEN, art) ? RUNDEN[art] : null;
  const leer = art === "leer";
  return (
    <LernhilfenProvider chat>
      <BeispielStand stand={{ hinweis: { art: "nachrichten", anzahl: 2 }, gesamt: 2 }} />
      <div className={antworten ? undefined : "mx-auto w-full max-w-[1120px] px-4 py-5 md:px-10 md:py-8"}>
        <TrainerAnsicht
          key={art}
          modulId="m4"
          testHeute={null}
          stand={leer ? { gesamt: 0, sicher: 0, wiederholen: 0 } : { gesamt: 48, sicher: 20, wiederholen: 8 }}
          rundeHeute={art === "geuebt"}
          module={
            leer
              ? []
              : [
                  { id: "alle", name: "Alle", href: "/vorschau/pruefungstrainer" },
                  { id: "m3", name: "Modul III", href: "/vorschau/pruefungstrainer" },
                  { id: "m4", name: "Modul IV", href: "/vorschau/pruefungstrainer" },
                ]
          }
          runde={antworten ? { id: "r1", fragen: Array.from({ length: 10 }, (_, i) => frage(i + 1, antworten(i + 1))) } : null}
        />
      </div>
    </LernhilfenProvider>
  );
}
