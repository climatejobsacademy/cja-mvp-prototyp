"use client";

import { useEffect, useState, useTransition } from "react";
import { unstable_rethrow, useRouter } from "next/navigation";

import type { AktionErgebnis } from "@/lib/praxisflow-shared";

// Freigabe im Trainer-Bereich statt Codewort (SR-65, SR-67, SR-89; 0105).
// Die lernende Person schickt die Anfrage; die Trainer:in entscheidet auf
// ihrem eigenen Gerät. Solange die Anfrage offen ist, lädt die Seite alle
// 5 Sekunden den Stand neu (nur bei sichtbarem Tab), damit die Freigabe ohne
// Zutun erscheint.

const NEU_LADEN_MS = 5000;

/** Solange eine Anfrage offen ist, alle 5 Sekunden den Stand holen. */
export function useNeuLaden(angefragt: boolean) {
  const router = useRouter();
  useEffect(() => {
    if (!angefragt) return;
    const t = window.setInterval(() => {
      // Ohne Netz nicht: Next lädt sonst die ganze Seite neu und zeigt die Fehlerseite des Browsers.
      if (document.visibilityState === "visible" && navigator.onLine) router.refresh();
    }, NEU_LADEN_MS);
    return () => window.clearInterval(t);
  }, [angefragt, router]);
}

/** Anfrage schicken und auf die Entscheidung warten, ohne eigene Darstellung. */
export function useFreigabe(angefragt: boolean, anfragen: () => Promise<AktionErgebnis<unknown>>) {
  const router = useRouter();
  const [schickt, setSchickt] = useState(false);
  // Bis die Seite den neuen Stand zeigt, bleibt der Knopf gesperrt.
  const [aktualisiert, aktualisieren] = useTransition();
  const [fehler, setFehler] = useState<string | null>(null);

  async function schicken() {
    setSchickt(true);
    setFehler(null);
    try {
      const r = await anfragen();
      if (r.ok) aktualisieren(() => router.refresh());
      else setFehler(r.fehler);
    } catch (e) {
      unstable_rethrow(e);
      setFehler("Das hat nicht geklappt. Prüf deine Verbindung und versuch es noch einmal.");
    } finally {
      setSchickt(false);
    }
  }

  useNeuLaden(angefragt);

  return { laeuft: schickt || aktualisiert, fehler, schicken };
}
