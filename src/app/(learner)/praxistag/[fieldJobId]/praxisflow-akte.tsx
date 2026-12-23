import { Clock } from "lucide-react";
import type { ReactNode } from "react";

import { Abschnitt, Text, Titel, UMBRUCH } from "@/components/lernen/text";
import { Liste, Zeile } from "@/components/lernen/zeile";
import type { PraxisFortschritt } from "@/lib/database.types";
import { jetztInBerlin } from "@/lib/date";
import { TEXTE } from "@/lib/praxisflow-inhalte";
import type { PraxisDatei, PraxisflowDaten } from "@/lib/praxisflow-shared";
import { allePunkte } from "@/lib/praxisflow-weg";
import { cn } from "@/lib/utils";

import { ArbeitsListe, MaterialListe } from "./praxisflow-plan";
import { PunkteTabelle } from "./praxisflow-punkte";
import { DateiZeile } from "./praxisflow-schritt";

// Auftragsakte (SR-90): alles zu einem abgeschlossenen Praxisauftrag, auch als
// Nachweis zum Drucken. Liest auch Aufträge aus dem früheren Ablauf (Version 1).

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
  "einschaetzung:peer": "Einschätzung aus der Gruppe abgegeben",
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

const STATUS: Partial<Record<string, string>> = {
  angerechnet: "Erledigt, zählt für deine Kompetenzen",
  ko: "Erledigt, zählt nicht (K.-o.-Kriterium)",
};

/** Im Druck: keine Überschrift allein am Seitenende, keine zerschnittenen Zeilen. Umbrüche greifen nur außerhalb von Flex. */
const DRUCK =
  "print:block print:[&>*]:mt-5 print:[&_section]:mt-6 print:[&_section]:block print:[&_section_h2]:mb-2 print:[&_h2]:break-after-avoid print:[&_li]:break-inside-avoid print:[&_section>p]:mb-2 print:[&_section>p]:break-after-avoid print:[&_table]:break-inside-avoid";

/** Zeitpunkt in Berlin als „18.01.2027, 15:10 Uhr“ */
function zeitpunkt(iso: string): string {
  const z = jetztInBerlin(new Date(iso));
  return `${z.slice(8, 10)}.${z.slice(5, 7)}.${z.slice(0, 4)}, ${z.slice(11, 16)} Uhr`;
}

function Dateien({ dateien, leer }: { dateien: PraxisDatei[]; leer: string }) {
  if (dateien.length === 0) return <Text>{leer}</Text>;
  return (
    <Liste>
      {dateien.map((d) => (
        <DateiZeile key={d.id} datei={d} />
      ))}
    </Liste>
  );
}

function Angaben({ zeilen }: { zeilen: [name: string, wert: ReactNode][] }) {
  return (
    <dl className="divide-y divide-line rounded-zeile border border-line bg-white px-4">
      {zeilen.map(([name, wert]) => (
        <div key={name} className="flex flex-col gap-0.5 py-3 break-inside-avoid">
          <dt className="text-[16px] font-bold">{name}</dt>
          <dd className={cn(UMBRUCH, "text-[17px] leading-relaxed whitespace-pre-line")}>{wert}</dd>
        </div>
      ))}
    </dl>
  );
}

function Haken({ punkte }: { punkte: { id: string; titel: string; erledigt: boolean }[] }) {
  return (
    <Liste>
      {punkte.map((p) => (p.erledigt ? <Zeile key={p.id} erledigt titel={p.titel} /> : <Zeile key={p.id} icon={Clock} titel={p.titel} angabe="Offen" />))}
    </Liste>
  );
}

/** Einträge aus dem früheren Ablauf: nur Text */
const Texte = ({ eintraege, leer }: { eintraege: { id: string; text: string }[]; leer: string }) =>
  eintraege.length === 0 ? (
    <Text>{leer}</Text>
  ) : (
    <Liste>
      {eintraege.map((x) => (
        <Zeile key={x.id} titel={x.text} />
      ))}
    </Liste>
  );

/** Der Plan aus dem früheren Ablauf (Version 1) */
export function AlterPlan({ f }: { f: PraxisFortschritt }) {
  const schritte = (f.schritte ?? []).map((x) => ({ id: x.id, titel: x.text, erledigt: (f.erledigt ?? []).some((y) => y.id === x.id) }));
  return (
    <>
      <Abschnitt id="alt-material" titel="Material">
        <Texte eintraege={f.materialien ?? []} leer="Kein Material eingetragen." />
      </Abschnitt>
      <Abschnitt id="alt-werkzeuge" titel="Werkzeuge">
        <Texte eintraege={f.werkzeuge ?? []} leer="Keine Werkzeuge eingetragen." />
      </Abschnitt>
      <Abschnitt id="alt-arbeit" titel="Arbeitsschritte">
        {schritte.length > 0 ? <Haken punkte={schritte} /> : <Text>Keine Arbeitsschritte eingetragen.</Text>}
      </Abschnitt>
    </>
  );
}

