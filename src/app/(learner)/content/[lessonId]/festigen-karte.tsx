import Link from "next/link";
import { ArrowRight, BookOpen, Check } from "lucide-react";

import type { FestigenUeberblick } from "@/lib/queries/festigen";
import { cn } from "@/lib/utils";

// Karte „Wissen festigen“ unter der Termin-Karte der Live-Lektion (Produkt-Lead
// 09.12.2026): die zugehörige Selbstlern-Lektion prominent, mit eigenem Knopf.
// Rangfolge: „Beitreten“ (Lime auf dem lila Anker) bleibt die Hauptaktion; der
// lila Knopf auf weißer Karte ist die zweite, klar sichtbare Aktion.

const STAND: Record<FestigenUeberblick["status"], { text: string; knopf: string }> = {
  offen: { text: "Noch offen", knopf: "Lektion starten" },
  "in Bearbeitung": { text: "Angefangen", knopf: "Weiterlernen" },
  abgeschlossen: { text: "Abgeschlossen", knopf: "Nochmal ansehen" },
};

export function FestigenKarte({ href, titel, ueberblick }: { href: string; titel: string; ueberblick: FestigenUeberblick }) {
  const stand = STAND[ueberblick.status];
  const fertig = ueberblick.status === "abgeschlossen";
  return (
    <section aria-labelledby="festigen-titel" className="flex flex-col gap-4 rounded-karte bg-card p-5 shadow-card md:flex-row md:items-center md:gap-6 md:p-6">
      <span className="flex size-12 flex-none items-center justify-center rounded-2xl bg-self-tint text-self" aria-hidden="true">
        <BookOpen className="size-6" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-sm font-semibold text-self">Wissen festigen · Selbstlernen</span>
        <h2 id="festigen-titel" className="text-[19px] leading-snug font-semibold text-ink md:text-[21px]">
          {titel}
        </h2>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] text-ink-muted">
          {ueberblick.inhalt && <span>{ueberblick.inhalt}</span>}
          {ueberblick.inhalt && <span aria-hidden="true">·</span>}
          <span className={cn("inline-flex items-center gap-1 font-semibold", fertig ? "text-progress" : "text-ink")}>
            {fertig && <Check className="size-4" strokeWidth={3} aria-hidden="true" />}
            {stand.text}
          </span>
        </p>
      </div>
      <Link
        href={href}
        className="inline-flex min-h-12 flex-none items-center justify-center gap-2 self-start rounded-full bg-brand px-6 text-[15px] font-bold text-white outline-none transition-[background-color] hover:bg-brand/90 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 motion-reduce:transition-none md:self-center"
      >
        {stand.knopf}
        <ArrowRight className="size-[17px]" aria-hidden="true" />
        <span className="sr-only">: {titel}</span>
      </Link>
    </section>
  );
}
