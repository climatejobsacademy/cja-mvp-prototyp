import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { DruckenKnopf } from "@/components/fachsprache/drucken-knopf";
import { druckListe, sprachtrainerHref, woerterText } from "@/lib/sprachtrainer";

import { FilterLeiste } from "../filter-leiste";
import { ladeSprachtrainer, type SprachtrainerParameter } from "../laden";

/**
 * Druckliste des Sprachtrainers (SR-101): die Wörter der aktuellen Auswahl,
 * alphabetisch nach Wort ohne Artikel, jedes Wort einmal, mit Erklärung und
 * Beispielsatz, ohne Bilder. Gedruckt bzw. als PDF gespeichert wird über den
 * Browser; Navigation, Filter und Knöpfe erscheinen nicht im Druck. Es wird
 * nicht erfasst, wer druckt. Schalter aus oder kein Modul: 404.
 */
export default async function SprachtrainerListe({ searchParams }: { searchParams: Promise<SprachtrainerParameter> }) {
  const daten = await ladeSprachtrainer(await searchParams, false);
  if (!daten) notFound();
  const { modul, filter } = daten;
  const woerter = druckListe(daten.auswahl);

  return (
    <article className="flex flex-col gap-6 text-ink print:gap-4">
      <Link
        href={sprachtrainerHref(modul.id, filter)}
        className="flex min-h-11 w-fit items-center gap-1 rounded-sm text-sm text-ink-muted outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-brand print:hidden"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Zurück zum Sprachtrainer
      </Link>
      <header className="flex flex-col gap-2">
        <p className="text-sm text-ink-muted">Fachsprache · Sprachtrainer</p>
        <h1 className="font-heading text-[32px] leading-tight md:text-[40px] print:text-[24pt]">
          Fachwörter {modul.ueberzeile}
          {daten.filterText ? ` · ${daten.filterText}` : ""}
        </h1>
        <p className="text-[15px] text-ink-muted">
          {modul.name} · {woerterText(woerter.length)}
        </p>
      </header>

      <FilterLeiste modulId={modul.id} wochen={daten.wochen} tage={daten.tage} ohneFilter={filter.art === "alle"} ansicht="liste" />
      {woerter.length > 0 && <DruckenKnopf />}

      {woerter.length === 0 ? (
        <p className="text-[15px] text-ink-muted">In dieser Auswahl gibt es keine Fachwörter.</p>
      ) : (
        <dl className="flex flex-col divide-y divide-line rounded-karte bg-card px-5 shadow-card print:rounded-none print:px-0 print:shadow-none">
          {woerter.map((w) => (
            <div key={w.wort} className="flex flex-col gap-1 py-4 break-inside-avoid print:py-2">
              <dt className="text-[17px] font-bold print:text-[12pt]">{w.wort}</dt>
              <dd className="text-[15px] leading-relaxed print:text-[11pt]">{w.erklaerung}</dd>
              {w.beispiel && <dd className="text-[15px] text-ink-muted italic print:text-[11pt]">„{w.beispiel}“</dd>}
            </div>
          ))}
        </dl>
      )}
    </article>
  );
}
