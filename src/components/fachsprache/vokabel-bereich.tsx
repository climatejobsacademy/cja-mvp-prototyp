"use client";

import { createContext, useContext, useMemo, useState } from "react";

import { FormelText } from "@/components/formel-text";
import { cn } from "@/lib/utils";
import { VokabelFenster } from "@/components/fachsprache/vokabel-fenster";
import type { VokabelOrt } from "@/lib/lern-ereignis";
import { markieren, sucheAus, type Suche, type Vokabel } from "@/lib/vokabeln";

// Vokabelklick außerhalb der nativen Lektion (SR-24 Ergänzung B, 14.12.2026):
// Übungen und Wissens-Check. Der Bereich legt Suchmuster und Erklärfenster an,
// MarkierterText markiert darin Fachwörter. Ohne Bereich (z. B. im
// Abschlusstest) oder ohne Wörter zeigt MarkierterText den Text unverändert.
// Je Textstück wird jedes Fachwort nur beim ersten Vorkommen markiert.

type Kontext = { suche: Suche; oeffnen: (id: string, ort?: VokabelOrt) => void; titel: (id: string) => string };

const KEIN_KONTEXT: Kontext = { suche: { muster: null, jeBegriff: new Map() }, oeffnen: () => {}, titel: () => "" };
const BereichKontext = createContext<Kontext>(KEIN_KONTEXT);

export function VokabelBereich({ vokabeln, ort, children }: { vokabeln: Vokabel[]; ort: VokabelOrt; children: React.ReactNode }) {
  const suche = useMemo(() => sucheAus(vokabeln), [vokabeln]);
  const [offen, setOffen] = useState<{ id: string; ort: VokabelOrt } | null>(null);
  const wert = useMemo<Kontext>(
    () => ({ suche, oeffnen: (id, o) => setOffen({ id, ort: o ?? ort }), titel: (id) => vokabeln.find((v) => v.id === id)?.wort ?? "" }),
    [suche, vokabeln, ort]
  );
  return (
    <BereichKontext.Provider value={wert}>
      <VokabelFenster vokabel={vokabeln.find((v) => v.id === offen?.id) ?? null} ort={offen?.ort ?? ort} onSchliessen={() => setOffen(null)} />
      {children}
    </BereichKontext.Provider>
  );
}

/** Text mit markierten Fachwörtern; Formeln (KaTeX) bleiben unmarkiert. */
/** `ort` überschreibt den Ort des Bereichs für dieses Textstück (z. B. Teilschritt in der Lektionsübersicht). */
export function MarkierterText({ text, ort, hell = false }: { text: string; ort?: VokabelOrt; hell?: boolean }) {
  const { suche, oeffnen, titel } = useContext(BereichKontext);
  const abschnitte = useMemo(() => markieren(text, suche, new Set<string>()), [text, suche]);
  // Immer ein einziges Element, damit der Text in Flex-Zeilen (Icon + Text) nicht in Stücke zerfällt.
  if (!suche.muster) return <span><FormelText text={text} /></span>;
  return (
    <span>
      {abschnitte.map((a, i) =>
        "vokabelId" in a ? (
          <button
            key={i}
            type="button"
            aria-haspopup="dialog"
            aria-label={`${a.text}, Fachwort erklären${titel(a.vokabelId) && titel(a.vokabelId) !== a.text ? ` (${titel(a.vokabelId)})` : ""}`}
            onClick={() => oeffnen(a.vokabelId, ort)}
            className={cn(
              "inline cursor-help rounded-sm font-[inherit] text-inherit underline decoration-dotted decoration-2 underline-offset-4 outline-none focus-visible:ring-2",
              hell ? "decoration-white/80 hover:bg-white/15 focus-visible:ring-white" : "decoration-self hover:bg-self-tint focus-visible:ring-brand"
            )}
          >
            {a.text}
          </button>
        ) : (
          <FormelText key={i} text={a.text} />
        )
      )}
    </span>
  );
}
