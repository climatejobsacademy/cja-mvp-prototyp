"use client";

// Prüfungstrainer (SR-118): Startseite mit Hauptknopf und Stand; ist eine Runde
// gestartet, ersetzt sie die Startseite im Fokus-Rahmen (runde.tsx).

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, CircleCheck, Play, RotateCcw, Sparkles } from "lucide-react";

import { Hauptkarte } from "@/components/lernen/hauptkarte";
import { Knopf } from "@/components/lernen/knopf";
import { Abschnitt, Text, Titel } from "@/components/lernen/text";
import { mitVerbindung } from "@/lib/mit-verbindung";
import { ALLE_MODULE, PRUEFUNGSTRAINER_TITEL } from "@/lib/pruefungstrainer";
import { cn } from "@/lib/utils";

import { rundeStarten } from "./actions";
import { TrainerRunde, type Runde } from "./runde";

export type TrainerStand = { gesamt: number; sicher: number; wiederholen: number };

function Stand({ stand }: { stand: TrainerStand }) {
  const neu = Math.max(0, stand.gesamt - stand.sicher - stand.wiederholen);
  const anteil = (n: number) => `${(n / stand.gesamt) * 100}%`;
  return (
    <Abschnitt id="stand" titel={stand.gesamt === 1 ? "Deine Frage" : `Deine ${stand.gesamt} Fragen`}>
      <div className="flex flex-col gap-4 rounded-zeile border border-line bg-card p-4 md:p-5">
        {/* Ein Balken, drei Teile: sicher, üben, neu */}
        <div className="flex h-3 overflow-hidden rounded-full bg-progress-track" aria-hidden="true">
          <div className="h-full bg-self" style={{ width: anteil(stand.sicher) }} />
          <div className="h-full bg-brand" style={{ width: anteil(stand.wiederholen) }} />
        </div>
        <dl className="grid grid-cols-3 gap-2">
          {[
            { zahl: stand.sicher, wort: "sicher", Icon: CircleCheck, farbe: "text-self" },
            { zahl: stand.wiederholen, wort: "üben", Icon: RotateCcw, farbe: "text-brand" },
            { zahl: neu, wort: "neu", Icon: Sparkles, farbe: "text-ink" },
          ].map(({ zahl, wort, Icon, farbe }) => (
            <div key={wort} className="flex flex-col items-center gap-1">
              <Icon className={cn("size-6", farbe)} aria-hidden="true" />
              {/* dt vor dd (gültiges dl), angezeigt unter der Zahl */}
              <dt className="order-last text-[16px] font-semibold">{wort}</dt>
              <dd className="font-heading text-[30px] leading-none">{zahl}</dd>
            </div>
          ))}
        </dl>
        <Text>Sicher heißt: 2-mal hintereinander richtig.</Text>
      </div>
    </Abschnitt>
  );
}

export function TrainerAnsicht({
  modulId,
  testHeute,
  stand,
  rundeHeute,
  module,
  runde: start = null,
}: {
  modulId: string | null;
  /** simuliertes Datum (YYYY-MM-DD) zum Testen, sonst null */
  testHeute: string | null;
  stand: TrainerStand;
  /** heute schon eine Runde abgeschlossen */
  rundeHeute: boolean;
  /** Filter nach Modul, leer bei nur einem Modul mit Fragen */
  module: { id: string; name: string; href: string }[];
  /** laufende Runde, nur für die Vorschau */
  runde?: Runde | null;
}) {
  const [runde, setRunde] = useState<Runde | null>(start);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laedt, startTransition] = useTransition();
  const knopfRef = useRef<HTMLButtonElement>(null);

  // Beim Laden ist der Knopf gesperrt und verliert den Tastaturfokus; nach einem Fehler bekommt er ihn zurück.
  useEffect(() => {
    if (fehler && !laedt) knopfRef.current?.focus();
  }, [fehler, laedt]);

  function starten() {
    if (laedt) return;
    setFehler(null);
    startTransition(async () => {
      const r = await mitVerbindung(rundeStarten(modulId, testHeute));
      if (!r.ok) {
        setFehler(r.fehler);
        return;
      }
      setRunde({ id: r.rundeId, fragen: r.fragen });
    });
  }

  // Neue Runde = neuer Zustand
  if (runde) return <TrainerRunde key={runde.id} runde={runde} onNochmal={starten} laedt={laedt} startFehler={fehler} />;

  const anzahl = Math.min(10, stand.gesamt);
  const fragen = `${anzahl} ${anzahl === 1 ? "Frage" : "Fragen"}`;

  return (
    <div data-breit className="flex flex-col gap-5 text-ink md:gap-6">
      <div className="flex flex-col gap-1">
        <Link
          href="/home"
          className="flex min-h-11 w-fit items-center gap-2 rounded-md text-[16px] outline-hidden hover:underline focus-visible:ring-2 focus-visible:ring-brand"
        >
          <ArrowLeft className="size-5" aria-hidden="true" /> Home
        </Link>
        <Titel>{PRUEFUNGSTRAINER_TITEL}</Titel>
      </div>

      {module.length > 0 && (
        <nav aria-label="Modul" className="flex flex-wrap gap-2">
          {module.map((m) => {
            const aktiv = m.id === (modulId ?? ALLE_MODULE);
            return (
              <Link
                key={m.id}
                href={m.href}
                aria-current={aktiv ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-full px-4 py-2 text-[16px] font-semibold outline-hidden focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2",
                  aktiv ? "bg-ink text-white" : "bg-white ring-1 ring-control hover:bg-subtle"
                )}
              >
                {m.name}
              </Link>
            );
          })}
        </nav>
      )}

      {stand.gesamt === 0 ? (
        <div className="rounded-zeile border border-line bg-card p-5">
          <Text>Noch keine Fragen. Sie kommen nach deiner ersten Selbstlern-Lektion.</Text>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 min-[960px]:grid-cols-[1.35fr_1fr] min-[960px]:gap-x-8">
          <Hauptkarte
            titel={rundeHeute ? "Heute geübt" : "Jeden Tag ein bisschen"}
            text={
              rundeHeute
                ? "Stark! Wenn du magst, übe noch eine Runde. Das zählt nicht für deinen Abschlusstest."
                : "Übe mit Fragen aus deinen Lektionen. Das zählt nicht für deinen Abschlusstest."
            }
            aktion={
              <>
                {fehler && (
                  <p className="rounded-xl bg-white p-3 text-[16px] text-destructive" role="alert">
                    {fehler}
                  </p>
                )}
                <Knopf ref={knopfRef} art="haupt" breit onClick={starten} disabled={laedt}>
                  {laedt ? "Lädt …" : rundeHeute ? `Noch ${fragen}` : `${fragen} starten`}
                  {!laedt && <Play aria-hidden="true" />}
                </Knopf>
              </>
            }
          />
          <Stand stand={stand} />
        </div>
      )}
    </div>
  );
}
