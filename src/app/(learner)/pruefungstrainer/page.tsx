import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, GraduationCap } from "lucide-react";

import { modulAusParameter, PRUEFUNGSTRAINER_TITEL, pruefungstrainerHref, sicherProzent, standText } from "@/lib/pruefungstrainer";
import { parseNowParameter } from "@/lib/stundenplan";
import { getPruefungstrainerStand } from "@/lib/queries/pruefungstrainer";
import { cn } from "@/lib/utils";

import { PruefungstrainerRunde } from "./runde";

/**
 * Prüfungstrainer (SR-118, Migration 0102): täglich bis zu 10 Prüfungsfragen
 * der Lektionen, die laut Stundenplan schon dran waren; zuerst die zum
 * Wiederholen. Filter nach Modul. Ohne Schalter der Kohorte
 * (cohort.pruefungstrainer_ab) oder vor der Migration: 404. Login und
 * Einschreibung prüft das Learner-Layout.
 */
export default async function PruefungstrainerSeite({
  searchParams,
}: {
  searchParams: Promise<{ modul?: string | string[]; now?: string }>;
}) {
  const { modul, now } = await searchParams;
  const gewaehlt = modulAusParameter(modul);
  // Simuliertes Datum (?now=2027-01-08T09:00) wie auf Home, nie auf Production; die Datenbank
  // übernimmt es nur mit Testschalter (Staging).
  const simuliert = process.env.VERCEL_ENV !== "production" ? parseNowParameter(now) : null;
  const testHeute = simuliert ? simuliert.slice(0, 10) : null;
  const gesamtStand = await getPruefungstrainerStand(null, testHeute);
  if (!gesamtStand?.sichtbar) notFound();
  // Unbekanntes Modul im Link: alle Module zeigen.
  const modulId = gewaehlt && gesamtStand.module.some((m) => m.id === gewaehlt) ? gewaehlt : null;
  const stand = modulId ? ((await getPruefungstrainerStand(modulId, testHeute)) ?? gesamtStand) : gesamtStand;
  const prozent = sicherProzent(stand);

  return (
    <article className="flex flex-col gap-6 text-ink">
      <Link
        href="/home"
        className="flex min-h-11 w-fit items-center gap-1 rounded-sm text-sm text-ink-muted outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-brand"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Zurück zur Startseite
      </Link>
      <header className="flex flex-col gap-2">
        <p className="flex items-center gap-2 text-sm text-ink-muted">
          <GraduationCap className="size-4 text-self" aria-hidden="true" /> Prüfungsvorbereitung
        </p>
        <h1 className="font-heading text-[32px] leading-tight md:text-[40px]">{PRUEFUNGSTRAINER_TITEL}</h1>
        <p className="max-w-prose text-[15px]">
          Bis zu 10 Fragen aus den Abschlusstests der Lektionen, die schon dran waren. Fragen, die noch nicht sitzen, kommen
          zuerst. Das ist nur zum Üben und zählt nicht für deinen Fortschritt.
        </p>
      </header>

      {gesamtStand.module.length > 1 && (
        <nav aria-label="Nach Modul filtern" className="flex flex-wrap gap-2">
          {[{ id: null, name: "Alle Module" }, ...gesamtStand.module].map((m) => {
            const aktiv = m.id === modulId;
            return (
              <Link
                key={m.id ?? "alle"}
                href={pruefungstrainerHref(m.id, simuliert ? now : null)}
                aria-current={aktiv ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-brand",
                  aktiv ? "bg-self text-white" : "bg-subtle text-ink hover:bg-self-tint"
                )}
              >
                {m.name}
              </Link>
            );
          })}
        </nav>
      )}

      <section aria-label="Dein Stand" className="flex flex-col gap-3 rounded-karte bg-card p-5 shadow-card">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-[15px]">
            <span className="font-heading text-[28px] leading-none">{stand.sicher}</span>{" "}
            <span className="font-semibold">von {stand.gesamt} Fragen sicher</span>
          </p>
          {gesamtStand.runde_heute && (
            <span className="inline-flex items-center gap-2 text-sm font-semibold">
              <span className="flex size-5 items-center justify-center rounded-full bg-progress" aria-hidden="true">
                <Check className="size-3 text-white" strokeWidth={3} />
              </span>
              Heute schon geübt
            </span>
          )}
        </div>
        <div
          className="h-2 overflow-hidden rounded-full bg-progress-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={prozent}
          aria-label="Anteil sicherer Fragen"
        >
          <div className="h-full rounded-full bg-self" style={{ width: `${prozent}%` }} />
        </div>
        <p className="text-[15px] text-ink-muted">{standText(stand)}</p>
        <p className="text-sm text-ink-muted">Sicher heißt: die letzten zwei Antworten waren richtig.</p>
      </section>

      {stand.gesamt > 0 && (
        // Neuer Filter = neuer Zustand
        <PruefungstrainerRunde
          key={modulId ?? "alle"}
          modulId={modulId}
          testHeute={testHeute}
          startText={gesamtStand.runde_heute ? "Noch eine Runde" : "Runde starten"} />
      )}
    </article>
  );
}
