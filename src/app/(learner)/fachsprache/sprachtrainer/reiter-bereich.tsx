"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Printer } from "lucide-react";

import type { FlashcardInhalt } from "@/components/fachsprache/flashcard";
import {
  REITER_INHALT_ID,
  reiterAus,
  reiterHref,
  reiterTabId,
  woerterText,
  type Reiter,
} from "@/lib/sprachtrainer";

import { ReiterLeiste } from "./reiter-leiste";
import { TrainerKarten } from "./trainer-karten";

// Reiter „Heute“, „Diese Woche“, „Modul“ im Sprachtrainer: alle drei Auswahlen
// kommen einmal vom Server, der Wechsel passiert im Browser (vorher baute jeder
// Klick die ganze Seite neu auf, 2 bis 3 Sekunden). Die Adresse ändert sich
// trotzdem (Zurück, Lesezeichen, Druckliste), über die Verlaufs-Schnittstelle
// des Browsers, die Next.js mit useSearchParams verbindet.

export type ReiterInhalt = { ids: string[]; text: string | null };

export function ReiterBereich({
  modulId,
  nowZusatz,
  start,
  karten,
  inhalt,
  heuteWarmups,
  leer,
  alleLeer,
}: {
  modulId: string;
  nowZusatz: string;
  /** Reiter, den der Server für diese Adresse gewählt hat */
  start: Reiter;
  /** Alle Wörter des Moduls je Kennung */
  karten: Record<string, FlashcardInhalt>;
  /** Je Reiter: Reihenfolge (auf dem Server gemischt) und Titelzeile */
  inhalt: Record<Reiter, ReiterInhalt>;
  heuteWarmups: string[];
  leer: Record<Reiter, string>;
  /** Das Modul hat gar keine Wörter */
  alleLeer: string | null;
}) {
  const aus = reiterAus(useSearchParams().get("reiter") ?? undefined);
  const reiter = aus ?? start;
  const aktuell = inhalt[reiter];
  const anzahl = aktuell.ids.length;
  const reihe = useMemo(
    () => aktuell.ids.map((id) => karten[id]).filter(Boolean),
    [aktuell, karten],
  );

  function wahl(r: Reiter) {
    window.history.pushState(
      null,
      "",
      reiterHref(modulId, r, undefined, nowZusatz),
    );
  }

  return (
    <>
      <ReiterLeiste
        modulId={modulId}
        reiter={reiter}
        nowZusatz={nowZusatz}
        onWahl={wahl}
      />
      <div
        id={REITER_INHALT_ID}
        role="tabpanel"
        aria-labelledby={reiterTabId(reiter)}
        className="flex flex-col gap-5"
      >
        <p className="text-[15px] text-ink-muted">
          {aktuell.text ? `${aktuell.text} · ` : ""}
          {woerterText(anzahl)}
        </p>
        {anzahl === 0 ? (
          <p className="text-[15px] text-ink-muted">
            {alleLeer ?? leer[reiter]}
          </p>
        ) : (
          <>
            <Link
              href={reiterHref(modulId, reiter, "liste", nowZusatz)}
              className="inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-subtle px-4 text-sm font-semibold text-ink outline-none hover:bg-brand-tint hover:text-brand focus-visible:ring-2 focus-visible:ring-brand"
            >
              <Printer className="size-4" aria-hidden="true" /> Liste drucken
            </Link>
            <TrainerKarten
              key={reiter}
              karten={reihe}
              erledigtWarmups={reiter === "heute" ? heuteWarmups : []}
            />
          </>
        )}
      </div>
    </>
  );
}
