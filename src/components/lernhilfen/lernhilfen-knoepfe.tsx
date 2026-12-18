"use client";

import { usePathname } from "next/navigation";
import { GraduationCap, MessageCircle } from "lucide-react";

import { PruefungstrainerLink } from "@/components/lern-ereignis/lern-ereignis";
import { useChatStand } from "@/components/lernhilfen/chat-hinweis-kontext";
import { CHAT_OEFFNEN_EREIGNIS } from "@/lib/kohorten-chat";
import { badgeZahl, chatKnopfLabel, inLektion } from "@/lib/lernhilfen";
import { PRUEFUNGSTRAINER_PFAD, PRUEFUNGSTRAINER_TITEL } from "@/lib/pruefungstrainer";
import { cn } from "@/lib/utils";

// Lernhilfen (SR-107, Entwurf „Richtung Jetzt-Karte“, Produkt-Lead 10.12.2026):
// zwei runde Knöpfe unten rechts auf allen Lernenden-Seiten (nicht auf den
// Fokus-Seiten der Lektion, siehe Layout). Seit 18.12.2026 (Karte „Prüfungstrainer
// in die Lernhilfen-Leiste“): Prüfungstrainer statt Sprachtrainer, ohne Zahl, nicht
// in Lektionen; Kohorten-Chat (öffnet das Seitenpanel).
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
  pruefungstrainer,
  chat,
}: {
  /** Prüfungstrainer freigeschaltet (Datum der Kohorte erreicht, SR-107/118) */
  pruefungstrainer: boolean;
  /** Kohorten-Chat für die Kohorte freigeschaltet */
  chat: boolean;
}) {
  const stand = useChatStand() ?? { hinweis: { art: "ruhig" as const }, gesamt: 0 };

  const pfad = usePathname();
  const mitTrainer = pruefungstrainer && !inLektion(pfad);

  if (!mitTrainer && !chat) return null;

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
      {mitTrainer && (
        <PruefungstrainerLink
          einstieg="leiste"
          href={PRUEFUNGSTRAINER_PFAD}
          aria-label={PRUEFUNGSTRAINER_TITEL}
          className={cn("rounded-full", FOKUS)}
        >
          <span className={cn(KREIS, "bg-self")}>
            <GraduationCap className="size-6" strokeWidth={2.2} aria-hidden="true" />
          </span>
        </PruefungstrainerLink>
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
