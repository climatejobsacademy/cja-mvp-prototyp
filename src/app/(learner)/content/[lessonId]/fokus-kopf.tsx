"use client";

// Kopf der Fokus-Seiten (Lektionslayout 08.12.2026): kein Seitenkopf der App.
// Links „×“ zurück in die Lektion (nicht ins Panel), Mitte „Tätigkeit · x von y“,
// rechts das Listen-Icon, das das Panel der Tätigkeit öffnet.

import Link from "next/link";
import { ListChecks, X } from "lucide-react";

import { cn } from "@/lib/utils";

import { FOKUS } from "./knoepfe";
import type { PanelDaten } from "./lektion-daten";
import { TaetigkeitPanel, usePanel } from "./taetigkeit-panel";

const RUND = cn("flex size-11 shrink-0 items-center justify-center rounded-full text-ink hover:bg-subtle", FOKUS);

export function FokusKopf({ lessonId, mitte, panel }: { lessonId: string; mitte: string; panel?: PanelDaten }) {
  const { offen, oeffnen, setzen, verlassen } = usePanel();
  return (
    <header className="flex items-center justify-between gap-2">
      <Link href={`/content/${lessonId}`} aria-label="Zurück zur Lektion" className={RUND}>
        <X className="size-6" aria-hidden="true" />
      </Link>
      <p className="min-w-0 truncate text-center text-[14px] font-semibold text-ink-muted">{mitte}</p>
      {panel ? (
        <>
          <button type="button" onClick={oeffnen} aria-label="Liste öffnen" aria-haspopup="dialog" className={RUND}>
            <ListChecks className="size-6" aria-hidden="true" />
          </button>
          <TaetigkeitPanel panel={panel} offen={offen} onOffenChange={setzen} onWeg={verlassen} />
        </>
      ) : (
        <span className="size-11 shrink-0" aria-hidden="true" />
      )}
    </header>
  );
}
