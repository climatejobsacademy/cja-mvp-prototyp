import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PraxisflowAblauf } from "@/app/(learner)/praxistag/[fieldJobId]/praxisflow-ablauf";
import { Liste, Zeile } from "@/components/lernen/zeile";
import { Titel } from "@/components/lernen/text";

import { LAGEN } from "./beispiel-auftrag";

// Praxisauftrag (SR-64) mit erfundenen Beispieldaten, siehe ../page.tsx. Ohne
// ?lage= eine Liste aller Schritte. Knöpfe, die speichern, melden hier einen
// Fehler: Den Auftrag gibt es in keiner Datenbank.

export const metadata: Metadata = { title: "Vorschau Praxisauftrag", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function VorschauPraxisflowPage({ searchParams }: { searchParams: Promise<{ lage?: string }> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const { lage: id } = await searchParams;
  const lage = LAGEN.find((l) => l.id === id);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 text-ink">
      {lage ? (
        <PraxisflowAblauf
          key={lage.id}
          daten={lage.daten}
          start={lage.start}
          zurueck={{ href: "/vorschau/praxisflow", label: "Zurück zur Übersicht" }}
          einstieg="direkt"
        />
      ) : (
        <>
          <Titel>Praxisauftrag, alle Schritte</Titel>
          <Liste>
            {LAGEN.map((l) => (
              <Zeile key={l.id} titel={l.titel} href={`/vorschau/praxisflow?lage=${l.id}`} />
            ))}
          </Liste>
        </>
      )}
    </main>
  );
}
