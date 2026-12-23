import { ArrowRight } from "lucide-react";

import {
  ArbeitsTabelle,
  MaterialTabelle,
  PlanLesen,
  arbeitsZeileLeer,
  arbeitsplanUnvollstaendig,
  materialUnvollstaendig,
  type ArbeitsZeile,
  type MaterialZeile,
} from "@/components/praxisflow/plan-tabellen";
import { TEXTE } from "@/lib/praxisflow-inhalte";
import type { AktionErgebnis } from "@/lib/praxisflow-shared";

import { DateiUpload } from "../praxisflow-dateien";
import type { Flow } from "../praxisflow-flow";
import { GROSS, Karte } from "../praxisflow-karten";

// Planen: Pläne hochladen, Materialplan, Arbeitsplan.

export type PlanEingaben = {
  material: MaterialZeile[];
  setMaterial: (zeilen: MaterialZeile[]) => void;
  arbeit: ArbeitsZeile[];
  setArbeit: (zeilen: ArbeitsZeile[]) => void;
  neueId: () => string;
  /** Plan speichern, dann weiter */
  sichern: (danach: () => void) => void;
  /** Plan speichern und das Ergebnis zurückgeben (vor der Anfrage zur Freigabe) */
  speichern: () => Promise<AktionErgebnis<unknown>>;
  /** Bis zur Freigabe änderbar */
  bearbeitbar: boolean;
};

export function Planen({ flow, art, plan }: { flow: Flow; art: string; plan: PlanEingaben }) {
  const { daten, f, k, offen, laeuft, gehe, phaseAbschliessen } = flow;
  const { material, setMaterial, arbeit, setArbeit, neueId, sichern, bearbeitbar } = plan;
  if (art === "plaene") {
    const hat = daten.dateien.some((x) => x.art === "plan");
    return (
      <Karte {...k} frage="Zeichne deinen Plan" hinweis="Foto oder Datei deines Plans hochladen.">
        <DateiUpload id="upload-plan" art="plan" fieldJobId={daten.fieldJobId} learnerId={daten.learnerId} organisationId={daten.organisationId} dateien={daten.dateien} offen={offen} />
        <button type="button" disabled={laeuft} onClick={() => gehe("materialplan")} className={GROSS}>
          {hat ? "Weiter" : "Ohne Plan weiter"} <ArrowRight aria-hidden="true" />
        </button>
      </Karte>
    );
  }
  if ((art === "materialplan" || art === "arbeitsplan") && !bearbeitbar) {
    return (
      <Karte {...k} frage={art === "materialplan" ? "Dein Material" : "Deine Arbeitsschritte"} hinweis="Dein Plan ist freigegeben und lässt sich nicht mehr ändern.">
        <PlanLesen material={f.materialplan ?? []} arbeit={f.arbeitsplan ?? []} />
        <button type="button" onClick={() => gehe(art === "materialplan" ? "arbeitsplan" : "plan-pruefen")} className={GROSS}>
          Weiter <ArrowRight aria-hidden="true" />
        </button>
      </Karte>
    );
  }
  if (art === "materialplan") {
    const unvollstaendig = materialUnvollstaendig(material);
    return (
      <Karte {...k} frage="Welches Material brauchst du?" hinweis="Mit * = Pflicht, z. B. Menge „5 m“.">
        <MaterialTabelle zeilen={material} onChange={setMaterial} neueId={neueId} />
        {unvollstaendig && <p className="text-sm text-ink-muted">Trag bei jeder Zeile Bezeichnung und Menge ein oder entferne die Zeile.</p>}
        <button type="button" disabled={unvollstaendig || laeuft} onClick={() => sichern(() => gehe("arbeitsplan"))} className={GROSS}>
          Weiter <ArrowRight aria-hidden="true" />
        </button>
      </Karte>
    );
  }
  if (art === "arbeitsplan") {
    const unvollstaendig = arbeitsplanUnvollstaendig(arbeit);
    const gesperrt = unvollstaendig || arbeit.every(arbeitsZeileLeer);
    return (
      <Karte {...k} frage="In welchen Schritten arbeitest du?">
        <ArbeitsTabelle zeilen={arbeit} onChange={setArbeit} neueId={neueId} />
        <button type="button" disabled={gesperrt || laeuft} onClick={() => sichern(() => phaseAbschliessen("planen", "plan-pruefen"))} className={GROSS}>
          Plan abschließen <ArrowRight aria-hidden="true" />
        </button>
        {gesperrt && <p className="text-center text-sm text-ink-muted">{TEXTE.planen.gesperrt}</p>}
      </Karte>
    );
  }
  return null;
}
