import { Check } from "lucide-react";

import { PlanLesen } from "@/components/praxisflow/plan-tabellen";

import { DateiVorschau } from "../praxisflow-dateien";
import type { Flow } from "../praxisflow-flow";
import { GROSS, Karte } from "../praxisflow-karten";

// Durchführen: der ganze Plan zum Lesen.
export function Durchfuehren({ flow }: { flow: Flow }) {
  const { daten, f, k, laeuft, phaseAbschliessen } = flow;
  const planDateien = daten.dateien.filter((x) => x.art === "plan");
  return (
    <Karte {...k} frage="Arbeite nach deinem Plan" hinweis="Das ist dein ganzer Plan. Wenn du fertig bist, geht es zum Messen.">
      {planDateien.length > 0 && <DateiVorschau dateien={planDateien} />}
      <PlanLesen material={f.materialplan ?? []} arbeit={f.arbeitsplan ?? []} />
      <button type="button" disabled={laeuft} onClick={() => phaseAbschliessen("ausfuehren", daten.pruefliste.ohnePruefung ? "handlung" : "start-kontrolle")} className={GROSS}>
        <Check aria-hidden="true" /> Durchführung abgeschlossen
      </button>
    </Karte>
  );
}
