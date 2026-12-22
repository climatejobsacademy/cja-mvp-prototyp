"use client";

// Abschlusstest im Fokus-Rahmen (Lektionslayout 08.12.2026, neue Oberfläche
// 22.12.2026): oben „x von n“, Antwortkarten als Radiogruppe, „Weiter“ im Fuß,
// ohne Chat (SR-107) und ohne Nebenwege. Keine Rückmeldung je Frage, kein Fachsprache-Klick; das Ergebnis steht danach in der Lektion.
// Ziehung, Wertung und Abschluss macht wie bisher die Datenbank
// (fn_pruefung_starten liefert einen offenen Durchgang zurück, statt einen
// zweiten anzulegen).

import { useEffect, useRef, useState, useTransition } from "react";
import { unstable_rethrow, useRouter } from "next/navigation";
import { ArrowRight, Maximize2 } from "lucide-react";

import { ZoomFenster } from "@/components/bild-zoom";
import { FormelText } from "@/components/formel-text";
import { KartenBild } from "@/components/fachsprache/karten-bild";
import { ersteOffene, optionName, type Frage } from "@/lib/pruefung";
import type { PruefungStand } from "@/lib/queries/pruefung";
import { ChatAusImTest } from "@/components/lernhilfen/chat-hinweis-kontext";
import { FokusRahmen } from "@/components/lernen/fokus-rahmen";
import { Knopf } from "@/components/lernen/knopf";
import { Text } from "@/components/lernen/text";
import { WegBalken } from "@/components/lernen/weg";
import { cn } from "@/lib/utils";

import { pruefungAntworten, pruefungStarten } from "../pruefung-actions";

const KEINE_VERBINDUNG = { ok: false, fehler: "Das hat nicht geklappt. Prüfe deine Verbindung und versuch es noch einmal." } as const;

/** Bricht die Verbindung ab, wird daraus eine Meldung statt der Fehlerseite. Umleitungen (Anmeldung) laufen weiter. */
async function mitVerbindung<T>(aufruf: Promise<T>): Promise<T | typeof KEINE_VERBINDUNG> {
  try {
    return await aufruf;
  } catch (e) {
    unstable_rethrow(e);
    return KEINE_VERBINDUNG;
  }
}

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
  const [abgegeben, setAbgegeben] = useState(false);
  const [laedt, startTransition] = useTransition();
  const gestartet = useRef(false);
  const titelRef = useRef<HTMLHeadingElement>(null);
  const knopfRef = useRef<HTMLButtonElement>(null);

  // Beim Speichern ist der Knopf gesperrt und verliert den Tastaturfokus; nach einem Fehler bekommt er ihn zurück.
  useEffect(() => {
    if (fehler && !laedt) knopfRef.current?.focus();
  }, [fehler, laedt]);

  // Ohne offenen Durchgang: beim Öffnen der Seite einen starten.
  useEffect(() => {
    if (lauf || gestartet.current) return;
    gestartet.current = true;
    startTransition(async () => {
      const r = await mitVerbindung(pruefungStarten(lessonId));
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
      const r = await mitVerbindung(pruefungAntworten(lessonId, lauf.durchgangId, frage.id, wahl));
      if (!r.ok) {
        setFehler(r.fehler);
        return;
      }
      const fragen = lauf.fragen.map((f, i) => (i === lauf.index ? { ...f, antwort: r.antwort } : f));
      const naechste = fragen.findIndex((f, i) => i > lauf.index && f.antwort === null);
      const irgendeine = fragen.findIndex((f) => f.antwort === null);
      if (r.abgeschlossen || irgendeine < 0) {
        // Ergebnis zurück in der Lektion; bis die Seite da ist, bleibt der Knopf gesperrt.
        setAbgegeben(true);
        // replace: „Zurück“ im Browser soll keinen neuen Versuch starten.
        router.replace(`/content/${lessonId}`);
        router.refresh();
        return;
      }
      setWahl(null);
      setLauf({ ...lauf, fragen, index: naechste >= 0 ? naechste : irgendeine });
      // Ganz nach oben: Ein Bild zur Frage steht über dem Fragetext.
      requestAnimationFrame(() => {
        titelRef.current?.focus({ preventScroll: true });
        window.scrollTo(0, 0);
      });
    });
  }

  const n = lauf?.fragen.length ?? 0;
  const frage = lauf ? lauf.fragen[lauf.index] : null;
  const beantwortet = lauf ? lauf.fragen.filter((f) => f.antwort !== null).length : 0;

  const wartet = laedt || abgegeben;

  return (
    <FokusRahmen
      zurueck={`/content/${lessonId}`}
      ort={lauf ? <WegBalken was="Abschlusstest, Frage" aktuell={lauf.index + 1} gesamt={n} /> : "Abschlusstest"}
      aktion={
        frage && (
          <>
            {fehler && (
              <p className="pb-2 text-[16px] text-destructive" role="alert">
                {fehler}
              </p>
            )}
            <span className="sr-only" role="status">
              {abgegeben ? "Test abgegeben. Dein Ergebnis kommt." : ""}
            </span>
            <Knopf ref={knopfRef} art="haupt" breit onClick={weiter} disabled={wahl === null || wartet}>
              {abgegeben ? "Ergebnis kommt …" : laedt ? "Wird gespeichert …" : beantwortet + 1 >= n ? "Test abgeben" : "Weiter"}
              {!wartet && <ArrowRight aria-hidden="true" />}
            </Knopf>
          </>
        )
      }
    >
      <ChatAusImTest />
      {!frage ? (
        <p className="text-[17px]" role="status">
          {fehler ?? "Der Test wird geladen …"}
        </p>
      ) : (
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
          {frage.bild && <KartenBild key={frage.id} bild={frage.bild} />}
          <h1 ref={titelRef} tabIndex={-1} id="frage-titel" className="text-[22px] leading-snug font-semibold text-ink outline-none md:text-[26px]">
            <FormelText text={frage.text} />
          </h1>
          <div role="radiogroup" aria-labelledby="frage-titel" className="flex flex-col gap-2.5">
            {frage.optionen.map((o) => {
              const gewaehlt = wahl === o.nr;
              return (
                <div key={o.nr} className="relative">
                  <label
                    className={cn(
                      "flex min-h-14 cursor-pointer items-center gap-3 rounded-xl bg-white px-4 py-3 text-[17px] text-ink transition-colors has-focus-visible:ring-2 has-focus-visible:ring-brand has-focus-visible:ring-offset-2 motion-reduce:transition-none",
                      gewaehlt ? "bg-brand-tint font-semibold ring-2 ring-brand" : "ring-1 ring-control hover:bg-subtle",
                      o.bild && "pr-16"
                    )}
                  >
                    <input
                      type="radio"
                      name={`frage-${frage.id}`}
                      value={o.nr}
                      checked={gewaehlt}
                      disabled={wartet}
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
                        {o.bild.quelle && <span className="text-[13px] leading-snug font-normal break-words">{o.bild.quelle}</span>}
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
          {beantwortet === 0 && <Text>Du kannst jederzeit eine Pause machen. Deine Antworten sind gespeichert.</Text>}
        </div>
      )}
    </FokusRahmen>
  );
}
