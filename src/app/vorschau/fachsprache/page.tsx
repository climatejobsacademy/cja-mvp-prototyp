import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { FachspracheEinheit } from "@/app/(learner)/fachsprache/[einheitId]/einheit";
import { WarmupKarten } from "@/app/(learner)/fachsprache/warmup/[warmupId]/karten";
import { Liste, Zeile } from "@/components/lernen/zeile";

// Fachsprache-Einheit und Warm-up mit erfundenen Beispieldaten, siehe ../page.tsx.
// ?art=warmup zeigt das Warm-up. Die Kennung gibt es nicht: „Geschafft!“ speichert hier nichts.

export const metadata: Metadata = { title: "Vorschau Fachsprache", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const ID = "00000000-0000-4000-8000-000000000000";
const ZURUECK = { href: "/vorschau", label: "Zurück zum Stundenplan" };
const KARTEN = [
  { wort: "das Schütz", erklaerung: "Ein Schalter, der mit Strom geschaltet wird.", beispiel: "Das Schütz schaltet den Motor ein.", bild: null },
  { wort: "der Leitungsschutzschalter", erklaerung: "Er schaltet den Strom ab, wenn zu viel Strom fließt.", beispiel: "Der Leitungsschutzschalter hat ausgelöst.", bild: null },
];

export default async function VorschauFachsprachePage({ searchParams }: { searchParams: Promise<{ art?: string }> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const { art } = await searchParams;
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-6">
      {art === "warmup" ? (
        <WarmupKarten
          warmup={{ id: ID, lektion: "Schütz- und Relaisschaltungen", entwurf: false, bilderOhneLink: 0, karten: KARTEN.map((k, i) => ({ ...k, id: `karte-${i}` })) }}
          zurueck={ZURUECK}
          sprachtrainerHref="/vorschau/sprachtrainer"
        />
      ) : (
        <FachspracheEinheit
          einheit={{
            id: ID,
            titel: "Schütz- und Relaisschaltungen",
            dauerMinuten: 15,
            entwurf: false,
            bilderOhneLink: 0,
            wortkarten: KARTEN,
            quiz: [
              {
                frage: "Was macht ein Schütz?",
                antworten: ["Es schaltet große Geräte ein und aus.", "Es misst den Strom.", "Es speichert Strom."],
                richtig: 0,
                erklaerung: "Ein Schütz ist ein Schalter, der mit Strom geschaltet wird.",
                bild: null,
              },
            ],
            saetze: ["Ich schalte das Schütz ein.", "Der Leitungsschutzschalter hat ausgelöst."],
          }}
          zurueck={ZURUECK}
        />
      )}
      <Liste>
        <Zeile titel="Fachsprache-Einheit" href="/vorschau/fachsprache" />
        <Zeile titel="Warm-up" href="/vorschau/fachsprache?art=warmup" />
      </Liste>
    </main>
  );
}
