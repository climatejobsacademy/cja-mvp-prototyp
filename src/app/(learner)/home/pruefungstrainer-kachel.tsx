import { ArrowRight, GraduationCap } from "lucide-react";

import { GeschafftZeichen } from "@/components/geschafft-zeichen";
import { PruefungstrainerLink } from "@/components/lern-ereignis/lern-ereignis";
import { PRUEFUNGSTRAINER_TITEL } from "@/lib/pruefungstrainer";
import { cn } from "@/lib/utils";

// Prüfungstrainer auf Home (SR-118, Canvas 16.12.2026): Kachel unter „Flexibel“
// wie der Sprachtrainer (mintgrün, ohne Rahmen, Doktorhut in Eco Green, Pfeil).
// Sichtbar, sobald die Kohorte den Schalter hat und Fragen im Pool sind, an
// jedem Tag. Mit Runde heute: Haken statt Pfeil.

export type PruefungstrainerEinstieg = { href: string; heuteGeuebt: boolean };

export function PruefungstrainerKachel({ einstieg }: { einstieg: PruefungstrainerEinstieg }) {
  return (
    <PruefungstrainerLink
      einstieg="home"
      href={einstieg.href}
      aria-label={`${PRUEFUNGSTRAINER_TITEL}${einstieg.heuteGeuebt ? ", heute schon geübt, weiter üben" : ", üben"}`}
      className={cn(
        "flex min-h-14 items-center gap-3 rounded-karte bg-self-tint px-5 py-4 text-ink outline-none transition-[box-shadow] duration-150 hover:shadow-card focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 motion-reduce:transition-none min-[960px]:flex-1"
      )}
    >
      <GraduationCap className="size-[22px] flex-none text-self" aria-hidden="true" />
      <span className="min-w-0 flex-1 text-[17px] leading-snug font-bold">{PRUEFUNGSTRAINER_TITEL}</span>
      {einstieg.heuteGeuebt ? (
        <GeschafftZeichen />
      ) : (
        <ArrowRight className="size-[17px] flex-none text-ink-muted" aria-hidden="true" />
      )}
    </PruefungstrainerLink>
  );
}
