"use client";

import { usePathname } from "next/navigation";
import { GraduationCap } from "lucide-react";

import { PruefungstrainerLink } from "@/components/lern-ereignis/lern-ereignis";
import { inLektion } from "@/lib/lernhilfen";
import { PRUEFUNGSTRAINER_PFAD, PRUEFUNGSTRAINER_TITEL } from "@/lib/pruefungstrainer";

// Prüfungstrainer als runder Knopf unten rechts (18.12.2026), nicht in
// Lektionen und nicht auf den Fokus-Seiten. Übergang: Der Chat steht seit
// 22.12.2026 im Kopf (SR-107). Dieser Knopf entfällt, sobald der
// Prüfungstrainer auf Home steht (SR-109, SR-118), nicht vorher (SR-108:
// kein Einstieg entfällt, bevor der neue sichtbar ist).
// Abstand: 32 px vom rechten, 28 px vom unteren Rand; mobil 16 px vom rechten
// Rand und 16 px über der unteren Navigation.

export function PruefungstrainerKnopf() {
  const pfad = usePathname();
  if (inLektion(pfad)) return null;
  return (
    <PruefungstrainerLink
      einstieg="leiste"
      href={PRUEFUNGSTRAINER_PFAD}
      aria-label={PRUEFUNGSTRAINER_TITEL}
      className="fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 md:right-8 md:bottom-7"
    >
      <span className="relative flex size-14 items-center justify-center rounded-full bg-self text-white shadow-[0_4px_14px_rgba(27,41,23,0.12)] transition-transform duration-150 hover:scale-105 motion-reduce:transition-none">
        <GraduationCap className="size-6" strokeWidth={2.2} aria-hidden="true" />
      </span>
    </PruefungstrainerLink>
  );
}
