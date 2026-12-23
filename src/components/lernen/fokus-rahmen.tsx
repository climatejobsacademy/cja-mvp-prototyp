import Link from "next/link";
import { X } from "lucide-react";
import type { MouseEvent, ReactNode } from "react";

import { cn } from "@/lib/utils";

import { UMBRUCH } from "./text";

// Rahmen für eine Sache zur Zeit (Video, Übung, Test, Schritt im
// Praxisauftrag): oben Schließen, Ort und Chat, unten die Hauptaktion.
// Kopf und Fuß bleiben beim Scrollen stehen und gehören zum Seitenfluss, es
// schwebt also nichts über dem Inhalt. Auf sehr niedrigen Bildschirmen (Handy
// quer, starke Vergrößerung) scrollen sie mit, sonst bliebe kein Platz.
// Die scroll-my-Klassen halten Felder mit Tastaturfokus unter Kopf und Fuß hervor.
// `data-fokus` blendet im Layout der Lernenden Navigation und Lernhilfen aus,
// `data-fokus-rahmen` hebt dort Breite und Abstände auf.

export function FokusRahmen({
  zurueck,
  zurueckZu,
  onSchliessen,
  ort,
  chat,
  aktion,
  nebenwege,
  children,
}: {
  /** Wohin „Schließen“ führt, immer eine feste Seite */
  zurueck: string;
  /** Nennt Screenreadern das Ziel von „Schließen“, zum Beispiel „Zurück zum Stundenplan“ */
  zurueckZu?: string;
  /** Vor dem Schließen, zum Beispiel um Eingaben zu sichern; hält mit preventDefault an */
  onSchliessen?: (e: MouseEvent<HTMLAnchorElement>) => void;
  /** Kurzer Name oder ein WegBalken */
  ort: ReactNode;
  /** Platz für den Chat-Knopf, oben rechts wie auf allen Seiten */
  chat?: ReactNode;
  /** Die eine Hauptaktion, KnopfLink oder Knopf der Art „haupt“ */
  aktion?: ReactNode;
  /** Höchstens zwei Knöpfe der Art „text“, zum Beispiel „Überspringen“ */
  nebenwege?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div data-fokus data-fokus-rahmen className="flex min-h-dvh w-full flex-col bg-page text-ink print:block print:bg-white">
      <header className="sticky top-0 z-20 border-b border-line bg-white print:hidden [@media(max-height:480px)]:static">
        <div className="mx-auto flex min-h-15 w-full max-w-[1120px] items-center gap-2 px-2 py-1 md:grid md:min-h-17 md:grid-cols-[minmax(max-content,1fr)_minmax(0,36rem)_minmax(max-content,1fr)] md:px-10">
          <Link
            href={zurueck}
            onClick={onSchliessen}
            className="flex min-h-11 min-w-11 shrink-0 items-center md:justify-self-start justify-center gap-2 rounded-full text-[16px] font-semibold outline-hidden hover:bg-subtle focus-visible:ring-2 focus-visible:ring-brand md:px-3"
          >
            <X className="size-6" aria-hidden="true" />
            <span className="sr-only md:not-sr-only">Schließen</span>
            {zurueckZu && <span className="sr-only">, {zurueckZu}</span>}
          </Link>
          <div className={cn(UMBRUCH, "flex flex-1 justify-center text-center text-[17px] font-bold")}>{ort}</div>
          {/* Auch ohne Chat so breit wie „Schließen“ am Handy, damit der Ort in der Mitte bleibt */}
          <div className="flex min-w-11 shrink-0 justify-end">{chat}</div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col gap-5 px-4 py-5 md:px-10 md:py-8 print:block [&_*]:scroll-mt-20 [&_*]:scroll-mb-48">{children}</main>
      {(aktion || nebenwege) && (
        // Kein <footer>: das ist die Aktionsleiste, nicht die Fußzeile der Website.
        // Tastatur: zuerst die Hauptaktion, dann die Nebenwege, am Laptop wie am Handy.
        <div className="sticky bottom-0 z-20 has-[[data-fuss-allein]:empty]:hidden border-t border-line bg-white pb-[env(safe-area-inset-bottom)] print:hidden [@media(max-height:480px)]:static">
          <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-1 px-4 py-3 md:flex-row-reverse md:items-center md:justify-between md:px-10">
            {aktion && <div className="flex flex-col md:min-w-64">{aktion}</div>}
            {nebenwege && <div className="flex justify-between gap-6 md:mr-auto">{nebenwege}</div>}
          </div>
        </div>
      )}
    </div>
  );
}
