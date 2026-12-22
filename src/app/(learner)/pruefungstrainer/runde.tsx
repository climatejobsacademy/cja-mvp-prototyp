"use client";

// Prüfungstrainer (SR-118): eine Runde mit bis zu 10 Fragen im Fokus-Rahmen.
// Antwort antippen = sofort Rückmeldung mit Erklärung, dann weiter. Die Fragen
// wählt die Datenbank beim Start (zuerst zum Wiederholen); nach der letzten
// Antwort ist die Runde abgeschlossen und zählt für „heute geübt“.

import { useEffect, useRef, useState, useTransition } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";

import { KartenBild } from "@/components/fachsprache/karten-bild";
import { FormelText } from "@/components/formel-text";
import { Abschluss } from "@/components/lernen/abschluss";
import { FokusRahmen } from "@/components/lernen/fokus-rahmen";
import { Knopf, KnopfLink } from "@/components/lernen/knopf";
import { Abschnitt, Text } from "@/components/lernen/text";
import { WegBalken } from "@/components/lernen/weg";
import { mitVerbindung } from "@/lib/mit-verbindung";
import { ersteOffene, type Frage } from "@/lib/pruefung";
import { PRUEFUNGSTRAINER_TITEL, rundenFazit } from "@/lib/pruefungstrainer";

import { ChatImFokus } from "../content/[lessonId]/fokus-seite";
import { FrageOptionen, FrageRueckmeldung } from "../content/[lessonId]/pruefung-abschnitt";
import { rundeAntworten } from "./actions";

export type Runde = { id: string; fragen: Frage[] };

