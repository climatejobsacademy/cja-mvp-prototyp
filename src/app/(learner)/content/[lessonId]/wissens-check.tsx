"use client";

// Wissens-Check (0088, Produkt-Lead 09.12.2026): fünf feste Prüfungsfragen als
// Übung. Antwort antippen = sofort Rückmeldung mit Erklärung, dann weiter.
// Zählt nicht für Abschluss und Kompetenzring. Fragen und Optionen kommen
// gemischt vom Server; „Nochmal üben“ mischt neu.

import { useRef, useState, useTransition } from "react";
import { ArrowRight, CircleCheck, CircleDashed, RotateCcw } from "lucide-react";

import { MarkierterText, VokabelPlatz } from "@/components/fachsprache/vokabel-bereich";
import { KartenBild } from "@/components/fachsprache/karten-bild";
import type { Frage } from "@/lib/pruefung";
import { Abschluss } from "@/components/lernen/abschluss";
import { Knopf, KnopfLink } from "@/components/lernen/knopf";
import { Text, Titel } from "@/components/lernen/text";
import { cn } from "@/lib/utils";
import { gemischteFragen, WISSENS_CHECK_TITEL, wissensCheckFazit } from "@/lib/wissens-check";

import { FokusFuss, zumAnfang } from "./fokus-seite";
import { FrageOptionen, FrageRueckmeldung } from "./pruefung-abschnitt";
import { wissensCheckAntworten } from "./wissens-check-actions";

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
  const titelRef = useRef<HTMLDivElement>(null);

  const frageRef = useRef<HTMLParagraphElement>(null);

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
      zumAnfang(frageRef);
      return;
    }
    setFertig(true);
    zumAnfang(titelRef);
  }

  function nochmal() {
    setFragen(gemischteFragen(fragen));
    setIndex(0);
    setFertig(false);
    setFehler(null);
    zumAnfang(titelRef);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <div ref={titelRef} tabIndex={-1} className="outline-none">
          <Titel klein>{WISSENS_CHECK_TITEL}</Titel>
        </div>
        {index === 0 && !fertig && <Text>{n} Fragen aus dem Abschlusstest, nur zum Üben. Tippe eine Antwort an.</Text>}
      </div>

      {fertig ? (
        <div className="flex flex-col items-start gap-5">
          <div role="status" className="w-full">
            <Abschluss ebene={2} ergebnis={`${richtig} von ${n} richtig`}>
              <Text>{wissensCheckFazit(richtig, n)}</Text>
            </Abschluss>
          </div>
          <ul role="list" className="w-full divide-y divide-line rounded-zeile border border-line bg-card px-4">
            {fragen.map((f, i) => {
              const ok = !!f.antwort?.richtig;
              const Icon = ok ? CircleCheck : CircleDashed;
              return (
                <li key={f.id} className="flex min-h-11 items-center justify-between gap-3 py-2 text-[16px] text-ink">
                  <span className="flex items-center gap-2">
                    <Icon className={cn("size-5 shrink-0", ok && "text-progress")} aria-hidden="true" />
                    Frage {i + 1}
                  </span>
                  <span className="font-semibold">{ok ? "Richtig" : "Noch üben"}</span>
                </li>
              );
            })}
          </ul>
          <Knopf art="neben" onClick={nochmal}>
            Nochmal üben <RotateCcw aria-hidden="true" />
          </Knopf>
          <FokusFuss fertig>
            <KnopfLink art="haupt" breit href={weiter.href}>
              {weiter.label} <ArrowRight aria-hidden="true" />
            </KnopfLink>
          </FokusFuss>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <p ref={frageRef} tabIndex={-1} className="text-[16px] font-semibold text-ink outline-none">
              Frage {index + 1} von {n}
            </p>
            <div className="h-1.5 overflow-hidden rounded-full bg-progress-track" aria-hidden="true">
              <div className="h-full rounded-full bg-self" style={{ width: `${(fragen.filter((f) => f.antwort).length / n) * 100}%` }} />
            </div>
          </div>

          {frage.bild && <KartenBild key={frage.id} bild={frage.bild} />}

          <VokabelPlatz>
            <h2 className="text-[20px] leading-snug font-semibold text-ink md:text-[22px]">
              <MarkierterText text={frage.text} />
            </h2>
          </VokabelPlatz>

          {/* Antippen genügt: Rückmeldung kommt sofort (anders als in der Prüfung). */}
          <FrageOptionen frage={frage} antwort={antwort} wahl={null} onWahl={antworten} gesperrt={speichert} />

          <div role="status" aria-live="polite">
            {speichert && !antwort && <Text>Wird geprüft …</Text>}
            {antwort && <FrageRueckmeldung frage={frage} antwort={antwort} />}
          </div>

          {fehler && (
            <p className="text-[16px] text-destructive" role="alert">
              {fehler}
            </p>
          )}
          <FokusFuss>
            {antwort && (
              <Knopf art="haupt" breit onClick={naechste}>
                {index + 1 < n ? "Nächste Frage" : "Ergebnis ansehen"} <ArrowRight aria-hidden="true" />
              </Knopf>
            )}
          </FokusFuss>
        </>
      )}
    </div>
  );
}
