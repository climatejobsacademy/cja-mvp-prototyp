"use client";

import { ArrowRight, Check, ChevronDown, ClipboardCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Knopf, KnopfLink } from "@/components/lernen/knopf";
import { Text, UMBRUCH } from "@/components/lernen/text";
import { Weg } from "@/components/lernen/weg";
import { Liste, ZEILE_ANTIPPBAR, ZEILE_STIL } from "@/components/lernen/zeile";
import { useFreigabe } from "@/components/praxisflow/freigabe-anfrage";
import { BEWERTUNGSBOGEN_STANDARD as BOGEN, NOTEN_BESCHREIBUNGEN, TEXTE } from "@/lib/praxisflow-inhalte";
import type { PraxisflowDaten } from "@/lib/praxisflow-shared";
import { cn } from "@/lib/utils";

import { einschaetzen, freigabeAnfragen } from "../praxisflow-actions";
import type { Flow } from "../praxisflow-flow";
import { FreigabeAnsicht, Wartet, werPrueft } from "../praxisflow-freigabe";
import { PunkteTabelle } from "../praxisflow-punkte";
import type { Zurueck } from "../praxisflow-rahmen";
import { Schritt, UploadFehler, useFokusNach } from "../praxisflow-schritt";

// Reflexion nach den sechs Phasen (SR-89): du, eine Person aus deiner Gruppe,
// deine Trainer:in (im Trainer-Bereich), dann das Ergebnis.

const T = TEXTE.einschaetzung;
const JA_NEIN: Record<number, string> = { 10: "Ja", 0: "Nein" };

export type Einschaetzungen = Record<"selbst" | "peer", Record<string, number>>;

export function Reflexion({
  flow,
  art,
  id,
  werte,
  setWerte,
  zurueck,
  abschlussAusloesen,
}: {
  flow: Flow;
  art: string;
  id: string;
  werte: Einschaetzungen;
  setWerte: React.Dispatch<React.SetStateAction<Einschaetzungen>>;
  /** Seite, von der die Person kam; beim Warten kann sie dorthin gehen */
  zurueck: Zurueck;
  abschlussAusloesen: () => void;
}) {
  const { daten, f, gehe, naechster } = flow;
  // Die Kopfleiste nennt schon „Reflexion“
  const k = { ...flow.k, phase: "", von: 1 };
  const fertig = {
    selbst: !!f.einschaetzung?.selbst || Object.keys(werte.selbst).length === BOGEN.length,
    peer: !!f.einschaetzung?.peer || Object.keys(werte.peer).length === BOGEN.length,
  };
  if (art === "uebergabe-selbst") {
    return (
      <Schritt
        k={k}
        frage={T.selbstTitel}
        text={T.selbstText}
        aktionen={
          <>
            <Knopf art="haupt" breit onClick={() => gehe(naechster())}>
              Ich schätze mich ein <ArrowRight aria-hidden="true" />
            </Knopf>
            <Knopf art="neben" breit onClick={() => gehe("uebergabe-peer")}>
              Überspringen
            </Knopf>
          </>
        }
      >
        <DreiPersonen daten={daten} dran={0} fertig={fertig} />
      </Schritt>
    );
  }
  if (art === "uebergabe-peer") {
    return (
      <Schritt
        k={k}
        frage={T.gruppeTitel}
        text={T.gruppeText}
        aktionen={
          <>
            <Knopf art="haupt" breit onClick={() => gehe(naechster())}>
              Ich bin aus der Gruppe <ArrowRight aria-hidden="true" />
            </Knopf>
            <Knopf art="neben" breit onClick={() => gehe("uebergabe-trainer")}>
              Überspringen
            </Knopf>
          </>
        }
      >
        <DreiPersonen daten={daten} dran={1} fertig={fertig} />
      </Schritt>
    );
  }
  if (art === "uebergabe-trainer") {
    return <TrainerDran flow={flow} k={k} fertig={fertig} geradeGruppe={Object.keys(werte.peer).length === BOGEN.length} zurueck={zurueck} />;
  }
  if (art === "selbst" || art === "peer") return <Kriterium flow={flow} rolle={art} id={id} werte={werte} setWerte={setWerte} />;
  if (art === "ergebnis") return <Ergebnis flow={flow} k={k} abschlussAusloesen={abschlussAusloesen} />;
  return null;
}

