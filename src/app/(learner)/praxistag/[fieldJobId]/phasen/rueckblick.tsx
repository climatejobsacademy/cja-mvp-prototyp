import { ArrowLeft, ArrowRight, Check, CircleAlert } from "lucide-react";

import { GeschafftZeichen } from "@/components/geschafft-zeichen";
import { PHASEN_SYMBOL } from "@/components/praxisflow/phasen-anzeige";
import { FOKUS, SEKUNDAER } from "@/components/praxisflow/stile";
import { jetztInBerlin } from "@/lib/date";
import { TEXTE } from "@/lib/praxisflow-inhalte";
import { allePunkte, phaseNr, phasenName, type Phase } from "@/lib/praxisflow-weg";
import { cn } from "@/lib/utils";

import { rueckblickSpeichern } from "../praxisflow-actions";
import type { Flow } from "../praxisflow-flow";
import { GROSS, Karte } from "../praxisflow-karten";

// Rückblick „Habe ich alles gemacht?“ am Ende von Kontrollieren (SR-64).

export type RueckblickWerte = Partial<Record<Phase, boolean>>;

export function Rueckblick({
  flow,
  rueckblick,
  setRueckblick,
  setAnsehen,
}: {
  flow: Flow;
  rueckblick: RueckblickWerte;
  setRueckblick: React.Dispatch<React.SetStateAction<RueckblickWerte>>;
  setAnsehen: (ansehen: boolean) => void;
}) {
  const { daten, f, k, laeuft, gehe, aktion, phaseAbschliessen, vibrieren } = flow;
  const PUNKTE = allePunkte(daten.pruefliste);
  // Rückblick (SR-64, 13.11.2026): je Phase Symbol, Frage und konkret,
  // was gemacht ist (grüner Haken) oder fehlt (Coral), dann „Ja, habe ich“.
  const anzahl = (x: string) => daten.dateien.filter((d) => d.art === x).length;
  const n = (zahl: number, eins: string, mehr: string) => `${zahl} ${zahl === 1 ? eins : mehr}`;
  const geprueft = (f.kontrolle ?? []).length;
  const uhr = (am?: string) => (am ? `, ${jetztInBerlin(new Date(am)).slice(11, 16)} Uhr` : "");
  type Punkt = { text: string; ok: boolean };
  const planZeilen = (f.arbeitsplan ?? []).length;
  const zeilen: { phase: Phase; punkte: Punkt[]; ziel: string }[] = [
    {
      phase: "informieren",
      punkte: [{ text: anzahl("auftrag") > 0 ? "Auftrag hochgeladen" : "Kein Auftrag hochgeladen", ok: anzahl("auftrag") > 0 }],
      ziel: "auftrag",
    },
    {
      phase: "planen",
      punkte: [
        { text: anzahl("plan") > 0 ? "Plan hochgeladen" : "Kein Plan hochgeladen", ok: anzahl("plan") > 0 },
        { text: n((f.materialplan ?? []).length, "Material", "Materialien"), ok: (f.materialplan ?? []).length > 0 },
        { text: n(planZeilen, "Arbeitsschritt", "Arbeitsschritte"), ok: planZeilen > 0 },
      ],
      ziel: "plaene",
    },
    {
      phase: "entscheiden",
      punkte: [{ text: f.plan_freigegeben_am ? `Plan freigegeben${uhr(f.plan_freigegeben_am)}` : "Plan nicht freigegeben", ok: !!f.plan_freigegeben_am }],
      ziel: "plan-pruefen",
    },
    { phase: "ausfuehren", punkte: [{ text: "Nach Plan durchgeführt", ok: true }], ziel: "durchfuehren" },
    {
      phase: "kontrollieren",
      punkte: daten.pruefliste.ohnePruefung
        ? [{ text: TEXTE.deuten.ohnePruefungZeile, ok: true }]
        : [
            { text: `${geprueft} von ${PUNKTE.length} Prüfpunkten gemessen`, ok: geprueft >= PUNKTE.length },
            { text: anzahl("protokoll") > 0 ? "Prüfprotokoll hochgeladen" : "Kein Prüfprotokoll hochgeladen", ok: anzahl("protokoll") > 0 },
          ],
      ziel: daten.pruefliste.ohnePruefung ? "handlung" : "start-kontrolle",
    },
  ];
  const alleJa = zeilen.every((z) => rueckblick[z.phase] === true);
  const bestaetigt = zeilen.filter((z) => rueckblick[z.phase] === true).length;
  return (
    <Karte {...k} frage={TEXTE.rueckblick.titel} hinweis={TEXTE.rueckblick.hinweisV2}>
      <ol className="flex flex-col gap-3">
        {zeilen.map((z, i) => {
          const wert = rueckblick[z.phase];
          const setze = (v: boolean) => setRueckblick((r) => ({ ...r, [z.phase]: v }));
          const Symbol = PHASEN_SYMBOL[z.phase];
          const fehlt = z.punkte.some((x) => !x.ok);
          return (
            <li
              key={z.phase}
              className={cn(
                "flex flex-col gap-3 rounded-zeile border bg-card p-4",
                wert === true ? "border-line border-l-[3px] border-l-progress" : wert === false ? "border-praxis" : "border-line"
              )}
            >
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", wert === true ? "bg-brand text-white" : "bg-subtle text-ink")}
                >
                  {wert === true ? <Check className="size-4" strokeWidth={3} /> : <Symbol className="size-[18px]" />}
                </span>
                <div className="flex min-w-0 flex-col">
                  <span className="text-sm font-semibold text-ink-muted">
                    Phase {i + 1} · {phasenName(z.phase)}
                  </span>
                  <span className="text-[17px] leading-snug font-bold text-ink">
                    {TEXTE.rueckblick.fragen[z.phase as keyof typeof TEXTE.rueckblick.fragen]}
                  </span>
                </div>
              </div>
              <ul className="flex flex-wrap gap-2 pl-0 sm:pl-[52px]">
                {z.punkte.map((x) => (
                  <li
                    key={x.text}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium text-ink",
                      x.ok ? "bg-subtle" : "bg-praxis-tint"
                    )}
                  >
                    {x.ok ? (
                      <GeschafftZeichen klein />
                    ) : (
                      <CircleAlert className="size-3.5 shrink-0 text-praxis-text" aria-hidden="true" />
                    )}
                    {x.text}
                    {!x.ok && <span className="sr-only">, fehlt</span>}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2 sm:pl-[52px]" role="group" aria-label={`${phasenName(z.phase)}: ${TEXTE.rueckblick.ja} oder ${TEXTE.rueckblick.nein}`}>
                <button
                  type="button"
                  aria-pressed={wert === true}
                  onClick={() => setze(true)}
                  className={cn(
                    "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-[15px] font-semibold",
                    wert === true ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:bg-subtle",
                    FOKUS
                  )}
                >
                  <Check className="size-4" aria-hidden="true" /> {TEXTE.rueckblick.ja}
                </button>
                <button
                  type="button"
                  aria-pressed={wert === false}
                  onClick={() => setze(false)}
                  className={cn(
                    "inline-flex min-h-11 items-center rounded-full border px-4 text-[15px] font-semibold",
                    wert === false ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:bg-subtle",
                    FOKUS
                  )}
                >
                  {TEXTE.rueckblick.nein}
                </button>
              </div>
              {(wert === false || (fehlt && wert !== true)) && (
                <div className="flex flex-col gap-2 sm:pl-[52px]">
                  {wert === false && <p className="text-sm text-ink">{TEXTE.rueckblick.neinHinweis}</p>}
                  <button
                    type="button"
                    onClick={() => {
                      setAnsehen(true);
                      gehe(z.ziel);
                    }}
                    className={cn(SEKUNDAER, "sm:self-start")}
                  >
                    <ArrowLeft aria-hidden="true" /> Zurück zu {phasenName(z.phase)}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <p className="text-center text-sm font-semibold text-ink-muted" aria-live="polite">
        {bestaetigt} von {zeilen.length} Phasen bestätigt
      </p>
      <button
        type="button"
        disabled={!alleJa || laeuft}
        onClick={() =>
          phaseNr(daten.phase) > phaseNr("kontrollieren")
            ? gehe("start-deuten")
            : aktion(
                () => rueckblickSpeichern(daten.fieldJobId),
                () => {
                  vibrieren();
                  setAnsehen(false);
                  phaseAbschliessen("kontrollieren", "start-deuten");
                }
              )
        }
        className={GROSS}
      >
        {phaseNr(daten.phase) > phaseNr("kontrollieren") ? TEXTE.rueckblick.weiterV2Ansehen : TEXTE.rueckblick.weiterV2}{" "}
        <ArrowRight aria-hidden="true" />
      </button>
    </Karte>
  );
}