export function TrainerRunde({
  runde,
  onNochmal,
  laedt,
  startFehler,
}: {
  runde: Runde;
  onNochmal: () => void;
  /** die nächste Runde wird geladen */
  laedt: boolean;
  startFehler: string | null;
}) {
  const [fragen, setFragen] = useState(runde.fragen);
  const n = fragen.length;
  const [index, setIndex] = useState(() => Math.min(ersteOffene(runde.fragen), n - 1));
  const [fertig, setFertig] = useState(() => runde.fragen.every((f) => f.antwort !== null));
  const [fehler, setFehler] = useState<string | null>(null);
  /** Antwort gespeichert, aber die Rückmeldung ging unterwegs verloren */
  const [ohneErklaerung, setOhneErklaerung] = useState(false);
  const [prueft, startTransition] = useTransition();
  const titelRef = useRef<HTMLHeadingElement>(null);
  const ergebnisRef = useRef<HTMLDivElement>(null);
  const weiterRef = useRef<HTMLButtonElement>(null);
  const optionenRef = useRef<HTMLDivElement>(null);
  const zuletztRef = useRef(0);

  const frage = fragen[index];
  const antwort = frage?.antwort ?? null;
  const richtig = fragen.filter((f) => f.antwort?.richtig).length;
  const kommtWieder = fragen.filter((f) => f.antwort && !f.antwort.richtig);
  const ausgewertet = fragen.filter((f) => f.antwort).length;
  const kannWeiter = antwort !== null || ohneErklaerung;

  // Neue Frage oder Ergebnis: ganz nach oben, Fokus auf die Frage oder das Ergebnis (Tastatur, Screenreader).
  useEffect(() => {
    (fertig ? ergebnisRef : titelRef).current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [index, fertig]);

  // Beim Prüfen sind die Antworten gesperrt und verlieren den Tastaturfokus: danach auf „Nächste Frage“
  // oder, nach einem Fehler, zurück auf die gewählte Antwort.
  useEffect(() => {
    if (prueft || fertig) return;
    if (kannWeiter) weiterRef.current?.focus({ preventScroll: true });
    else if (fehler) optionenRef.current?.querySelectorAll<HTMLElement>('[role="radio"]')[zuletztRef.current]?.focus({ preventScroll: true });
  }, [prueft, fertig, kannWeiter, fehler]);

  function antworten(option: number) {
    if (kannWeiter || prueft) return;
    zuletztRef.current = frage.optionen.findIndex((o) => o.nr === option);
    setFehler(null);
    startTransition(async () => {
      const r = await mitVerbindung(rundeAntworten(runde.id, frage.id, option));
      if (!r.ok) {
        setFehler(r.fehler);
        setOhneErklaerung("gespeichert" in r && r.gespeichert === true);
        return;
      }
      setFragen((alt) => alt.map((f, i) => (i === index ? { ...f, antwort: r.antwort } : f)));
    });
  }

  function naechste() {
    setFehler(null);
    setOhneErklaerung(false);
    if (index + 1 < n) setIndex(index + 1);
    else setFertig(true);
  }

  const meldung = fehler ?? startFehler;
  const fehlerText = meldung && (
    <p className="pb-2 text-[16px] text-destructive" role="alert">
      {meldung}
    </p>
  );

  if (fertig) {
    const ergebnis = ausgewertet > 0 ? `${richtig} von ${ausgewertet} richtig` : undefined;
    return (
      <FokusRahmen
        zurueck="/home"
        ort={PRUEFUNGSTRAINER_TITEL}
        chat={<ChatImFokus />}
        aktion={
          <>
            {fehlerText}
            <KnopfLink art="haupt" breit href="/home">
              Zurück zu Home <ArrowRight aria-hidden="true" />
            </KnopfLink>
          </>
        }
        nebenwege={
          <Knopf art="text" onClick={onNochmal} disabled={laedt}>
            {laedt ? "Lädt …" : "Noch eine Runde"} <RotateCcw aria-hidden="true" />
          </Knopf>
        }
      >
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
          <div ref={ergebnisRef} tabIndex={-1} role="group" aria-label={`Geschafft! ${ergebnis ?? ""}`} className="outline-none">
            <Abschluss ergebnis={ergebnis}>
              <Text>{rundenFazit(richtig, ausgewertet)}</Text>
            </Abschluss>
          </div>
          {kommtWieder.length > 0 && (
            <Abschnitt id="kommt-wieder" titel={kommtWieder.length === 1 ? "Diese Frage kommt wieder" : "Diese Fragen kommen wieder"}>
              <ul role="list" className="divide-y divide-line rounded-zeile border border-line bg-card px-4 text-ink">
                {kommtWieder.map((f) => (
                  <li key={f.id} className="py-3 text-[17px] leading-snug">
                    <FormelText text={f.text} />
                  </li>
                ))}
              </ul>
            </Abschnitt>
          )}
        </div>
      </FokusRahmen>
    );
  }

  return (
    <FokusRahmen
      zurueck="/home"
      ort={<WegBalken was="Prüfungstrainer, Frage" aktuell={index + 1} gesamt={n} />}
      chat={<ChatImFokus />}
      aktion={
        (kannWeiter || fehlerText) && (
          <>
            {fehlerText}
            {kannWeiter && (
              <Knopf ref={weiterRef} art="haupt" breit onClick={naechste}>
                {index + 1 < n ? "Nächste Frage" : "Ergebnis ansehen"} <ArrowRight aria-hidden="true" />
              </Knopf>
            )}
          </>
        )
      }
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
        {frage.bild && <KartenBild key={frage.id} bild={frage.bild} />}
        <h1 ref={titelRef} tabIndex={-1} className="text-[22px] leading-snug font-semibold text-ink outline-none md:text-[26px]">
          <span className="sr-only">
            Frage {index + 1} von {n}:{" "}
          </span>
          <FormelText text={frage.text} />
        </h1>
        <div ref={optionenRef}>
          <FrageOptionen frage={frage} antwort={antwort} wahl={null} onWahl={antworten} gesperrt={prueft || ohneErklaerung} />
        </div>
        <div role="status" aria-live="polite">
          {prueft && !antwort && <Text>Wird geprüft …</Text>}
          {antwort && <FrageRueckmeldung frage={frage} antwort={antwort} />}
        </div>
      </div>
    </FokusRahmen>
  );
}
