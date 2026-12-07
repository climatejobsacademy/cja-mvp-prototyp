"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";

// Kompetenzseite (SR-62), Entscheidung Geschäftsführung 2026-10-12: die Details einer
// Kompetenz fahren wie die Modul-Inhalte ("Inhalte ansehen") auf der Programmseite als Panel
// von rechts herein (mobil volle Breite), die Übersicht bleibt dahinter.
// Schließen per X, Klick daneben oder Esc (base-ui Dialog: Fokus ins Panel).
// Seit 07.12.2026 im Look des Inhalte-Panels: lila Kopf mit Titel und weißem Balken.
// ?kompetenz=… in der Adresse öffnet es -- so verlinkt Home direkt; beim
// Schließen fällt der Parameter weg.

export function KompetenzPanel({
  ueberzeile,
  titel,
  erreicht,
  gesamt,
  schliessenHref,
  children,
}: {
  /** z. B. "Kompetenz" */
  ueberzeile: string;
  /** Name der Kompetenz */
  titel: string;
  /** erreichte Kompetenzschritte */
  erreicht: number;
  gesamt: number;
  /** Adresse der Übersicht ohne ?kompetenz=… */
  schliessenHref: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const [offen, setOffen] = useState(true);
  return (
    <Dialog.Root
      open={offen}
      onOpenChange={(neu) => {
        setOffen(neu);
        if (!neu) router.replace(schliessenHref, { scroll: false });
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-ink/30 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 motion-reduce:animate-none" />
        <Dialog.Popup
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[680px] flex-col overflow-y-auto bg-page text-ink shadow-card outline-none data-open:animate-in data-open:slide-in-from-right data-closed:animate-out data-closed:slide-out-to-right motion-reduce:animate-none"
        >
          <div className="flex flex-col gap-4 bg-anchor-brand px-5 pt-5 pb-6 text-white md:px-8 md:pt-7 md:pb-7">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 flex-col gap-1.5">
                <span className="text-xs font-semibold tracking-[0.08em] text-white/85 uppercase">{ueberzeile}</span>
                <Dialog.Title className="text-[22px] leading-tight font-bold hyphens-auto break-words md:text-[26px]">{titel}</Dialog.Title>
              </div>
              <Dialog.Close
                aria-label="Schließen"
                className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/15 outline-none hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white"
              >
                <X className="size-5" aria-hidden="true" />
              </Dialog.Close>
            </div>
            {gesamt > 0 && (
              <div className="flex flex-col gap-2">
                <span aria-hidden="true" className="block h-1.5 w-full overflow-hidden rounded-full bg-white/25">
                  <span className="block h-full rounded-full bg-white" style={{ width: `${Math.round((erreicht / gesamt) * 100)}%` }} />
                </span>
                <span className="text-[13px] text-white tabular-nums">
                  {erreicht} von {gesamt} Kompetenzschritten erreicht
                </span>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-5 px-4 pt-6 pb-12 md:px-8">{children}</div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
