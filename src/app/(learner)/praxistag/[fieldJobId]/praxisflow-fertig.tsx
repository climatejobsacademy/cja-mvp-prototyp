import Link from "next/link";
import { ArrowRight, PartyPopper } from "lucide-react";

import { Auftragsakte } from "@/components/praxisflow/auftragsakte";
import { jetztInBerlin } from "@/lib/date";
import { BEWERTUNGSBOGEN_STANDARD as BOGEN } from "@/lib/praxisflow-inhalte";
import type { PraxisflowDaten } from "@/lib/praxisflow-shared";
import { allePunkte } from "@/lib/praxisflow-weg";
import { cn } from "@/lib/utils";

import { GROSS } from "./praxisflow-karten";

// Ende des Praxisauftrags: Abschluss und Auftragsakte (SR-90). Liest auch
// Aufträge, die nach dem früheren Ablauf (Version 1) fertig wurden.

const ZEIT = (iso: string | undefined | null) => (iso ? jetztInBerlin(new Date(iso)) : null);

const VERLAUF_TEXT: Record<string, string> = {
  "phase:planen": "Auftrag angenommen, Informieren erledigt",
  "phase:entscheiden": "Plan erledigt",
  "phase:ausfuehren": "Durchführen begonnen",
  "phase:reflexion": "Reflexion begonnen",
  "phase:kontrollieren": "Aufbau, Messungen und Prüfprotokoll erledigt",
  "phase:bewerten": "Messwerte gedeutet",
  rueckblick: "Rückblick und vollständige Handlung erledigt",
  "zurueck:planen": "Zurück zum Plan",
  "gate:plan": "Plan freigegeben (Codewort der Trainer:in)",
  "gate:zuschalten": "Inbetriebnahme freigegeben (Codewort der Trainer:in)",
  "einschaetzung:selbst": "Selbsteinschätzung abgegeben",
  "einschaetzung:peer": "Peer-Einschätzung abgegeben",
  "einschaetzung:trainer": "Einschätzung der Trainer:in mit Codewort bestätigt",
  "abgeschlossen:angerechnet": "Auftrag erledigt",
  "abgeschlossen:ko": "Auftrag erledigt, K.-o.-Kriterium nicht erfüllt",
  "ko:informieren": "K.-o.-Kriterium nicht erfüllt, neuer Durchlauf ab Informieren",
  "abgeschlossen:ohne_trainer": "Auftrag erledigt",
};

