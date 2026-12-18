import { cache } from "react";

import { getEinstiegeJeTag } from "@/lib/queries/fachsprache";
import { getTagesAgenda } from "@/lib/queries/schedule";

// Tagesdaten je Anfrage nur einmal laden (React cache), für „Dein Tag“ auf Home.

export const getTagesAgendaHeute = cache(
  (organisationId: string, cohortId: string, enrolmentId: string, learnerId: string, datum: string) =>
    getTagesAgenda(organisationId, cohortId, enrolmentId, learnerId, datum)
);

export const getEinstiegeHeute = cache(
  async (organisationId: string, cohortId: string, enrolmentId: string, learnerId: string, datum: string) =>
    getEinstiegeJeTag([await getTagesAgendaHeute(organisationId, cohortId, enrolmentId, learnerId, datum)], "home")
);
