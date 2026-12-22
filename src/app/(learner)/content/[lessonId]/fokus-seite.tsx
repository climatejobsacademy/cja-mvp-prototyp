"use client";

// Fokus-Seiten „Ansehen“ und „Üben“ im gemeinsamen Fokus-Rahmen: oben
// Schließen, Tätigkeit und Chat (SR-107), unten die eine Hauptaktion und die
// Nebenwege. Alles hier ist freiwillig, deshalb gibt es immer „Überspringen“
// und, solange der Test offen ist, „Direkt zum Test“. Am Laptop steht links die
// Liste der Lektion, am Handy öffnet „Video 2 von 4“ das Panel der Tätigkeit.

import { createContext, useContext, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { ClipboardCheck, ListChecks } from "lucide-react";

import { FokusRahmen } from "@/components/lernen/fokus-rahmen";
import { KnopfLink } from "@/components/lernen/knopf";
import { Abschnitt, Angabe } from "@/components/lernen/text";
import { Liste, Zeile } from "@/components/lernen/zeile";
import { useChatFrei } from "@/components/lernhilfen/chat-hinweis-kontext";
import { ChatKnopf } from "@/components/nav/chat-knopf";
import { nebenwege, TAETIGKEIT_WORT, zielHref, type Taetigkeit, type Ziel } from "@/lib/lektion-layout";
import { cn } from "@/lib/utils";

import { FOKUS } from "./knoepfe";
import type { KachelDaten } from "./lektion-daten";
import { TaetigkeitListe, TaetigkeitPanel, usePanel } from "./taetigkeit-panel";

type Fuss = {
  aktion: HTMLElement | null;
  neben: HTMLElement | null;
  lessonId: string;
  weiter: Ziel;
  mitTest: boolean;
};
const FussKontext = createContext<Fuss | null>(null);

const WORT: Record<Exclude<Taetigkeit, "lesen">, string> = { ansehen: "Video", ueben: "Übung" };

/** Chat oben rechts im Fokus-Rahmen, wenn er für die Person freigeschaltet ist (SR-107). */
export function ChatImFokus() {
  return useChatFrei() ? <ChatKnopf /> : null;
}

export function FokusSeite({
  lessonId,
  taetigkeit,
  nr,
  anzahl,
  kacheln,
  weiter,
  mitTest,
  children,
}: {
  lessonId: string;
  taetigkeit: Exclude<Taetigkeit, "lesen">;
  nr: number;
  anzahl: number;
  kacheln: KachelDaten[];
  /** Ziel des nächsten Inhalts, auch für „Überspringen“ */
  weiter: Ziel;
  /** Der Abschlusstest lässt sich noch machen */
  mitTest: boolean;
  children: ReactNode;
}) {
  const [aktion, setAktion] = useState<HTMLElement | null>(null);
  const [neben, setNeben] = useState<HTMLElement | null>(null);
  const { offen, oeffnen, setzen, verlassen } = usePanel();
  const panel = kacheln.find((k) => k.taetigkeit === taetigkeit)?.panel;
  const stelle = `${WORT[taetigkeit]} ${nr} von ${anzahl}`;

  return (
    <FussKontext.Provider value={{ aktion, neben, lessonId, weiter, mitTest }}>
      <FokusRahmen
        zurueck={`/content/${lessonId}`}
        ort={TAETIGKEIT_WORT[taetigkeit]}
        chat={<ChatImFokus />}
        aktion={<div ref={setAktion} className="flex flex-col" />}
        nebenwege={<div ref={setNeben} className="contents" />}
      >
        <div className="grid grid-cols-1 items-start gap-12 min-[1024px]:grid-cols-[300px_minmax(0,1fr)]">
          <div className="hidden flex-col gap-6 min-[1024px]:flex">
            <Abschnitt id="vorbereiten" titel="Zum Vorbereiten" angabe="Freiwillig">
              <TaetigkeitListe kacheln={kacheln} lessonId={lessonId} hier={taetigkeit} />
            </Abschnitt>
            {mitTest && (
              <Abschnitt id="abschliessen" titel="Zum Abschließen" angabe="Pflicht">
                <Liste>
                  <Zeile icon={ClipboardCheck} titel="Abschlusstest" href={zielHref(lessonId, { art: "test" })} />
                </Liste>
              </Abschnitt>
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-5">
            <div className="flex min-h-11 items-center justify-between gap-3">
              {panel && anzahl > 1 ? (
                <button
                  type="button"
                  onClick={oeffnen}
                  aria-haspopup="dialog"
                  aria-label={`${stelle}, Liste öffnen`}
                  className={cn("flex min-h-11 items-center gap-2 rounded-md text-[16px] font-bold underline underline-offset-4", FOKUS)}
                >
                  <ListChecks className="size-5" aria-hidden="true" />
                  {stelle}
                </button>
              ) : (
                <Angabe>{WORT[taetigkeit]}</Angabe>
              )}
              <Angabe>Freiwillig</Angabe>
            </div>
            {panel && <TaetigkeitPanel panel={panel} offen={offen} onOffenChange={setzen} onWeg={verlassen} />}
            {children}
          </div>
        </div>
      </FokusRahmen>
    </FussKontext.Provider>
  );
}

/**
 * Füllt den Fuß der Fokus-Seite aus dem Inhalt heraus, denn nur der kennt
 * seinen Stand („Prüfen“, „Nächste Aufgabe“). `fertig`: Der Hauptknopf führt
 * schon weiter, „Überspringen“ entfällt.
 */
export function FokusFuss({ fertig = false, children }: { fertig?: boolean; children?: ReactNode }) {
  const fuss = useContext(FussKontext);
  if (!fuss?.aktion || !fuss.neben) return null;
  return (
    <>
      {createPortal(children, fuss.aktion)}
      {createPortal(
        nebenwege(fuss.weiter, fuss.mitTest, fertig).map((w) => (
          <KnopfLink key={w.label} art="text" href={zielHref(fuss.lessonId, w.ziel)}>
            {w.label}
          </KnopfLink>
        )),
        fuss.neben
      )}
    </>
  );
}

/** Fokus und Blick auf den Anfang der Aufgabe. */
export function springeZu(el: HTMLElement | null) {
  el?.focus({ preventScroll: true });
  el?.scrollIntoView({ block: "start" });
}

/** Wie springeZu, nach einem Wechsel im Inhalt: Der Knopf im Fuß bleibt stehen, die neue Aufgabe steht oben. */
export function zumAnfang(ref: RefObject<HTMLElement | null>) {
  requestAnimationFrame(() => springeZu(ref.current));
}
