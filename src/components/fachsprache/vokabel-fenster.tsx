"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import { Repeat2, X } from "lucide-react";

import { VorlesenKnopf } from "@/components/fachsprache/vorlesen";
import { vokabelGeoeffnetMelden } from "@/components/lern-ereignis/lern-ereignis";
import type { VokabelOrt } from "@/lib/lern-ereignis";
import type { Vokabel } from "@/lib/vokabeln";

// Vokabelklick (SR-24): Fenster über der Lektion mit Wort, Erklärung in
// einfacher Sprache, Beispielsatz, Bild (falls vorhanden) und Vorlesen. Die
// Lektion bleibt darunter stehen. Schließen per X, Klick daneben oder Esc;
// base-ui setzt den Fokus ins Fenster und danach zurück auf das Wort.
// Beim Öffnen meldet das Fenster „Vokabel geöffnet“ mit Wort-Kennung und Ort,
// ohne Text (SR-24 Ergänzung A, 0092; Evaluation Modul IV).

export function VokabelFenster({ vokabel, ort, onSchliessen }: { vokabel: Vokabel | null; ort: VokabelOrt; onSchliessen: () => void }) {
  const pfad = usePathname();
  const vokabelId = vokabel?.id ?? null;
  useEffect(() => {
    if (vokabelId) vokabelGeoeffnetMelden(vokabelId, ort);
  }, [vokabelId, ort]);

  return (
    <Dialog.Root open={vokabel !== null} onOpenChange={(offen) => !offen && onSchliessen()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-ink/40 data-open:animate-in data-open:fade-in-0 motion-reduce:animate-none" />
        <Dialog.Popup className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-h-[85dvh] max-w-lg flex-col gap-4 overflow-y-auto rounded-karte bg-card p-5 text-ink shadow-card outline-none data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-bottom-4 motion-reduce:animate-none md:top-1/2 md:bottom-auto md:-translate-y-1/2 md:p-6">
          {vokabel && (
            <>
              <div className="flex items-start gap-3">
                <Dialog.Title className="min-w-0 flex-1 text-[22px] leading-tight font-bold">{vokabel.wort}</Dialog.Title>
                <VorlesenKnopf text={vokabel.wort} label={`${vokabel.wort} vorlesen`} />
                <Dialog.Close
                  aria-label="Schließen"
                  className="flex size-11 shrink-0 items-center justify-center rounded-full bg-subtle outline-none hover:bg-brand-tint focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <X className="size-[18px]" aria-hidden="true" />
                </Dialog.Close>
              </div>
              {vokabel.bildUrl && (
                <figure className="flex flex-col gap-1 self-start">
                  {/* eslint-disable-next-line @next/next/no-img-element -- signierter Link, kein next/image */}
                  <img src={vokabel.bildUrl} alt={vokabel.bildAlt ?? ""} className="max-h-48 w-auto rounded-xl object-contain" />
                  {/* Bildquelle (SR-24, ergänzt 03.12.2026) */}
                  {vokabel.bildQuelle && <figcaption className="text-[11px] leading-snug break-words text-ink-muted">{vokabel.bildQuelle}</figcaption>}
                </figure>
              )}
              <Dialog.Description className="text-[17px] leading-relaxed">{vokabel.erklaerung}</Dialog.Description>
              <div className="flex items-start gap-2">
                <p className="min-w-0 flex-1 text-[15px] text-ink-muted italic">„{vokabel.beispiel}“</p>
                <VorlesenKnopf text={vokabel.beispiel} label="Beispielsatz vorlesen" />
              </div>
              {/* SR-24 Ergänzung E: Wort mit den Wörtern des Tages wiederholen; Ziel `vokabel` in der Messung. */}
              <Link
                href={`/fachsprache/sprachtrainer?vokabel=${encodeURIComponent(vokabel.id)}&zurueck=${encodeURIComponent(pfad)}`}
                className="inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-subtle px-4 text-sm font-semibold text-ink outline-none hover:bg-brand-tint hover:text-brand focus-visible:ring-2 focus-visible:ring-brand"
              >
                <Repeat2 className="size-4" aria-hidden="true" /> Im Sprachtrainer wiederholen
              </Link>
            </>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