export function Auftragsakte({ daten, fokusId }: { daten: PraxisflowDaten; fokusId?: string }) {
  const f = daten.fortschritt;
  const v2 = daten.ablauf === "v2";
  const dateien = (art: string) => daten.dateien.filter((d) => d.art === art);
  const { spannungsfrei, unterSpannung, ohnePruefung } = daten.pruefliste;
  const erledigt = new Set((f.kontrolle ?? []).map((e) => e.id));
  const mitHaken = (punkte: { id: string; titel: string }[]) => punkte.map(({ id, titel }) => ({ id, titel, erledigt: erledigt.has(id) }));
  const trainer = [daten.trainer?.name, daten.trainer2?.name].filter(Boolean).join(" und ");
  // Letzter K.-o.-Durchlauf zum Vergleich
  const ko = (f.durchlaeufe ?? []).at(-1);
  const vorher = ko?.einschaetzung?.trainer;
  const e = f.einschaetzung ?? {};
  return (
    <article aria-labelledby={fokusId ?? "akte"} className={cn("flex flex-col gap-7", DRUCK)}>
      <div className="flex flex-col gap-2">
        <p className="text-[16px] font-semibold">Auftragsakte</p>
        {fokusId ? (
          <Titel ebene={2} fokusId={fokusId}>
            {daten.titel}
          </Titel>
        ) : (
          <h2 id="akte" className="font-heading text-[32px]">
            {daten.titel}
          </h2>
        )}
      </div>

      <Angaben
        zeilen={[
          ["Praxistag", daten.datum.split("-").reverse().join(".")],
          ["Trainer:in", trainer || "–"],
          ["Abgeschlossen", f.abgeschlossen_am ? zeitpunkt(f.abgeschlossen_am) : "–"],
          ["Ergebnis", STATUS[f.ergebnis ?? ""] ?? "Erledigt, Bestätigung durch die Academy for Climate Jobs folgt"],
        ]}
      />

      <Abschnitt id="akte-auftrag" titel="Auftrag">
        <Dateien dateien={dateien("auftrag")} leer="Kein Auftrag hochgeladen." />
      </Abschnitt>
      {dateien("hilfe").length > 0 && (
        <Abschnitt id="akte-hilfen" titel="Hilfen">
          <Dateien dateien={dateien("hilfe")} leer="" />
        </Abschnitt>
      )}
      {f.notizen && (
        <Abschnitt id="akte-notizen" titel="Notizen">
          <Text className={cn(UMBRUCH, "whitespace-pre-line")}>{f.notizen}</Text>
        </Abschnitt>
      )}

      <Abschnitt id="akte-zeichnung" titel="Zeichnung">
        <Dateien dateien={dateien("plan")} leer="Keine Zeichnung hochgeladen." />
      </Abschnitt>
      {v2 ? (
        <>
          <Abschnitt id="akte-material" titel="Material">
            <MaterialListe f={f} />
          </Abschnitt>
          <Abschnitt id="akte-arbeit" titel="Arbeitsschritte">
            <ArbeitsListe f={f} />
          </Abschnitt>
        </>
      ) : (
        <AlterPlan f={f} />
      )}

      {ohnePruefung ? (
        <>
          <Abschnitt id="akte-messen" titel="Messungen">
            <Text>{TEXTE.deuten.ohnePruefungZeile}</Text>
          </Abschnitt>
          {/* Aus einem früheren Durchlauf, als die Aufgabe noch eine Prüfung hatte */}
          {dateien("protokoll").length > 0 && (
            <Abschnitt id="akte-protokoll" titel="Früheres Prüfprotokoll">
              <Dateien dateien={dateien("protokoll")} leer="" />
            </Abschnitt>
          )}
        </>
      ) : (
        <>
          {spannungsfrei.length > 0 && (
            <Abschnitt id="akte-ohne" titel="Prüfungen ohne Spannung">
              <Haken punkte={mitHaken(spannungsfrei)} />
            </Abschnitt>
          )}
          {unterSpannung.length > 0 ? (
            <Abschnitt id="akte-unter" titel="Prüfungen unter Spannung">
              <Text>
                {f.zuschalten_freigegeben_am
                  ? `Einschalten von der Trainer:in freigegeben am ${zeitpunkt(f.zuschalten_freigegeben_am)}`
                  : "Einschalten nicht freigegeben"}
              </Text>
              <Haken punkte={mitHaken(unterSpannung)} />
            </Abschnitt>
          ) : (
            <Text>Keine Prüfung unter Spannung, deshalb keine Freigabe zum Einschalten nötig.</Text>
          )}
          <Abschnitt id="akte-protokoll" titel="Prüfprotokoll">
            <Dateien dateien={dateien("protokoll")} leer="Kein Prüfprotokoll hochgeladen." />
          </Abschnitt>
          <Abschnitt id="akte-deutung" titel="Was die Messwerte zeigen">
            <Angaben zeilen={allePunkte(daten.pruefliste).map((p) => [p.titel, (f.deutungen ?? []).find((d) => d.id === p.id)?.text ?? "–"])} />
          </Abschnitt>
        </>
      )}

      <Abschnitt id="akte-punkte" titel="Einschätzungen">
        {ko && vorher && <Text>Geschafft im {ko.nr + 1}. Durchlauf. „Vorher“ zeigt die Punkte der Trainer:in vom letzten Mal.</Text>}
        <PunkteTabelle ausfuehrlich einschaetzung={e} vorher={vorher} />
      </Abschnitt>
      {f.naechstes_mal && (
        <Abschnitt id="akte-naechstes" titel="Das mache ich nächstes Mal anders">
          <Text className={cn(UMBRUCH, "whitespace-pre-line")}>{f.naechstes_mal}</Text>
        </Abschnitt>
      )}

      {(f.verlauf ?? []).length > 0 && (
        <Abschnitt id="akte-verlauf" titel="Verlauf">
          <ol role="list" className="divide-y divide-line rounded-zeile border border-line bg-white px-4">
            {(f.verlauf ?? []).map((v, i) => (
              <li key={i} className="flex flex-col py-2.5 text-[17px] break-inside-avoid">
                <span className={UMBRUCH}>{(v2 ? VERLAUF_TEXT_V2[v.ereignis] : undefined) ?? VERLAUF_TEXT[v.ereignis] ?? v.ereignis}</span>
                <span className="text-[16px]">{zeitpunkt(v.zeit)}</span>
              </li>
            ))}
          </ol>
        </Abschnitt>
      )}
    </article>
  );
}