/** Wer die Arbeit einschätzt; Übersprungenes bekommt keinen Haken. */
function DreiPersonen({ daten, dran, fertig }: { daten: PraxisflowDaten; dran: 0 | 1 | 2; fertig: { selbst: boolean; peer: boolean } }) {
  const wer = werPrueft(daten);
  const freiwillig = (nr: 0 | 1, erledigt: boolean) =>
    ({ stand: erledigt ? "erledigt" : nr === dran ? "aktuell" : "offen", zusatz: erledigt ? undefined : nr < dran ? "Übersprungen" : "Freiwillig" }) as const;
  return (
    <Weg
      name="Einschätzung in drei Schritten"
      schritte={[
        { titel: "Du", ...freiwillig(0, fertig.selbst) },
        { titel: "Eine Person aus deiner Gruppe", ...freiwillig(1, fertig.peer) },
        { titel: wer === "Deine Trainer:in" ? wer : `${wer}, deine Trainer:in`, stand: dran === 2 ? "aktuell" : "offen" },
      ]}
    />
  );
}

function Kriterium({
  flow,
  rolle,
  id,
  werte,
  setWerte,
}: {
  flow: Flow;
  rolle: "selbst" | "peer";
  id: string;
  werte: Einschaetzungen;
  setWerte: React.Dispatch<React.SetStateAction<Einschaetzungen>>;
}) {
  const { daten, k, laeuft, gehe, naechster, aktion } = flow;
  const nr = BOGEN.findIndex((x) => x.id === id);
  const kriterium = BOGEN[nr];
  // Kurz die Auswahl zeigen, dann weiter; ein zweiter Tipp in der Zeit zählt nicht.
  const gewaehlt = useRef(false);
  if (!kriterium) return null;
  const texte = kriterium.skala.length === 2 ? JA_NEIN : NOTEN_BESCHREIBUNGEN;
  const wert = werte[rolle][kriterium.id];
  const waehlen = (punkte: number) => {
    if (gewaehlt.current) return;
    const neu = { ...werte[rolle], [kriterium.id]: punkte };
    setWerte((w) => ({ ...w, [rolle]: neu }));
    if (nr === BOGEN.length - 1) {
      aktion(() => einschaetzen(daten.fieldJobId, rolle, neu), () => gehe(naechster()));
      return;
    }
    gewaehlt.current = true;
    setTimeout(() => gehe(naechster()), 180);
  };
  return (
    <Schritt
      k={{ ...k, phase: rolle === "selbst" ? "Deine Einschätzung" : "Einschätzung der Gruppe", nr: nr + 1, von: BOGEN.length }}
      frage={kriterium.frage}
      aktionen={
        nr > 0 && (
          <Knopf art="neben" breit disabled={laeuft} onClick={() => gehe(`${rolle}:${BOGEN[nr - 1].id}`)}>
            Zurück
          </Knopf>
        )
      }
    >
      <Liste>
        {kriterium.skala.map((p) => (
          <button key={p} type="button" disabled={laeuft} aria-pressed={wert === p} onClick={() => waehlen(p)} className={cn(ZEILE_STIL, ZEILE_ANTIPPBAR, wert === p && "bg-brand-tint hover:bg-brand-tint")}>
            <span className="w-8 shrink-0 text-[19px] font-bold tabular-nums">
              {p}
              <span className="sr-only"> Punkte:</span>
            </span>
            <span className={cn(UMBRUCH, "flex-1 text-[17px]")}>{texte[p]}</span>
            {wert === p && <Check className="size-5 shrink-0 text-brand" strokeWidth={3} aria-hidden="true" />}
          </button>
        ))}
      </Liste>
    </Schritt>
  );
}

