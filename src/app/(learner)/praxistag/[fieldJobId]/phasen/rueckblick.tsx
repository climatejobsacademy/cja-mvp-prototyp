"use client";

import { ArrowRight, Check, CircleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Knopf } from "@/components/lernen/knopf";
import { Liste, Zeile } from "@/components/lernen/zeile";
import { TEXTE } from "@/lib/praxisflow-inhalte";
import { allePunkte, phaseNr, phasenName, type Phase } from "@/lib/praxisflow-weg";

import { rueckblickSpeichern } from "../praxisflow-actions";
import type { Flow } from "../praxisflow-flow";
import { freigegebenText } from "../praxisflow-freigabe";
import { Schritt } from "../praxisflow-schritt";

// Rückblick am Ende von Kontrollieren (SR-64): je Phase eine Frage mit dem, was
// gemacht ist. Alle fünf bestätigt schließt die Phase ab.

const T = TEXTE.rueckblick;

export type RueckblickWerte = Partial<Record<Phase, boolean>>;
type Punkt = { text: string; ok: boolean };
type Frage = { phase: keyof typeof T.fragen; punkte: Punkt[]; /** Wohin „Noch nicht“ führt */ ziel?: string };

function fragenAus({ daten, f }: Flow): Frage[] {
  const anzahl = (art: string) => daten.dateien.filter((d) => d.art === art).length;
  const n = (zahl: number, eins: string, mehr: string) => `${zahl} ${zahl === 1 ? eins : mehr}`;
  const material = (f.materialplan ?? []).length;
  const arbeit = (f.arbeitsplan ?? []).length;
  const punkte = allePunkte(daten.pruefliste).length;
  const geprueft = (f.kontrolle ?? []).length;
  const ohne = !!daten.pruefliste.ohnePruefung;
  const blatt = daten.dateien.some((d) => d.art === "auftrag" && d.vonAfcj);
  return [
    {
      phase: "informieren",
      punkte: [blatt ? { text: "Auftrag gelesen", ok: true } : { text: anzahl("auftrag") > 0 ? "Auftrag hochgeladen" : "Kein Auftrag hochgeladen", ok: anzahl("auftrag") > 0 }],
      ziel: "auftrag",
    },
    {
      phase: "planen",
      punkte: [
        { text: anzahl("plan") > 0 ? "Zeichnung hochgeladen" : "Keine Zeichnung hochgeladen", ok: anzahl("plan") > 0 },
        { text: material > 0 ? n(material, "Material", "Materialien") : "Kein Material eingetragen", ok: material > 0 },
        { text: n(arbeit, "Arbeitsschritt", "Arbeitsschritte"), ok: arbeit > 0 },
      ],
      ziel: "plaene",
    },
    {
      phase: "entscheiden",
      punkte: [f.plan_freigegeben_am ? { text: `Plan f${freigegebenText(f.plan_freigegeben_am).slice(1)}`, ok: true } : { text: "Plan nicht freigegeben", ok: false }],
      ziel: "plan-pruefen",
    },
    { phase: "ausfuehren", punkte: [{ text: "Arbeit ist fertig", ok: true }], ziel: "durchfuehren" },
    {
      phase: "kontrollieren",
      punkte: ohne
        ? [{ text: TEXTE.deuten.ohnePruefungZeile, ok: true }]
        : [
            { text: `${geprueft} von ${punkte} Prüfungen erledigt`, ok: geprueft >= punkte },
            { text: anzahl("protokoll") > 0 ? "Protokoll hochgeladen" : "Kein Protokoll hochgeladen", ok: anzahl("protokoll") > 0 },
          ],
      ziel: ohne ? undefined : "start-kontrolle",
    },
  ];
}

