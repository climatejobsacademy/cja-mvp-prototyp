import Link from "next/link";

import { cn } from "@/lib/utils";

// Seitenkopf im Trainer-Bereich (Canvas „Trainer:innen · kleinster Zuschnitt“):
// oben eine kleine Zeile mit Kohorten-Etiketten und Hinweis, darunter der
// Titel in Anton grün; auf „Heute“ links und rechts die Pfeile für den Tag.

const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

export function KohortenEtikett({ name }: { name: string }) {
  return <span className="inline-flex min-h-8 items-center rounded-full bg-brand-soft px-3 text-sm font-bold text-brand">{name}</span>;
}

export function TagPfeil({ href, richtung }: { href: string; richtung: "zurueck" | "vor" }) {
  return (
    <Link
      href={href}
      aria-label={richtung === "zurueck" ? "Vorheriger Tag" : "Nächster Tag"}
      className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-xl font-bold text-brand hover:bg-brand-soft", FOKUS)}
    >
      <span aria-hidden="true">{richtung === "zurueck" ? "‹" : "›"}</span>
    </Link>
  );
}

export function SeitenKopf({
  titel,
  kohorten = [],
  hinweis,
  vor,
  nach,
}: {
  titel: string;
  kohorten?: string[];
  hinweis?: React.ReactNode;
  vor?: React.ReactNode;
  nach?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-1">
      {(kohorten.length > 0 || hinweis) && (
        <div className="flex flex-wrap items-center gap-2.5 text-sm font-semibold text-ink-muted">
          {kohorten.map((k) => (
            <KohortenEtikett key={k} name={k} />
          ))}
          {hinweis}
        </div>
      )}
      <div className="flex items-center gap-2">
        {vor}
        <h1 className="font-heading text-[32px] leading-[1.1] text-brand md:text-[40px]">{titel}</h1>
        {nach}
      </div>
    </header>
  );
}
