"use client";

// Abschlusstest als Fokus-Seite (Lektionslayout 08.12.2026): „Abschlusstest ·
// Frage x von n“, Antwortkarten als Radiogruppe, „Weiter“. Keine Rückmeldung
// je Frage, kein Fachsprache-Klick; das Ergebnis steht danach in der Lektion.
// Ziehung, Wertung und Abschluss macht wie bisher die Datenbank
// (fn_pruefung_starten liefert einen offenen Durchgang zurück, statt einen
// zweiten anzulegen).

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Maximize2, X } from "lucide-react";

import { ZoomFenster } from "@/components/bild-zoom";
import { FormelText } from "@/components/formel-text";
import { KartenBild } from "@/components/fachsprache/karten-bild";
import { ersteOffene, optionName, type Frage } from "@/lib/pruefung";
import type { PruefungStand } from "@/lib/queries/pruefung";
import { ChatAusImTest } from "@/components/lernhilfen/chat-hinweis-kontext";
import { cn } from "@/lib/utils";

import { FOKUS, PRIMAER } from "../knoepfe";
import { pruefungAntworten, pruefungStarten } from "../pruefung-actions";

type Lauf = { durchgangId: string; fragen: Frage[]; index: number };

function startIndex(fragen: Frage[]): number {
  return Math.min(ersteOffene(fragen), fragen.length - 1);
}

