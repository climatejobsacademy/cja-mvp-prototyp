"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Markiert die Lektion beim ersten Öffnen als begonnen (SR-73). Wird nur
 * gerendert, wenn die Lektion noch "offen" ist; zeigt selbst nichts an.
 * Nach einem neuen Eintrag lädt die Seite ihre Daten neu (Status-Badge) --
 * auch wenn die Person schon weitergeklickt hat: router.refresh() leert den
 * Zwischenspeicher, sonst zeigten Home und Stundenplan bis zu eine Minute den
 * alten Stand (Ladezeit, 23.12.2026).
 */
export function BegonnenMarker({ lessonId }: { lessonId: string }) {
  const router = useRouter();

  useEffect(() => {
    fetch(`/content/${lessonId}/begonnen`, { method: "POST" })
      .then((antwort) => (antwort.ok ? antwort.json() : null))
      .then((daten: { neu?: boolean } | null) => {
        if (daten?.neu) router.refresh();
      })
      .catch(() => {
        // Offline: beim nächsten Öffnen wird es erneut versucht.
      });
  }, [lessonId, router]);

  return null;
}
