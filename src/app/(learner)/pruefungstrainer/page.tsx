import { notFound } from "next/navigation";

import { heuteInBerlin } from "@/lib/date";
import {
  ALLE_MODULE,
  gewaehltesModul,
  pruefungstrainerFreigeschaltet,
  pruefungstrainerHref,
} from "@/lib/pruefungstrainer";
import { parseNowParameter } from "@/lib/stundenplan";
import { getPruefungstrainerAb, getPruefungstrainerStand } from "@/lib/queries/pruefungstrainer";
import { requireCurrentLearner } from "@/lib/queries/session";

import { TrainerAnsicht } from "./trainer-ansicht";

/**
 * Prüfungstrainer (SR-118, Migration 0102): täglich bis zu 10 Prüfungsfragen
 * der Lektionen, die laut Stundenplan schon dran waren; zuerst die zum
 * Wiederholen. Filter nach Modul, ohne Wahl das aktuelle Modul (18.12.2026).
 * Vor dem Datum der Kohorte (cohort.pruefungstrainer_ab) oder vor der
 * Migration: 404; ab dem Datum ohne Fragen ein freundlicher Hinweis. Login und
 * Einschreibung prüft das Learner-Layout.
 */
export default async function PruefungstrainerSeite({
  searchParams,
}: {
  searchParams: Promise<{ modul?: string | string[]; now?: string }>;
}) {
  const { modul, now } = await searchParams;
  // Simuliertes Datum (?now=2027-01-08T09:00) wie auf Home, nie auf Production; die Datenbank
  // übernimmt es nur mit Testschalter (Staging).
  const simuliert = process.env.VERCEL_ENV !== "production" ? parseNowParameter(now) : null;
  const testHeute = simuliert ? simuliert.slice(0, 10) : null;
  const learner = await requireCurrentLearner();
  const [gesamtStand, ab] = await Promise.all([getPruefungstrainerStand(null, testHeute), getPruefungstrainerAb(learner.cohortId)]);
  // Ab dem Datum der Kohorte erreichbar, auch ohne Fragen (SR-118, geändert 18.12.2026).
  if (!gesamtStand || (!gesamtStand.sichtbar && !pruefungstrainerFreigeschaltet(ab, testHeute ?? heuteInBerlin()))) notFound();
  const modulId = gewaehltesModul(modul, gesamtStand.module, gesamtStand.aktuelles_modul);
  const stand = modulId ? ((await getPruefungstrainerStand(modulId, testHeute)) ?? gesamtStand) : gesamtStand;

  return (
    // Neuer Filter = neuer Zustand. Der Schlüssel kommt aus der Adresse: Wechselt das aktuelle Modul
    // während einer Runde (über Mitternacht), bleibt die Runde stehen.
    <TrainerAnsicht
      key={String(modul ?? "")}
      modulId={modulId}
      testHeute={testHeute}
      stand={stand}
      rundeHeute={gesamtStand.runde_heute}
      module={
        gesamtStand.module.length > 1
          ? [{ id: ALLE_MODULE, name: "Alle" }, ...gesamtStand.module].map((m) => ({
              id: m.id,
              name: m.name,
              href: pruefungstrainerHref(m.id, simuliert ? now : null),
            }))
          : []
      }
    />
  );
}
