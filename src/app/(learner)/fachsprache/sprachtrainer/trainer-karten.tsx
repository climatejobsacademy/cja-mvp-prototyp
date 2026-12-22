"use client";

import { useEffect, useReducer, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, Repeat2, Shuffle } from "lucide-react";

import { FlashcardFlaeche, type FlashcardInhalt } from "@/components/fachsprache/flashcard";
import { Abschluss } from "@/components/lernen/abschluss";
import { Knopf, KnopfLink } from "@/components/lernen/knopf";
import { gemischt, woerterText } from "@/lib/sprachtrainer";
import { KARTEN_START, kartenSchritt, type KartenAktion, type KartenZustand } from "@/lib/warmup-karten";

import { heuteErledigt } from "./actions";

// Sprachtrainer (SR-101): freies Üben mit den Flashcards der Auswahl. Die
// Reihenfolge kommt schon gemischt vom Server; „Neu mischen“ mischt im Browser
// und beginnt von vorn. Gespeichert wird nur „erledigt“ für die Warm-ups des
// Tages, wenn im Reiter „Heute“ die letzte Karte erreicht ist (SR-110,
// `erledigtWarmups`); kein Lernstand, keine competency_evidence.
// Die Knöpfe stehen im Fuß des Fokus-Rahmens (`aktion`, `neben`).

export function TrainerKarten({
  karten,
  auswahl,
  erledigtWarmups = [],
  zurueck,
  aktion: aktionPlatz,
  neben,
  drucken,
}: {
  karten: FlashcardInhalt[];
  /** Tag oder Woche der Auswahl, zum Beispiel „Mo, 04.01.“ */
  auswahl: string | null;
  erledigtWarmups?: string[];
  zurueck: { href: string; label: string };
  aktion: HTMLElement | null;
  neben: HTMLElement | null;
  drucken: ReactNode;
}) {
  const [reihe, setReihe] = useState(karten);
  const anzahl = reihe.length;
  const [zustand, aktion] = useReducer((z: KartenZustand, a: KartenAktion) => kartenSchritt(z, a, anzahl), KARTEN_START);

  // Neue Karte oder fertig: nach oben, Fokus auf das Wort bzw. das Ergebnis. Beim Umdrehen bleibt der
  // Fokus auf dem Hauptknopf (schneller weiter mit der Tastatur), die Erklärung sagt die Live-Region an.
  const kopf = useRef<HTMLHeadingElement>(null);
  const ergebnis = useRef<HTMLDivElement>(null);
  const erster = useRef(true);
  useEffect(() => {
    if (erster.current) {
      erster.current = false;
      return;
    }
    (zustand.fertig ? ergebnis : kopf).current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [zustand.nr, zustand.fertig, reihe]);

  // Der Hauptknopf wechselt an derselben Stelle seine Aufgabe: Ein Doppeltipp soll nichts überspringen.
  const zuletzt = useRef(-Infinity);
  function doppelt() {
    const jetzt = performance.now();
    if (jetzt - zuletzt.current < 350) return true;
    zuletzt.current = jetzt;
    return false;
  }

  // Beim ersten Erreichen des Abschlusses „erledigt“ speichern; die Datenbank ignoriert Wiederholungen.
  const gemeldet = useRef(false);
  useEffect(() => {
    if (zustand.fertig && !gemeldet.current && erledigtWarmups.length > 0) {
      gemeldet.current = true;
      // Bricht die Verbindung ab, bleibt es still wie bei anderen Fehlern (actions.ts).
      heuteErledigt(erledigtWarmups).catch(() => {});
    }
  }, [zustand.fertig, erledigtWarmups]);

  function neuMischen() {
    setReihe((r) => gemischt(r));
    aktion({ typ: "nochmal" });
  }

  const karte = reihe[zustand.nr];
  const mischen = (
    <Knopf art="text" onClick={neuMischen}>
      <Shuffle aria-hidden="true" /> Neu mischen
    </Knopf>
  );
  const zurueckKnopf = (
    <Knopf art="text" onClick={() => aktion({ typ: "zurueck" })}>
      <ArrowLeft aria-hidden="true" /> Zurück
    </Knopf>
  );
  const weiter = (
    <>
      {zustand.nr === anzahl - 1 ? "Fertig" : "Nächstes Wort"} <ArrowRight aria-hidden="true" />
    </>
  );

  if (zustand.fertig) {
    return (
      <>
        <div ref={ergebnis} tabIndex={-1} role="group" aria-label={`Geschafft! ${woerterText(anzahl)} geübt`} className="outline-none">
          <Abschluss ebene={2} ergebnis={`${woerterText(anzahl)} geübt`} />
        </div>
        <div className="flex flex-wrap gap-x-6">{drucken}</div>
        {aktionPlatz &&
          createPortal(
            <KnopfLink art="haupt" breit href={zurueck.href} onClick={(e) => doppelt() && e.preventDefault()}>
              {zurueck.label} <ArrowRight aria-hidden="true" />
            </KnopfLink>,
            aktionPlatz
          )}
        {neben &&
          createPortal(
            <>
              {zurueckKnopf}
              {mischen}
            </>,
            neben
          )}
      </>
    );
  }

  return (
    <>
      <p className="flex flex-wrap items-baseline justify-between gap-x-4 text-[16px]">
        <span className="font-bold" aria-live="polite">
          Wort {zustand.nr + 1} von {anzahl}
        </span>
        {auswahl && <span>{auswahl}</span>}
      </p>
      <p className="sr-only" role="status">
        {zustand.umgedreht ? `${karte.erklaerung} Beispiel: ${karte.beispiel}` : ""}
      </p>
      <section aria-labelledby="wort">
        <FlashcardFlaeche
          karte={karte}
          umgedreht={zustand.umgedreht}
          kopfRef={kopf}
          animationsKey={`${karte.wort}-${zustand.nr}-${zustand.umgedreht}`}
          lesbar
        />
      </section>
      <div className="flex flex-wrap gap-x-6">
        {zustand.umgedreht && (
          <Knopf art="text" onClick={() => aktion({ typ: "umdrehen" })}>
            <Repeat2 aria-hidden="true" /> Vorderseite zeigen
          </Knopf>
        )}
        {mischen}
        {drucken}
      </div>
      {aktionPlatz &&
        createPortal(
          zustand.umgedreht ? (
            <Knopf art="haupt" breit onClick={() => doppelt() || aktion({ typ: "weiter" })}>
              {weiter}
            </Knopf>
          ) : (
            <Knopf art="haupt" breit onClick={() => doppelt() || aktion({ typ: "umdrehen" })}>
              Erklärung zeigen <Repeat2 aria-hidden="true" />
            </Knopf>
          ),
          aktionPlatz
        )}
      {neben &&
        createPortal(
          <>
            {zustand.nr > 0 && zurueckKnopf}
            {!zustand.umgedreht && (
              <Knopf art="text" className="ml-auto md:ml-0" onClick={() => aktion({ typ: "weiter" })}>
                {weiter}
              </Knopf>
            )}
          </>,
          neben
        )}
    </>
  );
}
