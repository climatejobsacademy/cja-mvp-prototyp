"use client";

import { ArrowRight, Check, FileText, ListChecks, PencilRuler } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Abschluss } from "@/components/lernen/abschluss";
import { Knopf } from "@/components/lernen/knopf";
import { Text } from "@/components/lernen/text";
import { Liste, ZEILE_ANTIPPBAR, ZEILE_STIL, ZeileInhalt } from "@/components/lernen/zeile";
import { useFreigabe } from "@/components/praxisflow/freigabe-anfrage";
import { arbeitsZeileLeer, materialZeileLeer } from "@/components/praxisflow/plan-tabellen";
import { jetztInBerlin } from "@/lib/date";
import { TEXTE } from "@/lib/praxisflow-inhalte";
import { cn } from "@/lib/utils";

import { freigabeAnfragen } from "../praxisflow-actions";
import type { Flow } from "../praxisflow-flow";
import { NichtFreigegeben, Wartet, werPrueft } from "../praxisflow-freigabe";
import { ArbeitTeil, MaterialTeil, PlanAnsicht, type PlanEingaben } from "../praxisflow-plan";
import { fokusAufFrage, Fuss, Schritt, UploadFehler } from "../praxisflow-schritt";
import { Zeichnung } from "./planen";

// Entscheiden (SR-64, SR-65, SR-119): Plan prüfen und abschicken, dann eine
// eigene Ansicht je Stand: wartet, nicht freigegeben, freigegeben. Ändern geht
// direkt hier, solange keine Anfrage offen ist.

const T = TEXTE.entscheiden;
type Teil = "zeichnung" | "material" | "arbeit";

const ANSAGE: Partial<Record<string, string>> = { wartet: "Wartet auf Freigabe", "nicht-frei": "Nicht freigegeben", frei: "Freigegeben" };

const anzahl = (n: number, einzahl: string, mehrzahl: string) => (n === 1 ? `1 ${einzahl}` : `${n} ${mehrzahl}`);

