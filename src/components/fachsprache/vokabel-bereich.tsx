"use client";

import { createContext, useContext, useEffect, useId, useMemo } from "react";

import { useOffenesWort, wortOeffnen, wortSchliessen, wortSchliessenIn } from "@/components/fachsprache/wort-offen";
import { Worterklaerung } from "@/components/fachsprache/worterklaerung";
import { FormelText } from "@/components/formel-text";
import { vokabelGeoeffnetMelden } from "@/components/lern-ereignis/lern-ereignis";
import type { VokabelOrt } from "@/lib/lern-ereignis";
import { cn } from "@/lib/utils";
import { markieren, satzEnde, sucheAus, type Abschnitt, type Suche, type Vokabel } from "@/lib/vokabeln";

// Vokabelklick (SR-24): Der Bereich legt das Suchmuster an, MarkierterText
// markiert darin Fachwörter. Ohne Bereich (z. B. im Abschlusstest) oder ohne
// Wörter bleibt der Text unverändert. Je Textstück wird jedes Fachwort nur beim
// ersten Vorkommen markiert.
//
// Antippen klappt die Erklärung auf (geändert 22.12.2026, vorher ein Fenster):
// - in Fließtext direkt nach dem Satz,
// - in einem VokabelPlatz (Titel, Name, Karte, Chat-Nachricht) unter diesem Element.

type Kontext = { suche: Suche; vokabeln: ReadonlyMap<string, Vokabel>; ort: VokabelOrt };

const KEINE_SUCHE: Suche = { muster: null, jeBegriff: new Map() };
const BereichKontext = createContext<Kontext>({ suche: KEINE_SUCHE, vokabeln: new Map(), ort: "lektion" });
const PlatzKontext = createContext<{ id: string; nurOhneSatz: boolean } | null>(null);

export function VokabelBereich({ vokabeln, ort, children }: { vokabeln: Vokabel[]; ort: VokabelOrt; children: React.ReactNode }) {
  const wert = useMemo<Kontext>(() => ({ suche: sucheAus(vokabeln), vokabeln: new Map(vokabeln.map((v) => [v.id, v])), ort }), [vokabeln, ort]);
  return <BereichKontext.Provider value={wert}>{children}</BereichKontext.Provider>;
}

export function useVokabelSuche(): Suche {
  return useContext(BereichKontext).suche;
}

/**
 * Element, unter dem die Erklärung seiner Wörter aufklappt. `als="li"` in Listen.
 * `nurOhneSatz`: für Absätze aus mehreren Textstücken (fett, Links) -- die
 * Erklärung steht nach dem Satz, wenn er im Textstück endet, sonst unter dem Absatz.
 */
export function VokabelPlatz({ children, als: Als = "div", nurOhneSatz = false }: { children: React.ReactNode; als?: "div" | "li"; nurOhneSatz?: boolean }) {
  const id = useId();
  const platz = useMemo(() => ({ id, nurOhneSatz }), [id, nurOhneSatz]);
  const offen = useOffenesWort();
  const vokabel = useContext(BereichKontext).vokabeln.get(offen?.platz === id ? offen.vokabelId : "");
  return (
    <PlatzKontext.Provider value={platz}>
      {children}
      {offen && vokabel && (
        <Als className="w-full">
          <Worterklaerung key={offen.stelle} id={offen.stelle} vokabel={vokabel} />
        </Als>
      )}
    </PlatzKontext.Provider>
  );
}

