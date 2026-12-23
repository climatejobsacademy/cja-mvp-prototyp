import Link from "next/link";
import { Check } from "lucide-react";

import { Titel } from "@/components/lernen/text";
import { ProgrammZeile } from "@/components/programm-zeile";
import { cn } from "@/lib/utils";

// Kompetenzseite v1 (SR-61, SR-62, SR-63; Design aus dem Branch demo,
// docs/design_handoff_kompetenzen_v1, Brief 2.2 + 2.3): Überzeile Programm,
// "Deine Kompetenzen", Modul-Reiter als Segmented Control und die
// Fortschrittszeile des gewählten Moduls. Reiter und Zuordnung der
// Kompetenzen aus der Modul-Ebene (0028, modul_competency).

export type ModulTab = {
  id: string;
  /** modul.ueberzeile, z. B. "Modul II" */
  ueberzeile: string;
  aktuell: boolean;
  /** Alle Kompetenzschritte des Moduls erreicht (Entscheidung Geschäftsführung 2026-10-10) */
  abgeschlossen: boolean;
  /** Liegt nach dem aktuellen Modul -- grau, aber anklickbar (Vorschau) */
  zukuenftig: boolean;
};

export function KompetenzenKopf({
  programmName,
  modulTabs = [],
  gewaehltId = null,
  zusatz = "",
}: {
  programmName: string;
  modulTabs?: ModulTab[];
  gewaehltId?: string | null;
  /** Weitere Query-Parameter, z. B. "&now=…" zum Testen */
  zusatz?: string;
}) {
  return (
    <section className="flex flex-wrap items-end justify-between gap-6">
      <div className="flex flex-col gap-1 text-ink">
        <ProgrammZeile name={programmName} />
        <Titel>Deine Kompetenzen</Titel>
      </div>

      {modulTabs.length > 0 && (
        // Bei vielen Modulen horizontal scrollbar (Brief 2.2). `relative`: sonst ragt
        // der Text für Bildschirmleser heraus und macht die ganze Seite breiter.
        <nav aria-label="Module" className="relative max-w-full overflow-x-auto">
          <ul className="flex w-max items-center gap-0.5 rounded-full bg-subtle p-1">
            {modulTabs.map((m) => {
              const gewaehlt = m.id === gewaehltId;
              return (
                <li key={m.id}>
                  <Link
                    href={`/kompetenzen?modul=${m.id}${zusatz}`}
                    aria-current={gewaehlt ? "true" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-1.5 rounded-full px-4 text-[16px] whitespace-nowrap outline-none transition-[background-color,box-shadow,color] duration-150 focus-visible:ring-2 focus-visible:ring-brand motion-reduce:transition-none",
                      gewaehlt ? "bg-white font-semibold text-ink shadow-segment" : "text-ink hover:bg-white/60"
                    )}
                  >
                    {m.abgeschlossen && (
                      <>
                        <Check className="size-4 shrink-0 text-progress" strokeWidth={3} aria-hidden="true" />
                        <span className="sr-only">erledigt: </span>
                      </>
                    )}
                    {/* Aktuelles Modul: Lime-Punkt wie demo (Geschäftsführung 2026-10-12). */}
                    {m.aktuell && (
                      <>
                        <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-lime shadow-glow-charge-sm" />
                        <span className="sr-only">aktuell: </span>
                      </>
                    )}
                    {m.ueberzeile}
                    {m.zukuenftig && !gewaehlt && <span className="sr-only"> (Vorschau)</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </section>
  );
}

/**
 * Brief 2.3, Stand demo (Geschäftsführung 2026-10-12): ruhige Zeile mit Balken und
 * "Im Schnitt {p} % über alle {n} Kompetenzen in Modul II" -- Mittelwert der
 * Kompetenz-Ringe des Moduls (competency_fulfilment), wie auf Home.
 */
export function ModulFortschrittZeile({
  ueberzeile,
  prozent,
  anzahl,
}: {
  ueberzeile: string;
  /** Mittelwert der Kompetenz-Fortschritte, 0-100 */
  prozent: number;
  /** Zahl der Kompetenzen im Modul (modul_competency) */
  anzahl: number;
}) {
  if (anzahl === 0) return null;
  return (
    <div className="flex flex-col gap-3 rounded-karte bg-anchor-brand p-5 text-[17px] leading-snug text-white shadow-anchor-brand">
      <span>
        Im Schnitt <span className="font-bold">{prozent} %</span> über{" "}
        {anzahl === 1 ? "deine Kompetenz" : `alle ${anzahl} Kompetenzen`} in {ueberzeile}
      </span>
      <span
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={prozent}
        aria-label={`Fortschritt deiner Kompetenzen in ${ueberzeile}`}
        className="h-2 rounded-full bg-white/25"
      >
        <span className="block h-2 rounded-full bg-white" style={{ width: `${prozent}%` }} />
      </span>
    </div>
  );
}
