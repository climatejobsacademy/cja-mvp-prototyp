import { Check, ClipboardCheck, Hammer, ListOrdered, Lock, Search, Star, UserCheck, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

// Level-Karte auf der Coral-Anker-Karte (die Produktleitung, Praxis
// spielerischer): sechs Stationen mit Symbol, verbunden durch eine Linie wie
// "Dein Weg" -- geschafft Dunkelgrün mit Häkchen, aktuell Lime, kommend hell
// mit Schloss; rechts "2 von 6" als Text. Kein Ring: Kreise stehen nur für
// Kompetenzen, die Stationen selbst sind schon die Ablauf-Anzeige
// (Regel in fortschritts-ring.tsx, Produkt-Lead 09.12.2026). Schrift dunkel auf Coral.

/** Symbol je Phase, auch für den Rückblick in Bewerten (SR-64). */
export const PHASEN_SYMBOL: Record<string, LucideIcon> = {
  informieren: Search,
  planen: ListOrdered,
  entscheiden: UserCheck,
  ausfuehren: Hammer,
  kontrollieren: ClipboardCheck,
  bewerten: Star,
};

/**
 * `hell`: Variante auf weißer Karte,
 * gleiche Stationen, Farben passend zu den übrigen Karten. Mit `onPhase`
 * sind erledigte Stationen und die aktuelle antippbar.
 */
export function PhasenAnzeige({
  phasen,
  aktuell,
  hell,
  onPhase,
  angezeigt,
}: {
  phasen: { id: string; name: string }[];
  aktuell: number;
  hell?: boolean;
  onPhase?: (id: string) => void;
  /** Phase, die gerade auf dem Bildschirm steht (kann vor der aktuellen liegen) */
  angezeigt?: string;
}) {
  // aktuell = phasen.length: alle Phasen geschafft (nach dem Rückblick, SR-64).
  const label =
    aktuell >= phasen.length
      ? `Alle ${phasen.length} Phasen erledigt`
      : `Phase ${aktuell + 1} von ${phasen.length}: ${phasen[aktuell]?.name ?? ""}, ${aktuell} erledigt`;
  return (
    <div className="flex items-start gap-4">
      <ol aria-label={label} className="grid min-w-0 flex-1 grid-cols-6 items-start">
        {phasen.map((p, i) => {
          const Icon = PHASEN_SYMBOL[p.id] ?? Star;
          const geschafft = i < aktuell;
          const jetzt = i === aktuell;
          return (
            <li key={p.id} className="flex flex-col items-center gap-1.5" aria-current={jetzt ? "step" : undefined}>
              <div className="flex w-full items-center">
                <span className={cn("h-0.5 flex-1", i === 0 ? "bg-transparent" : i <= aktuell ? "bg-ink" : hell ? "bg-line" : "bg-white/70")} />
                <StationKnopf
                  aktiv={!!onPhase && (geschafft || jetzt)}
                  onClick={() => onPhase?.(p.id)}
                  label={`${p.name}${geschafft ? ", erledigt" : jetzt ? ", jetzt" : ""}${angezeigt === p.id ? ", angezeigt" : ""}`}
                  className={cn(
                    // Alle Stationen gleich groß; die aktuelle nur über Farbe + Glow.
                    "relative flex size-10 flex-none items-center justify-center rounded-full",
                    jetzt && "bg-lime text-on-lime shadow-glow-charge-sm",
                    angezeigt === p.id && !jetzt && "ring-2 ring-ink ring-offset-2",
                    geschafft && "bg-ink text-white",
                    !geschafft && !jetzt && (hell ? "bg-subtle text-ink/50" : "bg-white/55 text-ink/60")
                  )}
                >
                  {geschafft ? (
                    <Check className="size-4" strokeWidth={3} aria-hidden="true" />
                  ) : (
                    <Icon className="size-[18px]" aria-hidden="true" />
                  )}
                  {!geschafft && !jetzt && (
                    <span
                      className={cn(
                        "absolute -right-0.5 -bottom-0.5 flex size-4 items-center justify-center rounded-full",
                        hell ? "bg-white shadow-sm" : "bg-white"
                      )}
                    >
                      <Lock className="size-2.5 text-ink/60" aria-hidden="true" />
                    </span>
                  )}
                </StationKnopf>
                <span
                  className={cn(
                    "h-0.5 flex-1",
                    i === phasen.length - 1 ? "bg-transparent" : i < aktuell ? "bg-ink" : hell ? "bg-line" : "bg-white/70"
                  )}
                />
              </div>
              <span className={cn("hidden truncate text-xs sm:block", jetzt ? "font-bold" : "font-medium")}>
                {p.name}
                <span className="sr-only">{geschafft ? " (erledigt)" : jetzt ? " (jetzt)" : " (kommt noch)"}</span>
              </span>
            </li>
          );
        })}
      </ol>
      <span className="flex h-10 flex-none items-center text-[13px] font-bold whitespace-nowrap tabular-nums" aria-hidden="true">
        {Math.min(aktuell, phasen.length)} von {phasen.length}
      </span>
    </div>
  );
}

/** Station als Knopf, wenn antippbar, sonst als reine Anzeige. */
function StationKnopf({
  aktiv,
  onClick,
  label,
  className,
  children,
}: {
  aktiv: boolean;
  onClick: () => void;
  label: string;
  className: string;
  children: React.ReactNode;
}) {
  if (!aktiv) return <span className={className}>{children}</span>;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(className, "cursor-pointer outline-none transition-transform hover:scale-110 hover:ring-2 hover:ring-ink/50 hover:ring-offset-2 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2")}
    >
      {children}
    </button>
  );
}
