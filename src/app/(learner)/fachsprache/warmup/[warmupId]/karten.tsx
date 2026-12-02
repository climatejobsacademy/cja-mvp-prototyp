"use client";

import { useEffect, useReducer, useRef } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, MessageCircle, PartyPopper, Repeat2, RotateCcw } from "lucide-react";

import { KartenBild } from "@/components/fachsprache/karten-bild";
import { VorlesenKnopf } from "@/components/fachsprache/vorlesen";
import { ENTWURF_BANNER } from "@/lib/fachsprache";
import type { SeitenWarmup } from "@/lib/warmup-laden";
import { kartenText } from "@/lib/warmup-laden";
import { KARTEN_START, kartenSchritt, type KartenAktion, type KartenZustand } from "@/lib/warmup-karten";
import { cn } from "@/lib/utils";

import { warmupErledigt } from "./actions";

// Fachsprache-Warm-up als Flashcards (SR-84, ergänzt 02.12.2026): vorne Bild
// (falls vorhanden) und Wort, hinten Erklärung und Beispielsatz, Vorlesen je
// Karte; kein Quiz, keine Sätze. Freiwillig. Der Zustand lebt im
// Browser-State; gespeichert wird nur, dass die Person nach der letzten Karte
// angekommen ist („erledigt“, 0076), keine einzelnen Karten, kein Ergebnis,
// keine competency_evidence (Regel 6). Gestaltung wie die Fachsprache-Einheit
// (einheit.tsx): dieselben Farben, Knöpfe und Abstände, keine neuen Tokens.
// Tastatur, Focus-Ringe, Ziele ab 44 px, motion-reduce.

const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";
const PRIMAER = cn(
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-lime px-5 text-[15px] font-bold text-on-lime transition-[filter] hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-45 [&_svg]:size-[17px] motion-reduce:transition-none",
  FOKUS
);
const ZWEITER = cn(
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-card px-5 text-[15px] font-semibold text-ink hover:bg-subtle [&_svg]:size-[17px]",
  FOKUS
);
const ZURUECK = cn("inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[15px] font-semibold text-ink-muted hover:text-ink", FOKUS);
const KARTE = "flex flex-col gap-6 rounded-karte bg-card p-5 text-ink shadow-card md:p-7";
const EIN = "animate-in fade-in-0 slide-in-from-bottom-2 duration-300 motion-reduce:animate-none";

type Ziel = { href: string; label: string };

