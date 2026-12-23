"use client";

import { ArrowRight, FolderOpen, Printer } from "lucide-react";
import { useState } from "react";

import { Abschluss } from "@/components/lernen/abschluss";
import { Knopf, KnopfLink } from "@/components/lernen/knopf";
import { Text } from "@/components/lernen/text";
import { Liste, ZEILE_ANTIPPBAR, ZEILE_STIL, ZeileInhalt } from "@/components/lernen/zeile";
import type { PraxisflowDaten } from "@/lib/praxisflow-shared";
import { cn } from "@/lib/utils";

import { Auftragsakte } from "./praxisflow-akte";
import { FreigabeAnsicht } from "./praxisflow-freigabe";
import type { Zurueck } from "./praxisflow-rahmen";
import { Fuss } from "./praxisflow-schritt";

// Ende des Praxisauftrags (SR-90): geschafft, der nächste Auftrag und die
// Auftragsakte. Gedruckt wird immer die Akte, auch wenn sie zu ist.

const ZAEHLT: Partial<Record<string, string>> = {
  angerechnet: "Er zählt für deine Kompetenzen.",
  ko: "Er zählt nicht für deine Kompetenzen.",
};

export function Fertig({ daten, zurueck }: { daten: PraxisflowDaten; zurueck: Zurueck }) {
  const [akteOffen, setAkteOffen] = useState(false);
  const { naechster } = daten;
  return (
    <FreigabeAnsicht sicht={akteOffen ? "akte" : "geschafft"}>
      {!akteOffen && (
        <div className="flex flex-col gap-4 print:hidden">
          <Abschluss ebene={2} fokusId="frage" titel="Praxisauftrag geschafft!">
            <Text>{ZAEHLT[daten.fortschritt.ergebnis ?? ""] ?? "Die Academy for Climate Jobs bestätigt ihn noch."}</Text>
          </Abschluss>
          <Liste>
            <button type="button" onClick={() => setAkteOffen(true)} className={cn(ZEILE_STIL, ZEILE_ANTIPPBAR)}>
              <ZeileInhalt icon={FolderOpen} titel="Meine Auftragsakte" zusatz="Plan, Messungen, Einschätzung" pfeil />
            </button>
            <button type="button" onClick={() => window.print()} className={cn(ZEILE_STIL, ZEILE_ANTIPPBAR)}>
              <ZeileInhalt icon={Printer} titel="Drucken oder als PDF sichern" pfeil />
            </button>
          </Liste>
          {naechster && <Text>Als Nächstes: {naechster.titel}</Text>}
        </div>
      )}
      <div className={akteOffen ? undefined : "hidden print:block"}>
        <Auftragsakte daten={daten} fokusId={akteOffen ? "frage" : undefined} />
      </div>
      <Fuss>
        {akteOffen ? (
          <>
            <Knopf art="haupt" breit onClick={() => window.print()}>
              <Printer aria-hidden="true" /> Drucken oder als PDF sichern
            </Knopf>
            <Knopf art="neben" breit onClick={() => setAkteOffen(false)}>
              Zurück
            </Knopf>
          </>
        ) : naechster ? (
          <>
            <KnopfLink art="haupt" breit href={`/praxistag/${naechster.fieldJobId}?von=naechster`}>
              Zum nächsten Auftrag <ArrowRight aria-hidden="true" />
            </KnopfLink>
            <KnopfLink art="neben" breit href={zurueck.href}>
              {zurueck.label}
            </KnopfLink>
          </>
        ) : (
          <KnopfLink art="haupt" breit href={zurueck.href}>
            {zurueck.label} <ArrowRight aria-hidden="true" />
          </KnopfLink>
        )}
      </Fuss>
    </FreigabeAnsicht>
  );
}
