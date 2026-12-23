"use client";

import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

import { Knopf } from "@/components/lernen/knopf";
import { useNeuLaden } from "@/components/praxisflow/freigabe-anfrage";
import { TEXTE, UPLOAD_FORMATE } from "@/lib/praxisflow-inhalte";

import { ablageVon, useDateiAblage } from "../praxisflow-dateien";
import type { Flow } from "../praxisflow-flow";
import { ArbeitTeil, MaterialTeil, PlanAnsicht, type PlanEingaben } from "../praxisflow-plan";
import { DateiKnopf, EigeneDateien, FotoKnopf, Laedt, PlanZeichnung, Schritt, UploadFehler, useFokusNach } from "../praxisflow-schritt";

// Planen: Zeichnung hochladen, Material, Arbeitsschritte.

const T = TEXTE.planen;
const PFEIL = <ArrowRight aria-hidden="true" />;

export function Planen({ flow, art, plan }: { flow: Flow; art: string; plan: PlanEingaben }) {
  const { daten, gehe, phaseAbschliessen } = flow;
  useNeuLaden(plan.wartet);
  if (art === "plaene") {
    return <Zeichnung flow={flow} plan={plan} weiter={<>Weiter {PFEIL}</>} ohne="Ohne Plan weiter" onWeiter={() => gehe("materialplan")} />;
  }
  if (art !== "materialplan" && art !== "arbeitsplan") return null;
  if (!plan.bearbeitbar) return <Gesperrt flow={flow} plan={plan} art={art} />;
  if (art === "materialplan") {
    return <MaterialTeil flow={flow} plan={plan} weiter={<>Weiter {PFEIL}</>} onWeiter={() => gehe("arbeitsplan")} />;
  }
  return (
    <ArbeitTeil
      flow={flow}
      plan={plan}
      weiter={
        <>
          {daten.phase === "planen" ? "Plan abschließen" : "Weiter"} {PFEIL}
        </>
      }
      onWeiter={() => phaseAbschliessen("planen", "plan-pruefen")}
    />
  );
}

/** Zeichnung hochladen, auch in Entscheiden. `ohne`: Knopf, um ohne Datei weiterzugehen. */
export function Zeichnung({ flow, plan, weiter, ohne, onWeiter }: { flow: Flow; plan: PlanEingaben; weiter: ReactNode; ohne: string; onWeiter: () => void }) {
  const { daten, k, laeuft: speichert } = flow;
  const { laeuft, fehler, hochladen, loeschen } = useDateiAblage(ablageVon(daten, "plan"));
  useFokusNach(laeuft);
  const eigene = daten.dateien.filter((x) => x.art === "plan");
  const gesperrt = laeuft || speichert;
  const offen = flow.offen && !plan.wartet;
  const accept = UPLOAD_FORMATE.plan;

  if (eigene.length === 0 && offen) {
    return (
      <Schritt
        k={k}
        frage={T.zeichnungTitel}
        text={T.zeichnungText}
        aktionen={
          <>
            <FotoKnopf accept={accept} gesperrt={gesperrt} onDateien={hochladen} />
            <Knopf art="neben" breit disabled={gesperrt} onClick={onWeiter}>
              {ohne}
            </Knopf>
          </>
        }
      >
        <UploadFehler fehler={fehler} />
        <Laedt laeuft={laeuft} />
        <PlanZeichnung />
        <DateiKnopf art="text" breit={false} accept={accept} mehrere gesperrt={gesperrt} onDateien={hochladen} className="self-center not-pointer-coarse:hidden">
          Datei wählen
        </DateiKnopf>
      </Schritt>
    );
  }
  return (
    <Schritt
      k={k}
      frage={eigene.length > 0 ? T.zeichnungDa : "Du hast keine Zeichnung"}
      text={plan.wartet ? T.gesperrtWartet : undefined}
      aktionen={
        <Knopf art="haupt" breit disabled={gesperrt} onClick={onWeiter}>
          {weiter}
        </Knopf>
      }
    >
      <UploadFehler fehler={fehler} />
      <Laedt laeuft={laeuft} />
      {eigene.length > 0 && (
        <EigeneDateien dateien={eigene} name="Datei" offen={offen} gesperrt={gesperrt} accept={accept} dazu="Weitere Datei hinzufügen" hochladen={hochladen} loeschen={loeschen} />
      )}
    </Schritt>
  );
}

/** Während die Trainer:in prüft und nach der Freigabe: nur lesen. */
function Gesperrt({ flow, plan, art }: { flow: Flow; plan: PlanEingaben; art: "materialplan" | "arbeitsplan" }) {
  const { f, k, gehe } = flow;
  const material = art === "materialplan";
  return (
    <Schritt
      k={k}
      frage={material ? "Dein Material" : "Deine Arbeitsschritte"}
      text={plan.wartet ? T.gesperrtWartet : f.plan_freigegeben_am ? T.gesperrtFrei : undefined}
      aktionen={
        <>
          <Knopf art="haupt" breit onClick={() => gehe(material ? "arbeitsplan" : "plan-pruefen")}>
            Weiter {PFEIL}
          </Knopf>
          <Knopf art="neben" breit onClick={k.zurueck}>
            Zurück
          </Knopf>
        </>
      }
    >
      <PlanAnsicht f={f} nur={material ? "material" : "arbeit"} />
    </Schritt>
  );
}
