import { VokabelBereich } from "@/components/fachsprache/vokabel-bereich";
import { getVokabelnFuerProgramm } from "@/lib/queries/fachsprache";
import { requireCurrentLearner } from "@/lib/queries/session";

import { HilfeListe } from "./hilfe-liste";

// Hilfe-Seite (SR-103, Geschäftsführung 2026-11-01): Fragen und Antworten zur Plattform,
// aufklappbar in vier Gruppen. Erreichbar über das Account-Menü. Texte und Pflege: siehe inhalte.tsx
// (15.12.2026: Kurzanleitung als PDF entfällt, sie veraltete mit jeder Änderung).

export const metadata = { title: "Hilfe" };

// Ladezeit (23.12.2026): eine Minute im Browser merken, damit Hin- und Herspringen
// sofort geht. Speichern (Server Actions mit revalidatePath) und router.refresh() leeren ihn.
export const unstable_dynamicStaleTime = 60;

export default async function HilfePage() {
  // Vokabelklick (SR-24 Ergänzung C): Fachwörter in den Antworten.
  const vokabeln = await getVokabelnFuerProgramm((await requireCurrentLearner()).programmeId);
  return (
    <VokabelBereich vokabeln={vokabeln} ort="hilfe">
      <HilfeListe />
    </VokabelBereich>
  );
}