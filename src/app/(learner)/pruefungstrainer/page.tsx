import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, CircleCheck, GraduationCap, RotateCcw, Sparkles } from "lucide-react";

import { ZaehltNichtEtikett } from "@/components/zaehlt-nicht-etikett";

import { heuteInBerlin } from "@/lib/date";
import {
  ALLE_MODULE,
  gewaehltesModul,
  PRUEFUNGSTRAINER_TITEL,
  pruefungstrainerFreigeschaltet,
  pruefungstrainerHref,
} from "@/lib/pruefungstrainer";
import { parseNowParameter } from "@/lib/stundenplan";
import { getPruefungstrainerAb, getPruefungstrainerStand } from "@/lib/queries/pruefungstrainer";
import { requireCurrentLearner } from "@/lib/queries/session";
import { cn } from "@/lib/utils";

import { PruefungstrainerRunde } from "./runde";

/**
 * Prüfungstrainer (SR-118, Migration 0102): täglich bis zu 10 Prüfungsfragen
 * der Lektionen, die laut Stundenplan schon dran waren; zuerst die zum
 * Wiederholen. Filter nach Modul, ohne Wahl das aktuelle Modul (18.12.2026).
 * Vor dem Datum der Kohorte (cohort.pruefungstrainer_ab) oder vor der
 * Migration: 404; ab dem Datum ohne Fragen ein freundlicher Hinweis. Login und
 * Einschreibung prüft das Learner-Layout.
 */
export default async function PruefungstrainerSeite({
  searchParams,
}: {
  searchParams: Promise<{ modul?: string | string[]; now?: string }>;
}) {
  const { modul, now } = await searchParams;
  // Simuliertes Datum (?now=2027-01-08T09:00) wie auf Home, nie auf Production; die Datenbank
  // übernimmt es nur mit Testschalter (Staging).
  const simuliert = process.env.VERCEL_ENV !== "production" ? parseNowParameter(now) : null;
  const testHeute = simuliert ? simuliert.slice(0, 10) : null;
  const learner = await requireCurrentLearner();
  const [gesamtStand, ab] = await Promise.all([getPruefungstrainerStand(null, testHeute), getPruefungstrainerAb(learner.cohortId)]);
  // Ab dem Datum der Kohorte erreichbar, auch ohne Fragen (SR-118, geändert 18.12.2026).
  if (!gesamtStand || (!gesamtStand.sichtbar && !pruefungstrainerFreigeschaltet(ab, testHeute ?? heuteInBerlin()))) notFound();
  const modulId = gewaehltesModul(modul, gesamtStand.module, gesamtStand.aktuelles_modul);
  const stand = modulId ? ((await getPruefungstrainerStand(modulId, testHeute)) ?? gesamtStand) : gesamtStand;

  const neu = Math.max(0, stand.gesamt - stand.sicher - stand.wiederholen);
  const anteil = (n: number) => (stand.gesamt > 0 ? (n / stand.gesamt) * 100 : 0);
  const rundeGroesse = Math.min(10, stand.gesamt);

  // Text kurz und einfach (A2, Produkt-Lead 16.12.2026): Stand als drei Zahlen mit Symbol statt Sätzen.
  return (
    <article className="flex flex-col gap-6 text-ink">
      <Link
        href="/home"
        className="flex min-h-11 w-fit items-center gap-1 rounded-sm text-sm text-ink-muted outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-brand"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Zurück zur Startseite
      </Link>
      <header className="flex flex-col gap-3">
        <h1 className="flex items-center gap-3 font-heading text-[32px] leading-tight md:text-[40px]">
          <GraduationCap className="size-8 flex-none text-self md:size-9" aria-hidden="true" />
          {PRUEFUNGSTRAINER_TITEL}
        </h1>
        <p className="text-[17px]">Jeden Tag 10 Fragen aus deinen Lektionen.</p>
        <ZaehltNichtEtikett>Nur Übung</ZaehltNichtEtikett>
      </header>

      {gesamtStand.module.length > 1 && (
        <nav aria-label="Modul" className="flex flex-wrap gap-2">
          {[{ id: ALLE_MODULE, name: "Alle" }, ...gesamtStand.module].map((m) => {
            const aktiv = m.id === (modulId ?? ALLE_MODULE);
            return (
              <Link
                key={m.id}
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

      {stand.gesamt === 0 ? (
        <p className="rounded-karte bg-card p-5 text-[17px] shadow-card">Noch keine Fragen. Sie kommen nach deiner ersten Selbstlern-Lektion.</p>
      ) : (
        <section aria-labelledby="stand-titel" className="flex flex-col gap-4 rounded-karte bg-card p-5 shadow-card md:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 id="stand-titel" className="text-lg font-bold">
              Deine {stand.gesamt} Fragen
            </h2>
            {gesamtStand.runde_heute && (
              <span className="inline-flex items-center gap-2 text-sm font-semibold">
                <span className="flex size-5 items-center justify-center rounded-full bg-progress" aria-hidden="true">
                  <Check className="size-3 text-white" strokeWidth={3} />
                </span>
                Heute geübt
              </span>
            )}
          </div>
          {/* Ein Balken, drei Teile: sicher, üben, neu */}
          <div className="flex h-3 overflow-hidden rounded-full bg-progress-track" aria-hidden="true">
            <div className="h-full bg-progress" style={{ width: `${anteil(stand.sicher)}%` }} />
            <div className="h-full bg-self" style={{ width: `${anteil(stand.wiederholen)}%` }} />
          </div>
          <dl className="grid grid-cols-3 gap-2">
            {[
              { zahl: stand.sicher, wort: "sicher", Icon: CircleCheck, farbe: "text-progress" },
              { zahl: stand.wiederholen, wort: "üben", Icon: RotateCcw, farbe: "text-self" },
              { zahl: neu, wort: "neu", Icon: Sparkles, farbe: "text-ink-muted" },
            ].map(({ zahl, wort, Icon, farbe }) => (
              <div key={wort} className="flex flex-col items-center gap-1 rounded-xl bg-subtle px-2 py-3">
                <Icon className={cn("size-5", farbe)} aria-hidden="true" />
                {/* dt vor dd (gültiges dl), angezeigt unter der Zahl */}
                <dt className="order-last text-sm font-semibold">{wort}</dt>
                <dd className="font-heading text-[28px] leading-none">{zahl}</dd>
              </div>
            ))}
          </dl>
          <p className="flex items-center gap-2 text-sm text-ink-muted">
            <CircleCheck className="size-4 flex-none text-progress" aria-hidden="true" />
            Sicher = 2 × hintereinander richtig
          </p>
        </section>
      )}

      {stand.gesamt > 0 && (
        // Neuer Filter = neuer Zustand
        <PruefungstrainerRunde
          key={modulId ?? "alle"}
          modulId={modulId}
          testHeute={testHeute}
          startText={gesamtStand.runde_heute ? `Noch ${rundeGroesse} Fragen` : `${rundeGroesse} Fragen starten`}
        />
      )}
    </article>
  );
}
