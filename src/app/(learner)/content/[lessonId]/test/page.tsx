import { notFound } from "next/navigation";

import { ladeLektionLayout } from "../lektion-daten";
import { TestFokus } from "./test-fokus";

// Fokus-Seite „Abschlusstest“ (Lektionslayout 08.12.2026). Nur für Lektionen
// mit neuem Layout und Fragenpool.
export default async function TestSeite({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params;
  const daten = await ladeLektionLayout(lessonId);
  if (!daten?.pruefung) notFound();
  return (
    <div data-fokus className="flex flex-col gap-5">
      <TestFokus lessonId={lessonId} stand={daten.pruefung} />
    </div>
  );
}
