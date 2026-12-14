"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, PartyPopper, Repeat2, Shuffle } from "lucide-react";

import { EIN, FlashcardFlaeche, KARTE, PRIMAER, ZURUECK, ZWEITER, type FlashcardInhalt } from "@/components/fachsprache/flashcard";
import { gemischt } from "@/lib/sprachtrainer";
import { KARTEN_START, kartenSchritt, type KartenAktion, type KartenZustand } from "@/lib/warmup-karten";
import { cn } from "@/lib/utils";

import { heuteErledigt } from "./actions";

// Sprachtrainer (SR-101): freies Üben mit den Flashcards der Auswahl. Die
// Reihenfolge kommt schon gemischt vom Server; „Neu mischen“ mischt im Browser
// und beginnt von vorn. Gespeichert wird nur „erledigt“ für die Warm-ups des
// Tages, wenn im Reiter „Heute“ die letzte Karte erreicht ist (SR-110,
// `erledigtWarmups`); kein Lernstand, keine competency_evidence.

export function TrainerKarten({ karten, erledigtWarmups = [] }: { karten: FlashcardInhalt[]; erledigtWarmups?: string[] }) {
  const [reihe, setReihe] = useState(karten);
  const anzahl = reihe.length;
  const [zustand, aktion] = useReducer((z: KartenZustand, a: KartenAktion) => kartenSchritt(z, a, anzahl), KARTEN_START);

  const kopf = useRef<HTMLHeadingElement>(null);
  const erster = useRef(true);
  useEffect(() => {
    if (erster.current) {
      erster.current = false;
      return;
    }
    kopf.current?.focus();
  }, [zustand.nr, zustand.fertig, reihe]);

  // Beim ersten Erreichen des Abschlusses „erledigt“ speichern; die Datenbank ignoriert Wiederholungen.
  const gemeldet = useRef(false);
  useEffect(() => {
    if (zustand.fertig && !gemeldet.current && erledigtWarmups.length > 0) {
      gemeldet.current = true;
      void heuteErledigt(erledigtWarmups);
    }
  }, [zustand.fertig, erledigtWarmups]);

  function neuMischen() {
    setReihe((r) => gemischt(r));
    aktion({ typ: "nochmal" });
  }

  const karte = reihe[zustand.nr];
  const mischen = (
    <button type="button" onClick={neuMischen} className={ZWEITER}>
      <Shuffle aria-hidden="true" /> Neu mischen
    </button>
  );

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-ink-muted" aria-live="polite">
        {zustand.fertig ? "Alle Karten angesehen" : `Karte ${zustand.nr + 1} von ${anzahl}`}
      </p>

      {zustand.fertig ? (
        <section className={cn(KARTE, "items-center py-10 text-center", EIN)} aria-labelledby="durch">
          <span
            className="flex size-20 items-center justify-center rounded-full bg-lime text-on-lime shadow-glow-charge"
            aria-hidden="true"
          >
            <PartyPopper className="size-10" />
          </span>
          <h2 id="durch" ref={kopf} tabIndex={-1} className="font-heading text-[32px] leading-none outline-none md:text-[40px]">
            Alle Karten geübt
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={() => aktion({ typ: "zurueck" })} className={cn(ZURUECK, "border border-line")}>
              <ArrowLeft className="size-4" aria-hidden="true" /> Zurück
            </button>
            {mischen}
          </div>
        </section>
      ) : (
        <section className={KARTE} aria-labelledby="wort">
          <FlashcardFlaeche
            karte={karte}
            umgedreht={zustand.umgedreht}
            kopfRef={kopf}
            animationsKey={`${karte.wort}-${zustand.nr}-${zustand.umgedreht}`}
          />
          <div className="flex flex-wrap items-center gap-3">
            {zustand.nr > 0 && (
              <button type="button" onClick={() => aktion({ typ: "zurueck" })} className={ZURUECK}>
                <ArrowLeft className="size-4" aria-hidden="true" /> Zurück
              </button>
            )}
            <button type="button" onClick={() => aktion({ typ: "umdrehen" })} className={ZWEITER}>
              <Repeat2 aria-hidden="true" /> {zustand.umgedreht ? "Vorderseite zeigen" : "Umdrehen"}
            </button>
            <button type="button" onClick={() => aktion({ typ: "weiter" })} className={PRIMAER}>
              {zustand.nr === anzahl - 1 ? "Fertig" : "Nächste Karte"} <ArrowRight aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {!zustand.fertig && <div className="flex">{mischen}</div>}
    </div>
  );
}
