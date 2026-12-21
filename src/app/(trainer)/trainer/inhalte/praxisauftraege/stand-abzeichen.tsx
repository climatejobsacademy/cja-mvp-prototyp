import { Check, CircleAlert, CircleMinus, Circle, Pencil } from "lucide-react";

import type { AufgabenStand } from "@/lib/kontrollschritte";
import { cn } from "@/lib/utils";

// Abzeichen im Trainer-Bereich › Praxisaufträge (Canvas „Praxisaufträge
// pflegen“, Variante A): Status immer mit Symbol und Wort, nie nur Farbe.

export type Ton = "ok" | "entwurf" | "warn" | "neutral" | "rand";

const TON: Record<Ton, string> = {
  ok: "bg-brand-soft text-brand",
  entwurf: "bg-achtung-tint text-coral-text",
  warn: "bg-achtung-tint text-coral-text",
  neutral: "bg-subtle text-ink",
  rand: "border border-line bg-white text-ink",
};

const SYMBOL: Record<Ton, typeof Check> = { ok: Check, entwurf: Pencil, warn: CircleAlert, neutral: Circle, rand: CircleMinus };

export function Abzeichen({ ton, children, klein = false }: { ton: Ton; children: React.ReactNode; klein?: boolean }) {
  const Icon = SYMBOL[ton];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full font-bold whitespace-nowrap",
        klein ? "min-h-7 px-2.5 text-[13px]" : "min-h-8 px-3 text-sm",
        TON[ton],
      )}
    >
      <Icon className="size-3.5" strokeWidth={2.6} aria-hidden="true" />
      {children}
    </span>
  );
}

const STAND: Record<AufgabenStand, { ton: Ton; text: string }> = {
  geprueft: { ton: "ok", text: "Geprüft" },
  entwurf: { ton: "entwurf", text: "Entwurf" },
  keine: { ton: "neutral", text: "Standardliste" },
  ohne_pruefung: { ton: "rand", text: "Ohne Prüfung" },
};

export function StandAbzeichen({ stand }: { stand: AufgabenStand }) {
  const s = STAND[stand];
  return (
    <Abzeichen ton={s.ton} klein>
      {s.text}
    </Abzeichen>
  );
}
