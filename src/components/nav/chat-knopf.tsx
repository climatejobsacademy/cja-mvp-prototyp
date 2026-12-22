"use client";

import { Megaphone, MessageCircle } from "lucide-react";

import { useChatImTest, useChatStand } from "@/components/lernhilfen/chat-hinweis-kontext";
import { CHAT_OEFFNEN_EREIGNIS } from "@/lib/kohorten-chat";
import { badgeZahl, chatKnopfLabel, type ChatHinweis } from "@/lib/lernhilfen";
import { cn } from "@/lib/utils";

// Chat oben rechts im Kopf (SR-107, 22.12.2026), am Handy und am Laptop gleich.
// Drei Zustände: ruhig, Zahl bei neuen Nachrichten, Megafon mit Zahl bei einer
// neuen Ankündigung. Den Stand meldet das Chat-Fenster, es gibt keine eigene
// Abfrage. Nicht erfasst wird, wer den Knopf antippt.

/** Nur die Darstellung, ohne Zugriff auf den Stand. */
function ChatKnopfAnsicht({ hinweis, gesamt, onClick }: { hinweis: ChatHinweis; gesamt: number; onClick: () => void }) {
  const Icon = hinweis.art === "ankuendigung" ? Megaphone : MessageCircle;
  return (
    <button
      type="button"
      data-chat-knopf
      onClick={onClick}
      aria-label={chatKnopfLabel(hinweis, gesamt)}
      className="flex min-h-11 min-w-14 shrink-0 flex-col items-center justify-center rounded-lg text-ink outline-hidden hover:bg-subtle focus-visible:ring-2 focus-visible:ring-brand"
    >
      <span className="relative">
        <Icon className="size-6" aria-hidden="true" />
        {gesamt > 0 && (
          <span
            aria-hidden="true"
            className={cn(
              "absolute -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-[#C2372B] px-1 text-[13px] leading-none font-bold text-white",
              // „99+“ ist breiter und darf das Profilbild daneben nicht berühren
              gesamt > 99 ? "left-1.5" : "left-3.5"
            )}
          >
            {badgeZahl(gesamt)}
          </span>
        )}
      </span>
      <span className="text-[13px] leading-tight font-semibold">Chat</span>
    </button>
  );
}

export function ChatKnopf() {
  const imTest = useChatImTest();
  const { hinweis, gesamt } = useChatStand() ?? { hinweis: { art: "ruhig" as const }, gesamt: 0 };
  function oeffnen() {
    const detail = hinweis.art === "ankuendigung" ? { kanal: "ankuendigungen" } : {};
    window.dispatchEvent(new CustomEvent(CHAT_OEFFNEN_EREIGNIS, { detail }));
  }
  if (imTest) return null;
  return <ChatKnopfAnsicht hinweis={hinweis} gesamt={gesamt} onClick={oeffnen} />;
}
