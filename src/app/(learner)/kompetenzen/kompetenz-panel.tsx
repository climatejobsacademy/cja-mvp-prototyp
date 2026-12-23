"use client";

import { MarkierterText, VokabelBereich, VokabelPlatz } from "@/components/fachsprache/vokabel-bereich";
import type { Vokabel } from "@/lib/vokabeln";
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";

import { Ring } from "@/components/fortschritts-ring";
import { UMBRUCH } from "@/components/lernen/text";
import { cn } from "@/lib/utils";

// Kompetenzseite (SR-62), Entscheidung Geschäftsführung 2026-10-12: die Details einer
// Kompetenz fahren wie die Modul-Inhalte ("Inhalte ansehen") auf der Programmseite als Panel
// von rechts herein (mobil volle Breite), die Übersicht bleibt dahinter.
// Schließen per X, Klick daneben oder Esc (base-ui Dialog: Fokus ins Panel).
// Weißer Kopf wie bei den Listen der Lektion (22.12.2026); die lila Fläche bleibt auf der Seite dahinter.
// ?kompetenz=… in der Adresse öffnet es -- so verlinkt Home direkt; beim
// Schließen fällt der Parameter weg.

export function KompetenzPanel({
  ueberzeile,
  titel,
  prozent,
  erreicht,
  gesamt,
  schliessenHref,
  vokabeln = [],
  children,
}: {
  /** z. B. "Kompetenz" */
  ueberzeile: string;
  /** Name der Kompetenz */
  titel: string;
  /** Anteil wie in der Liste und auf Home: angefangene Schritte zählen mit (SR-63) */
  prozent: number;
  /** erreichte Kompetenzschritte */
  erreicht: number;
  gesamt: number;
  /** Adresse der Übersicht ohne ?kompetenz=… */
  schliessenHref: string;
  /** Fachwörter des Programms (SR-24 Ergänzung F) */
  vokabeln?: Vokabel[];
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
          <VokabelBereich vokabeln={vokabeln} ort="kompetenz">
          <VokabelPlatz>
          <div className="flex flex-col gap-3 border-b border-line bg-card px-4 pt-4 pb-5 md:px-8 md:pt-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 flex-col gap-1 pt-2">
                <span className="text-[16px]">{ueberzeile}</span>
                <Dialog.Title className={cn(UMBRUCH, "font-heading text-[26px] leading-tight text-balance")}>
                  <MarkierterText text={titel} ort="kompetenz" />
                </Dialog.Title>
              </div>
              <Dialog.Close
                aria-label="Schließen"
                className="flex size-11 shrink-0 items-center justify-center rounded-full outline-none hover:bg-subtle focus-visible:ring-2 focus-visible:ring-brand"
              >
                <X className="size-6" aria-hidden="true" />
              </Dialog.Close>
            </div>
            {gesamt > 0 && (
              // Kompetenz-Fortschritt = Kreis (Regel in fortschritts-ring.tsx)
              <div className="flex items-center gap-4">
                <Ring prozent={prozent} groesse={64} />
                <span className="text-[17px] leading-snug">
                  <span className="sr-only">{prozent} Prozent, </span>
                  {erreicht} von {gesamt} Kompetenzschritten erreicht
                </span>
              </div>
            )}
          </div>
          </VokabelPlatz>
          <div className="flex flex-col gap-5 px-4 pt-5 pb-12 md:px-8">{children}</div>
          </VokabelBereich>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
