import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AntwortenAnsicht } from "@/app/(learner)/content/[lessonId]/test/antworten/antworten-ansicht";
import { TestFokus } from "@/app/(learner)/content/[lessonId]/test/test-fokus";
import { LernhilfenProvider } from "@/components/lernhilfen/chat-hinweis-kontext";
import type { Frage } from "@/lib/pruefung";

import { BeispielStand } from "../../kopf/beispiel-stand";

// Der echte Abschlusstest und „Antworten ansehen“ mit erfundenen
// Beispieldaten, siehe ../../page.tsx. ?art=antworten. „Weiter“ speichert
// hier nichts, weil es den Durchgang in der Datenbank nicht gibt.

export const metadata: Metadata = { title: "Vorschau Abschlusstest", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const LEKTION = "00000000-0000-0000-0000-000000000000";

const OPTIONEN = [
  "Das Schütz zieht an und schließt seine Kontakte.",
  "Das Schütz fällt ab.",
  "Es passiert nichts.",
  "Die Sicherung löst aus.",
].map((text, i) => ({ nr: i + 1, text, bild: null }));

function frage(nr: number, gewaehlt: number | null): Frage {
  return {
    id: `f${nr}`,
    position: nr,
    rechnen: false,
    text: "Was passiert, wenn Strom durch die Spule fließt?",
    bild: null,
    optionen: OPTIONEN,
    antwort:
      gewaehlt === null
        ? null
        : {
            gewaehlt,
            richtig: gewaehlt === 1,
            richtigeOption: 1,
            erklaerungRichtig: "Die Spule wird magnetisch und zieht die Kontakte an.",
            erklaerungGewaehlt: gewaehlt === 1 ? null : "Abfallen würde es ohne Strom.",
            loesungsweg: null,
            quelle: "Beispielquelle",
          },
  };
}

export default async function VorschauTestPage({ searchParams }: { searchParams: Promise<{ art?: string }> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const { art } = await searchParams;
  return (
    <LernhilfenProvider chat>
      <BeispielStand stand={{ hinweis: { art: "nachrichten", anzahl: 2 }, gesamt: 2 }} />
      {art === "antworten" ? (
        <AntwortenAnsicht lessonId={LEKTION} richtig={1} anzahl={3} fragen={[frage(1, 1), frage(2, 2), frage(3, 3)]} />
      ) : (
        <TestFokus
          lessonId={LEKTION}
          stand={{
            id: "p",
            ziehgroesse: 10,
            durchgaenge: [{ id: "d1", nummer: 1, anzahlFragen: 10, richtig: null, gewertet: null, bestanden: null }],
            offeneFragen: Array.from({ length: 10 }, (_, i) => frage(i + 1, art === "letzte" && i < 9 ? 1 : null)),
          }}
        />
      )}
    </LernhilfenProvider>
  );
}
