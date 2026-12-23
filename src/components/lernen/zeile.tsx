import Link from "next/link";
import { Check, ChevronRight, type LucideIcon } from "lucide-react";
import { Children, type ReactNode } from "react";

import { cn } from "@/lib/utils";

import { Angabe, UMBRUCH } from "./text";

// Liste mit Zeilen: ein kurzer Titel, rechts höchstens eine Angabe.
// Erledigtes trägt einen grünen Haken und ohne eigene Angabe das Wort „Erledigt“;
// mit eigener Angabe hören Screenreader „erledigt“ beim Titel.

export function Liste({ children }: { children: ReactNode }) {
  return (
    // role="list": Safari meldet Listen ohne Punkte sonst nicht als Liste
    <ul role="list" className="divide-y divide-line overflow-hidden rounded-zeile border border-line bg-card text-ink">
      {Children.map(children, (kind) => kind && <li>{kind}</li>)}
    </ul>
  );
}

type Inhalt = {
  titel: string;
  angabe?: string;
  icon?: LucideIcon;
  erledigt?: boolean;
  /** Zweite Zeile unter dem Titel, sparsam nutzen, zum Beispiel für eine Empfehlung */
  zusatz?: string;
  /** Der Stand steht schon im Zusatz, rechts also kein „Erledigt“ */
  ohneAngabe?: boolean;
};

/** Aussehen einer antippbaren Zeile, für Knöpfe und Links mit eigenem Verhalten. */
export const ZEILE_STIL = "flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left";
export const ZEILE_ANTIPPBAR = "outline-hidden hover:bg-subtle focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-inset";

export function ZeileInhalt({ titel, angabe, icon: Icon, erledigt = false, zusatz, ohneAngabe = false, pfeil }: Inhalt & { pfeil: boolean }) {
  return (
    <>
      {erledigt ? (
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-self text-white [print-color-adjust:exact]">
          <Check className="size-4" strokeWidth={3} aria-hidden="true" />
        </span>
      ) : (
        Icon && (
          <span className="flex size-7 shrink-0 items-center justify-center text-self">
            <Icon className="size-6" aria-hidden="true" />
          </span>
        )
      )}
      <span className={cn(UMBRUCH, "flex-1 text-[17px] font-semibold")}>
        {titel}
        {erledigt && (angabe || ohneAngabe) && <span className="sr-only">, erledigt</span>}
        {zusatz && <span className="block text-[16px] font-normal">{zusatz}</span>}
      </span>
      {!ohneAngabe && (angabe || erledigt) && <Angabe>{angabe ?? "Erledigt"}</Angabe>}
      {pfeil && <ChevronRight className="size-5 shrink-0" aria-hidden="true" />}
    </>
  );
}

/** Ohne Ziel gibt es keinen Pfeil und keinen Hover. */
export function Zeile({ href, ...inhalt }: Inhalt & { href?: string }) {
  if (!href) {
    return (
      <div className={ZEILE_STIL}>
        <ZeileInhalt {...inhalt} pfeil={false} />
      </div>
    );
  }
  return (
    <Link href={href} className={cn(ZEILE_STIL, ZEILE_ANTIPPBAR)}>
      <ZeileInhalt {...inhalt} pfeil />
    </Link>
  );
}
