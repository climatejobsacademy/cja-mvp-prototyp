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

export function Zeile({
  titel,
  angabe,
  icon: Icon,
  erledigt = false,
  href,
}: {
  titel: string;
  angabe?: string;
  icon?: LucideIcon;
  erledigt?: boolean;
  /** Ohne Ziel gibt es keinen Pfeil und keinen Hover. */
  href?: string;
}) {
  const inhalt = (
    <>
      {erledigt ? (
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-self text-white">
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
        {erledigt && angabe && <span className="sr-only">, erledigt</span>}
      </span>
      {(angabe || erledigt) && <Angabe>{angabe ?? "Erledigt"}</Angabe>}
      {href && <ChevronRight className="size-5 shrink-0" aria-hidden="true" />}
    </>
  );
  const stil = "flex min-h-14 items-center gap-3 px-4 py-2";
  if (!href) return <div className={stil}>{inhalt}</div>;
  return (
    <Link href={href} className={`${stil} outline-hidden hover:bg-subtle focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-inset`}>
      {inhalt}
    </Link>
  );
}
