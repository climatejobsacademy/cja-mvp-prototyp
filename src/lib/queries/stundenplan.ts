import { requireCurrentLearner } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";

import { getAgendaZeitraum, type TagesAgenda } from "./schedule";
import { getMeineTrainer, type TrainerAnzeige } from "./trainer";

// Stundenplan v2 (SR-13, SR-73): Daten für
// Woche, Tag und Monat. Nutzt die Tagesagenda von Home (gebündelt über den
// ganzen Zeitraum) und ergänzt die bestätigte Anwesenheit (View
// attendance_aktuell seit 0032: ohne stornierte Zeilen; Lesen der eigenen
// Zeilen per RLS attendance_learner_select). Nur lesend.

export type Plantag = TagesAgenda & {
  /** live_session.id → Anwesenheit bestätigt "anwesend" */
  anwesend: Set<string>;
  /** Trainer:innen im eigenen Plan nach person_id (SR-78, fn_meine_trainer) */
  trainer: Map<string, TrainerAnzeige>;
};

type Ctx = { organisationId: string; cohortId: string; enrolmentId: string; learnerId: string };

/** Alle Tage von `von` bis `bis` (einschließlich). `heute` wie getAgendaZeitraum (SR-121). */
export async function getStundenplan(ctx: Ctx, von: string, bis: string, heute?: string): Promise<Plantag[]> {
  const [agenden, trainer] = await Promise.all([
    getAgendaZeitraum(ctx.organisationId, ctx.cohortId, ctx.enrolmentId, ctx.learnerId, von, bis, heute),
    getMeineTrainer(),
  ]);
  const liveIds = agenden.flatMap((a) => a.theorie.flatMap((e) => (e.liveSession ? [e.liveSession.id] : [])));

  const supabase = await createClient();
  const { data: anwesenheit } = liveIds.length
    ? await supabase
        .from("attendance_aktuell")
        .select("live_session_id, status")
        .eq("learner_id", ctx.learnerId)
        .in("live_session_id", liveIds)
    : { data: [] as { live_session_id: string; status: string }[] };
  // Entscheidung Geschäftsführung 2026-10-10: Häkchen bei Live nur, wenn die Anwesenheit
  // als "anwesend" bestätigt ist -- nicht schon, weil der Termin vorbei ist.
  const anwesend = new Set((anwesenheit ?? []).filter((a) => a.status === "anwesend").map((a) => a.live_session_id));

  return agenden.map((a) => ({ ...a, anwesend, trainer }));
}

/**
 * Start der eigenen Kohorte (cohort.start_datum, Lesen per RLS
 * cohort_learner_select) -- für "Woche x": Woche 1 ist die Startwoche der
 * Kohorte (Änderungsliste Geschäftsführung 2026-10-10, Punkt 6).
 */
export async function getKohortenStart(cohortId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("cohort").select("start_datum").eq("id", cohortId).maybeSingle();
  return data?.start_datum ?? null;
}

/**
 * Stundenplan der angemeldeten Person von `von` bis `bis` (Kontext wie im
 * Stundenplan). Für den Sprachtrainer (SR-101), damit dessen Code keine
 * Einschreibung anfasst.
 */
export async function getStundenplanDerPerson(von: string, bis: string): Promise<Plantag[]> {
  const l = await requireCurrentLearner();
  return getStundenplan({ organisationId: l.organisationId, cohortId: l.cohortId, enrolmentId: l.enrolmentId, learnerId: l.personId }, von, bis);
}
