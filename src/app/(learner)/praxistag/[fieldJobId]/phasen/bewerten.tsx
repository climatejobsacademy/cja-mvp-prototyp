"use client";

import { ArrowRight } from "lucide-react";
import { useRef, useState } from "react";

import { Knopf } from "@/components/lernen/knopf";
import { Liste } from "@/components/lernen/zeile";
import { FOKUS } from "@/components/praxisflow/stile";
import { TEXTE } from "@/lib/praxisflow-inhalte";
import { allePunkte, phaseNr, startPosition } from "@/lib/praxisflow-weg";
import { cn } from "@/lib/utils";

import { deutungSpeichern } from "../praxisflow-actions";
import type { Flow } from "../praxisflow-flow";
import { DateiZeile, Schritt, ZurueckKnopf } from "../praxisflow-schritt";

// Bewerten: zu jeder Prüfung schreiben, was der Messwert zeigt.

const T = TEXTE.deuten;

export function Bewerten({
  flow,
  art,
  id,
  deutungen,
  setDeutungen,
  gespeichert,
}: {
  flow: Flow;
  art: string;
  id: string;
  deutungen: Record<string, string>;
  setDeutungen: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  /** Der Text zu diesem Schritt steht so schon auf dem Server */
  gespeichert: boolean;
}) {
  const { daten, f, k, laeuft, gehe, naechster, phaseAbschliessen } = flow;
  const punkte = allePunkte(daten.pruefliste);
  if (art === "start-deuten" && punkte.length === 0) {
    // „Ohne Prüfung“: nichts zu deuten, Bewerten endet hier (SR-123).
    return (
      <Schritt
        k={{ ...k, von: 1 }}
        frage={T.ohnePruefungTitel}
        text={T.ohnePruefungText}
        aktionen={
          <Knopf art="haupt" breit disabled={laeuft} onClick={() => phaseAbschliessen("bewerten", "uebergabe-selbst")}>
            Weiter <ArrowRight aria-hidden="true" />
          </Knopf>
        }
      />
    );
  }
  if (art === "start-deuten") {
    const begonnen = (f.deutungen ?? []).length > 0;
    return (
      <Schritt
        k={{ ...k, von: 1 }}
        frage={T.startTitel}
        text={T.startText}
        aktionen={
          <Knopf art="haupt" breit onClick={() => gehe(begonnen && daten.phase === "bewerten" ? startPosition(daten) : naechster())}>
            {begonnen ? "Weiter" : "Los geht’s"} <ArrowRight aria-hidden="true" />
          </Knopf>
        }
      >
        <Protokoll flow={flow} />
      </Schritt>
    );
  }
  if (art === "deuten") {
    return <Deuten flow={flow} id={id} text={deutungen[id] ?? ""} setText={(text) => setDeutungen((d) => ({ ...d, [id]: text }))} gespeichert={gespeichert} />;
  }
  return null;
}

function Deuten({ flow, id, text, setText, gespeichert }: { flow: Flow; id: string; text: string; setText: (text: string) => void; gespeichert: boolean }) {
  const { daten, k, laeuft, gehe, naechster, aktion, phaseAbschliessen } = flow;
  const punkte = allePunkte(daten.pruefliste);
  const nr = punkte.findIndex((x) => x.id === id);
  const nurLesen = phaseNr(daten.phase) > phaseNr("bewerten");
  const feld = useRef<HTMLTextAreaElement>(null);
  const [versucht, setVersucht] = useState(false);
  const fehlt = versucht && !text.trim();

  function weiter() {
    const danach = () => (nr === punkte.length - 1 ? phaseAbschliessen("bewerten", "uebergabe-selbst") : gehe(naechster()));
    if (!nurLesen && !text.trim()) {
      setVersucht(true);
      feld.current?.focus();
      return;
    }
    if (nurLesen || gespeichert) return danach();
    aktion(() => deutungSpeichern(daten.fieldJobId, id, text), danach);
  }

  return (
    <Schritt
      k={{ ...k, nr: nr + 1, von: punkte.length }}
      frage={punkte[nr]?.titel ?? "Prüfung"}
      aktionen={
        <>
          <Knopf art="haupt" breit disabled={laeuft} onClick={weiter}>
            Weiter <ArrowRight aria-hidden="true" />
          </Knopf>
          <ZurueckKnopf flow={flow} />
        </>
      }
    >
      <p id="deutung-hilfe" className="text-[17px] leading-relaxed">
        {T.text}
      </p>
      <div className="flex flex-col gap-2">
        <textarea
          ref={feld}
          rows={4}
          maxLength={1000}
          aria-labelledby="frage"
          aria-required={!nurLesen}
          aria-invalid={fehlt || undefined}
          aria-describedby={fehlt ? "deutung-hilfe deutung-fehlt" : "deutung-hilfe"}
          readOnly={nurLesen}
          value={text}
          onChange={(ev) => setText(ev.target.value)}
          className={cn("rounded-zeile border-[1.5px] border-control bg-white px-4 py-3 text-[17px] aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive", FOKUS)}
        />
        {fehlt && (
          <p id="deutung-fehlt" role="alert" className="text-[16px] font-semibold text-destructive">
            {T.leer}
          </p>
        )}
      </div>
      <Protokoll flow={flow} />
    </Schritt>
  );
}

/** Das eigene Protokoll zum Nachsehen */
function Protokoll({ flow }: { flow: Flow }) {
  const dateien = flow.daten.dateien.filter((x) => x.art === "protokoll");
  if (dateien.length === 0) return null;
  return (
    <Liste>
      {dateien.map((d, i) => (
        <DateiZeile key={d.id} datei={d} titel={dateien.length === 1 ? "Mein Prüfprotokoll" : `Mein Prüfprotokoll, Seite ${i + 1}`} />
      ))}
    </Liste>
  );
}
