import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";

import { gemischt, sprachtrainerHref, woerterText } from "@/lib/sprachtrainer";

import { FilterLeiste } from "./filter-leiste";
import { ladeSprachtrainer, type SprachtrainerParameter } from "./laden";
import { TrainerKarten } from "./trainer-karten";

/**
 * Sprachtrainer (SR-101, umgeschrieben 02.12.2026): alle Wörter der
 * veröffentlichten Warm-ups eines Moduls als Flashcards, gemischt, auch
 * künftiger Tage; Filter nach Woche und Tag; Druckliste zur Auswahl. Üben
 * speichert nichts. Schalter FACHSPRACHE_EINHEIT aus oder kein Modul: 404.
 * Login und Einschreibung prüft das Learner-Layout.
 */
export default async function SprachtrainerSeite({ searchParams }: { searchParams: Promise<SprachtrainerParameter> }) {
  const daten = await ladeSprachtrainer(await searchParams, true);
  if (!daten) notFound();
  const { modul, filter, auswahl, alle } = daten;

  return (
    <article className="flex flex-col gap-6 text-ink">
      <Link
        href={`/content?modul=${modul.id}`}
        className="flex min-h-11 w-fit items-center gap-1 rounded-sm text-sm text-ink-muted outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-brand"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Zurück zum Programm
      </Link>
      <header className="flex flex-col gap-2">
        <p className="text-sm text-ink-muted">
          Fachsprache · {modul.ueberzeile} · {modul.name}
        </p>
        <h1 className="font-heading text-[32px] leading-tight md:text-[40px]">Sprachtrainer</h1>
        <p className="text-[15px] text-ink-muted">
          {daten.filterText ? `${daten.filterText} · ` : ""}
          {woerterText(auswahl.length)}
          {filter.art !== "alle" ? ` von ${alle.length}` : ""}
        </p>
      </header>

      <FilterLeiste modulId={modul.id} wochen={daten.wochen} tage={daten.tage} ohneFilter={filter.art === "alle"} />

      {auswahl.length === 0 ? (
        <p className="text-[15px] text-ink-muted">
          {alle.length === 0 ? "In diesem Modul gibt es noch keine Wörter zum Üben." : "In dieser Auswahl gibt es keine Wörter."}
        </p>
      ) : (
        <>
          <Link
            href={sprachtrainerHref(modul.id, filter, "liste")}
            className="inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-subtle px-4 text-sm font-semibold text-ink outline-none hover:bg-brand-tint hover:text-brand focus-visible:ring-2 focus-visible:ring-brand"
          >
            <Printer className="size-4" aria-hidden="true" /> Liste drucken
          </Link>
          {/* Neue Auswahl = neuer Zustand; die Reihenfolge wird je Aufruf auf dem Server gemischt. */}
          <TrainerKarten
            key={`${filter.art}-${filter.art === "woche" ? filter.montag : filter.art === "tag" ? filter.datum : ""}`}
            karten={gemischt(auswahl).map(({ wort, erklaerung, beispiel, bild }) => ({
              wort,
              erklaerung,
              beispiel,
              bild,
            }))}
          />
        </>
      )}
    </article>
  );
}
