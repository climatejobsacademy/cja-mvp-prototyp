import type { PraxisFortschritt } from "@/lib/database.types";
import type { AktionErgebnis, PraxisflowDaten } from "@/lib/praxisflow-shared";
import type { Phase } from "@/lib/praxisflow-weg";

/** Was jede Phase vom Ablauf braucht: Stand, Kopf der Karte und die Wege weiter. */
export type Flow = {
  daten: PraxisflowDaten;
  f: PraxisFortschritt;
  /** Kopf der Karte: Phase, Schritt x von y, Zurück innerhalb der Phase */
  k: { phase: string; nr: number; von: number; zurueck: (() => void) | undefined };
  /** Auftrag noch nicht abgeschlossen */
  offen: boolean;
  /** Eine Server-Aktion läuft */
  laeuft: boolean;
  gehe: (id: string, phasenMeldung?: string) => void;
  naechster: () => string;
  aktion: <T>(aufruf: () => Promise<AktionErgebnis<T>>, danach: (wert: T) => void) => void;
  /** `direkt`: ohne den Moment am Ende der Phase, wenn die Ansicht selbst schon einer ist */
  phaseAbschliessen: (von: Phase, ziel: string, direkt?: boolean) => void;
  vibrieren: () => void;
};
