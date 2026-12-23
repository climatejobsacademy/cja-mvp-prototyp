import { ArrowRight, ClipboardCheck, FileText } from "lucide-react";

import { FOKUS, SEKUNDAER } from "@/components/praxisflow/stile";
import { TEXTE } from "@/lib/praxisflow-inhalte";
import { allePunkte, phaseNr } from "@/lib/praxisflow-weg";
import { cn } from "@/lib/utils";

import { deutungSpeichern } from "../praxisflow-actions";
import { DateiVorschau } from "../praxisflow-dateien";
import type { Flow } from "../praxisflow-flow";
import { GROSS, Karte, Uebergabe } from "../praxisflow-karten";

// Bewerten: Messwerte deuten.
export function Bewerten({
  flow,
  art,
  id,
  deutungen,
  setDeutungen,
  protokollOffen,
  setProtokollOffen,
}: {
  flow: Flow;
  art: string;
  id: string;
  deutungen: Record<string, string>;
  setDeutungen: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  protokollOffen: boolean;
  setProtokollOffen: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const { daten, k, laeuft, gehe, naechster, aktion, phaseAbschliessen } = flow;
  const PUNKTE = allePunkte(daten.pruefliste);
  if (art === "start-deuten") {
    if (PUNKTE.length === 0) {
      // „Ohne Prüfung“: nichts zu deuten, Bewerten endet hier (SR-123).
      const vorbei = phaseNr(daten.phase) > phaseNr("bewerten");
      return (
        <Uebergabe {...k} ton="weiss" icon={ClipboardCheck} frage={TEXTE.deuten.ohnePruefungTitel} hinweis={TEXTE.deuten.ohnePruefungText}>
          <button
            type="button"
            disabled={laeuft}
            onClick={() => (vorbei ? gehe("uebergabe-selbst") : phaseAbschliessen("bewerten", "uebergabe-selbst"))}
            className={cn(GROSS, "mt-4")}
          >
            {TEXTE.deuten.ohnePruefungButton} <ArrowRight aria-hidden="true" />
          </button>
        </Uebergabe>
      );
    }
    return (
      <Uebergabe {...k} ton="weiss" icon={ClipboardCheck} frage={TEXTE.deuten.startTitel} hinweis={TEXTE.deuten.startText}>
        <button type="button" onClick={() => gehe(naechster())} className={cn(GROSS, "mt-4")}>
          Los geht&apos;s <ArrowRight aria-hidden="true" />
        </button>
      </Uebergabe>
    );
  }
  if (art === "deuten") {
    const p = PUNKTE.find((x) => x.id === id);
    const nr = PUNKTE.findIndex((x) => x.id === id);
    const letzter = nr === PUNKTE.length - 1;
    const text = deutungen[id] ?? "";
    // Nach Bewerten lässt die Datenbank keine Änderung mehr zu (0094): nur lesen.
    const nurLesen = phaseNr(daten.phase) > phaseNr("bewerten");
    return (
      <Karte
        {...k}
        frage={p?.titel ?? "Prüfpunkt"}
        hinweis={TEXTE.deuten.frage}
      >
        <label className="flex flex-col gap-2">
          <span className="sr-only">Deine Deutung zu {p?.titel}</span>
          <textarea
            rows={4}
            maxLength={1000}
            value={text}
            readOnly={nurLesen}
            onChange={(ev) => setDeutungen((d) => ({ ...d, [id]: ev.target.value }))}
            className={cn("rounded-zeile border border-line bg-white px-4 py-3 text-[15px] text-ink placeholder:text-ink-subtle", FOKUS)}
          />
        </label>
        {daten.dateien.some((x) => x.art === "protokoll") && (
          <>
            <button type="button" onClick={() => setProtokollOffen((o) => !o)} aria-expanded={protokollOffen} className={cn(SEKUNDAER, "self-start")}>
              <FileText aria-hidden="true" /> {protokollOffen ? "Protokoll ausblenden" : "Protokoll ansehen"}
            </button>
            {protokollOffen && <DateiVorschau dateien={daten.dateien.filter((x) => x.art === "protokoll")} />}
          </>
        )}
        {!text.trim() && <p className="text-sm text-ink-muted">{TEXTE.deuten.leer}</p>}
        <button
          type="button"
          disabled={laeuft || !text.trim()}
          onClick={() =>
            nurLesen
              ? gehe(letzter ? "uebergabe-selbst" : naechster())
              : aktion(
              () => deutungSpeichern(daten.fieldJobId, id, text),
              () => (letzter ? phaseAbschliessen("bewerten", "uebergabe-selbst") : gehe(naechster()))
            )
          }
          className={GROSS}
        >
          {letzter ? "Deutung abschließen" : "Weiter"} <ArrowRight aria-hidden="true" />
        </button>
      </Karte>
    );
  }
  return null;
}