/** Schon geteilter Text (native Lektion: ein Fachwort nur einmal je Schritt). */
export function MarkierteAbschnitte({ abschnitte, ort, hell = false }: { abschnitte: Abschnitt[]; ort?: VokabelOrt; hell?: boolean }) {
  const bereich = useContext(BereichKontext);
  const platz = useContext(PlatzKontext);
  const offen = useOffenesWort();
  const textstueck = useId();
  const text = abschnitte.map((a) => a.text).join("");
  useEffect(() => () => wortSchliessenIn(textstueck), [textstueck, text]);

  // Offene Erklärung im Text: nach dem Ende des Satzes, in dem das Wort steht.
  const hier = offen?.textstueck === textstueck ? offen : null;
  const erklaert = hier && hier.platz === null ? bereich.vokabeln.get(hier.vokabelId) : undefined;
  const nachWort = (i: number) => abschnitte.slice(0, i + 1).reduce((n, a) => n + a.text.length, 0);
  const stellen = abschnitte.map((_, i) => `${textstueck}-${i}`);
  const trennung = hier && erklaert ? (satzEnde(text, nachWort(stellen.indexOf(hier.stelle))) ?? text.length) : null;
  const erklaerung = hier && erklaert && <Worterklaerung key={`${hier.stelle}-erklaerung`} id={hier.stelle} vokabel={erklaert} />;

  function antippen(i: number, vokabelId: string, knopf: HTMLElement) {
    if (hier?.stelle === stellen[i]) return wortSchliessen();
    const unterElement = platz && (!platz.nurOhneSatz || satzEnde(text, nachWort(i)) === null);
    wortOeffnen({ stelle: stellen[i], textstueck, platz: unterElement ? platz.id : null, vokabelId }, knopf);
    vokabelGeoeffnetMelden(vokabelId, ort ?? bereich.ort);
  }

  return (
    <>
      {abschnitte.map((a, i) => {
        const ende = nachWort(i);
        const start = ende - a.text.length;
        const hierTrennen = trennung !== null && trennung > start && trennung <= ende;
        if ("vokabelId" in a) {
          const istOffen = hier?.stelle === stellen[i];
          const wort = bereich.vokabeln.get(a.vokabelId)?.wort;
          return (
            <span key={i}>
              {/* Kein <button>: der bricht nicht im Satz um, mehrteilige Fachwörter stünden dann allein in der Zeile. */}
              <span
                role="button"
                tabIndex={0}
                aria-expanded={istOffen}
                aria-controls={istOffen ? stellen[i] : undefined}
                aria-label={`${a.text}, Fachwort erklären${wort && wort !== a.text ? ` (${wort})` : ""}`}
                onClick={(e) => {
                  // Steht das Wort in einer aufklappbaren Zeile, soll sie nicht mit umklappen.
                  e.preventDefault();
                  antippen(i, a.vokabelId, e.currentTarget);
                }}
                onKeyDown={(e) => {
                  if (e.key !== "Enter" && e.key !== " ") return;
                  e.preventDefault();
                  if (!e.repeat) antippen(i, a.vokabelId, e.currentTarget);
                }}
                className={cn(
                  "cursor-help rounded-sm box-decoration-clone underline decoration-dotted decoration-2 underline-offset-4 outline-none focus-visible:ring-2",
                  hell ? "decoration-white/80 hover:bg-white/15 focus-visible:ring-white" : "decoration-self hover:bg-self-tint focus-visible:ring-brand",
                  istOffen && (hell ? "bg-white/20" : "bg-brand-tint")
                )}
              >
                {a.text}
              </span>
              {hierTrennen && erklaerung}
            </span>
          );
        }
        if (!hierTrennen) return <FormelText key={i} text={a.text} />;
        return (
          <span key={i}>
            <FormelText text={a.text.slice(0, trennung - start)} />
            {erklaerung}
            <FormelText text={a.text.slice(trennung - start).trimStart()} />
          </span>
        );
      })}
    </>
  );
}

/**
 * Text mit markierten Fachwörtern; Formeln (KaTeX) bleiben unmarkiert. `ort`
 * überschreibt den Ort des Bereichs für dieses Textstück (z. B. Teilschritt).
 */
export function MarkierterText({ text, ort, hell = false }: { text: string; ort?: VokabelOrt; hell?: boolean }) {
  const suche = useVokabelSuche();
  const abschnitte = useMemo(() => markieren(text, suche, new Set<string>()), [text, suche]);
  // Immer ein einziges Element, damit der Text in Flex-Zeilen (Icon + Text) nicht in Stücke zerfällt.
  return <span>{suche.muster ? <MarkierteAbschnitte abschnitte={abschnitte} ort={ort} hell={hell} /> : <FormelText text={text} />}</span>;
}
