import { cache } from "react";

import { woerterVonHeute } from "@/lib/sprachtrainer";
import { sprachtrainerZahl } from "@/lib/lernhilfen";
import { getEinstiegeJeTag } from "@/lib/queries/fachsprache";
import { getTagesAgenda } from "@/lib/queries/schedule";

// Tagesdaten je Anfrage nur einmal laden (React cache): Das Layout braucht für
// die Zahl am Sprachtrainer-Knopf (Lernhilfen, 10.12.2026) die Wörter von
// heute, Home dieselben Daten für „Dein Tag“. Auf Home entsteht so keine
// zweite Abfrage, auf den übrigen Seiten zwei kleine.

export const getTagesAgendaHeute = cache(
  (organisationId: string, cohortId: string, enrolmentId: string, learnerId: string, datum: string) =>
    getTagesAgenda(organisationId, cohortId, enrolmentId, learnerId, datum)
);

export const getEinstiegeHeute = cache(
  async (organisationId: string, cohortId: string, enrolmentId: string, learnerId: string, datum: string) =>
    getEinstiegeJeTag([await getTagesAgendaHeute(organisationId, cohortId, enrolmentId, learnerId, datum)], "home")
);

/** Wörter im heutigen Warm-up, solange es nicht erledigt ist; sonst 0. */
export async function getWoerterHeuteOffen(
  organisationId: string,
  cohortId: string,
  enrolmentId: string,
  learnerId: string,
  datum: string
): Promise<number> {
  const einstiege = await getEinstiegeHeute(organisationId, cohortId, enrolmentId, learnerId, datum);
  return sprachtrainerZahl(woerterVonHeute(einstiege.get(datum) ?? []).warmup);
}
