import Link from "next/link";
import { ArrowRight, Dumbbell, Printer } from "lucide-react";

import { sprachtrainerHref, woerterText } from "@/lib/sprachtrainer";

// Programmseite: Einstieg „Sprachtrainer“ des gewählten Moduls (SR-101,
// Wunsch Produkt-Lead 02.12.2026: direkt unter der Modul-Karte, gut
// erkennbar, nicht erst im Seitenpanel). Nur, wenn das Modul mindestens ein
// veröffentlichtes Warm-up mit Wörtern hat; die Seite prüft das vorher.

export function SprachtrainerKarte({ modulId, woerter }: { modulId: string; woerter: number }) {
  return (
    <section
      aria-labelledby="sprachtrainer-titel"
      className="flex flex-col gap-4 rounded-karte bg-self-tint p-5 text-ink shadow-card md:flex-row md:items-center md:justify-between md:p-7"
    >
      <div className="flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-lime text-on-lime" aria-hidden="true">
          <Dumbbell className="size-6" />
        </span>
        <div className="flex flex-col gap-1">
          <h2 id="sprachtrainer-titel" className="text-xl font-bold">
            Sprachtrainer
          </h2>
          <p className="text-[15px]">Übe die Fachwörter dieses Moduls als Karten, nach Woche oder Tag, oder drucke sie als Liste.</p>
          <p className="text-sm text-ink-muted">{woerterText(woerter)}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <Link
          href={sprachtrainerHref(modulId)}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-lime px-5 text-[15px] font-bold text-on-lime outline-none hover:brightness-95 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
        >
          Üben <ArrowRight className="size-[17px]" aria-hidden="true" />
        </Link>
        <Link
          href={sprachtrainerHref(modulId, { art: "alle" }, "liste")}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-card px-5 text-[15px] font-semibold text-ink outline-none hover:bg-subtle focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
        >
          <Printer className="size-[17px]" aria-hidden="true" /> Liste drucken
        </Link>
      </div>
    </section>
  );
}
