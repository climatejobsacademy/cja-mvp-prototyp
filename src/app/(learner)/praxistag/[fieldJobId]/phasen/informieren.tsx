import { ArrowRight } from "lucide-react";

import { FOKUS } from "@/components/praxisflow/stile";
import { TEXTE } from "@/lib/praxisflow-inhalte";
import { cn } from "@/lib/utils";

import { notizenSpeichern } from "../praxisflow-actions";
import { AfcjHilfen, DateiUpload } from "../praxisflow-dateien";
import type { Flow } from "../praxisflow-flow";
import { GROSS, Karte } from "../praxisflow-karten";

// Informieren: Auftrag, Hilfsunterlagen, Notizen.
export function Informieren({ flow, art, notizen, setNotizen }: { flow: Flow; art: string; notizen: string; setNotizen: (text: string) => void }) {
  const { daten, k, offen, laeuft, gehe, aktion, phaseAbschliessen } = flow;
  if (art === "auftrag") {
    const hat = daten.dateien.some((x) => x.art === "auftrag");
    // SR-124, SR-88 (0112): Auftragsblatt der Aufgabe ersetzt den eigenen Upload.
    const blatt = daten.dateien.filter((x) => x.art === "auftrag" && x.vonAfcj);
    return (
      <Karte {...k} frage="Hast du deinen Auftrag bekommen?" hinweis={blatt.length > 0 ? TEXTE.analyse.auftragsblattText : TEXTE.analyse.auftragText}>
        {blatt.length > 0 ? (
          <AfcjHilfen dateien={blatt} links={[]} titel="Dein Auftragsblatt" />
        ) : (
          <DateiUpload id="upload-auftrag" art="auftrag" fieldJobId={daten.fieldJobId} learnerId={daten.learnerId} organisationId={daten.organisationId} dateien={daten.dateien} offen={offen} />
        )}
        <button type="button" disabled={!hat || laeuft} onClick={() => gehe("hilfen")} className={GROSS}>
          Auftrag angenommen <ArrowRight aria-hidden="true" />
        </button>
      </Karte>
    );
  }
  if (art === "hilfen") {
    return (
      <Karte {...k} frage="Deine Hilfsunterlagen" hinweis="Damit planst du dein Material und deine Arbeit.">
        {daten.beschreibung && <p className="rounded-zeile bg-subtle p-4 text-[15px] text-ink">{daten.beschreibung}</p>}
        <AfcjHilfen dateien={daten.dateien.filter((x) => x.art === "hilfe")} links={daten.hilfeLinks} />
        <div className="flex flex-col gap-2">
          <span className="text-[15px] font-semibold text-ink">Hast du noch etwas, das dir hilft?</span>
          <span className="text-sm text-ink-muted">Lade es hier dazu, zum Beispiel das Handbuch eines Schalters. Das ist freiwillig.</span>
          <DateiUpload id="upload-hilfe" art="hilfe" fieldJobId={daten.fieldJobId} learnerId={daten.learnerId} organisationId={daten.organisationId} dateien={daten.dateien} offen={offen} />
        </div>
        <button type="button" disabled={laeuft} onClick={() => gehe("notizen")} className={GROSS}>
          Weiter zum Planen <ArrowRight aria-hidden="true" />
        </button>
      </Karte>
    );
  }
  if (art === "notizen") {
    return (
      <Karte {...k} frage="Was willst du dir merken?" hinweis="Schreib auf, was dir am Auftrag wichtig ist. Das ist freiwillig.">
        <label className="flex flex-col gap-2">
          <span className="sr-only">Deine Notizen</span>
          <textarea
            rows={6}
            maxLength={4000}
            value={notizen}
            onChange={(ev) => setNotizen(ev.target.value)}
            className={cn("rounded-zeile border border-line bg-white px-4 py-3 text-[16px] text-ink placeholder:text-ink-subtle", FOKUS)}
          />
        </label>
        <button
          type="button"
          disabled={laeuft}
          onClick={() => aktion(() => notizenSpeichern(daten.fieldJobId, notizen), () => phaseAbschliessen("informieren", "plaene"))}
          className={GROSS}
        >
          Weiter zum Planen <ArrowRight aria-hidden="true" />
        </button>
      </Karte>
    );
  }
  return null;
}
