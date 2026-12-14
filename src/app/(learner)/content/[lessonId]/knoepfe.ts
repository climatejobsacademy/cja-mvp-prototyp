// Knopf-Stufen des Lektionslayouts (Hauptknopf lila, Nebenknopf weiß mit Rand).
// Eigene Datei ohne "use client", damit Server- und Client-Komponenten dieselben
// Klassen nutzen.

import { cn } from "@/lib/utils";

const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";
const BASIS =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-[15px] font-bold transition-[background-color] disabled:cursor-not-allowed disabled:opacity-45 [&_svg]:size-[17px] motion-reduce:transition-none";

export const PRIMAER = cn(BASIS, "bg-brand text-white hover:bg-brand/90", FOKUS);
export const SEKUNDAER = cn(BASIS, "border border-border bg-white text-ink hover:bg-subtle", FOKUS);
export { FOKUS };
