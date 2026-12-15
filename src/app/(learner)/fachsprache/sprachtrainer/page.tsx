import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";

import { SprachtrainerGeoeffnet } from "@/components/lern-ereignis/lern-ereignis";
import {
  gemischt,
  REITER,
  type Reiter,
  REITER_INHALT_ID,
  reiterHref,
  reiterTabId,
  sprachtrainerHref,
  woerterText,
} from "@/lib/sprachtrainer";

import { ladeSprachtrainer, type SprachtrainerParameter } from "./laden";
import { ReiterBereich } from "./reiter-bereich";
import { ReiterLeiste } from "./reiter-leiste";
import { TrainerKarten } from "./trainer-karten";

/**
 * Sprachtrainer (SR-101, Reiter SR-110): die Wörter der veröffentlichten
 * Warm-ups eines Moduls als Flashcards, gemischt; Reiter „Heute“, „Diese
 * Woche“, „Modul“; ohne Reiter in der Adresse nach der Startlogik. Druckliste
 * zur Auswahl. Gespeichert wird nur „erledigt“ für die Warm-ups des Tages,
 * wenn jemand im Reiter „Heute“ bis zur letzten Karte kommt. Schalter
 * FACHSPRACHE_EINHEIT aus oder kein Modul: 404. Login und Einschreibung prüft
 * das Learner-Layout.
 */

const LEER: Record<Reiter, string> = {
  heute: "Heute gibt es kein Warm-up mit Wörtern.",
  woche: "Diese Woche gibt es keine Wörter.",
  modul: "In diesem Modul gibt es noch keine Wörter zum Üben.",
};

export default async function SprachtrainerSeite({
  searchParams,
}: {
  searchParams: Promise<SprachtrainerParameter>;
}) {
  const daten = await ladeSprachtrainer(await searchParams, true);
  if (!daten) notFound();
  const { modul, reiter, filter, auswahl, alle } = daten;
  const listeHref = reiter
    ? reiterHref(modul.id, reiter, "liste", daten.nowZusatz)
    : sprachtrainerHref(modul.id, filter, "liste", daten.nowZusatz);

  return (
    <article className="flex flex-col gap-6 text-ink">
      <Link
        href={daten.zurueck?.href ?? "/home"}
        className="flex min-h-11 w-fit items-center gap-1 rounded-sm text-sm text-ink-muted outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-brand"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />{" "}
        {daten.zurueck?.label ?? "Zurück zur Startseite"}
      </Link>
      <header className="flex flex-col gap-2">
        <p className="text-sm text-ink-muted">
          Fachsprache · {modul.ueberzeile} · {modul.name}
        </p>
        <h1 className="font-heading text-[32px] leading-tight md:text-[40px]">
          Sprachtrainer
        </h1>
      </header>

      <SprachtrainerGeoeffnet
        modulId={modul.id}
        ziel={daten.vonVokabel ? "vokabel" : (reiter ?? "auswahl")}
      />
      {reiter ? (
        <ReiterBereich
          modulId={modul.id}
          nowZusatz={daten.nowZusatz}
          start={reiter}
          karten={Object.fromEntries(
            alle.map(({ id, wort, erklaerung, beispiel, bild }) => [
              id,
              { wort, erklaerung, beispiel, bild },
            ]),
          )}
          inhalt={
            Object.fromEntries(
              REITER.map((r) => [
                r,
                {
                  ids: gemischt(daten.reiterAuswahl[r].auswahl).map(
                    (v) => v.id,
                  ),
                  text: daten.reiterAuswahl[r].filterText,
                },
              ]),
            ) as Record<Reiter, { ids: string[]; text: string | null }>
          }
          heuteWarmups={daten.heuteWarmupsAlle}
          leer={LEER}
          alleLeer={alle.length === 0 ? LEER.modul : null}
        />
      ) : (
        <>
          <ReiterLeiste
            modulId={modul.id}
            reiter={reiter}
            nowZusatz={daten.nowZusatz}
          />

          <div
            id={REITER_INHALT_ID}
            role="tabpanel"
            aria-labelledby={reiter ? reiterTabId(reiter) : undefined}
            aria-label={reiter ? undefined : (daten.filterText ?? "Auswahl")}
            className="flex flex-col gap-5"
          >
            <p className="text-[15px] text-ink-muted">
              {daten.filterText ? `${daten.filterText} · ` : ""}
              {woerterText(auswahl.length)}
            </p>

            {auswahl.length === 0 ? (
              <p className="text-[15px] text-ink-muted">
                {alle.length === 0
                  ? LEER.modul
                  : reiter
                    ? LEER[reiter]
                    : "In dieser Auswahl gibt es keine Wörter."}
              </p>
            ) : (
              <>
                <Link
                  href={listeHref}
                  className="inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-subtle px-4 text-sm font-semibold text-ink outline-none hover:bg-brand-tint hover:text-brand focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <Printer className="size-4" aria-hidden="true" /> Liste
                  drucken
                </Link>
                {/* Neue Auswahl = neuer Zustand; die Reihenfolge wird je Aufruf auf dem Server gemischt. */}
                <TrainerKarten
                  key={`${reiter ?? "alt"}-${filter.art}-${filter.art === "woche" ? filter.montag : filter.art === "tag" ? filter.datum : ""}`}
                  karten={gemischt(auswahl).map(
                    ({ wort, erklaerung, beispiel, bild }) => ({
                      wort,
                      erklaerung,
                      beispiel,
                      bild,
                    }),
                  )}
                  erledigtWarmups={daten.heuteWarmups}
                />
              </>
            )}
          </div>
        </>
      )}
    </article>
  );
}
