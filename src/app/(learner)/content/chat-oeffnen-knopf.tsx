"use client";

import type { ReactNode } from "react";

import { CHAT_OEFFNEN_EREIGNIS, type ChatOeffnenWunsch } from "@/lib/kohorten-chat";

// SR-113: Knopf auf der Karte "Mit wem du lernst", der das Chat-Fenster
// (KohortenChat im Layout) öffnet -- bei einer Nachricht, als Antwort oder
// mit offenem Schreibfeld. Ein Knopf statt Link, weil er ein Fenster öffnet
// und keine Seite.
export function ChatOeffnenKnopf({
  wunsch,
  label,
  className,
  children,
}: {
  wunsch: ChatOeffnenWunsch;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className={className}
      onClick={() => window.dispatchEvent(new CustomEvent(CHAT_OEFFNEN_EREIGNIS, { detail: wunsch }))}
    >
      {children}
    </button>
  );
}
