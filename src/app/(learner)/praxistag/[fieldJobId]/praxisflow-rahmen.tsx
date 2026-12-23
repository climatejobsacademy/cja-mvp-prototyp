import { ArrowRight } from "lucide-react";
import { useState, type MouseEvent, type ReactNode } from "react";

import { Abschluss } from "@/components/lernen/abschluss";
import { FokusRahmen } from "@/components/lernen/fokus-rahmen";
import { Knopf } from "@/components/lernen/knopf";
import { Text, Titel } from "@/components/lernen/text";
import { Weg, WegBalken, type Schritt } from "@/components/lernen/weg";
import { PHASEN, TEXTE } from "@/lib/praxisflow-inhalte";
import { phasenName, type Phase } from "@/lib/praxisflow-weg";

import { ChatImFokus } from "../../content/[lessonId]/fokus-seite";
import { FussKontext } from "./praxisflow-schritt";

// Rahmen des Praxisauftrags (SR-64): wie in der Lektion eine Sache zur Zeit.
// Oben Schließen, „2 von 6“ und Chat, unten „Unterlagen“ und „Alle Phasen“.
// Am Laptop stehen die Phasen links, am Handy öffnet „Alle Phasen“ sie.

/** Die Fußleiste, in die ein Schritt seine Knöpfe setzt */
const FUSS_STIL = "flex flex-col gap-2 md:flex-row-reverse md:[&>*]:w-auto md:[&>*]:shrink-0";

export type Zurueck = { href: string; label: string };

/** Die sechs Phasen mit Stand. `erreicht` ist die Phase, in der der Auftrag gerade ist (6 = alle geschafft). */
function phasenWeg(erreicht: number, angezeigt: Phase, onPhase?: (id: Phase) => void): Schritt[] {
  return PHASEN.map((p, i) => {
    const hier = p.id === angezeigt;
    return {
      titel: p.name,
      stand: i < erreicht ? "erledigt" : i > erreicht ? "gesperrt" : hier ? "aktuell" : "offen",
      angezeigt: !!onPhase && hier && i < erreicht,
      onWaehlen: onPhase && i <= erreicht ? () => onPhase(p.id) : undefined,
    };
  });
}

/** Warum die nächste Phase noch zu ist, in einem Satz. */
function sperrGrund(erreicht: number, planFrei: boolean): string | null {
  const jetzt = PHASEN[erreicht];
  const danach = PHASEN[erreicht + 1];
  if (!jetzt || !danach) return null;
  if (jetzt.id === "entscheiden" && !planFrei) return `${danach.name} öffnet sich, wenn dein Plan freigegeben ist.`;
  return `Mach zuerst ${jetzt.name} fertig. Dann öffnet sich ${danach.name}.`;
}

