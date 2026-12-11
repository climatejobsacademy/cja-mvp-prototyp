import { notFound, redirect } from "next/navigation";

import { testStand } from "@/lib/lektion-layout";

import { ladeLektionLayout } from "../lektion-daten";
import { TestFokus } from "./test-fokus";

// Fokus-Seite „Abschlusstest“ (Lektionslayout 08.12.2026). Nur für Lektionen
// mit neuem Layout und Fragenpool.
export default async function TestSeite({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params;
  const daten = await ladeLektionLayout(lessonId);
  if (!daten?.pruefung) notFound();
  // Alle Versuche genutzt: kein weiterer Test, auch nicht zur Übung (Produkt-Lead 11.12.2026).
  if (testStand(daten.pruefung.durchgaenge).art === "verbraucht") redirect(`/content/${lessonId}`);
  return (
    <div data-fokus className="flex flex-col gap-5">
      <TestFokus lessonId={lessonId} stand={daten.pruefung} />
    </div>
  );
}
