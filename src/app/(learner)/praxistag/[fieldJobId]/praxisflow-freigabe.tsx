"use client";

import { Clock, Undo2 } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

import { UMBRUCH } from "@/components/lernen/text";
import { Liste, Zeile } from "@/components/lernen/zeile";
import { jetztInBerlin } from "@/lib/date";
import type { PraxisflowDaten } from "@/lib/praxisflow-shared";
import { cn } from "@/lib/utils";

import { fokusAufFrage } from "./praxisflow-schritt";

// Freigabe durch die Trainer:in (SR-65, SR-119): die Teile, die an jedem Gate
// gleich aussehen.

/** Name für „Nora prüft …“; bei zwei gleichrangigen Trainer:innen ohne Namen, weil jede von beiden freigeben kann. */
export function werPrueft({ trainer, trainer2 }: PraxisflowDaten, imSatz = false): string {
  if (trainer && !trainer2) return trainer.name;
  return imSatz ? "deine Trainer:in" : "Deine Trainer:in";
}

export function freigegebenText(am: string): string {
  const zeit = jetztInBerlin(new Date(am));
  return `Freigegeben am ${zeit.slice(8, 10)}.${zeit.slice(5, 7)}. um ${zeit.slice(11, 16)} Uhr`;
}

const ANSAGE: Partial<Record<string, string>> = { wartet: "Wartet auf Freigabe", "nicht-frei": "Nicht freigegeben", frei: "Freigegeben", eingeschaetzt: "Die Einschätzung ist da" };

/**
 * Rahmen um die Ansichten eines Gates. Wechselt die Ansicht, geht der Fokus zur
 * neuen Frage; ist er gerade im Chat, sagt die Statuszeile die Entscheidung an.
 */
export function FreigabeAnsicht({ sicht, children }: { sicht: string; children: ReactNode }) {
  const letzte = useRef(sicht);
  useEffect(() => {
    if (letzte.current === sicht) return;
    letzte.current = sicht;
    if (fokusAufFrage()) window.scrollTo({ top: 0 });
  }, [sicht]);
  return (
    <>
      <p role="status" className="sr-only">
        {ANSAGE[sicht] ?? ""}
      </p>
      {children}
    </>
  );
}

export function Wartet({ titel = "Wartet auf Freigabe" }: { titel?: string }) {
  return (
    <Liste>
      <Zeile icon={Clock} titel={titel} />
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

/** Achtung, Spannung: Coral hell, damit es sich vom übrigen Text abhebt. */
export function Achtung({ children }: { children: ReactNode }) {
  return <p className="rounded-zeile bg-praxis-tint px-4 py-3 text-[17px] leading-relaxed font-bold">{children}</p>;
}
