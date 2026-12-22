"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Printer } from "lucide-react";

import type { FlashcardInhalt } from "@/components/fachsprache/flashcard";
import { FokusRahmen } from "@/components/lernen/fokus-rahmen";
import { KnopfLink, knopfStil } from "@/components/lernen/knopf";
import { Text } from "@/components/lernen/text";
import { REITER_INHALT_ID, reiterAus, reiterHref, reiterTabId, type Reiter } from "@/lib/sprachtrainer";

import { ChatImFokus } from "../../content/[lessonId]/fokus-seite";
import { ReiterLeiste } from "./reiter-leiste";
import { TrainerKarten } from "./trainer-karten";

// Sprachtrainer im Fokus-Rahmen (SR-110): oben Schließen und Chat, darunter die
// Reiter und eine Karte, unten die eine Hauptaktion. Alle drei Auswahlen kommen
// einmal vom Server, der Wechsel passiert im Browser (vorher baute jeder Klick
// die ganze Seite neu auf, 2 bis 3 Sekunden). Die Adresse ändert sich trotzdem
// (Zurück, Lesezeichen, Druckliste), über die Verlaufs-Schnittstelle des
// Browsers, die Next.js mit useSearchParams verbindet.

export type ReiterInhalt = { ids: string[]; text: string | null };

export function SprachtrainerAnsicht({
  modulId,
  modulName,
  einstieg,
  nowZusatz,
  zurueck,
  start: startVomServer,
  karten,
  inhalt,
  ohneReiter,
  heuteWarmups,
  leer,
  alleLeer,
}: {
  modulId: string;
  modulName: string;
  /** Einzelnes Wort, Woche oder Tag aus der Adresse, sonst "" */
  einstieg: string;
  nowZusatz: string;
  /** Wohin „Schließen“ und der Hauptknopf am Ende führen */
  zurueck: { href: string; label: string };
  /** Reiter, den der Server für diese Adresse gewählt hat; null bei einer Auswahl ohne Reiter (alte Adressen, einzelnes Wort) */
  start: Reiter | null;
  /** Alle Wörter des Moduls je Kennung */
  karten: Record<string, FlashcardInhalt>;
  /** Je Reiter: Reihenfolge (auf dem Server gemischt) und Titelzeile */
  inhalt: Record<Reiter, ReiterInhalt>;
  /** Auswahl, wenn kein Reiter gilt */
  ohneReiter: ReiterInhalt & { listeHref: string };
  heuteWarmups: string[];
  leer: Record<Reiter, string>;
  /** Das Modul hat gar keine Wörter */
  alleLeer: string | null;
}) {
  // Beim ersten Anzeigen festgehalten: Nach „erledigt“ lädt der Server die Seite neu und würde ohne
  // Reiter in der Adresse „Diese Woche“ wählen. Der Abschluss soll aber stehen bleiben. Neu gesetzt
  // wird nur bei einem neuen Einstieg, zum Beispiel über ein Fachwort im Chat.
  const [fest, setFest] = useState({ einstieg, start: startVomServer });
  if (einstieg !== fest.einstieg) setFest({ einstieg, start: startVomServer });
  const { start } = fest;
  const reiter = reiterAus(useSearchParams().get("reiter") ?? undefined) ?? start;
  const aktuell = reiter ? inhalt[reiter] : ohneReiter;
  const reihe = useMemo(() => aktuell.ids.map((id) => karten[id]).filter(Boolean), [aktuell, karten]);
  const [aktion, setAktion] = useState<HTMLElement | null>(null);
  const [neben, setNeben] = useState<HTMLElement | null>(null);

  function wahl(r: Reiter) {
    window.history.pushState(null, "", reiterHref(modulId, r, undefined, nowZusatz));
  }

  return (
    <FokusRahmen
      zurueck={zurueck.href}
      ort={<h1>Sprachtrainer</h1>}
      chat={<ChatImFokus />}
      aktion={
        reihe.length > 0 ? (
          <div key="karten" ref={setAktion} className="flex flex-col" />
        ) : (
          <KnopfLink art="haupt" breit href={zurueck.href}>
            {zurueck.label} <ArrowRight aria-hidden="true" />
          </KnopfLink>
        )
      }
      nebenwege={reihe.length > 0 && <div ref={setNeben} className="contents" />}
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <p className="text-[16px]">{modulName}</p>
        <ReiterLeiste modulId={modulId} reiter={reiter} nowZusatz={nowZusatz} onWahl={wahl} />
        <div
          id={REITER_INHALT_ID}
          role="tabpanel"
          aria-labelledby={reiter ? reiterTabId(reiter) : undefined}
          aria-label={reiter ? undefined : (aktuell.text ?? "Auswahl")}
          className="flex flex-col gap-4"
        >
          {reihe.length === 0 ? (
            <div className="rounded-zeile border border-line bg-card p-5">
              <Text>{alleLeer ?? (reiter ? leer[reiter] : "In dieser Auswahl gibt es keine Wörter.")}</Text>
            </div>
          ) : (
            <TrainerKarten
              // Neue Auswahl = neuer Zustand
              key={reiter ?? ohneReiter.listeHref}
              karten={reihe}
              auswahl={aktuell.text}
              erledigtWarmups={reiter === "heute" ? heuteWarmups : []}
              zurueck={zurueck}
              aktion={aktion}
              neben={neben}
              drucken={
                <Link href={reiter ? reiterHref(modulId, reiter, "liste", nowZusatz) : ohneReiter.listeHref} className={knopfStil("text")}>
                  <Printer aria-hidden="true" /> Liste drucken
                </Link>
              }
            />
          )}
        </div>
      </div>
    </FokusRahmen>
  );
}
