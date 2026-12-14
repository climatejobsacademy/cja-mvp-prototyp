"use client";

// Wissens-Check (0088, Produkt-Lead 09.12.2026): fünf feste Prüfungsfragen als
// Übung. Antwort antippen = sofort Rückmeldung mit Erklärung, dann weiter.
// Zählt nicht für Abschluss und Kompetenzring. Fragen und Optionen kommen
// gemischt vom Server; „Nochmal üben“ mischt neu.

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowRight, CircleCheck, CircleDashed, RotateCcw } from "lucide-react";

import { MarkierterText } from "@/components/fachsprache/vokabel-bereich";
import { KartenBild } from "@/components/fachsprache/karten-bild";
import type { Frage } from "@/lib/pruefung";
import { cn } from "@/lib/utils";
import { gemischteFragen, WISSENS_CHECK_TITEL, wissensCheckFazit } from "@/lib/wissens-check";

import { FrageOptionen, FrageRueckmeldung } from "./pruefung-abschnitt";
import { wissensCheckAntworten } from "./wissens-check-actions";

const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";
const KNOPF = cn(
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-bold transition-[background-color] disabled:cursor-not-allowed disabled:opacity-45 [&_svg]:size-[17px] motion-reduce:transition-none",
  FOKUS
);
const PRIMAER = cn(KNOPF, "bg-brand text-white hover:bg-brand/90");
const SEKUNDAER = cn(KNOPF, "border border-border bg-white text-ink hover:bg-subtle");

export function WissensCheckKarte({
  lessonId,
  fragen: start,
  weiter,
}: {
  lessonId: string;
  /** schon gemischt (Server) */
  fragen: Frage[];
  weiter: { label: string; href: string };
}) {
  const [fragen, setFragen] = useState<Frage[]>(start);
  const [index, setIndex] = useState(0);
  const [fertig, setFertig] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [speichert, startTransition] = useTransition();
  const titelRef = useRef<HTMLHeadingElement>(null);

  const n = fragen.length;
  const frage = fragen[index];
  const antwort = frage?.antwort ?? null;
  const richtig = fragen.filter((f) => f.antwort?.richtig).length;

  function antworten(option: number) {
    if (antwort || speichert) return;
    setFehler(null);
    startTransition(async () => {
      const r = await wissensCheckAntworten(lessonId, frage.id, option);
      if (!r.ok) {
        setFehler(r.fehler);
        return;
      }
      setFragen((alt) => alt.map((f, i) => (i === index ? { ...f, antwort: r.antwort } : f)));
    });
  }

  function naechste() {
    setFehler(null);
    if (index + 1 < n) {
      setIndex(index + 1);
      return;
    }
    setFertig(true);
    requestAnimationFrame(() => titelRef.current?.focus());
  }

  function nochmal() {
    setFragen(gemischteFragen(fragen));
    setIndex(0);
    setFertig(false);
    setFehler(null);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 ref={titelRef} tabIndex={-1} className="text-[22px] leading-snug font-semibold text-ink outline-none md:text-[26px]">
          {WISSENS_CHECK_TITEL}
        </h1>
        <p className="text-[15px] text-ink">
          {n} Fragen aus dem Abschlusstest. Nach jeder Antwort siehst du sofort, ob sie stimmt und warum. Das ist nur zum Üben
          und zählt nicht für deinen Fortschritt.
        </p>
      </div>

      {fertig ? (
        <div className="flex flex-col gap-4" role="status">
          <div className="flex flex-col gap-3 rounded-karte bg-card p-5 shadow-card">
            <p className="flex flex-col">
              <span className="font-heading text-[34px] leading-tight text-ink">
                {richtig} von {n} richtig
              </span>
              <span className="text-[15px] font-semibold text-ink">{wissensCheckFazit(richtig, n)}</span>
            </p>
            <ul className="flex flex-col divide-y divide-line">
              {fragen.map((f, i) => {
                const ok = !!f.antwort?.richtig;
                const Icon = ok ? CircleCheck : CircleDashed;
                return (
                  <li key={f.id} className="flex items-center justify-between gap-3 py-2 text-[14px] text-ink">
                    <span className="flex items-center gap-2">
                      <Icon className={cn("size-4", ok ? "text-progress" : "text-ink-muted")} aria-hidden="true" />
                      Frage {i + 1}
                    </span>
                    <span className="font-semibold">{ok ? "Richtig" : "Noch üben"}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link href={weiter.href} className={PRIMAER}>
              {weiter.label}
              <ArrowRight aria-hidden="true" />
            </Link>
            <button type="button" className={SEKUNDAER} onClick={nochmal}>
              Nochmal üben
              <RotateCcw aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-5 rounded-zeile bg-self-tint p-5 md:p-6">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-ink-muted">
              Frage {index + 1} von {n}
            </span>
            <div className="h-1.5 overflow-hidden rounded-full bg-white" aria-hidden="true">
              <div className="h-full rounded-full bg-self" style={{ width: `${(fragen.filter((f) => f.antwort).length / n) * 100}%` }} />
            </div>
          </div>

          {frage.bild && <KartenBild key={frage.id} bild={frage.bild} />}

          <h2 className="text-[20px] leading-snug font-semibold text-ink md:text-[22px]">
            <MarkierterText text={frage.text} />
          </h2>

          {/* Antippen genügt: Rückmeldung kommt sofort (anders als in der Prüfung). */}
          <FrageOptionen frage={frage} antwort={antwort} wahl={null} onWahl={antworten} gesperrt={speichert} />

          <div role="status" aria-live="polite">
            {speichert && !antwort && <p className="text-sm text-ink-muted">Wird geprüft …</p>}
            {antwort && <FrageRueckmeldung frage={frage} antwort={antwort} />}
          </div>

          {antwort && (
            <button type="button" className={cn(PRIMAER, "self-start")} onClick={naechste}>
              {index + 1 < n ? "Nächste Frage" : "Ergebnis ansehen"}
              <ArrowRight aria-hidden="true" />
            </button>
          )}
          {fehler && (
            <p className="text-sm text-destructive" role="alert">
              {fehler}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
