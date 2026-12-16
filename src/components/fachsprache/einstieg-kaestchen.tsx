import Link from "next/link";
import { ArrowRight, Dumbbell, MessageCircle } from "lucide-react";

import { GeschafftZeichen } from "@/components/geschafft-zeichen";

import type { EinstiegEintrag } from "@/lib/fachsprache-einstiege";
import { woerterText, woerterVonHeute } from "@/lib/sprachtrainer";
import { cn } from "@/lib/utils";

// Home, Kachel unter „Flexibel“ (SR-109, löst „Zum Start: Fachsprache“ ab):
// das freiwillige Warm-up als „Wörter von heute“ in der Optik des
// Sprachtrainers (seit 16.12.2026 als Kachel unter „Flexibel“: Hantel, Titel,
// Pfeil; Wortzahl nur für Screenreader); erledigt mit Haken. Mehrere Warm-ups eines Tages
// ergeben eine Karte; „Üben“ öffnet den Sprachtrainer auf dem Reiter „Heute“.
// Fachsprache-Einheiten alter Form (vor Modul IV, mit Minuten) stehen darunter
// mit ihrem Titel. Ohne Einträge (Schalter aus, Entwurf, Tag ohne Live-Lektion)
// entsteht nichts. Nur Links, kein Tracking (Regel 6). Ziele mindestens 44 px,
// Text und Symbol statt reinem Farbsignal.

const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";
// Kachel unter „Flexibel“ (Canvas Prüfungstrainer, 16.12.2026): mintgrün ohne
// Rahmen, Hantel in Eco Green ohne Kreis, nur der Titel, Pfeil statt „Üben“.
const KACHEL =
  "flex min-h-14 flex-1 items-center gap-3 rounded-karte bg-self-tint px-5 py-4 text-ink transition-[box-shadow] duration-150 hover:shadow-card motion-reduce:transition-none";
const KARTE =
  "flex min-h-11 items-center gap-3 rounded-karte p-4 text-ink shadow-card transition-[box-shadow] duration-150 hover:shadow-lg motion-reduce:transition-none md:px-5";

export function WoerterVonHeute({ einheiten }: { einheiten: EinstiegEintrag[] }) {
  const { warmup, einheiten: alte } = woerterVonHeute(einheiten);
  if (!warmup && alte.length === 0) return null;
  return (
    <ul className="flex flex-col gap-3 min-[960px]:flex-1">
      {warmup && (
        <li className="flex min-[960px]:flex-1">
          <Link
            href={warmup.href}
            aria-label={`Sprachtrainer, Wörter von heute, ${woerterText(warmup.woerter)}${warmup.erledigt ? ", erledigt" : ", üben"}`}
            className={cn(KACHEL, FOKUS)}
          >
            <Dumbbell className="size-[22px] flex-none text-self" aria-hidden="true" />
            <span className="min-w-0 flex-1 text-[17px] leading-snug font-bold">Sprachtrainer</span>
            {warmup.erledigt ? (
              <GeschafftZeichen />
            ) : (
              <ArrowRight className="size-[17px] flex-none text-ink-muted" aria-hidden="true" />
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