/** Die Anfrage geht beim Öffnen von selbst raus; danach warten bis zur Einschätzung im Trainer-Bereich. */
function TrainerDran({
  flow,
  k,
  fertig,
  geradeGruppe,
  zurueck,
}: {
  flow: Flow;
  k: Flow["k"];
  fertig: { selbst: boolean; peer: boolean };
  /** Die Person aus der Gruppe hat das Handy noch in der Hand */
  geradeGruppe: boolean;
  zurueck: Zurueck;
}) {
  const { daten, f, gehe } = flow;
  const wer = werPrueft(daten);
  const da = !!f.einschaetzung?.trainer;
  const angefragt = daten.angefragt.includes("bewertung");
  const { laeuft, fehler, schicken } = useFreigabe(angefragt, () => freigabeAnfragen(daten.fieldJobId, "bewertung"));
  const gestartet = useRef(false);
  // Der Knopf bleibt stehen, bis die Anfrage durch ist; sonst ginge der Fokus verloren.
  const [nochmal, setNochmal] = useState(false);
  useFokusNach(laeuft);
  // Ohne Abbruch: Die Anfrage ist auf dem Server idempotent, der Ref verhindert Doppelaufrufe.
  useEffect(() => {
    if (da || angefragt || gestartet.current) return;
    gestartet.current = true;
    void schicken();
    // schicken ändert sich je Render; einmal beim Anzeigen genügt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [da, angefragt]);

  if (da) {
    return (
      <FreigabeAnsicht sicht="eingeschaetzt">
        <Schritt
          k={k}
          frage="Deine Einschätzung ist da"
          aktionen={
            <Knopf art="haupt" breit onClick={() => gehe("ergebnis")}>
              Zum Ergebnis <ArrowRight aria-hidden="true" />
            </Knopf>
          }
        />
      </FreigabeAnsicht>
    );
  }
  return (
    <FreigabeAnsicht sicht="einschaetzung-wartet">
      <Schritt
        k={k}
        frage={`${wer} schätzt deine Arbeit ein`}
        text={fehler ? undefined : T.trainerText}
        aktionen={
          <>
            {(fehler || (nochmal && !angefragt)) && (
              <Knopf
                art="haupt"
                breit
                disabled={laeuft}
                onClick={() => {
                  setNochmal(true);
                  void schicken();
                }}
              >
                Noch einmal versuchen
              </Knopf>
            )}
            <KnopfLink art="neben" breit href={zurueck.href}>
              {zurueck.label}
            </KnopfLink>
          </>
        }
      >
        {geradeGruppe && <Text className="font-semibold">{T.zurueckgeben}</Text>}
        {fehler ? <UploadFehler fehler={[fehler]} /> : <Wartet titel={`Wartet auf ${werPrueft(daten, true)}`} />}
        <DreiPersonen daten={daten} dran={2} fertig={fertig} />
      </Schritt>
    </FreigabeAnsicht>
  );
}

function Ergebnis({ flow, k, abschlussAusloesen }: { flow: Flow; k: Flow["k"]; abschlussAusloesen: () => void }) {
  const { daten, f, laeuft } = flow;
  const [alleOffen, setAlleOffen] = useState(false);
  const { selbst, peer, trainer = {} } = f.einschaetzung ?? {};
  const durchgefallen = BOGEN.filter((x) => x.ko && trainer[x.id] === 0);
  const tabelle = <PunkteTabelle einschaetzung={{ selbst, peer, trainer }} />;

  if (durchgefallen.length > 0) {
    return (
      <Schritt
        k={k}
        frage={T.koTitel}
        aktionen={
          <Knopf art="haupt" breit disabled={laeuft} onClick={abschlussAusloesen}>
            Neu beginnen <ArrowRight aria-hidden="true" />
          </Knopf>
        }
      >
        <div className="flex flex-col gap-1 rounded-zeile bg-praxis-tint px-4 py-3">
          {durchgefallen.map((x) => (
            <Text key={x.id} className="font-bold">
              {x.kurz}: nicht erfüllt
            </Text>
          ))}
          <Text>{T.koText}</Text>
        </div>
        <Text>{T.koWeiter}</Text>
        <Liste>
          <button type="button" aria-expanded={alleOffen} onClick={() => setAlleOffen(!alleOffen)} className={cn(ZEILE_STIL, ZEILE_ANTIPPBAR)}>
            <span className="flex size-7 shrink-0 items-center justify-center text-self">
              <ClipboardCheck className="size-6" aria-hidden="true" />
            </span>
            <span className={cn(UMBRUCH, "flex-1 text-[17px] font-semibold")}>Alle Einschätzungen</span>
            <ChevronDown className={cn("size-5 shrink-0", alleOffen && "rotate-180")} aria-hidden="true" />
          </button>
        </Liste>
        {alleOffen && tabelle}
      </Schritt>
    );
  }

  // Nur abgegebene Einschätzungen vergleichen; du und die Gruppe sind freiwillig.
  const andere = [selbst, peer].filter((x) => x !== undefined);
  const uneinig = BOGEN.filter((x) => andere.some((e) => e[x.id] !== undefined && e[x.id] !== trainer[x.id])).length;
  const text =
    andere.length === 0
      ? "Das sind die Punkte deiner Trainer:in."
      : uneinig === 0
        ? "Ihr wart euch überall einig."
        : `Bei ${uneinig === 1 ? "einer Frage" : `${uneinig} Fragen`} wart ihr euch nicht einig. Sprich mit ${werMit(daten)} darüber.`;
  return (
    <Schritt
      k={k}
      frage="Gut gemacht!"
      text={text}
      aktionen={
        <Knopf art="haupt" breit disabled={laeuft} onClick={abschlussAusloesen}>
          <Check aria-hidden="true" /> Auftrag abschließen
        </Knopf>
      }
    >
      {tabelle}
    </Schritt>
  );
}

const werMit = (daten: PraxisflowDaten) => (daten.trainer && !daten.trainer2 ? daten.trainer.name : "deiner Trainer:in");
