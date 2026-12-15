"use client";

import Link from "next/link";
import { useRef, type KeyboardEvent } from "react";

import { REITER, REITER_INHALT_ID, REITER_NAME, reiterHref, reiterTabId, type Reiter } from "@/lib/sprachtrainer";
import { cn } from "@/lib/utils";

// Reiter des Sprachtrainers (SR-110): „Heute“, „Diese Woche“, „Modul“ als
// Tab-Leiste. Jeder Reiter ist ein Link (der Reiter steht in der Adresse,
// Zurück im Browser funktioniert, die Druckliste zeigt dieselbe Auswahl).
// Tastatur: Tab springt in die Leiste auf den gewählten Reiter, Pfeiltasten,
// Pos1 und Ende wechseln den Fokus, Enter oder Leertaste öffnet. Nicht im Druck.

export function ReiterLeiste({
  modulId,
  reiter,
  ansicht,
  nowZusatz = "",
  onWahl,
}: {
  modulId: string;
  reiter: Reiter | null;
  ansicht?: "liste";
  nowZusatz?: string;
  /** Reiterwechsel im Browser ohne Serveraufruf (nur Sprachtrainer); ohne: normale Navigation */
  onWahl?: (reiter: Reiter) => void;
}) {
  const refs = useRef<(HTMLAnchorElement | null)[]>([]);
  const fokusbar = reiter ? REITER.indexOf(reiter) : 0;

  function taste(e: KeyboardEvent<HTMLAnchorElement>, i: number) {
    const ziel =
      e.key === "ArrowRight" ? (i + 1) % REITER.length
      : e.key === "ArrowLeft" ? (i - 1 + REITER.length) % REITER.length
      : e.key === "Home" ? 0
      : e.key === "End" ? REITER.length - 1
      : null;
    if (ziel !== null) {
      e.preventDefault();
      refs.current[ziel]?.focus();
    } else if (e.key === " ") {
      e.preventDefault();
      e.currentTarget.click();
    }
  }

  return (
    <div role="tablist" aria-label="Welche Wörter?" className="flex w-fit gap-1 rounded-full bg-subtle p-1 print:hidden">
      {REITER.map((r, i) => {
        const aktiv = r === reiter;
        return (
          <Link
            key={r}
            ref={(el) => {
              refs.current[i] = el;
            }}
            id={reiterTabId(r)}
            role="tab"
            aria-selected={aktiv}
            aria-controls={REITER_INHALT_ID}
            tabIndex={i === fokusbar ? 0 : -1}
            href={reiterHref(modulId, r, ansicht, nowZusatz)}
            onKeyDown={(e) => taste(e, i)}
            onClick={(e) => {
              if (!onWahl || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              onWahl(r);
            }}
            className={cn(
              "inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2",
              aktiv ? "bg-brand text-white" : "text-ink hover:bg-brand-tint hover:text-brand"
            )}
          >
            {REITER_NAME[r]}
          </Link>
        );
      })}
    </div>
  );
}
