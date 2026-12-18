"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Lädt die Seite in festen Abständen neu, nur bei sichtbarem Tab (neue Anfragen, erledigte Fälle). */
export function NeuLaden({ sekunden }: { sekunden: number }) {
  const router = useRouter();
  useEffect(() => {
    const t = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, sekunden * 1000);
    return () => window.clearInterval(t);
  }, [router, sekunden]);
  return null;
}
