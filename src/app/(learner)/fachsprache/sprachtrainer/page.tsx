import { notFound } from "next/navigation";

import { SprachtrainerGeoeffnet } from "@/components/lern-ereignis/lern-ereignis";
import { gemischt, REITER, type Reiter, sprachtrainerHref } from "@/lib/sprachtrainer";

import { ladeSprachtrainer, type SprachtrainerParameter } from "./laden";
import { SprachtrainerAnsicht, type ReiterInhalt } from "./sprachtrainer-ansicht";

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
  heute: "Für heute gibt es keine Wörter.",
  woche: "Diese Woche gibt es keine Wörter.",
  modul: "In diesem Modul gibt es noch keine Wörter zum Üben.",
};

export default async function SprachtrainerSeite({
  searchParams,
}: {
  searchParams: Promise<SprachtrainerParameter>;
}) {
  const parameter = await searchParams;
  const daten = await ladeSprachtrainer(parameter, true);
  if (!daten) notFound();
  const { modul, reiter, alle } = daten;

  return (
    <>
      <SprachtrainerGeoeffnet
        modulId={modul.id}
        ziel={daten.vonVokabel ? "vokabel" : (reiter ?? "auswahl")}
      />
      {/* Anderes Modul = neuer Zustand. Nicht aus der Adresse: Ein Reiterwechsel ändert sie im Browser, und nach
          „erledigt“ lädt der Server neu; der Abschluss soll dabei stehen bleiben. */}
      <SprachtrainerAnsicht
        key={modul.id}
        modulId={modul.id}
        modulName={`${modul.ueberzeile} · ${modul.name}`}
        einstieg={[parameter.vokabel, parameter.woche, parameter.tag].filter(Boolean).join("|")}
        nowZusatz={daten.nowZusatz}
        zurueck={daten.zurueck ?? { href: "/home", label: "Zurück zu Home" }}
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
                ids: gemischt(daten.reiterAuswahl[r].auswahl).map((v) => v.id),
                text: daten.reiterAuswahl[r].filterText,
              },
            ]),
          ) as Record<Reiter, ReiterInhalt>
        }
        ohneReiter={{
          ids: gemischt(daten.auswahl).map((v) => v.id),
          text: daten.filterText,
          listeHref: sprachtrainerHref(modul.id, daten.filter, "liste", daten.nowZusatz),
        }}
        heuteWarmups={daten.heuteWarmupsAlle}
        leer={LEER}
        alleLeer={alle.length === 0 ? LEER.modul : null}
      />
    </>
  );
}
