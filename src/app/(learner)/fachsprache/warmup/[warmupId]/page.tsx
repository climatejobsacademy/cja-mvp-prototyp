import { notFound } from "next/navigation";

import { zurueckZiel } from "@/lib/fachsprache-laden";
import { getWarmupSeite } from "@/lib/queries/warmup";

import { WarmupKarten } from "./karten";

// Fachsprache-Warm-up als Flashcards (SR-84, ergänzt 02.12.2026; Tabellen aus
// 0076): Karten aus der Vokabelquelle zur Live-Lektion des Tages. Nur Lesen,
// gespeichert wird nur „erledigt“ (actions.ts). 404, wenn der Schalter
// FACHSPRACHE_EINHEIT aus ist, das Warm-up nicht lesbar, nicht veröffentlicht
// oder leer ist (AfCJ admin sieht Entwürfe mit Banner). Login und
// Einschreibung prüft das Learner-Layout. Regeln: src/lib/warmup-laden.ts.
export default async function WarmupPage({
  params,
  searchParams,
}: {
  params: Promise<{ warmupId: string }>;
  searchParams: Promise<{ von?: string; datum?: string }>;
}) {
  const { warmupId } = await params;
  const { von, datum } = await searchParams;

  const ergebnis = await getWarmupSeite(warmupId);
  if (ergebnis.art !== "ok") notFound();

  // Einstieg in den Sprachtrainer des Moduls (SR-101); die Seite sucht das Modul zum Warm-up.
  // Fester Reiter „Diese Woche“ (SR-110): wer das Warm-up gerade beendet hat, übt weiter.
  return (
    <WarmupKarten
      warmup={ergebnis.warmup}
      zurueck={zurueckZiel(von, datum)}
      sprachtrainerHref={`/fachsprache/sprachtrainer?warmup=${ergebnis.warmup.id}&reiter=woche`}
    />
  );
}