export function TestFokus({ lessonId, stand }: { lessonId: string; stand: PruefungStand }) {
  const router = useRouter();
  const offen = stand.durchgaenge.find((d) => d.richtig === null) ?? null;
  const [lauf, setLauf] = useState<Lauf | null>(() =>
    offen && stand.offeneFragen ? { durchgangId: offen.id, fragen: stand.offeneFragen, index: startIndex(stand.offeneFragen) } : null
  );
  const [wahl, setWahl] = useState<number | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laedt, startTransition] = useTransition();
  const gestartet = useRef(false);
  const titelRef = useRef<HTMLHeadingElement>(null);

  // Ohne offenen Durchgang: beim Öffnen der Seite einen starten.
  useEffect(() => {
    if (lauf || gestartet.current) return;
    gestartet.current = true;
    startTransition(async () => {
      const r = await pruefungStarten(lessonId);
      if (!r.ok) {
        setFehler(r.fehler);
        return;
      }
      setLauf({ durchgangId: r.durchgangId, fragen: r.fragen, index: startIndex(r.fragen) });
    });
  }, [lauf, lessonId]);

  function weiter() {
    if (!lauf || wahl === null) return;
    const frage = lauf.fragen[lauf.index];
    setFehler(null);
    startTransition(async () => {
      const r = await pruefungAntworten(lessonId, lauf.durchgangId, frage.id, wahl);
      if (!r.ok) {
        setFehler(r.fehler);
        return;
      }
      const fragen = lauf.fragen.map((f, i) => (i === lauf.index ? { ...f, antwort: r.antwort } : f));
      const naechste = fragen.findIndex((f, i) => i > lauf.index && f.antwort === null);
      const irgendeine = fragen.findIndex((f) => f.antwort === null);
      if (r.abgeschlossen || irgendeine < 0) {
        // Ergebnis zurück in der Lektion.
        router.push(`/content/${lessonId}`);
        router.refresh();
        return;
      }
      setWahl(null);
      setLauf({ ...lauf, fragen, index: naechste >= 0 ? naechste : irgendeine });
      requestAnimationFrame(() => titelRef.current?.focus());
    });
  }

  const n = lauf?.fragen.length ?? 0;
  const frage = lauf ? lauf.fragen[lauf.index] : null;
  const beantwortet = lauf ? lauf.fragen.filter((f) => f.antwort !== null).length : 0;

  return (
    <>
      <ChatAusImTest />
      <header className="flex items-center justify-between gap-2">
        <Link
          href={`/content/${lessonId}`}
          aria-label="Zurück zur Lektion"
          className={cn("flex size-11 shrink-0 items-center justify-center rounded-full text-ink hover:bg-subtle", FOKUS)}
        >
          <X className="size-6" aria-hidden="true" />
        </Link>
        <p className="min-w-0 truncate text-center text-[14px] font-semibold text-ink-muted">
          Abschlusstest{lauf ? ` · Frage ${lauf.index + 1} von ${n}` : ""}
        </p>
        <span className="size-11 shrink-0" aria-hidden="true" />
      </header>

      {lauf && (
        <div className="flex gap-1" aria-hidden="true">
          {lauf.fragen.map((f, i) => (
            <span
              key={f.id}
              className={cn("h-1.5 flex-1 rounded-full", i === lauf.index ? "bg-brand" : f.antwort ? "bg-ink" : "bg-progress-track")}
            />
          ))}
        </div>
      )}

      {!frage ? (
        <p className="text-[15px] text-ink-muted" role="status">
          {fehler ?? "Der Test wird geladen …"}
        </p>
      ) : (
        <>
          {frage.bild && <KartenBild key={frage.id} bild={frage.bild} />}
          <h1 ref={titelRef} tabIndex={-1} id="frage-titel" className="text-[20px] leading-snug font-semibold text-ink outline-none md:text-[24px]">
            <FormelText text={frage.text} />
          </h1>
          <div role="radiogroup" aria-labelledby="frage-titel" className="flex flex-col gap-2.5">
            {frage.optionen.map((o) => {
              const gewaehlt = wahl === o.nr;
              return (
                <div key={o.nr} className="relative">
                  <label
                    className={cn(
                      "flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 bg-white px-4 py-3 text-[16px] text-ink transition-colors has-focus-visible:ring-2 has-focus-visible:ring-brand has-focus-visible:ring-offset-2 motion-reduce:transition-none",
                      gewaehlt ? "border-brand bg-brand-tint font-semibold" : "border-transparent shadow-card hover:bg-subtle",
                      o.bild && "pr-16"
                    )}
                  >
                    <input
                      type="radio"
                      name={`frage-${frage.id}`}
                      value={o.nr}
                      checked={gewaehlt}
                      disabled={laedt}
                      onChange={() => setWahl(o.nr)}
                      aria-label={o.text ? undefined : optionName(o)}
                      className="size-5 shrink-0 accent-brand"
                    />
                    {o.bild ? (
                      <span className="flex min-w-0 flex-1 flex-col gap-2">
                        {/* Signierter Link, bewusst einfaches <img> wie in KartenBild. */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={o.bild.url} alt={o.text ? o.bild.alt : ""} className="max-h-40 w-auto max-w-full self-start rounded-lg object-contain" />
                        {o.text && <FormelText text={o.text} />}
                        {o.bild.quelle && <span className="text-[11px] leading-snug font-normal break-words opacity-80">{o.bild.quelle}</span>}
                      </span>
                    ) : (
                      <FormelText text={o.text} />
                    )}
                  </label>
                  {o.bild && (
                    <ZoomFenster
                      src={o.bild.url}
                      alt={o.bild.alt}
                      className="absolute top-2 right-2 inline-flex size-11 cursor-zoom-in items-center justify-center rounded-full bg-white text-self shadow-card outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    >
                      <Maximize2 className="size-5" aria-hidden="true" />
                    </ZoomFenster>
                  )}
                </div>
              );
            })}
          </div>
          <button type="button" className={cn(PRIMAER, "w-full sm:w-auto sm:self-start")} onClick={weiter} disabled={wahl === null || laedt}>
            {laedt ? "Wird gespeichert …" : beantwortet + 1 >= n ? "Test abgeben" : "Weiter"}
            {!laedt && <ArrowRight aria-hidden="true" />}
          </button>
          {fehler && (
            <p className="text-sm text-destructive" role="alert">
              {fehler}
            </p>
          )}
        </>
      )}
    </>
  );
}
