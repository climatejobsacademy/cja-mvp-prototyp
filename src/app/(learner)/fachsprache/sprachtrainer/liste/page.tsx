import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { DruckenKnopf } from "@/components/fachsprache/drucken-knopf";
import { druckListe, REITER_INHALT_ID, reiterHref, reiterTabId, sprachtrainerHref, woerterText } from "@/lib/sprachtrainer";

import { SprachtrainerGeoeffnet } from "@/components/lern-ereignis/lern-ereignis";

import { ladeSprachtrainer, type SprachtrainerParameter } from "../laden";
import { ReiterLeiste } from "../reiter-leiste";

/**
 * Druckliste des Sprachtrainers (SR-101, als Tabelle SR-110): die Wörter des
 * gewählten Reiters, alphabetisch nach Wort ohne Artikel, jedes Wort einmal,
 * als Vokabeltabelle mit drei Spalten (Wort | Erklärung | Beispielsatz), ohne
 * Bilder; die Kopfzeile wiederholt sich auf jeder Druckseite, keine Zeile wird
 * über einen Seitenumbruch geteilt. Gedruckt bzw. als PDF gespeichert wird über den
 * Browser; Navigation, Reiter und Knöpfe erscheinen nicht im Druck. Es wird
 * nicht erfasst, wer druckt. Schalter aus oder kein Modul: 404.
 */
export default async function SprachtrainerListe({ searchParams }: { searchParams: Promise<SprachtrainerParameter> }) {
  const daten = await ladeSprachtrainer(await searchParams, false);
  if (!daten) notFound();
  const { modul, reiter, filter } = daten;
  const woerter = druckListe(daten.auswahl);

  return (
    <article className="flex flex-col gap-6 text-ink print:gap-4">
      <SprachtrainerGeoeffnet modulId={modul.id} ziel="liste" />
      <Link
        href={
          reiter
            ? reiterHref(modul.id, reiter, undefined, daten.nowZusatz)
            : sprachtrainerHref(modul.id, filter, undefined, daten.nowZusatz)
        }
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

      <ReiterLeiste modulId={modul.id} reiter={reiter} ansicht="liste" nowZusatz={daten.nowZusatz} />

      <div
        id={REITER_INHALT_ID}
        role="tabpanel"
        aria-labelledby={reiter ? reiterTabId(reiter) : undefined}
        aria-label={reiter ? undefined : (daten.filterText ?? "Auswahl")}
        className="flex flex-col gap-6 print:gap-4"
      >
        {woerter.length > 0 && <DruckenKnopf />}

        {woerter.length === 0 ? (
          <p className="text-[15px] text-ink-muted">In dieser Auswahl gibt es keine Fachwörter.</p>
        ) : (
          <div className="overflow-x-auto rounded-karte bg-card shadow-card print:overflow-visible print:rounded-none print:shadow-none">
            <table className="w-full border-collapse text-left text-[15px] print:text-[11pt]">
              <caption className="sr-only">Fachwörter mit Erklärung und Beispielsatz, alphabetisch</caption>
              {/* Kopfzeile: als thead wiederholt der Browser sie auf jeder Druckseite. */}
              <thead className="[display:table-header-group]">
                <tr className="border-b-2 border-ink/20">
                  <th scope="col" className="w-[24%] px-4 py-3 font-bold print:px-2 print:py-1.5">Wort</th>
                  <th scope="col" className="w-[38%] px-4 py-3 font-bold print:px-2 print:py-1.5">Erklärung</th>
                  <th scope="col" className="px-4 py-3 font-bold print:px-2 print:py-1.5">Beispielsatz</th>
                </tr>
              </thead>
              <tbody>
                {woerter.map((w) => (
                  <tr key={w.wort} className="border-b border-line align-top break-inside-avoid last:border-b-0">
                    <th scope="row" className="px-4 py-3 font-bold print:px-2 print:py-1.5">{w.wort}</th>
                    <td className="px-4 py-3 leading-relaxed print:px-2 print:py-1.5">{w.erklaerung}</td>
                    <td className="px-4 py-3 text-ink-muted italic print:px-2 print:py-1.5">{w.beispiel ? `„${w.beispiel}“` : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </article>
  );
}
