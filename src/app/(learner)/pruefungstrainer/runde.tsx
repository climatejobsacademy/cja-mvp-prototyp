"use client";

// Prüfungstrainer (SR-118): eine Runde mit bis zu 10 Fragen. Antwort antippen =
// sofort Rückmeldung mit Erklärung, dann weiter. Die Fragen wählt die
// Datenbank beim Start (zuerst zum Wiederholen); nach der letzten Antwort ist
// die Runde abgeschlossen und zählt für „heute geübt“.

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowRight, CircleCheck, CircleDashed, Play, RotateCcw } from "lucide-react";

import { MarkierterText } from "@/components/fachsprache/vokabel-bereich";
import { KartenBild } from "@/components/fachsprache/karten-bild";
import type { Frage } from "@/lib/pruefung";
import { rundenFazit } from "@/lib/pruefungstrainer";
import { cn } from "@/lib/utils";

import { FrageOptionen, FrageRueckmeldung } from "../content/[lessonId]/pruefung-abschnitt";
import { rundeAntworten, rundeStarten } from "./actions";

const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";
const KNOPF = cn(
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-bold transition-[background-color] disabled:cursor-not-allowed disabled:opacity-45 [&_svg]:size-[17px] motion-reduce:transition-none",
  FOKUS
);
const PRIMAER = cn(KNOPF, "bg-brand text-white hover:bg-brand/90");
const SEKUNDAER = cn(KNOPF, "border border-border bg-white text-ink hover:bg-subtle");

type Runde = { id: string; fragen: Frage[] };

export function PruefungstrainerRunde({
  modulId,
  testHeute,
  startText,
}: {
  modulId: string | null;
  /** simuliertes Datum (YYYY-MM-DD) zum Testen, sonst null */
  testHeute: string | null;
  startText: string;
}) {
  const [runde, setRunde] = useState<Runde | null>(null);
  const [index, setIndex] = useState(0);
  const [fertig, setFertig] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laedt, startTransition] = useTransition();
  const titelRef = useRef<HTMLHeadingElement>(null);

  function starten() {
    if (laedt) return;
    setFehler(null);
    startTransition(async () => {
      const r = await rundeStarten(modulId, testHeute);
      if (!r.ok) {
        setFehler(r.fehler);
        return;
      }
      setRunde({ id: r.rundeId, fragen: r.fragen });
      setIndex(0);
      setFertig(false);
      requestAnimationFrame(() => titelRef.current?.focus());
    });
  }

  if (!runde) {
    return (
      <div className="flex flex-col gap-3">
        <button type="button" className={cn(PRIMAER, "min-h-14 w-full text-[17px] sm:w-auto sm:self-start sm:px-8")} onClick={starten} disabled={laedt}>
          {laedt ? "Lädt …" : startText}
          <Play aria-hidden="true" />
        </button>
        {fehler && (
          <p className="text-sm text-destructive" role="alert">
            {fehler}
          </p>
        )}
      </div>
    );
  }

  const fragen = runde.fragen;
  const n = fragen.length;
  const frage = fragen[index];
  const antwort = frage?.antwort ?? null;
  const richtig = fragen.filter((f) => f.antwort?.richtig).length;

  function antworten(option: number) {
    if (!runde || antwort || laedt) return;
    setFehler(null);
    const rundeId = runde.id;
    startTransition(async () => {
      const r = await rundeAntworten(rundeId, frage.id, option);
      if (!r.ok) {
        setFehler(r.fehler);
        return;
      }
      setRunde((alt) => (alt ? { ...alt, fragen: alt.fragen.map((f, i) => (i === index ? { ...f, antwort: r.antwort } : f)) } : alt));
    });
  }

  function naechste() {
    setFehler(null);
    if (index + 1 < n) {
      setIndex(index + 1);
    } else {
      setFertig(true);
    }
    // Fokus auf die Überschrift, damit Tastatur und Screenreader bei der neuen Frage landen.
    requestAnimationFrame(() => titelRef.current?.focus());
  }

  return (
    <section aria-labelledby="runde-titel" className="flex flex-col gap-4">
      <h2 id="runde-titel" ref={titelRef} tabIndex={-1} className="sr-only">
        {fertig ? "Ergebnis der Runde" : `Frage ${index + 1} von ${n}`}
      </h2>
      {fertig ? (
        <div className="flex flex-col gap-4" role="status">
          <div className="flex flex-col gap-3 rounded-karte bg-card p-5 shadow-card">
            <p className="flex flex-col">
              <span className="font-heading text-[34px] leading-tight text-ink">
                {richtig} von {n} richtig
              </span>
              <span className="text-[15px] font-semibold text-ink">{rundenFazit(richtig, n)}</span>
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
                    <span className="font-semibold">{ok ? "Richtig" : "Kommt wieder"}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link href="/home" className={PRIMAER}>
              Zur Startseite
              <ArrowRight aria-hidden="true" />
            </Link>
            <button type="button" className={SEKUNDAER} onClick={starten} disabled={laedt}>
              {laedt ? "Lädt …" : "Noch eine Runde"}
              <RotateCcw aria-hidden="true" />
            </button>
          </div>
          {fehler && (
            <p className="text-sm text-destructive" role="alert">
              {fehler}
            </p>
          )}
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

          <p className="text-[20px] leading-snug font-semibold text-ink md:text-[22px]">
            <MarkierterText text={frage.text} />
          </p>

          <FrageOptionen frage={frage} antwort={antwort} wahl={null} onWahl={antworten} gesperrt={laedt} />

          <div role="status" aria-live="polite">
            {laedt && !antwort && <p className="text-sm text-ink-muted">Wird geprüft …</p>}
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
    </section>
  );
}
