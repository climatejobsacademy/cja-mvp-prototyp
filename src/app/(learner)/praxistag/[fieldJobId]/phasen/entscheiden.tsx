import { ArrowRight } from "lucide-react";

import { FreigabeAnfrage } from "@/components/praxisflow/freigabe-anfrage";
import {
  ArbeitsTabelle,
  MaterialTabelle,
  PlanLesen,
  arbeitsZeileLeer,
  arbeitsplanUnvollstaendig,
  materialUnvollstaendig,
} from "@/components/praxisflow/plan-tabellen";
import { SEKUNDAER } from "@/components/praxisflow/stile";
import { TEXTE } from "@/lib/praxisflow-inhalte";

import { freigabeAnfragen } from "../praxisflow-actions";
import { DateiVorschau } from "../praxisflow-dateien";
import type { Flow } from "../praxisflow-flow";
import { Freigegeben, GROSS, Karte, TrainerBadge } from "../praxisflow-karten";
import type { PlanEingaben } from "./planen";

// Entscheiden: Plan prüfen, bis zur Freigabe änderbar (SR-65, SR-119).
export function Entscheiden({ flow, plan, setMeldung }: { flow: Flow; plan: PlanEingaben; setMeldung: (text: string) => void }) {
  const { daten, f, k, laeuft, phaseAbschliessen } = flow;
  const { material, setMaterial, arbeit, setArbeit, neueId, sichern, speichern } = plan;
  const planDateien = daten.dateien.filter((x) => x.art === "plan");
  if (f.plan_freigegeben_am) {
    return (
      <Karte {...k} frage="Dein Plan ist freigegeben" hinweis="Deine Trainer:in hat deinen Plan abgenommen. Du kannst anfangen.">
        <Freigegeben am={f.plan_freigegeben_am} />
        <PlanLesen material={f.materialplan ?? []} arbeit={f.arbeitsplan ?? []} />
        <button type="button" disabled={laeuft} onClick={() => phaseAbschliessen("entscheiden", "durchfuehren")} className={GROSS}>
          {TEXTE.entscheiden.button} <ArrowRight aria-hidden="true" />
        </button>
      </Karte>
    );
  }
  const unvollstaendig = materialUnvollstaendig(material) || arbeitsplanUnvollstaendig(arbeit) || arbeit.every(arbeitsZeileLeer);
  return (
    <Karte {...k} frage="Prüfe deinen Plan" hinweis="Prüf deinen Plan, du kannst ihn hier noch ändern.">
      {planDateien.length > 0 && <DateiVorschau dateien={planDateien} />}
      <MaterialTabelle zeilen={material} onChange={setMaterial} neueId={neueId} />
      <ArbeitsTabelle zeilen={arbeit} onChange={setArbeit} neueId={neueId} />
      <button type="button" disabled={unvollstaendig || laeuft} onClick={() => sichern(() => setMeldung("Plan gespeichert"))} className={SEKUNDAER}>
        Änderungen speichern
      </button>
      <div className="flex flex-col gap-3 rounded-zeile bg-subtle p-4">
        <TrainerBadge />
        {unvollstaendig ? (
          <p className="text-sm text-ink-muted">Erst alle Pflichtfelder ausfüllen.</p>
        ) : (
          <FreigabeAnfrage
            angefragt={daten.angefragt.includes("plan")}
            nichtFreigegeben={daten.nichtFreigegeben.plan}
            buttonText="Zur Freigabe schicken"
            wartenText="Sie sieht deinen Plan im Trainer-Bereich und gibt ihn frei. Änderst du den Plan noch, schick ihn danach neu."
            anfragen={async () => {
              // Zuerst den Stand speichern, damit die Freigabe genau diesen Plan abnimmt.
              const gespeichert = await speichern();
              if (!gespeichert.ok) return gespeichert;
              return freigabeAnfragen(daten.fieldJobId, "plan");
            }}
          />
        )}
      </div>
    </Karte>
  );
}
