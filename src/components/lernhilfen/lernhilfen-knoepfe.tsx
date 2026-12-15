"use client";

import Link from "next/link";
import { Dumbbell, MessageCircle } from "lucide-react";

import { useChatStand } from "@/components/lernhilfen/chat-hinweis-kontext";
import { CHAT_OEFFNEN_EREIGNIS } from "@/lib/kohorten-chat";
import { badgeZahl, chatKnopfLabel, sprachtrainerLabel } from "@/lib/lernhilfen";
import { cn } from "@/lib/utils";

// Lernhilfen (SR-107, Entwurf „Richtung Jetzt-Karte“, Produkt-Lead 10.12.2026):
// zwei runde Knöpfe unten rechts auf allen Lernenden-Seiten (nicht auf den
// Fokus-Seiten der Lektion, siehe Layout). Grün: Sprachtrainer mit allen
// Wörtern des aktuellen Moduls; Lila: Kohorten-Chat (öffnet das Seitenpanel).
// Sie ersetzen die frühere Pill-Leiste und den runden Chat-Knopf. Zahl rot
// wie bei Benachrichtigungen; für Screenreader steht sie im aria-label.
// Beide 56 px (15.12.2026: zu groß; Chat wieder kleiner und dunkler wie vor dem 10.12.).
// Abstand: 32 px vom rechten, 28 px vom unteren Rand; mobil 16 px vom rechten Rand
// und 16 px über der unteren Navigation.

const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";
const KREIS =
  "relative flex size-14 items-center justify-center rounded-full text-white shadow-[0_4px_14px_rgba(27,41,23,0.12)] transition-transform duration-150 hover:scale-105 motion-reduce:transition-none";

function Zahl({ wert }: { wert: number }) {
  if (wert <= 0) return null;
  return (
    <span
      aria-hidden="true"
      className="absolute -top-1 -right-1 flex h-[26px] min-w-[26px] items-center justify-center rounded-full border-2 border-white bg-[#C2372B] px-1.5 text-[14px] leading-none font-bold text-white"
    >
      {badgeZahl(wert)}
    </span>
  );
}

export function LernhilfenKnoepfe({
  sprachtrainerHref,
  woerterOffen,
  chat,
}: {
  /** Sprachtrainer des aktuellen Moduls (alle Wörter); null = kein Modul oder Fachsprache aus */
  sprachtrainerHref: string | null;
  /** Wörter im heutigen Warm-up, solange es nicht erledigt ist; sonst 0 */
  woerterOffen: number;
  /** Kohorten-Chat für die Kohorte freigeschaltet */
  chat: boolean;
}) {
  const stand = useChatStand() ?? { hinweis: { art: "ruhig" as const }, gesamt: 0 };

  if (!sprachtrainerHref && !chat) return null;

  function chatOeffnen() {
    const detail = stand.hinweis.art === "ankuendigung" ? { kanal: "ankuendigungen" } : {};
    window.dispatchEvent(new CustomEvent(CHAT_OEFFNEN_EREIGNIS, { detail }));
  }

  return (
    <div
      role="group"
      aria-label="Lernhilfen"
      className="fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 flex gap-3 md:right-8 md:bottom-7"
    >
      {sprachtrainerHref && (
        <Link href={sprachtrainerHref} aria-label={sprachtrainerLabel(woerterOffen)} className={cn("rounded-full", FOKUS)}>
          <span className={cn(KREIS, "bg-progress")}>
            <Dumbbell className="size-6" strokeWidth={2.2} aria-hidden="true" />
            <Zahl wert={woerterOffen} />
          </span>
        </Link>
      )}
      {chat && (
        <button
          type="button"
          data-lernhilfen-chat
          onClick={chatOeffnen}
          aria-label={chatKnopfLabel(stand.hinweis, stand.gesamt)}
          className={cn("rounded-full", FOKUS)}
        >
          <span className={cn(KREIS, "bg-brand")}>
            <MessageCircle className="size-6" aria-hidden="true" />
            <Zahl wert={stand.gesamt} />
          </span>
        </button>
      )}
    </div>
  );
}