// Version 2 (0094): andere Phasenzuschnitte, andere Worte im Verlauf.
const VERLAUF_TEXT_V2: Record<string, string> = {
  "phase:ausfuehren": "Plan freigegeben, Durchführen begonnen",
  "phase:kontrollieren": "Durchführen erledigt, Kontrollieren begonnen",
  "phase:bewerten": "Messen, Prüfprotokoll und Rückblick erledigt",
  "phase:reflexion": "Messwerte gedeutet, Reflexion begonnen",
  "ko:informieren": "K.-o.-Kriterium nicht erfüllt, neuer Durchlauf ab Informieren, Plan bleibt",
  "gate:plan": "Plan von der Trainer:in freigegeben",
  "gate:zuschalten": "Zuschalten von der Trainer:in freigegeben",
  "einschaetzung:trainer": "Einschätzung der Trainer:in gespeichert",
};
export function Fertig({ daten, zurueck }: { daten: PraxisflowDaten; zurueck: { href: string; label: string } }) {
  const f = daten.fortschritt;
  const kontrolle = new Set((f.kontrolle ?? []).map((e) => e.id));
  const namen = (art: string) => daten.dateien.filter((d) => d.art === art).map((d) => d.dateiname);
  const e = f.einschaetzung ?? {};
  const PUNKTE = allePunkte(daten.pruefliste);
  const istV2 = daten.ablauf === "v2";
  const zahl = (n: number | string) => String(n).replace(/^(\d+)\.(\d+)$/, "$1,$2");
  const materialien = istV2
    ? (f.materialplan ?? []).map((m) => ({
        id: m.id,
        text: `${zahl(m.stueck)} ${m.bezeichnung}${m.masse ? `, ${m.masse}` : ""}${m.preis !== undefined && m.preis !== null && m.preis !== "" ? `, ${zahl(m.preis)}` : ""}`,
      }))
    : (f.materialien ?? []);
  const planSchritte = istV2
    ? (f.arbeitsplan ?? []).map((a) => ({ id: a.id, text: a.hilfsmittel ? `${a.schritt} (${a.hilfsmittel})` : a.schritt }))
    : (f.schritte ?? []);
  // Letzter K.-o.-Durchlauf zum Vergleich (SR-90).
  const letzterKo = (f.durchlaeufe ?? []).at(-1);
  const vorher = letzterKo?.einschaetzung?.trainer
    ? { durchlauf: letzterKo.nr, werte: letzterKo.einschaetzung.trainer, bezug: "Trainer:in" }
    : undefined;
  return (
    <div className="flex flex-col gap-4">
      {/* Abschluss: ein klarer nächster Schritt (SR-90); Drucken/PDF bleibt Nebenaktion in der Akte. */}
      <section aria-labelledby="frage" className="flex flex-col gap-4 rounded-karte bg-progress p-5 text-white shadow-card md:p-7 print:hidden">
        <div className="flex items-center gap-4">
          <PartyPopper className="size-8 shrink-0" aria-hidden="true" />
          <div className="flex flex-col">
            <h2 id="frage" tabIndex={-1} className="font-heading text-[26px] leading-tight outline-none md:text-[32px]">
              {istV2 ? "Reflexion geschafft!" : "Praxisauftrag geschafft!"}
            </h2>
            <p className="text-[15px]">{istV2 ? "Dein Praxisauftrag ist abgeschlossen. Unten steht alles, was du gemacht hast." : "Unten steht alles, was du gemacht hast."}</p>
          </div>
        </div>
        {daten.naechster ? (
          <Link href={`/praxistag/${daten.naechster.fieldJobId}?von=naechster`} className={cn(GROSS, "sm:w-auto sm:self-start")}>
            Weiter zum nächsten Auftrag: {daten.naechster.titel} <ArrowRight aria-hidden="true" />
          </Link>
        ) : (
          <Link href={zurueck.href} className={cn(GROSS, "sm:w-auto sm:self-start")}>
            {zurueck.label} <ArrowRight aria-hidden="true" />
          </Link>
        )}
      </section>
      <Auftragsakte
        auftrag={{ titel: daten.titel, ausgabe: daten.datum.split("-").reverse().join("."), trainer: [daten.trainer?.name, daten.trainer2?.name].filter(Boolean).join(" und ") || "–" }}
        auftragDateien={namen("auftrag")}
        hilfeDateien={namen("hilfe")}
        werkzeuge={istV2 ? [] : (f.werkzeuge ?? [])}
        materialien={materialien}
        schritte={planSchritte}
        ausgefuehrt={planSchritte.map((x) => ({ titel: x.text, erledigt: istV2 || (f.erledigt ?? []).some((e) => e.id === x.id) }))}
        planDateien={namen("plan")}
        pruefungenOhneSpannung={daten.pruefliste.spannungsfrei.map((p) => ({ titel: p.titel, erledigt: kontrolle.has(p.id) }))}
        unterSpannung={daten.pruefliste.unterSpannung.length > 0}
        pruefungenUnterSpannung={daten.pruefliste.unterSpannung.map((p) => ({ titel: p.titel, erledigt: kontrolle.has(p.id) }))}
        protokollDateien={namen("protokoll")}
        deutungen={PUNKTE.map((p) => ({ titel: p.titel, text: (f.deutungen ?? []).find((d) => d.id === p.id)?.text ?? null }))}
        freigabe={ZEIT(f.zuschalten_freigegeben_am)}
        kriterien={BOGEN}
        einschaetzungen={[
          { name: "Du", werte: e.selbst ?? {} },
          { name: "Peer", werte: e.peer ?? {} },
          { name: "Trainer:in", werte: e.trainer ?? {} },
        ]}
        vorher={vorher}
        abgabe={ZEIT(f.abgeschlossen_am)}
        status={
          f.ergebnis === "angerechnet"
            ? "Erledigt, zählt für deine Kompetenzen"
            : f.ergebnis === "ko"
              ? "Erledigt, zählt nicht (K.-o.-Kriterium)"
              : "Erledigt, Bestätigung durch die Academy for Climate Jobs folgt"
        }
        naechstesMal={f.naechstes_mal ?? null}
        verlauf={(f.verlauf ?? []).map((v) => ({
          zeit: jetztInBerlin(new Date(v.zeit)),
          text: (istV2 ? VERLAUF_TEXT_V2[v.ereignis] : undefined) ?? VERLAUF_TEXT[v.ereignis] ?? v.ereignis,
        }))}
        planV2={istV2 ? { material: f.materialplan ?? [], arbeit: f.arbeitsplan ?? [] } : undefined}
        notizen={istV2 ? (f.notizen ?? null) : undefined}
      />
    </div>
  );
}
