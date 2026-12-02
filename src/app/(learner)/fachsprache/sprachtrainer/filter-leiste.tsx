import Link from "next/link";

import { sprachtrainerHref } from "@/lib/sprachtrainer";
import { cn } from "@/lib/utils";

import type { FilterLink } from "./laden";

// Filter des Sprachtrainers (SR-101): Wochen, darunter die Tage der gewählten
// Woche, als Links (Filter steht in der Adresse, damit die Druckliste dieselbe
// Auswahl zeigt). Nicht im Druck.

const CHIP =
  "inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

function Chip({ href, aktiv, children }: { href: string; aktiv: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={aktiv ? "true" : undefined}
      className={cn(CHIP, aktiv ? "bg-brand text-white" : "bg-subtle text-ink hover:bg-brand-tint hover:text-brand")}
    >
      {children}
    </Link>
  );
}

export function FilterLeiste({
  modulId,
  wochen,
  tage,
  ohneFilter,
  ansicht,
}: {
  modulId: string;
  wochen: FilterLink[];
  tage: FilterLink[];
  ohneFilter: boolean;
  ansicht?: "liste";
}) {
  if (wochen.length === 0) return null;
  const woche = wochen.find((w) => w.aktiv);
  return (
    <nav aria-label="Auswahl der Wörter" className="flex flex-col gap-3 print:hidden">
      <ul className="flex flex-wrap gap-2">
        <li>
          <Chip href={sprachtrainerHref(modulId, { art: "alle" }, ansicht)} aktiv={ohneFilter}>
            Ganzes Modul
          </Chip>
        </li>
        {wochen.map((w) => (
          <li key={w.label}>
            <Chip href={sprachtrainerHref(modulId, w.filter, ansicht)} aktiv={w.aktiv}>
              {w.label}
            </Chip>
          </li>
        ))}
      </ul>
      {woche && tage.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Tage der Woche">
          <li>
            <Chip href={sprachtrainerHref(modulId, woche.filter, ansicht)} aktiv={!tage.some((t) => t.aktiv)}>
              Ganze Woche
            </Chip>
          </li>
          {tage.map((t) => (
            <li key={t.label}>
              <Chip href={sprachtrainerHref(modulId, t.filter, ansicht)} aktiv={t.aktiv}>
                {t.label}
              </Chip>
            </li>
          ))}
        </ul>
      )}
    </nav>
  );
}
