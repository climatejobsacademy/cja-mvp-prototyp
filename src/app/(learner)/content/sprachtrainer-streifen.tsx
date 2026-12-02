import Link from "next/link";
import { ArrowRight, Dumbbell, Printer } from "lucide-react";

import { sprachtrainerHref, woerterText } from "@/lib/sprachtrainer";

// Programmseite: Einstieg „Sprachtrainer“ des gewählten Moduls (SR-101) als
// farbiger Streifen unten in der Modul-Karte (TrackingKarte), damit er sichtbar
// zum Modul gehört und beim Öffnen der Seite gut erkennbar ist (Entscheidung
// Produkt-Lead 02.12.2026, Variante „Streifen in der Modul-Karte“). Nur, wenn
// das Modul mindestens ein veröffentlichtes Warm-up mit Wörtern hat; die Seite
// prüft das vorher.

export function SprachtrainerStreifen({ modulId, woerter }: { modulId: string; woerter: number }) {
  return (
    <div className="flex flex-col gap-3 rounded-zeile bg-self-tint p-4 text-ink sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-lime text-on-lime" aria-hidden="true">
          <Dumbbell className="size-5" />
        </span>
        <div className="flex flex-col">
          <h3 className="text-[17px] font-bold">Sprachtrainer</h3>
          <p className="text-sm text-ink-muted">Fachwörter des Moduls üben · {woerterText(woerter)}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link
          href={sprachtrainerHref(modulId)}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-lime px-5 text-[15px] font-bold text-on-lime outline-none hover:brightness-95 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
        >
          Üben <ArrowRight className="size-[17px]" aria-hidden="true" />
        </Link>
        <Link
          href={sprachtrainerHref(modulId, { art: "alle" }, "liste")}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-card px-4 text-sm font-semibold text-ink outline-none hover:bg-subtle focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
        >
          <Printer className="size-4" aria-hidden="true" /> Liste drucken
        </Link>
      </div>
    </div>
  );
}
