import Link from "next/link";
import { ArrowRight, Dumbbell, MessageCircle, Printer } from "lucide-react";

import { GeschafftZeichen } from "@/components/geschafft-zeichen";

import type { EinstiegEintrag } from "@/lib/fachsprache-einstiege";
import { woerterText, woerterVonHeute } from "@/lib/sprachtrainer";
import { cn } from "@/lib/utils";

// Home, erste Karte in „Dein Tag“ (SR-109, löst „Zum Start: Fachsprache“ ab):
// das freiwillige Warm-up als „Wörter von heute“ in der Optik des
// Sprachtrainers (Hantel im Lime-Kreis, mintgrüne Fläche), mit Wortzahl und
// „Üben“; erledigt mit Haken und Wort „Geschafft“. Mehrere Warm-ups eines Tages
// ergeben eine Karte; „Üben“ öffnet den Sprachtrainer auf dem Reiter „Heute“.
// Fachsprache-Einheiten alter Form (vor Modul IV, mit Minuten) stehen darunter
// mit ihrem Titel. Ohne Einträge (Schalter aus, Entwurf, Tag ohne Live-Lektion)
// entsteht nichts. Nur Links, kein Tracking (Regel 6). Ziele mindestens 44 px,
// Text und Symbol statt reinem Farbsignal.

const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";
const KARTE =
  "flex min-h-11 items-center gap-3 rounded-karte p-4 text-ink shadow-card transition-[box-shadow] duration-150 hover:shadow-lg motion-reduce:transition-none md:px-5";

export function WoerterVonHeute({ einheiten }: { einheiten: EinstiegEintrag[] }) {
  const { warmup, einheiten: alte } = woerterVonHeute(einheiten);
  if (!warmup && alte.length === 0) return null;
  return (
    <ul className="flex flex-col gap-3">
      {warmup && (
        <li>
          <Link
            href={warmup.href}
            aria-label={`Wörter von heute, Warm-up, ${woerterText(warmup.woerter)}${warmup.erledigt ? ", geschafft" : ", üben"}`}
            className={cn(KARTE, "bg-self-tint", FOKUS)}
          >
            <span aria-hidden="true" className="flex size-11 flex-none items-center justify-center rounded-full bg-lime text-on-lime">
              <Dumbbell className="size-5" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[17px] leading-snug font-bold">Wörter von heute</span>
              <span className="text-sm text-ink-muted">Warm-up · {woerterText(warmup.woerter)}</span>
            </span>
            {warmup.erledigt ? (
              <GeschafftZeichen wort />
            ) : (
              <span aria-hidden="true" className="inline-flex min-h-11 flex-none items-center gap-1.5 rounded-full bg-lime px-5 text-[15px] font-bold text-on-lime">
                Üben <ArrowRight className="size-4" />
              </span>
            )}
          </Link>
        </li>
      )}
      {alte.map((e) => (
        <li key={e.einheitId}>
          <Link href={e.href} className={cn(KARTE, "bg-card", FOKUS)}>
            <span aria-hidden="true" className="flex size-10 flex-none items-center justify-center rounded-full bg-self-tint text-self">
              <MessageCircle className="size-5" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-sm text-ink-muted">Fachsprache zu heute{e.dauerMinuten ? ` · ${e.dauerMinuten} Min` : ""}</span>
              <span className="text-[17px] leading-snug font-semibold">{e.titel}</span>
            </span>
            {e.erledigt ? (
              <GeschafftZeichen wort />
            ) : (
              <span className="inline-flex flex-none items-center gap-1 text-[15px] font-semibold text-brand">
                Öffnen <ArrowRight className="size-4" aria-hidden="true" />
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * Freier Tag (SR-109): Einladung, die Wörter dieser Woche zu wiederholen --
 * öffnet den Sprachtrainer auf dem Reiter „Diese Woche“, daneben die
 * Druckliste. Die Seite zeigt sie nur, wenn die Woche Wörter hat.
 */
export function WochenWoerter({ href, listeHref }: { href: string; listeHref: string }) {
  return (
    <div className="flex flex-col gap-3 rounded-karte bg-self-tint p-4 text-ink shadow-card sm:flex-row sm:items-center sm:justify-between md:px-5">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="flex size-11 flex-none items-center justify-center rounded-full bg-lime text-on-lime">
          <Dumbbell className="size-5" />
        </span>
        <p className="text-[17px] leading-snug font-bold">Wiederhole die Wörter dieser Woche</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={href} className={cn("inline-flex min-h-11 items-center gap-1.5 rounded-full bg-lime px-5 text-[15px] font-bold text-on-lime hover:brightness-95", FOKUS)}>
          Üben <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
        <Link
          href={listeHref}
          className={cn("inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-subtle", FOKUS)}
        >
          <Printer className="size-4" aria-hidden="true" /> Liste drucken
        </Link>
      </div>
    </div>
  );
}
