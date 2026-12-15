import Link from "next/link";
import { Dumbbell, MessageCircle } from "lucide-react";

import { GeschafftZeichen } from "@/components/geschafft-zeichen";
import type { EinstiegEintrag } from "@/lib/fachsprache-einstiege";
import { woerterText } from "@/lib/sprachtrainer";
import { cn } from "@/lib/utils";

import { BLOCK_RAND } from "./plan-bausteine";

// Fachsprache am Tagesanfang (SR-84, Acceptance Check ergänzt 27.11.2026;
// Warm-up als „Wörter von heute“ seit SR-109): an Tagen, an denen zu einer
// Live-Lektion ein veröffentlichtes Warm-up gehört, steht es zu Beginn des
// Tages -- seit 11.12.2026 oben in „Flexibel“, vor dem Selbstlernen (Tag und
// Woche; in der Woche als „Sprachtrainer“ mit Hantel und Haken, wie der runde Knopf unten rechts; so zieht sich Name und Symbol durch). Das heutige Warm-up öffnet
// den Sprachtrainer auf dem Reiter „Heute“ (Link kommt fertig aus der Seite),
// andere Tage das Warm-up selbst. Fachsprache-Einheiten alter Form (mit
// Minuten) behalten „Zum Start: Fachsprache“. Nicht im Block: die Blöcke haben
// feste Mindesthöhen (#127, #128), ein 44-px-Ziel passt dort nicht hinein.
// Symbol und Text, kein reines Farbsignal; Ziel mindestens 44 px; Focus-Ring.
// Erledigt (0074/0076): grüner Haken wie bei anderen geschafften Einträgen.

const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

function istWarmup(e: EinstiegEintrag): boolean {
  return e.art === "warmup";
}

/** Zusatz nach dem Namen: Wortzahl beim Warm-up, Minuten bei Einheiten alter Form. */
function zusatz(e: EinstiegEintrag): string {
  if (istWarmup(e)) return e.karten ? ` · ${woerterText(e.karten)}` : "";
  return e.dauerMinuten ? ` · ${e.dauerMinuten} Min` : "";
}

// Der zugängliche Name enthält den sichtbaren Text und den Stand.
function beschriftung(e: EinstiegEintrag, mitTitel: boolean) {
  const stand = e.erledigt ? ", erledigt" : "";
  if (istWarmup(e)) return `Sprachtrainer, Wörter von heute${zusatz(e)}${stand}`;
  return mitTitel
    ? `Zum Start: Fachsprache: ${e.titel}${zusatz(e)}, passend zum Live-Unterricht${stand}`
    : `Zum Start: Fachsprache${zusatz(e)}, ${e.titel}, passend zum Live-Unterricht${stand}`;
}

function Symbol({ e }: { e: EinstiegEintrag }) {
  const Icon = istWarmup(e) ? Dumbbell : MessageCircle;
  return <Icon className="size-4 shrink-0 text-self" aria-hidden="true" />;
}

/** Wochenansicht: ein Eintrag oben in „Flexibel“ (Titel nur bei Einheiten, wenn mehrere an einem Tag). */
export function FachspracheChip({ eintrag, mitTitel }: { eintrag: EinstiegEintrag; mitTitel: boolean }) {
  const text = istWarmup(eintrag) ? "Sprachtrainer" : mitTitel ? `Fachsprache: ${eintrag.titel}` : "Fachsprache";
  return (
    <Link
      href={eintrag.href}
      title={istWarmup(eintrag) ? `Wörter von heute${zusatz(eintrag)}` : eintrag.titel}
      aria-label={beschriftung(eintrag, mitTitel)}
      className={cn(
        "flex min-h-11 min-w-0 items-center gap-2 rounded-xl border border-line px-3 py-2 text-[13px] leading-snug font-semibold transition-[box-shadow] duration-150 hover:shadow-card motion-reduce:transition-none",
        istWarmup(eintrag) && !eintrag.erledigt ? "bg-self-tint" : "bg-card",
        eintrag.erledigt ? "text-ink-muted" : "text-ink",
        FOKUS
      )}
    >
      <Symbol e={eintrag} />
      {/* Eine Zeile, auch mit Haken (15.12.2026: „Wörter des Tages“ brach um, jetzt „Sprachtrainer“). */}
      <span className="min-w-0 flex-1 truncate">{text}</span>
      {eintrag.erledigt && <GeschafftZeichen klein />}
    </Link>
  );
}

/** Tagesansicht und mobil: erste Zeile des Tages, so breit wie die Blöcke. */
export function FachspracheLeiste({ eintrag, gross, mitTitel }: { eintrag: EinstiegEintrag; gross: boolean; mitTitel: boolean }) {
  const rand = gross ? BLOCK_RAND.gross : BLOCK_RAND.klein;
  const name = istWarmup(eintrag) ? "Sprachtrainer" : `Zum Start: ${mitTitel ? `Fachsprache: ${eintrag.titel}` : "Fachsprache"}`;
  return (
    <Link
      href={eintrag.href}
      title={istWarmup(eintrag) ? undefined : eintrag.titel}
      aria-label={beschriftung(eintrag, mitTitel)}
      style={{ marginLeft: rand.links, marginRight: rand.rechts }}
      className={cn(
        "flex min-h-11 min-w-0 items-center gap-2 rounded-xl border border-l-[3px] border-line px-3 py-2 text-[13px] font-semibold transition-[box-shadow] duration-150 hover:shadow-card motion-reduce:transition-none",
        eintrag.erledigt ? "border-l-progress bg-card text-ink-muted" : "border-l-self bg-self-tint text-ink",
        FOKUS
      )}
    >
      <Symbol e={eintrag} />
      <span className="min-w-0 flex-1">
        {name}
        <span className="font-normal text-ink-muted">{zusatz(eintrag)}</span>
      </span>
      {eintrag.erledigt && <GeschafftZeichen wort={gross} klein={!gross} />}
    </Link>
  );
}
