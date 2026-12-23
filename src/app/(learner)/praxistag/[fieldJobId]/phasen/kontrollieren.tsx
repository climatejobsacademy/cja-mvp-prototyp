import { ArrowRight, Check, ClipboardCheck, KeyRound } from "lucide-react";

import { FreigabeAnfrage } from "@/components/praxisflow/freigabe-anfrage";
import { TEXTE } from "@/lib/praxisflow-inhalte";
import { cn } from "@/lib/utils";

import { freigabeAnfragen, kontrolleAbhaken } from "../praxisflow-actions";
import { AfcjHilfen, DateiUpload } from "../praxisflow-dateien";
import type { Flow } from "../praxisflow-flow";
import { Freigegeben, GROSS, Karte, Uebergabe } from "../praxisflow-karten";

// Kontrollieren: Messen ohne und unter Spannung, Freigabe zum Zuschalten, Prüfprotokoll.
// Der Rückblick am Ende der Phase steht in rueckblick.tsx.
export function Kontrollieren({ flow, art, id }: { flow: Flow; art: string; id: string }) {
  const { daten, f, k, offen, laeuft, gehe, naechster, aktion } = flow;
  if (art === "start-kontrolle") {
    const teile = [
      { titel: "Prüfen ohne Spannung", text: "Das machst du allein." },
      { titel: "Freigabe", text: "Deine Trainer:in prüft die Anlage." },
      { titel: "Prüfen unter Spannung", text: "Mit Trainer:in: erst messen, dann die Funktion. Am Ende das Prüfprotokoll." },
    ];
    return (
      <Uebergabe {...k} ton="weiss" icon={ClipboardCheck} frage="Dein Aufbau ist erledigt" hinweis="Jetzt misst du. Das passiert in diesen Teilen:">
        <ol className="flex flex-col gap-2">
          {teile.map((t, i) => (
            <li key={t.titel} className="flex items-center gap-3 rounded-zeile bg-subtle px-4 py-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">{i + 1}</span>
              <span className="flex flex-col">
                <span className="text-[15px] font-semibold">{t.titel}</span>
                <span className="text-sm">{t.text}</span>
              </span>
            </li>
          ))}
        </ol>
        <button type="button" onClick={() => gehe(naechster())} className={cn(GROSS, "mt-4")}>
          Messen beginnen <ArrowRight aria-hidden="true" />
        </button>
      </Uebergabe>
    );
  }
  if (art === "a" || art === "c") {
    const p = (art === "a" ? daten.pruefliste.spannungsfrei : daten.pruefliste.unterSpannung).find((x) => x.id === id);
    const schonErledigt = (f.kontrolle ?? []).some((e) => e.id === id);
    return (
      <Karte {...k} frage={p?.titel ?? "Prüfung"} hinweis={p?.text}>
        {p?.punkte && (
          <ul className="flex list-disc flex-col gap-1 pl-5 text-[15px] text-ink">
            {p.punkte.map((punkt) => (
              <li key={punkt}>{punkt}</li>
            ))}
          </ul>
        )}
        {p?.hinweis && <p className="rounded-zeile bg-subtle p-3 text-sm text-ink">{p.hinweis}</p>}
        {p?.dateien && p.dateien.length > 0 && (
          <AfcjHilfen
            titel="Zum Nachschlagen"
            links={[]}
            dateien={p.dateien.map((d) => ({ id: d.id, art: "hilfe", dateiname: d.titel, mimeType: "", storagePfad: "", url: d.url, vonAfcj: true }))}
          />
        )}
        <p className="text-sm text-ink-muted">{art === "a" ? TEXTE.kontrolle.spannungsfreiText : TEXTE.kontrolle.unterSpannungText}</p>
        <button
          type="button"
          disabled={laeuft}
          onClick={() => (schonErledigt ? gehe(naechster()) : aktion(() => kontrolleAbhaken(daten.fieldJobId, id), () => gehe(naechster())))}
          className={GROSS}
        >
          <Check aria-hidden="true" /> Erledigt
        </button>
      </Karte>
    );
  }
  if (art === "freigabe") {
    if (f.zuschalten_freigegeben_am) {
      return (
        <Karte {...k} frage="Du darfst zuschalten" hinweis="Deine Trainer:in hat die Anlage geprüft und bleibt dabei.">
          <Freigegeben am={f.zuschalten_freigegeben_am} />
          <button type="button" onClick={() => gehe(naechster())} className={GROSS}>
            Weiter messen <ArrowRight aria-hidden="true" />
          </button>
        </Karte>
      );
    }
    return (
      <Uebergabe {...k} ton="trainer" icon={KeyRound} frage="Frag deine Trainer:in" hinweis={TEXTE.kontrolle.freigabeText}>
        <FreigabeAnfrage
          angefragt={daten.angefragt.includes("zuschalten")}
          nichtFreigegeben={daten.nichtFreigegeben.zuschalten}
          buttonText="Freigabe zum Zuschalten anfragen"
          wartenText="Sie prüft deine Anlage und gibt das Zuschalten im Trainer-Bereich frei."
          anfragen={() => freigabeAnfragen(daten.fieldJobId, "zuschalten")}
        />
      </Uebergabe>
    );
  }
  if (art === "protokoll") {
    const hat = daten.dateien.some((x) => x.art === "protokoll");
    return (
      <Karte {...k} frage="Lade das Prüfprotokoll hoch" hinweis={TEXTE.kontrolle.protokollText}>
        <DateiUpload id="upload-protokoll" art="protokoll" fieldJobId={daten.fieldJobId} learnerId={daten.learnerId} organisationId={daten.organisationId} dateien={daten.dateien} offen={offen} />
        <button type="button" disabled={!hat || laeuft} onClick={() => gehe("handlung")} className={GROSS}>
          Weiter <ArrowRight aria-hidden="true" />
        </button>
      </Karte>
    );
  }
  return null;
}
