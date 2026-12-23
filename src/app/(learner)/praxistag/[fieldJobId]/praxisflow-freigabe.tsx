import { Clock, Undo2 } from "lucide-react";

import { UMBRUCH } from "@/components/lernen/text";
import { Liste, Zeile } from "@/components/lernen/zeile";
import type { PraxisflowDaten } from "@/lib/praxisflow-shared";
import { cn } from "@/lib/utils";

// Freigabe durch die Trainer:in (SR-65, SR-119): die Teile, die an jedem Gate
// gleich aussehen.

/** „Nora prüft …“; bei zwei gleichrangigen Trainer:innen ohne Namen, weil jede von beiden freigeben kann. */
export function werPrueft({ trainer, trainer2 }: PraxisflowDaten): string {
  return trainer && !trainer2 ? trainer.name : "Deine Trainer:in";
}

export function Wartet() {
  return (
    <Liste>
      <Zeile icon={Clock} titel="Wartet auf Freigabe" />
    </Liste>
  );
}

export function NichtFreigegeben({ kommentar }: { kommentar: string | null }) {
  return (
    <div className="flex items-start gap-3 rounded-zeile border border-line bg-white px-4 py-3">
      <Undo2 className="mt-0.5 size-6 shrink-0" aria-hidden="true" />
      <div className={cn(UMBRUCH, "flex flex-1 flex-col gap-1 text-[17px]")}>
        <p className="font-semibold">Nicht freigegeben</p>
        {kommentar && <p className="leading-relaxed whitespace-pre-line">„{kommentar}“</p>}
      </div>
    </div>
  );
}
