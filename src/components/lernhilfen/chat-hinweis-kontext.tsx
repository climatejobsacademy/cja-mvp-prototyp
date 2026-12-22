"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

import type { ChatHinweis } from "@/lib/lernhilfen";

// Stand des Chats für den Knopf im Kopf (SR-107): Das Chat-Fenster fragt den
// Gelesen-Stand ohnehin regelmäßig ab und meldet ihn hierher; der Chat-Knopf
// liest ihn. So entsteht keine zweite Abfrage. Ohne Provider (z. B. im
// Trainer-Bereich) ist das Melden ein No-op.

/** Anlass (Ankündigung vor Treffpunkt) und Zahl aller ungelesenen Nachrichten */
export type ChatStand = { hinweis: ChatHinweis; gesamt: number };

type Wert = {
  frei: boolean;
  stand: ChatStand | null;
  setStand: (s: ChatStand) => void;
  imTest: boolean;
  setImTest: (an: boolean) => void;
};

const Kontext = createContext<Wert | null>(null);

/** `chat`: Ist der Chat für die Person freigeschaltet? Dann zeigen ihn auch die Fokus-Seiten. */
export function LernhilfenProvider({ chat = false, children }: { chat?: boolean; children: React.ReactNode }) {
  const [stand, setStand] = useState<ChatStand | null>(null);
  const [imTest, setImTest] = useState(false);
  const wert = useMemo(() => ({ frei: chat, stand, setStand, imTest, setImTest }), [chat, stand, imTest]);
  return <Kontext.Provider value={wert}>{children}</Kontext.Provider>;
}

/** Stand des Chats; null, solange das Chat-Fenster noch nichts gemeldet hat. */
export function useChatStand(): ChatStand | null {
  return useContext(Kontext)?.stand ?? null;
}

/** Ist der Chat freigeschaltet? Für Köpfe ohne App-Navigation (Fokus-Rahmen). */
export function useChatFrei(): boolean {
  return useContext(Kontext)?.frei ?? false;
}

/** Zum Melden aus dem Chat-Fenster; null ohne Provider. */
export function useChatStandMelden(): ((s: ChatStand) => void) | null {
  return useContext(Kontext)?.setStand ?? null;
}

/** Läuft gerade ein Abschlusstest? Dann zeigen Knopf und Fenster des Chats nichts (SR-107). */
export function useChatImTest(): boolean {
  return useContext(Kontext)?.imTest ?? false;
}

/** Solange sichtbar, ist der Chat ausgeblendet: gehört in jeden laufenden Abschlusstest. */
export function ChatAusImTest() {
  const setImTest = useContext(Kontext)?.setImTest;
  useEffect(() => {
    setImTest?.(true);
    return () => setImTest?.(false);
  }, [setImTest]);
  return null;
}
