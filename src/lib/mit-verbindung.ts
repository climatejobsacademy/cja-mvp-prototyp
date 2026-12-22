import { unstable_rethrow } from "next/navigation";

const KEINE_VERBINDUNG = { ok: false, fehler: "Das hat nicht geklappt. Prüfe deine Verbindung und versuch es noch einmal. Hilft das nicht, lade die Seite neu." } as const;

/**
 * Für Server-Aktionen im Browser: Bricht die Verbindung ab, wird daraus eine
 * Meldung statt der Fehlerseite. Umleitungen (Anmeldung) laufen weiter.
 */
export async function mitVerbindung<T>(aufruf: Promise<T>): Promise<T | typeof KEINE_VERBINDUNG> {
  try {
    return await aufruf;
  } catch (e) {
    unstable_rethrow(e);
    return KEINE_VERBINDUNG;
  }
}
