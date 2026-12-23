"use client";

import { ArrowRight, ChevronDown, PencilRuler } from "lucide-react";
import { useState } from "react";

import { Knopf } from "@/components/lernen/knopf";
import { UMBRUCH } from "@/components/lernen/text";
import { Liste, ZEILE_ANTIPPBAR, ZEILE_STIL } from "@/components/lernen/zeile";
import { cn } from "@/lib/utils";

import type { Flow } from "../praxisflow-flow";
import { ArbeitsListe, MaterialListe } from "../praxisflow-plan";
import { DateiZeile, Schritt } from "../praxisflow-schritt";

// Durchführen: der ganze Plan zum Lesen, die Arbeitsschritte zuerst.
export function Durchfuehren({ flow }: { flow: Flow }) {
  const { daten, f, k, laeuft, phaseAbschliessen } = flow;
  const [materialOffen, setMaterialOffen] = useState(false);
  const zeichnungen = daten.dateien.filter((x) => x.art === "plan");
  return (
    <Schritt
      k={k}
      frage="Arbeite nach deinem Plan"
      aktionen={
        <Knopf art="haupt" breit disabled={laeuft} onClick={() => phaseAbschliessen("ausfuehren", daten.pruefliste.ohnePruefung ? "handlung" : "start-kontrolle")}>
          {daten.phase === "ausfuehren" ? "Meine Arbeit ist fertig" : "Weiter"} <ArrowRight aria-hidden="true" />
        </Knopf>
      }
    >
      <ArbeitsListe f={f} />
      <Liste>
        {[
          ...zeichnungen.map((d) => <DateiZeile key={d.id} datei={d} titel={zeichnungen.length === 1 ? "Zeichnung" : `Zeichnung: ${d.dateiname}`} />),
          <button key="material" type="button" aria-expanded={materialOffen} onClick={() => setMaterialOffen(!materialOffen)} className={cn(ZEILE_STIL, ZEILE_ANTIPPBAR)}>
            <span className="flex size-7 shrink-0 items-center justify-center text-self">
              <PencilRuler className="size-6" aria-hidden="true" />
            </span>
            <span className={cn(UMBRUCH, "flex-1 text-[17px] font-semibold")}>Material</span>
            <ChevronDown className={cn("size-5 shrink-0", materialOffen && "rotate-180")} aria-hidden="true" />
          </button>,
        ]}
      </Liste>
      {materialOffen && <MaterialListe f={f} />}
    </Schritt>
  );
}
