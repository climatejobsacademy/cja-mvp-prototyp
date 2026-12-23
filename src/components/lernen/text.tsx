import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

// Die Textgrößen der Lernenden-Oberfläche: Titel, Abschnitt, Text (17 px) und
// Angabe (16 px). Kleiner wird es nicht, und Text ist dunkel statt grau.

/** Trennt nur lange Fachwörter; kurze Wörter bleiben ganz, das liest sich leichter. */
export const UMBRUCH = "min-w-0 break-words hyphens-auto [hyphenate-limit-chars:14_5_5]";

export function Titel({
  children,
  ebene = 1,
  klein = false,
  fokusId,
  className,
}: {
  children: ReactNode;
  ebene?: 1 | 2;
  klein?: boolean;
  /** Kennung, wenn der Fokus per Skript auf diese Überschrift springen soll (neuer Schritt auf derselben Seite) */
  fokusId?: string;
  className?: string;
}) {
  const Tag = ebene === 1 ? "h1" : "h2";
  return (
    <Tag id={fokusId} tabIndex={fokusId ? -1 : undefined} className={cn(UMBRUCH, "font-heading text-balance outline-hidden", klein ? "text-[26px]" : "text-[32px] md:text-[40px]", "leading-tight", className)}>
      {children}
    </Tag>
  );
}

/** Überschrift eines Abschnitts, rechts höchstens eine Angabe (zum Beispiel „Freiwillig“). */
export function Abschnitt({ id, titel, angabe, children }: { id: string; titel: string; angabe?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={id} className={cn(UMBRUCH, "text-[19px] font-bold text-ink")}>
          {titel}
        </h2>
        {angabe && <Angabe>{angabe}</Angabe>}
      </div>
      {children}
    </section>
  );
}

export function Text({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("text-[17px] leading-relaxed", className)}>{children}</p>;
}

export function Angabe({ children }: { children: ReactNode }) {
  return <span className="shrink-0 text-[16px] font-bold whitespace-nowrap">{children}</span>;
}
