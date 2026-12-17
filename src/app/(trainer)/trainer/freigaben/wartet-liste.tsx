import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { datumKurz } from "@/lib/date";
import type { OffeneFreigabe } from "@/lib/queries/trainer-freigaben";
import { AKTION_TEXT, GATE_TEXT, phaseText, wartetSeit } from "@/lib/trainer-freigaben";

// „Wartet auf dich“ (SR-67, Canvas): eine Zeile je offener Anfrage mit
// Person, Auftrag, Gate und Wartezeit; rechts der Schritt als Knopf. Die
// ganze Zeile führt zum Fall. Genutzt auf „Heute“ und unter „Freigaben“.
const wartetText = (seit: string) => (seit === "gerade eben" ? "gerade angefragt" : `wartet ${seit}`);

export function WartetListe({ liste, mitDatum = false }: { liste: OffeneFreigabe[]; mitDatum?: boolean }) {
  const jetzt = new Date();
  return (
    <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-karte border border-line bg-white">
      {liste.map((f) => (
        <li key={f.id}>
          <Link
            href={`/trainer/freigaben/${f.id}`}
            className="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-2 p-4 outline-none hover:bg-brand-tint/60 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-inset"
          >
            <span className="flex min-w-0 flex-1 basis-56 flex-col gap-0.5">
              <span className="truncate text-base font-semibold text-ink">{f.person}</span>
              <span className="text-sm text-ink-muted">
                {f.titel} · {GATE_TEXT[f.gate]} angefragt · {phaseText(f.phase)}
                {mitDatum ? ` · ${datumKurz(f.datum)}` : ""}
              </span>
              <span className="text-xs font-semibold text-wartet">{wartetText(wartetSeit(f.angefragtAm, jetzt))}</span>
            </span>
            <span className="flex min-h-11 items-center gap-1 rounded-full bg-brand px-4 text-sm font-bold text-white">
              {AKTION_TEXT[f.gate]}
              <ChevronRight className="size-4" aria-hidden="true" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
