import Link from "next/link";
import { Check, ChevronRight, Lock } from "lucide-react";

import { cn } from "@/lib/utils";

import { UMBRUCH } from "./text";

// Der Weg durch eine feste Reihenfolge, zum Beispiel die sechs Phasen im
// Praxisauftrag. Nummern wirken wie Pflicht: Freiwilliges nur, wenn es dabeisteht.

export type Schritt = {
  titel: string;
  /** Zweite Zeile unter dem Titel */
  zusatz?: string;
  stand: "erledigt" | "aktuell" | "offen" | "gesperrt";
  /** Nur setzen, wenn man dorthin springen darf */
  href?: string;
  /** Statt href, wenn der Sprung auf derselben Seite bleibt */
  onWaehlen?: () => void;
  /** Dieser Schritt ist gerade zu sehen, obwohl er schon erledigt ist */
  angezeigt?: boolean;
};

const STAND_TEXT: Record<Schritt["stand"], string> = {
  erledigt: "erledigt",
  aktuell: "hier bist du",
  offen: "offen",
  gesperrt: "noch gesperrt",
};

const KREIS: Record<Schritt["stand"], string> = {
  erledigt: "bg-self text-white",
  aktuell: "bg-brand text-white",
  offen: "border-[1.5px] border-control bg-white",
  gesperrt: "border-[1.5px] border-control bg-white",
};

export function Weg({ name, schritte }: { name: string; schritte: Schritt[] }) {
  return (
    // role="list": Safari meldet Listen ohne Punkte sonst nicht als Liste
    <ol role="list" aria-label={name} className="flex flex-col text-ink">
      {schritte.map(({ titel, zusatz, stand, href, onWaehlen, angezeigt = false }, i) => {
        const inhalt = (
          <>
            <span aria-hidden="true" className={cn("flex size-8 shrink-0 items-center justify-center rounded-full text-[16px] font-bold", KREIS[stand], angezeigt && "bg-brand")}>
              {stand === "erledigt" ? <Check className="size-4.5" strokeWidth={3} /> : stand === "gesperrt" ? <Lock className="size-4" /> : i + 1}
            </span>
            <span className={cn(UMBRUCH, "flex-1 pt-0.5 text-[17px] font-semibold", angezeigt && "font-bold")}>
              {titel}
              <span className="sr-only">, {STAND_TEXT[stand]}{angezeigt && ", wird gerade angezeigt"}</span>
              {zusatz && <span className="block text-[16px] font-normal">{zusatz}</span>}
            </span>
            {(href || onWaehlen) && <ChevronRight aria-hidden="true" className="mt-1.5 size-5 shrink-0" />}
          </>
        );
        const zeile = "relative flex min-h-11 w-full items-start gap-3 py-1.5 text-left";
        const antippbar = "rounded-zeile outline-hidden hover:underline focus-visible:ring-2 focus-visible:ring-brand";
        return (
          <li key={titel} aria-current={stand === "aktuell" ? "step" : undefined} className="relative pb-3 last:pb-0">
            {i < schritte.length - 1 && <span aria-hidden="true" className="absolute top-10 bottom-[-6px] left-[15px] w-0.5 bg-control" />}
            {href ? (
              <Link href={href} className={cn(zeile, antippbar)}>
                {inhalt}
              </Link>
            ) : onWaehlen ? (
              <button type="button" onClick={onWaehlen} className={cn(zeile, antippbar)}>
                {inhalt}
              </button>
            ) : (
              <div className={zeile}>{inhalt}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Schmaler Balken in Abschnitten mit „1 von 6“, für den Kopf des Fokus-Rahmens.
 * `was` hören nur Screenreader, zum Beispiel „Phase“. `erledigt` nur setzen,
 * wenn man zurückspringen kann: Dann bleiben auch spätere Abschnitte grün.
 */
export function WegBalken({ was, aktuell, gesamt, erledigt = aktuell - 1 }: { was: string; aktuell: number; gesamt: number; erledigt?: number }) {
  return (
    <div className="flex w-full max-w-xl items-center gap-2.5">
      <div aria-hidden="true" className="flex flex-1 gap-1">
        {Array.from({ length: gesamt }, (_, i) => (
          <span
            key={i}
            className={cn("h-2 flex-1 rounded-full", i + 1 === aktuell && erledigt < gesamt ? "bg-brand" : i < erledigt ? "bg-self" : "border border-control bg-white")}
          />
        ))}
      </div>
      <span className="shrink-0 text-[16px] font-bold whitespace-nowrap">
        <span className="sr-only">{was} </span>
        {aktuell} von {gesamt}
      </span>
    </div>
  );
}
