"use client";

import { ImageOff } from "lucide-react";
import { useState, type Ref } from "react";

import { KartenBild } from "@/components/fachsprache/karten-bild";
import { VorlesenKnopf } from "@/components/fachsprache/vorlesen";
import type { SeitenBild } from "@/lib/fachsprache-laden";
import { cn } from "@/lib/utils";

// Eine Flashcard (SR-84 Warm-up, SR-101 Sprachtrainer): vorne Bild (falls
// vorhanden, sonst Hinweis „kein Bild“) und Wort, hinten Erklärung und Beispielsatz, Vorlesen je Karte.
// Dazu die gemeinsamen Klassen der Knöpfe und Karten, damit Warm-up und
// Sprachtrainer gleich aussehen (keine neuen Tokens).

export const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";
export const PRIMAER = cn(
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-lime px-5 text-[15px] font-bold text-on-lime transition-[filter] hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-45 [&_svg]:size-[17px] motion-reduce:transition-none",
  FOKUS
);
export const ZWEITER = cn(
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-card px-5 text-[15px] font-semibold text-ink hover:bg-subtle [&_svg]:size-[17px]",
  FOKUS
);
export const ZURUECK = cn(
  "inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[15px] font-semibold text-ink-muted hover:text-ink",
  FOKUS
);
export const KARTE = "flex flex-col gap-6 rounded-karte bg-card p-5 text-ink shadow-card md:p-7";
export const EIN = "animate-in fade-in-0 slide-in-from-bottom-2 duration-300 motion-reduce:animate-none";

export type FlashcardInhalt = {
  wort: string;
  erklaerung: string;
  beispiel: string;
  bild: SeitenBild | null;
};

export function FlashcardFlaeche({
  karte,
  umgedreht,
  kopfRef,
  animationsKey,
  lesbar = false,
}: {
  karte: FlashcardInhalt;
  umgedreht: boolean;
  /** Fokusziel beim Kartenwechsel (das Wort) */
  kopfRef?: Ref<HTMLHeadingElement>;
  /** Neuer Wert = Einblenden neu starten */
  animationsKey: string;
  /** Neue Lernenden-Oberfläche: Texte ab 16 px und dunkel statt grau (Sprachtrainer) */
  lesbar?: boolean;
}) {
  return (
    <div
      key={animationsKey}
      className={cn("flex min-h-72 flex-col gap-5 rounded-zeile p-5 md:p-6", umgedreht ? "bg-subtle" : "bg-self-tint", EIN)}
    >
      <p className={lesbar ? "text-[16px]" : "text-sm text-ink-muted"}>{umgedreht ? "Rückseite" : "Vorderseite"}</p>
      <div className="flex items-center gap-3">
        <h2
          id="wort"
          ref={kopfRef}
          tabIndex={-1}
          className={cn(
            "flex-1 font-heading leading-tight outline-none",
            lesbar && "min-w-0 hyphens-auto break-words",
            umgedreht ? "text-[24px] md:text-[28px]" : "text-[32px] md:text-[40px]"
          )}
        >
          {karte.wort}
        </h2>
        <VorlesenKnopf text={karte.wort} label={`Wort vorlesen: ${karte.wort}`} />
      </div>
      {umgedreht ? (
        <>
          <p className="text-[17px] leading-relaxed">{karte.erklaerung}</p>
          <div className="flex items-start gap-3 rounded-xl bg-white p-4">
            <p className={cn("flex-1 leading-relaxed italic", lesbar ? "min-w-0 text-[17px] hyphens-auto break-words" : "text-[15px]")}>„{karte.beispiel}“</p>
            <VorlesenKnopf text={karte.beispiel} label="Beispiel vorlesen" />
          </div>
        </>
      ) : (
        <BildOderHinweis key={karte.bild?.url ?? "ohne-bild"} bild={karte.bild} lesbar={lesbar} />
      )}
    </div>
  );
}

// Ohne Bild oder wenn das Bild nicht lädt (z. B. Datei fehlt, Link abgelaufen):
// Hinweis statt Bild (SR-84, SR-101, ergänzt 03.12.2026). Gestaltung nach
// Entscheidung der Produkt-Lead vom 03.12.2026: weiße Fläche wie beim Bild,
// Symbol im Kreis, kurzer Text; nur vorhandene Tokens.
function BildOderHinweis({ bild, lesbar }: { bild: SeitenBild | null; lesbar: boolean }) {
  const [fehler, setFehler] = useState(false);
  if (bild && !fehler) return <KartenBild bild={bild} onFehler={() => setFehler(true)} />;
  return (
    <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-xl bg-white p-4 text-center">
      <span aria-hidden="true" className="inline-flex size-11 items-center justify-center rounded-full bg-self-tint text-self">
        <ImageOff className="size-5" />
      </span>
      <p className={lesbar ? "text-[16px]" : "text-sm text-ink-muted"}>Zu diesem Wort gibt es kein Bild.</p>
    </div>
  );
}