export function Entscheiden({ flow, plan }: { flow: Flow; plan: PlanEingaben }) {
  const { daten, f, k, laeuft } = flow;
  const { wartet } = plan;
  const [teil, setTeil] = useState<Teil | null>(null);
  // Nach „Nicht freigegeben“ steht zuerst die Rückmeldung allein da.
  const [aendern, setAendern] = useState(false);
  const [planOffen, setPlanOffen] = useState(false);
  const planDateien = daten.dateien.filter((x) => x.art === "plan");
  const freigabe = useFreigabe(wartet, async () => {
    // Zuerst den Stand speichern, damit die Freigabe genau diesen Plan abnimmt.
    const gespeichert = await plan.speichern();
    if (!gespeichert.ok) return gespeichert;
    return freigabeAnfragen(daten.fieldJobId, "plan");
  });

  // Abgeschickt: Die nächste Entscheidung beginnt wieder mit ihrer eigenen Ansicht.
  if (wartet && (aendern || teil)) {
    setAendern(false);
    setTeil(null);
  }

  const nichtFrei = daten.nichtFreigegeben.plan;
  const sicht = f.plan_freigegeben_am ? "frei" : wartet ? "wartet" : (teil ?? (nichtFrei && !aendern ? "nicht-frei" : "pruefen"));
  const letzteSicht = useRef(sicht);
  useEffect(() => {
    if (letzteSicht.current === sicht) return;
    letzteSicht.current = sicht;
    if (fokusAufFrage()) window.scrollTo({ top: 0 });
  }, [sicht]);

  return (
    <>
      {/* Bleibt über alle Ansichten stehen: sagt die Entscheidung auch an, wenn der Fokus gerade im Chat ist */}
      <p role="status" className="sr-only">
        {ANSAGE[sicht] ?? ""}
      </p>
      {inhalt()}
    </>
  );

  function inhalt() {
    if (sicht === "frei") return <Freigegeben flow={flow} />;

    if (sicht === "wartet") {
      return (
        <Schritt k={k} frage={`${werPrueft(daten)} prüft deinen Plan`} text={T.wartenText}>
          <Wartet />
          <Knopf art="neben" breit aria-expanded={planOffen} onClick={() => setPlanOffen(!planOffen)} className="md:w-auto md:self-start">
            {planOffen ? "Plan ausblenden" : "Plan ansehen"}
          </Knopf>
          {planOffen && <PlanAnsicht f={f} dateien={planDateien} />}
        </Schritt>
      );
    }

    if (sicht === "nicht-frei") {
      return (
        <Schritt
          k={k}
          frage={T.nichtFreiTitel}
          aktionen={
            <Knopf art="haupt" breit onClick={() => setAendern(true)}>
              Plan ändern <ArrowRight aria-hidden="true" />
            </Knopf>
          }
        >
          <NichtFreigegeben kommentar={nichtFrei?.kommentar ?? null} />
          <Text>{T.nichtFreiText}</Text>
        </Schritt>
      );
    }

    const fertig = (
      <>
        <Check aria-hidden="true" /> Fertig
      </>
    );
    const zurUebersicht = () => setTeil(null);
    if (sicht === "zeichnung") return <Zeichnung flow={flow} plan={plan} weiter={fertig} ohne="Ohne Zeichnung zurück" onWeiter={zurUebersicht} />;
    if (sicht === "material") return <MaterialTeil flow={flow} plan={plan} weiter={fertig} onWeiter={zurUebersicht} />;
    if (sicht === "arbeit") return <ArbeitTeil flow={flow} plan={plan} weiter={fertig} onWeiter={zurUebersicht} />;

    const material = plan.material.filter((z) => !materialZeileLeer(z)).length;
    const arbeit = plan.arbeit.filter((z) => !arbeitsZeileLeer(z)).length;
    const zeilen: { id: Teil; titel: string; zusatz: string; icon: typeof FileText }[] = [
      { id: "zeichnung", titel: "Zeichnung", zusatz: planDateien.length === 0 ? "Keine Datei" : anzahl(planDateien.length, "Datei", "Dateien"), icon: FileText },
      { id: "material", titel: "Material", zusatz: material === 0 ? "Nichts eingetragen" : anzahl(material, "Material", "Materialien"), icon: PencilRuler },
      { id: "arbeit", titel: "Arbeitsschritte", zusatz: arbeit === 0 ? "Nichts eingetragen" : anzahl(arbeit, "Schritt", "Schritte"), icon: ListChecks },
    ];
    return (
      <Schritt
        k={k}
        frage={T.pruefenTitel}
        text={T.pruefenText}
        aktionen={
          <Knopf art="haupt" breit disabled={laeuft || freigabe.laeuft} onClick={freigabe.schicken}>
            {freigabe.laeuft ? "Wird geschickt …" : "Zur Freigabe schicken"} <ArrowRight aria-hidden="true" />
          </Knopf>
        }
      >
        {nichtFrei && <NichtFreigegeben kommentar={nichtFrei.kommentar} />}
        <UploadFehler fehler={freigabe.fehler ? [freigabe.fehler] : []} />
        <Liste>
          {zeilen.map((z) => (
            <button key={z.id} type="button" disabled={freigabe.laeuft} onClick={() => setTeil(z.id)} className={cn(ZEILE_STIL, ZEILE_ANTIPPBAR)}>
              <ZeileInhalt icon={z.icon} titel={z.titel} zusatz={z.zusatz} pfeil />
            </button>
          ))}
        </Liste>
      </Schritt>
    );
  }
}

/** Die Freigabe ist selbst der Moment am Ende der Phase, danach geht es gleich in die Arbeit. */
function Freigegeben({ flow }: { flow: Flow }) {
  const { daten, f, k, laeuft, gehe, phaseAbschliessen } = flow;
  const am = jetztInBerlin(new Date(f.plan_freigegeben_am!));
  const text = `Freigegeben am ${am.slice(8, 10)}.${am.slice(5, 7)}. um ${am.slice(11, 16)} Uhr.`;
  if (daten.phase === "entscheiden") {
    return (
      <>
        <Abschluss ebene={2} fokusId="frage" titel={T.freiTitel}>
          <Text>{text} Du kannst anfangen.</Text>
        </Abschluss>
        <Fuss>
          <Knopf art="haupt" breit disabled={laeuft} onClick={() => phaseAbschliessen("entscheiden", "durchfuehren", true)}>
            {T.button} <ArrowRight aria-hidden="true" />
          </Knopf>
        </Fuss>
      </>
    );
  }
  return (
    <Schritt
      k={k}
      frage={T.freiTitel}
      text={text}
      aktionen={
        <Knopf art="haupt" breit onClick={() => gehe("durchfuehren")}>
          Weiter <ArrowRight aria-hidden="true" />
        </Knopf>
      }
    >
      <PlanAnsicht f={f} dateien={daten.dateien.filter((x) => x.art === "plan")} />
    </Schritt>
  );
}
