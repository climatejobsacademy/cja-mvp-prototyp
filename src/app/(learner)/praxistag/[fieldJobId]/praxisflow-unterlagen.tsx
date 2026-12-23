"use client";

import { useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { ArrowLeft, ClipboardList, FileCheck2, FolderOpen, Library, PencilRuler, X, type LucideIcon } from "lucide-react";

import { Knopf } from "@/components/lernen/knopf";
import { Titel } from "@/components/lernen/text";
import { Liste, ZEILE_ANTIPPBAR, ZEILE_STIL, Zeile, ZeileInhalt } from "@/components/lernen/zeile";
import { FOKUS } from "@/components/praxisflow/stile";
import type { PraxisDateiArt } from "@/lib/database.types";
import type { PraxisDatei } from "@/lib/praxisflow-shared";
import { cn } from "@/lib/utils";

import { DateiAktionen, hatVorschau, istBild } from "./praxisflow-dateien";

// „Unterlagen“ im Praxisauftrag (SR-88): ein Knopf statt vier Kacheln. Das
// Fenster zeigt zuerst die vier Fächer, ein Tipp darauf die Dateien selbst.

const FAECHER: { id: PraxisDateiArt; titel: string; icon: LucideIcon; leer: string }[] = [
  { id: "auftrag", titel: "Auftrag", icon: ClipboardList, leer: "Kommt beim Informieren" },
  { id: "hilfe", titel: "Hilfen", icon: Library, leer: "Noch keine Dateien" },
  { id: "plan", titel: "Pläne", icon: PencilRuler, leer: "Kommen beim Planen" },
  { id: "protokoll", titel: "Protokoll", icon: FileCheck2, leer: "Kommt beim Kontrollieren" },
];

const RUND = cn("flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-subtle", FOKUS);

export function Unterlagen({ dateien, mitProtokoll, onGeoeffnet }: { dateien: PraxisDatei[]; mitProtokoll: boolean; onGeoeffnet: (art: PraxisDateiArt) => void }) {
  const [fach, setFach] = useState<PraxisDateiArt | null>(null);
  const [gewaehlt, setGewaehlt] = useState(0);
  const faecher = FAECHER.filter((x) => x.id !== "protokoll" || mitProtokoll);
  const offenesFach = faecher.find((x) => x.id === fach);
  const imFach = dateien.filter((d) => d.art === fach);
  const datei = imFach[Math.min(gewaehlt, imFach.length - 1)];

  return (
    <Dialog.Root onOpenChange={(offen) => offen && setFach(null)}>
      <Dialog.Trigger render={<Knopf art="text" />}>
        <FolderOpen className="max-md:hidden" aria-hidden="true" /> Unterlagen
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-ink/40" />
        <Dialog.Popup
          className={cn(
            "fixed z-50 mx-auto flex flex-col overflow-hidden bg-white text-ink shadow-card outline-hidden",
            offenesFach
              ? "inset-2 max-w-5xl rounded-karte md:inset-8"
              : "inset-x-0 bottom-0 max-h-[90dvh] rounded-t-karte pb-[env(safe-area-inset-bottom)] md:top-1/2 md:bottom-auto md:max-w-lg md:-translate-y-1/2 md:rounded-karte"
          )}
        >
          <div className="flex items-center gap-2 px-4 pt-3 pb-2 md:px-6">
            {offenesFach && (
              <button type="button" autoFocus onClick={() => setFach(null)} aria-label="Zurück zu allen Unterlagen" className={cn(RUND, "-ml-2")}>
                <ArrowLeft className="size-6" aria-hidden="true" />
              </button>
            )}
            <Dialog.Title render={<div className="min-w-0 flex-1" />}>
              <Titel ebene={2} klein>
                {offenesFach?.titel ?? "Unterlagen"}
              </Titel>
            </Dialog.Title>
            <Dialog.Close aria-label="Schließen" className={cn(RUND, "-mr-2")}>
              <X className="size-6" aria-hidden="true" />
            </Dialog.Close>
          </div>
          {!offenesFach ? (
            <div className="overflow-y-auto px-4 pt-1 pb-5 md:px-6">
              <Liste>
                {faecher.map((x) => {
                  const anzahl = dateien.filter((d) => d.art === x.id).length;
                  if (anzahl === 0) return <Zeile key={x.id} icon={x.icon} titel={x.titel} zusatz={x.leer} />;
                  return (
                    <button
                      key={x.id}
                      type="button"
                      onClick={() => {
                        setGewaehlt(0);
                        setFach(x.id);
                        onGeoeffnet(x.id);
                      }}
                      className={cn(ZEILE_STIL, ZEILE_ANTIPPBAR)}
                    >
                      <ZeileInhalt icon={x.icon} titel={x.titel} zusatz={anzahl === 1 ? "1 Datei" : `${anzahl} Dateien`} pfeil />
                    </button>
                  );
                })}
              </Liste>
            </div>
          ) : (
            <>
              {imFach.length > 1 && (
                <div role="group" aria-label={`${offenesFach.titel}: Datei wählen`} className="relative flex shrink-0 gap-2 overflow-x-auto px-4 py-2 md:px-6">
                  {imFach.map((d, i) => (
                    <button
                      key={d.id}
                      type="button"
                      aria-pressed={i === gewaehlt}
                      onClick={() => setGewaehlt(i)}
                      className={cn(
                        "min-h-11 max-w-64 shrink-0 truncate rounded-full border-[1.5px] px-4 text-[16px] font-semibold",
                        i === gewaehlt ? "border-brand bg-brand text-white" : "border-control bg-white hover:bg-subtle",
                        FOKUS
                      )}
                    >
                      {d.dateiname}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex min-h-0 flex-1 flex-col gap-3 p-4 md:px-6">
                {!datei ? (
                  <p className="m-auto text-center text-[17px]">{offenesFach.leer}</p>
                ) : !datei.url ? (
                  <p className="m-auto max-w-sm text-center text-[17px]">Die Datei lässt sich gerade nicht öffnen. Lade die Seite neu.</p>
                ) : istBild(datei.mimeType) ? (
                  // eslint-disable-next-line @next/next/no-img-element -- signierter Link aus Supabase Storage, kein Bildoptimierer
                  <img src={datei.url} alt={datei.dateiname} className="mx-auto min-h-0 max-w-full flex-1 object-contain" />
                ) : datei.mimeType === "application/pdf" ? (
                  <iframe src={datei.url} title={`Vorschau: ${datei.dateiname}`} className="min-h-0 w-full flex-1 rounded-zeile bg-page" />
                ) : null}
                {datei?.url && (
                  <div className={hatVorschau(datei.mimeType) ? "" : "m-auto"}>
                    <p className="pb-2 text-center text-[16px]">Öffnet sich die Datei nicht, lade die Seite neu.</p>
                    <DateiAktionen datei={datei} ohneVorschau={!hatVorschau(datei.mimeType)} />
                  </div>
                )}
              </div>
            </>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
