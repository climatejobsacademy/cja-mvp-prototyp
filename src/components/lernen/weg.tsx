import Link from "next/link";
import { Check, Lock } from "lucide-react";

import { cn } from "@/lib/utils";

import { UMBRUCH } from "./text";

// Der Weg durch eine feste Reihenfolge, zum Beispiel die sechs Phasen im
// Praxisauftrag. Nicht für Freiwilliges: Nummern wirken wie Pflicht.

export type Schritt = {
  titel: string;
  stand: "erledigt" | "aktuell" | "offen" | "gesperrt";
  /** Nur setzen, wenn man dorthin springen darf */
  href?: string;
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
      {schritte.map(({ titel, stand, href }, i) => {
        const inhalt = (
          <>
            <span aria-hidden="true" className={cn("flex size-8 shrink-0 items-center justify-center rounded-full text-[16px] font-bold", KREIS[stand])}>
              {stand === "erledigt" ? <Check className="size-4.5" strokeWidth={3} /> : stand === "gesperrt" ? <Lock className="size-4" /> : i + 1}
            </span>
            <span className={cn(UMBRUCH, "pt-0.5 text-[17px] font-semibold")}>
              {titel}
              <span className="sr-only">, {STAND_TEXT[stand]}</span>
            </span>
          </>
        );
        const zeile = "flex min-h-11 items-start gap-3 py-1.5";
        return (
          <li key={titel} aria-current={stand === "aktuell" ? "step" : undefined} className="relative pb-3 last:pb-0">
            {i < schritte.length - 1 && <span aria-hidden="true" className="absolute top-10 bottom-[-6px] left-[15px] w-0.5 bg-control" />}
            {href ? (
              <Link href={href} className={cn(zeile, "rounded-zeile outline-hidden hover:underline focus-visible:ring-2 focus-visible:ring-brand")}>
                {inhalt}
              </Link>
            ) : (
              <div className={zeile}>{inhalt}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Schmaler Balken in Abschnitten mit „1 von 6“, für den Kopf des Fokus-Rahmens. `was` hören nur Screenreader, zum Beispiel „Phase“. */
export function WegBalken({ was, aktuell, gesamt }: { was: string; aktuell: number; gesamt: number }) {
  return (
    <div className="flex w-full max-w-xl items-center gap-2.5">
      <div aria-hidden="true" className="flex flex-1 gap-1">
        {Array.from({ length: gesamt }, (_, i) => (
          <span
            key={i}
            className={cn("h-2 flex-1 rounded-full", i + 1 < aktuell ? "bg-self" : i + 1 === aktuell ? "bg-brand" : "border border-control bg-white")}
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