export function WarmupKarten({ warmup, zurueck }: { warmup: SeitenWarmup; zurueck: Ziel }) {
  const anzahl = warmup.karten.length;
  const [zustand, aktion] = useReducer((z: KartenZustand, a: KartenAktion) => kartenSchritt(z, a, anzahl), KARTEN_START);

  // Beim Kartenwechsel springt der Fokus auf das Wort der neuen Karte bzw. auf den Abschluss.
  const kopf = useRef<HTMLHeadingElement>(null);
  const erster = useRef(true);
  useEffect(() => {
    if (erster.current) {
      erster.current = false;
      return;
    }
    kopf.current?.focus();
  }, [zustand.nr, zustand.fertig]);

  // Beim ersten Erreichen des Abschlusses „erledigt“ speichern; die Datenbank ignoriert Wiederholungen.
  const gemeldet = useRef(false);
  useEffect(() => {
    if (zustand.fertig && !gemeldet.current) {
      gemeldet.current = true;
      void warmupErledigt(warmup.id);
    }
  }, [zustand.fertig, warmup.id]);

  const karte = warmup.karten[zustand.nr];
  const letzte = zustand.nr === anzahl - 1;

  return (
    <div className="flex flex-col gap-5">
      <Link href={zurueck.href} className={cn("flex min-h-11 w-fit items-center gap-1 rounded-sm text-sm text-ink-muted hover:text-ink", FOKUS)}>
        <ArrowLeft className="size-4" aria-hidden="true" /> {zurueck.label}
      </Link>

      {warmup.entwurf && (
        <div role="note" className="rounded-zeile bg-subtle px-4 py-3 text-[15px] text-ink ring-1 ring-line">
          <p className="font-semibold">{ENTWURF_BANNER}</p>
          {warmup.bilderOhneLink > 0 && (
            <p className="text-ink-muted">
              {warmup.bilderOhneLink === 1 ? "1 Bild fehlt im Speicher und wird nicht gezeigt." : `${warmup.bilderOhneLink} Bilder fehlen im Speicher und werden nicht gezeigt.`}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <span className="inline-flex items-center gap-2 text-sm text-ink-muted">
          <MessageCircle className="size-4 text-self" aria-hidden="true" />
          Zum Start: Fachsprache · {kartenText(anzahl)}
        </span>
        <h1 className="font-heading text-[28px] leading-tight text-ink md:text-[36px]">{warmup.lektion ?? "Warm-up"}</h1>
      </div>

      {/* Fortschritt: Balken und Text, kein reines Farbsignal */}
      <div className="flex flex-col gap-1.5">
        <div className="h-2 overflow-hidden rounded-full bg-progress-track" aria-hidden="true">
          <div
            className="h-full rounded-full bg-lime transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${((zustand.fertig ? anzahl : zustand.nr + 1) / anzahl) * 100}%` }}
          />
        </div>
        <p className="text-sm text-ink-muted" aria-live="polite">
          {zustand.fertig ? "Alle Karten angesehen" : `Karte ${zustand.nr + 1} von ${anzahl}`}
        </p>
      </div>

      {zustand.fertig ? (
        <section className={cn(KARTE, "items-center py-10 text-center", EIN)} aria-labelledby="geschafft">
          <span className="flex size-20 items-center justify-center rounded-full bg-lime text-on-lime shadow-glow-charge" aria-hidden="true">
            <PartyPopper className="size-10" />
          </span>
          <h2 id="geschafft" ref={kopf} tabIndex={-1} className="font-heading text-[36px] leading-none outline-none md:text-[44px]">
            Geschafft!
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={() => aktion({ typ: "nochmal" })} className={cn(ZURUECK, "border border-line")}>
              <RotateCcw className="size-4" aria-hidden="true" /> Nochmal ansehen
            </button>
            <Link href={zurueck.href} className={PRIMAER}>
              {zurueck.label} <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </section>
      ) : (
        <section className={KARTE} aria-labelledby="wort">
          <div
            key={`${zustand.nr}-${zustand.umgedreht}`}
            className={cn("flex min-h-72 flex-col gap-5 rounded-zeile p-5 md:p-6", zustand.umgedreht ? "bg-subtle" : "bg-self-tint", EIN)}
          >
            <p className="text-sm text-ink-muted">{zustand.umgedreht ? "Rückseite" : "Vorderseite"}</p>
            <div className="flex items-center gap-3">
              <h2
                id="wort"
                ref={kopf}
                tabIndex={-1}
                className={cn("flex-1 font-heading leading-tight outline-none", zustand.umgedreht ? "text-[24px] md:text-[28px]" : "text-[32px] md:text-[40px]")}
              >
                {karte.wort}
              </h2>
              <VorlesenKnopf text={karte.wort} label={`Wort vorlesen: ${karte.wort}`} />
            </div>
            {zustand.umgedreht ? (
              <>
                <p className="text-[17px] leading-relaxed">{karte.erklaerung}</p>
                <div className="flex items-start gap-3 rounded-xl bg-white p-4">
                  <p className="flex-1 text-[15px] leading-relaxed italic">„{karte.beispiel}“</p>
                  <VorlesenKnopf text={karte.beispiel} label="Beispiel vorlesen" />
                </div>
              </>
            ) : (
              karte.bild && <KartenBild bild={karte.bild} />
            )}
          </div>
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
              {letzte ? (
                <>
                  Fertig <Check aria-hidden="true" />
                </>
              ) : (
                <>
                  Nächste Karte <ArrowRight aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
