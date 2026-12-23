"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { unstable_rethrow, useRouter } from "next/navigation";
import { CircleAlert, Clock, Send, Undo2 } from "lucide-react";

import type { AktionErgebnis } from "@/lib/praxisflow-shared";
import { cn } from "@/lib/utils";

import { PRIMAER } from "./stile";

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

export function FreigabeAnfrage({
  angefragt,
  buttonText,
  wartenText,
  anfragen,
  automatisch = false,
  gesperrt = false,
  nichtFreigegeben = null,
}: {
  /** Offene Anfrage auf dem Server */
  angefragt: boolean;
  buttonText: string;
  /** Satz unter „Wartet auf Freigabe“ */
  wartenText: string;
  /** Schickt die Anfrage (Server-Aktion); darf vorher z. B. den Plan speichern */
  anfragen: () => Promise<AktionErgebnis<unknown>>;
  /** Ohne Knopf: beim Anzeigen sofort anfragen (Trainer-Einschätzung) */
  automatisch?: boolean;
  gesperrt?: boolean;
  /** Letzte Entscheidung war „Nicht freigegeben“ (SR-119); Kommentar optional */
  nichtFreigegeben?: { kommentar: string | null } | null;
}) {
  const { laeuft, fehler, schicken } = useFreigabe(angefragt, anfragen);
  const gestartet = useRef(false);

  // Ohne AbortController: Server-Aktionen lassen sich nicht abbrechen, die
  // Anfrage ist auf dem Server idempotent; der ref verhindert Doppelaufrufe.
  useEffect(() => {
    if (!automatisch || angefragt || gestartet.current) return;
    gestartet.current = true;
    void schicken();
    // schicken ändert sich je Render; einmal beim Anzeigen genügt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [automatisch, angefragt]);

  if (angefragt || (automatisch && !fehler)) {
    return (
      <div role="status" aria-live="polite" className="flex items-start gap-3 rounded-zeile bg-white p-4">
        <Clock className="mt-0.5 size-5 shrink-0 text-brand motion-safe:animate-pulse" aria-hidden="true" />
        <div className="flex flex-col gap-0.5">
          <p className="text-[15px] font-bold text-ink">Wartet auf deine Trainer:in</p>
          <p className="text-sm text-ink-muted">{wartenText}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {nichtFreigegeben && (
        <div role="status" className="flex items-start gap-3 rounded-zeile bg-white p-4">
          <Undo2 className="mt-0.5 size-5 shrink-0 text-ink" aria-hidden="true" />
          <div className="flex flex-col gap-0.5">
            <p className="text-[15px] font-bold text-ink">Nicht freigegeben</p>
            {nichtFreigegeben.kommentar && (
              <p className="whitespace-pre-line text-[15px] text-ink">„{nichtFreigegeben.kommentar}“</p>
            )}
            <p className="text-sm text-ink-muted">Klär das mit deiner Trainer:in vor Ort und schick es danach neu.</p>
          </div>
        </div>
      )}
      <button type="button" disabled={gesperrt || laeuft} onClick={schicken} className={cn(PRIMAER, "min-h-14 w-full text-[17px] sm:w-full")}>
        <Send aria-hidden="true" /> {buttonText}
      </button>
      {fehler && (
        <p role="alert" className="flex items-center gap-1.5 text-sm font-semibold text-destructive">
          <CircleAlert className="size-4 shrink-0" aria-hidden="true" /> {fehler}
        </p>
      )}
    </div>
  );
}
