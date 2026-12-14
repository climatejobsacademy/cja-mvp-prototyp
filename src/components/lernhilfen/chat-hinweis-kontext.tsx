"use client";

import { createContext, useContext, useMemo, useState } from "react";

import type { ChatHinweis } from "@/lib/lernhilfen";

// Lernhilfen (SR-107, Knöpfe seit 10.12.2026): Das Chat-Fenster fragt den
// Gelesen-Stand ohnehin regelmäßig ab und meldet ihn hierher; der Chat-Knopf
// liest ihn. So entsteht keine zweite Abfrage. Ohne Provider (z. B. im
// Trainer-Bereich) ist das Melden ein No-op.

/** Anlass (Ankündigung vor Treffpunkt) und Zahl aller ungelesenen Nachrichten */
export type ChatStand = { hinweis: ChatHinweis; gesamt: number };

type Wert = { stand: ChatStand | null; setStand: (s: ChatStand) => void };

const Kontext = createContext<Wert | null>(null);

export function LernhilfenProvider({ children }: { children: React.ReactNode }) {
  const [stand, setStand] = useState<ChatStand | null>(null);
  const wert = useMemo(() => ({ stand, setStand }), [stand]);
  return <Kontext.Provider value={wert}>{children}</Kontext.Provider>;
}

/** Stand des Chats; null, solange das Chat-Fenster noch nichts gemeldet hat. */
export function useChatStand(): ChatStand | null {
  return useContext(Kontext)?.stand ?? null;
}

/** Zum Melden aus dem Chat-Fenster; null ohne Provider. */
export function useChatStandMelden(): ((s: ChatStand) => void) | null {
  return useContext(Kontext)?.setStand ?? null;
}
