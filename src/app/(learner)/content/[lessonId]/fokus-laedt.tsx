"use client";

// Ladeanzeige der Fokus-Seiten: gleich nach dem Tippen steht der Rahmen mit
// „Schließen“, der Inhalt folgt (Test 22.12.2026: „Übung starten“ blieb rund
// zwei Sekunden ohne sichtbare Reaktion).

import { useParams } from "next/navigation";

import { FokusRahmen } from "@/components/lernen/fokus-rahmen";

const FLAECHE = "rounded-zeile bg-subtle motion-safe:animate-pulse";

export function FokusLaedt({ ort }: { ort: string }) {
  const { lessonId } = useParams<{ lessonId: string }>();
  return (
    <FokusRahmen zurueck={`/content/${lessonId}`} ort={ort}>
      <p role="status" className="text-[17px]">
        Wird geladen …
      </p>
      <div aria-hidden="true" className="flex flex-col gap-5">
        <div className={`${FLAECHE} h-9 w-3/4 max-w-md`} />
        <div className={`${FLAECHE} h-52`} />
        <div className={`${FLAECHE} h-14`} />
        <div className={`${FLAECHE} h-14`} />
      </div>
    </FokusRahmen>
  );
}
