import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { UMBRUCH } from "@/components/lernen/text";
import { Ring } from "@/components/fortschritts-ring";
import { cn } from "@/lib/utils";

// Kompetenzseite v1 (SR-61, SR-63, SR-70; Design aus dem Branch demo):
// alle Kompetenzen des Programms als Kacheln über die Seite verteilt; ein
// Klick öffnet die Detailansicht (?kompetenz=…, damit Home direkt auf eine
// Kompetenz verlinken kann).

export type ListenKompetenz = {
  id: string;
  name: string;
  prozent: number;
  erreicht: number;
  gesamt: number;
  /** Heute durch eine Aktivität gestärkt → Glow wie auf Home (Brief 2.4) */
  heute: boolean;
};

export function KompetenzListe({
  kompetenzen,
  zusatz,
  leerText = "Für dein Programm sind noch keine Kompetenzen hinterlegt.",
  label = "Kompetenzen deines Programms",
}: {
  kompetenzen: ListenKompetenz[];
  /** Weitere Query-Parameter, z. B. "&modul=…&now=…" */
  zusatz: string;
  /** Hinweis ohne Kompetenzen, z. B. für ein Modul ohne Zuordnung */
  leerText?: string;
  label?: string;
}) {
  if (kompetenzen.length === 0) {
    return <p className="text-[17px] leading-relaxed text-ink">{leerText}</p>;
  }
  return (
    <section aria-label={label}>
      {/* Gleichmäßige Reihen (Geschäftsführung 2026-10-12): drei Spalten nur, wenn die
          Zahl aufgeht (3, 6, 9 …), sonst zwei -- 4 also als 2 × 2. */}
      <ul
        className={cn(
          "grid grid-cols-1 gap-4 sm:grid-cols-2",
          kompetenzen.length % 3 === 0 && "lg:grid-cols-3"
        )}
      >
        {kompetenzen.map((k) => (
          <li key={k.id} className="flex">
            <Link
              href={`/kompetenzen?kompetenz=${k.id}${zusatz}`}
              // Übersicht bleibt, wo sie war -- das Panel legt sich darüber.
              scroll={false}
              className="flex w-full items-center gap-4 rounded-karte bg-card p-4 text-ink shadow-card outline-none transition-[background-color] duration-150 hover:bg-subtle focus-visible:ring-2 focus-visible:ring-brand motion-reduce:transition-none"
            >
              <Ring prozent={k.prozent} glow={k.heute} groesse={64} />
              <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
                <span className={cn(UMBRUCH, "text-[17px] leading-snug font-semibold")}>{k.name}</span>
                {k.gesamt > 0 && (
                  <span className="text-[16px]">
                    <span className="sr-only">{k.prozent} Prozent, </span>
                    {k.erreicht} von {k.gesamt} Kompetenzschritten{k.heute && <span className="font-bold"> · Heute dran</span>}
                  </span>
                )}
              </span>
              <ChevronRight className="size-5 shrink-0" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
