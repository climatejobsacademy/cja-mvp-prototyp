import Link from "next/link";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

// Der eine Knopf der Lernenden-Oberfläche.
// - haupt: Lime, höchstens einmal je Ansicht (die eine Hauptaktion)
// - neben: weiß mit Rand
// - text: unterstrichen, für Nebenwege wie „Überspringen“
// Tippfläche immer mindestens 44 px. Farbe kommt nur aus den Tokens.
export type KnopfArt = "haupt" | "neben" | "text";

const BASIS =
  "inline-flex items-center justify-center gap-2 rounded-full text-[17px] font-bold outline-hidden focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-5 [&_svg]:shrink-0";

const ART: Record<KnopfArt, string> = {
  haupt:
    "min-h-13 bg-lime px-6 py-3 text-on-lime transition-[filter] duration-150 hover:brightness-95 disabled:hover:brightness-100 motion-reduce:transition-none",
  neben: "min-h-12 border-[1.5px] border-control bg-white px-6 py-2.5 text-ink hover:bg-subtle disabled:hover:bg-white",
  text: "min-h-11 px-1 text-[16px] text-ink underline underline-offset-4 hover:decoration-2",
};

/** Für Links mit eigenem Verhalten, zum Beispiel mit Klick-Ereignis; sonst Knopf oder KnopfLink nehmen. */
export function knopfStil(art: KnopfArt, breit = false, className?: string) {
  return cn(BASIS, ART[art], breit && "w-full", className);
}

type Gemeinsam = {
  art: KnopfArt;
  /** Volle Breite, zum Beispiel in der Hauptkarte und am Handy */
  breit?: boolean;
};

export function Knopf({ art, breit = false, className, type = "button", ...rest }: Gemeinsam & ComponentProps<"button">) {
  return <button type={type} className={knopfStil(art, breit, className)} {...rest} />;
}

export function KnopfLink({ art, breit = false, className, ...rest }: Gemeinsam & ComponentProps<typeof Link>) {
  return <Link className={knopfStil(art, breit, className)} {...rest} />;
}