export function PraxisRahmen({
  titel,
  zurueck,
  onSchliessen,
  erreicht,
  angezeigt,
  onPhase,
  planFrei,
  moment = false,
  alleOffen,
  onAlle,
  unterlagen,
  aktion,
  hinweise,
  children,
}: {
  titel: string;
  zurueck: Zurueck;
  /** Sichert Eingaben, bevor die Seite schließt */
  onSchliessen: (e: MouseEvent<HTMLAnchorElement>) => void;
  erreicht: number;
  angezeigt: Phase;
  /** Fehlt, wenn man nicht springen kann (abgeschlossen) */
  onPhase?: (id: Phase) => void;
  /** Die Trainer:in hat den Plan freigegeben */
  planFrei: boolean;
  /** Ende einer Phase: Der Weg steht gleich darunter, „Alle Phasen“ entfällt */
  moment?: boolean;
  /** „Alle Phasen“ am Handy geöffnet */
  alleOffen: boolean;
  onAlle: (offen: boolean) => void;
  unterlagen: ReactNode;
  aktion?: ReactNode;
  /** Meldungen und Fehler, auch bei offenem „Alle Phasen“ sichtbar */
  hinweise: ReactNode;
  children: ReactNode;
}) {
  const [fuss, setFuss] = useState<HTMLElement | null>(null);
  const nr = PHASEN.findIndex((p) => p.id === angezeigt) + 1;
  const weg = <Weg name="Phasen im Praxisauftrag" schritte={phasenWeg(erreicht, angezeigt, onPhase)} />;
  const grund = sperrGrund(erreicht, planFrei);
  return (
    <FokusRahmen
      zurueck={zurueck.href}
      zurueckZu={zurueck.label}
      onSchliessen={onSchliessen}
      ort={<WegBalken was={`Phase ${phasenName(angezeigt)},`} aktuell={nr} gesamt={PHASEN.length} erledigt={erreicht} />}
      chat={<ChatImFokus />}
      aktion={
        alleOffen ? (
          <Knopf art="haupt" breit onClick={() => onAlle(false)}>
            Zurück zur Aufgabe <ArrowRight aria-hidden="true" />
          </Knopf>
        ) : (
          (aktion ?? <div ref={setFuss} className={FUSS_STIL} />)
        )
      }
      nebenwege={
        !alleOffen &&
        (unterlagen || !moment) && (
          <>
            {unterlagen}
            {!moment && (
              <Knopf art="text" className="min-[1024px]:hidden" onClick={() => onAlle(true)}>
                Alle Phasen
              </Knopf>
            )}
          </>
        )
      }
    >
      <div className="grid grid-cols-1 items-start gap-x-14 gap-y-5 min-[1024px]:grid-cols-[260px_minmax(0,1fr)]">
        <div className="contents print:hidden min-[1024px]:sticky min-[1024px]:top-24 min-[1024px]:flex min-[1024px]:flex-col min-[1024px]:gap-4">
          <h1 className="text-[19px] leading-snug font-bold max-[1023px]:sr-only">{titel}</h1>
          <nav aria-label="Phasen" className="flex flex-col gap-4 max-[1023px]:hidden">
            {weg}
            {grund && <p className="text-[16px]">{grund}</p>}
          </nav>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          {hinweise}
          {alleOffen && (
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-1">
                <Text className="font-semibold">{titel}</Text>
                <Titel ebene={2} fokusId="alle-phasen">
                  Alle Phasen
                </Titel>
              </div>
              {onPhase && erreicht > 0 && <Text>Tippe auf eine fertige Phase, um sie noch einmal anzusehen.</Text>}
              {weg}
              {grund && <Text>{grund}</Text>}
            </div>
          )}
          {/* Bleibt im Hintergrund bestehen, damit Eingaben und Uploads nicht abbrechen */}
          <div className={alleOffen ? "hidden" : "flex min-w-0 flex-col gap-5"}>
            <FussKontext.Provider value={fuss}>{children}</FussKontext.Provider>
            {moment && <div className="min-[1024px]:hidden">{weg}</div>}
          </div>
        </div>
      </div>
    </FokusRahmen>
  );
}

/** Rahmen ohne Phasen: Reflexion, Abschluss, Laden und alte Aufträge. */
export function SchlichterRahmen({ ort, zurueck, mitFuss = false, children }: { ort: string; zurueck: Zurueck; /** Der Inhalt setzt Knöpfe in die Fußleiste */ mitFuss?: boolean; children: ReactNode }) {
  const [fuss, setFuss] = useState<HTMLElement | null>(null);
  return (
    <FokusRahmen zurueck={zurueck.href} zurueckZu={zurueck.label} ort={ort} chat={<ChatImFokus />} aktion={mitFuss && <div ref={setFuss} data-fuss-allein className={FUSS_STIL} />}>
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 print:block">
        <FussKontext.Provider value={fuss}>{children}</FussKontext.Provider>
      </div>
    </FokusRahmen>
  );
}

const ALS_NAECHSTES: Record<Exclude<Phase, "informieren" | "reflexion">, string> = {
  planen: "Als Nächstes planst du die Arbeit.",
  entscheiden: "Als Nächstes gibt deine Trainer:in den Plan frei.",
  ausfuehren: "Als Nächstes arbeitest du nach deinem Plan.",
  kontrollieren: "Als Nächstes misst du und prüfst deine Arbeit.",
  bewerten: "Als Nächstes deutest du deine Messwerte.",
};

/** Aufgaben ohne Prüfung (SR-123): kein Messen, nichts zu deuten. */
const OHNE_PRUEFUNG: Partial<Record<Phase, string>> = {
  kontrollieren: "Als Nächstes schaust du auf deine Arbeit zurück.",
  bewerten: "Als Nächstes schließt du die letzte Phase ab.",
};

/** Ende einer Phase: immer derselbe Moment. Der Knopf dazu steht unten im Rahmen, siehe momentKnopf. */
export function PhasenMoment({ von, ohnePruefung }: { von: Phase; ohnePruefung: boolean }) {
  const danach = PHASEN[PHASEN.findIndex((p) => p.id === von) + 1]?.id as keyof typeof ALS_NAECHSTES | undefined;
  return (
    <Abschluss ebene={2} fokusId="frage" titel={danach ? `${phasenName(von)} geschafft!` : TEXTE.rueckblick.momentTitel}>
      <Text>{danach ? ((ohnePruefung && OHNE_PRUEFUNG[danach]) || ALS_NAECHSTES[danach]) : TEXTE.rueckblick.momentText}</Text>
    </Abschluss>
  );
}

export function momentKnopf(von: Phase): string {
  const danach = PHASEN[PHASEN.findIndex((p) => p.id === von) + 1];
  return danach ? `Weiter: ${danach.name}` : TEXTE.rueckblick.momentButton;
}