export function Rueckblick({
  flow,
  rueckblick,
  setRueckblick,
  setAnsehen,
}: {
  flow: Flow;
  /** Bestätigte Phasen; liegt im Ablauf, damit sie beim Nachsehen in einer Phase erhalten bleiben */
  rueckblick: RueckblickWerte;
  setRueckblick: React.Dispatch<React.SetStateAction<RueckblickWerte>>;
  setAnsehen: (ansehen: boolean) => void;
}) {
  const { daten, k, laeuft, gehe, aktion, phaseAbschliessen } = flow;
  const fragen = fragenAus(flow);
  const ohne = !!daten.pruefliste.ohnePruefung;
  // Weiter bei der ersten Phase, die noch nicht bestätigt ist
  const [nr, setNr] = useState(() => {
    const offen = fragen.findIndex((x) => !rueckblick[x.phase]);
    return offen < 0 ? fragen.length - 1 : offen;
  });
  // Neue Frage: wieder oben anfangen, sonst liegt sie unter der Kopfzeile.
  const letzteNr = useRef(nr);
  useEffect(() => {
    if (letzteNr.current === nr) return;
    letzteNr.current = nr;
    window.scrollTo({ top: 0 });
  }, [nr]);
  const [begonnen, setBegonnen] = useState(!ohne || nr > 0);

  if (phaseNr(daten.phase) > phaseNr("kontrollieren")) {
    return (
      <Schritt
        k={{ ...k, von: 1 }}
        frage={T.fertigTitel}
        aktionen={
          <Knopf art="haupt" breit onClick={() => gehe("start-deuten")}>
            Weiter <ArrowRight aria-hidden="true" />
          </Knopf>
        }
      >
        <Liste>
          {fragen.map(({ phase, punkte }) => {
            const inhalt = { titel: phasenName(phase), zusatz: punkte.map((p) => p.text).join(", ") };
            return punkte.every((p) => p.ok) ? <Zeile key={phase} erledigt ohneAngabe {...inhalt} /> : <Zeile key={phase} icon={CircleAlert} {...inhalt} />;
          })}
        </Liste>
      </Schritt>
    );
  }

  if (!begonnen) {
    return (
      <Schritt
        k={{ ...k, von: 1 }}
        frage={TEXTE.kontrolle.ohneTitel}
        text={TEXTE.kontrolle.ohneText}
        aktionen={
          <Knopf art="haupt" breit onClick={() => setBegonnen(true)}>
            Zum Rückblick <ArrowRight aria-hidden="true" />
          </Knopf>
        }
      />
    );
  }

  const { phase, punkte, ziel } = fragen[nr];
  const letzte = nr === fragen.length - 1;
  const zurueck = nr > 0 ? () => setNr(nr - 1) : k.zurueck;

  function ja() {
    setRueckblick((r) => ({ ...r, [phase]: true }));
    if (!letzte) return setNr(nr + 1);
    aktion(
      () => rueckblickSpeichern(daten.fieldJobId),
      () => {
        setAnsehen(false);
        phaseAbschliessen("kontrollieren", "start-deuten");
      }
    );
  }

  return (
    <Schritt
      k={{ ...k, phase: "Rückblick", nr: nr + 1, von: fragen.length }}
      frage={ohne && phase === "kontrollieren" ? T.frageOhnePruefung : T.fragen[phase]}
      aktionen={
        <>
          <Knopf art="haupt" breit disabled={laeuft} onClick={ja}>
            <Check aria-hidden="true" /> Ja, habe ich
          </Knopf>
          {ziel && (
            <Knopf
              art="neben"
              breit
              disabled={laeuft}
              onClick={() => {
                setRueckblick((r) => ({ ...r, [phase]: false }));
                setAnsehen(true);
                gehe(ziel);
              }}
            >
              Noch nicht, zurück zu {phasenName(phase)}
            </Knopf>
          )}
        </>
      }
    >
      <Liste>
        {punkte.map((x) => (x.ok ? <Zeile key={x.text} erledigt ohneAngabe titel={x.text} /> : <Zeile key={x.text} icon={CircleAlert} titel={x.text} />))}
      </Liste>
      {zurueck && (
        <Knopf art="text" disabled={laeuft} onClick={zurueck} className="self-start">
          {nr > 0 ? "Zur vorigen Frage" : "Zurück"}
        </Knopf>
      )}
    </Schritt>
  );
}
