"use client";

import { createContext, useContext, useMemo, useState } from "react";

import type { ChatHinweis } from "@/lib/lernhilfen";

// Lernhilfen-Leiste (SR-107): Das Chat-Fenster fragt den Gelesen-Stand
// ohnehin regelmäßig ab und meldet den Zustand hierher; die Leiste liest ihn.
// So entsteht keine zweite Abfrage. Ohne Provider (z. B. im Trainer-Bereich)
// ist das Melden ein No-op.

type Wert = { hinweis: ChatHinweis | null; setHinweis: (h: ChatHinweis) => void };

const Kontext = createContext<Wert | null>(null);

export function LernhilfenProvider({ children }: { children: React.ReactNode }) {
  const [hinweis, setHinweis] = useState<ChatHinweis | null>(null);
  const wert = useMemo(() => ({ hinweis, setHinweis }), [hinweis]);
  return <Kontext.Provider value={wert}>{children}</Kontext.Provider>;
}

/** Zustand des Chat-Teils; null, solange das Chat-Fenster noch nichts gemeldet hat. */
export function useChatHinweis(): ChatHinweis | null {
  return useContext(Kontext)?.hinweis ?? null;
}

/** Zum Melden aus dem Chat-Fenster; null ohne Provider. */
export function useChatHinweisMelden(): ((h: ChatHinweis) => void) | null {
  return useContext(Kontext)?.setHinweis ?? null;
}
