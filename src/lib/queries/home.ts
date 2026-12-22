import type { NachholLektion } from "@/lib/home-tag";
import { lektionTitel } from "@/lib/lektion-titel";
import { geschlossenePruefungen, GEWERTETE_DURCHGAENGE } from "@/lib/pruefung";
import { fachspracheEinheitAn } from "@/lib/schalter";
import { createClient } from "@/lib/supabase/server";

// Home: die offene Lektion von früher, „Test offen“ und ob es Wörter gibt; dazu
// welche Kompetenzen eine Lektion stärkt (Lektionsseite). Nur lesend über die
// RLS der lernenden Person.

export type HeutigeKompetenzen = {
  /** lessonId → Kompetenz-Ids, die diese Lektion stärkt */
  proLektion: Map<string, string[]>;
  /** fieldJobId → Kompetenz-Ids, die dieser Praxistag stärkt */
  proFieldJob: Map<string, string[]>;
};

/**
 * Welche Kompetenzen Lektionen und Praxistage stärken -- für die
 * "Stärkt"-Zeile der Live-Lektion. Lektionen über content_competency_mapping,
 * Praxistage über den Field-Job-Typ (field_job_type_competency_mapping),
 * jeweils über competency_competency_step zur Kompetenz. Fehlt die
 * Zuordnung, bleibt die Liste leer und die Seite blendet beides aus.
 */
export async function getHeutigeKompetenzen(lessonIds: string[], fieldJobIds: string[]): Promise<HeutigeKompetenzen> {
  const supabase = await createClient();
  const leer = { proLektion: new Map(), proFieldJob: new Map() };
  if (lessonIds.length === 0 && fieldJobIds.length === 0) return leer;

  const { data: jobs } = fieldJobIds.length
    ? await supabase.from("field_job").select("id, field_job_type_id").in("id", fieldJobIds)
    : { data: [] as { id: string; field_job_type_id: string }[] };
  const jobTypeIds = [...new Set((jobs ?? []).map((j) => j.field_job_type_id))];

  const [{ data: theorie }, { data: praxis }] = await Promise.all([
    lessonIds.length
      ? supabase.from("content_competency_mapping").select("lesson_id, competency_step_id").in("lesson_id", lessonIds)
      : Promise.resolve({ data: [] as { lesson_id: string; competency_step_id: string }[] }),
    jobTypeIds.length
      ? supabase
          .from("field_job_type_competency_mapping")
          .select("field_job_type_id, competency_step_id")
          .in("field_job_type_id", jobTypeIds)
      : Promise.resolve({ data: [] as { field_job_type_id: string; competency_step_id: string }[] }),
  ]);
  const stepIds = [...new Set([...(theorie ?? []), ...(praxis ?? [])].map((m) => m.competency_step_id))];
  if (stepIds.length === 0) return leer;

  const { data: links } = await supabase
    .from("competency_competency_step")
    .select("competency_id, competency_step_id")
    .in("competency_step_id", stepIds);
  const kompetenzenJeStep = new Map<string, string[]>();
  for (const l of links ?? []) {
    kompetenzenJeStep.set(l.competency_step_id, [...(kompetenzenJeStep.get(l.competency_step_id) ?? []), l.competency_id]);
  }

  const sammeln = (paare: { key: string; stepId: string }[]) => {
    const map = new Map<string, Set<string>>();
    for (const { key, stepId } of paare) {
      const set = map.get(key) ?? new Set<string>();
      for (const k of kompetenzenJeStep.get(stepId) ?? []) set.add(k);
      map.set(key, set);
    }
    return new Map([...map].map(([key, set]) => [key, [...set]]));
  };

  const proJobTyp = sammeln((praxis ?? []).map((m) => ({ key: m.field_job_type_id, stepId: m.competency_step_id })));
  return {
    proLektion: sammeln((theorie ?? []).map((m) => ({ key: m.lesson_id, stepId: m.competency_step_id }))),
    proFieldJob: new Map((jobs ?? []).map((j) => [j.id, proJobTyp.get(j.field_job_type_id) ?? []])),
  };
}

/**
 * Freier Tag (SR-93): die zuletzt geplante Selbstlern-Lektion vor `vorDatum`,
 * die noch nicht abgeschlossen und nicht `geschlossen` ist (geschlosseneLektionen). Schaut höchstens 30 Einträge zurück.
 * `aelteste`: stattdessen die früheste offene (freier Tag, "Wenn du magst",
 * Änderungsliste Home freier Tag: bei mehreren die älteste), höchstens 200
 * Einträge ab Programmbeginn.
 */
export async function getNachholLektion(
  organisationId: string,
  cohortId: string,
  enrolmentId: string,
  learnerId: string,
  vorDatum: string,
  geschlossen: ReadonlySet<string>,
  aelteste = false
): Promise<NachholLektion | null> {
  const supabase = await createClient();

  const { data: entries } = await supabase
    .from("schedule_entry")
    .select("datum, lesson_id")
    .eq("art", "asynchron")
    .not("lesson_id", "is", null)
    .lt("datum", vorDatum)
    .or(`cohort_id.eq.${cohortId},enrolment_id.eq.${enrolmentId}`)
    .order("datum", { ascending: aelteste })
    .order("reihenfolge", { ascending: aelteste })
    .limit(aelteste ? 200 : 30);
  const eintraege = (entries ?? []).filter((e): e is { datum: string; lesson_id: string } => !!e.lesson_id);
  if (eintraege.length === 0) return null;

  const lessonIds = [...new Set(eintraege.map((e) => e.lesson_id))];
  const [{ data: fortschritt }, { data: lessons }] = await Promise.all([
    supabase.from("unit_progress").select("lesson_id, status").eq("learner_id", learnerId).in("lesson_id", lessonIds),
    supabase.from("lesson").select("id, name, thema").in("id", lessonIds),
  ]);
  const status = new Map((fortschritt ?? []).map((u) => [u.lesson_id, u.status]));
  const offen = eintraege.find((e) => status.get(e.lesson_id) !== "abgeschlossen" && !geschlossen.has(e.lesson_id));
  const lesson = offen && (lessons ?? []).find((l) => l.id === offen.lesson_id);
  return offen && lesson
    ? {
        lessonId: lesson.id,
        titel: lektionTitel(lesson.name, lesson.thema).titel,
        begonnen: status.get(lesson.id) === "in Bearbeitung",
        datum: offen.datum,
      }
    : null;
}

/**
 * Lektionen, deren Abschlusstest dreimal gewertet und nie bestanden wurde: Home
 * bietet sie nicht mehr an (SR-93). Nur Anzeige: unit_progress bleibt offen,
 * damit nichts auf Teilschritt oder Kompetenz angerechnet wird.
 */
export async function geschlosseneLektionen(learnerId: string): Promise<Set<string>> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("pruefung_durchgang")
    .select("pruefung_id, bestanden")
    .eq("learner_id", learnerId)
    .eq("gewertet", true);
  const ids = geschlossenePruefungen((data ?? []).map((d) => ({ pruefungId: d.pruefung_id, bestanden: d.bestanden })));
  if (ids.length === 0) return new Set();
  const { data: pruefungen } = await supabase.from("pruefung").select("lesson_id").in("id", ids);
  return new Set((pruefungen ?? []).map((p) => p.lesson_id));
}

/**
 * „Test offen“ (SR-93): Die Lektion hat einen Abschlusstest, und die Person hat
 * ihn noch nicht bestanden und noch gewertete Versuche übrig.
 */
export async function testNochOffen(lessonId: string, learnerId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data: pruefung } = await supabase.from("pruefung").select("id").eq("lesson_id", lessonId).maybeSingle();
  if (!pruefung) return false;
  const { data } = await supabase
    .from("pruefung_durchgang")
    .select("gewertet, bestanden")
    .eq("pruefung_id", pruefung.id)
    .eq("learner_id", learnerId)
    .eq("gewertet", true);
  const gewertet = data ?? [];
  return !gewertet.some((d) => d.bestanden) && gewertet.length < GEWERTETE_DURCHGAENGE;
}

/**
 * Gibt es im Zeitraum des Moduls Wörter zu einer geplanten Live-Lektion? Für
 * die Zeile „Sprachtrainer“ an Tagen ohne neue Wörter (SR-109); gleiche
 * Grundlage wie die Seite, damit die Zeile nie auf eine leere Liste führt.
 */
export async function modulHatWoerter(
  cohortId: string,
  enrolmentId: string,
  modul: { von: string | null; bis: string | null }
): Promise<boolean> {
  if (!fachspracheEinheitAn()) return false;
  const supabase = await createClient();
  let termine = supabase
    .from("schedule_entry")
    .select("live_session_id")
    .eq("art", "live")
    .not("live_session_id", "is", null)
    .or(`cohort_id.eq.${cohortId},enrolment_id.eq.${enrolmentId}`);
  if (modul.von) termine = termine.gte("datum", modul.von);
  if (modul.bis) termine = termine.lte("datum", modul.bis);
  const { data } = await termine;
  const sitzungen = [...new Set((data ?? []).flatMap((e) => (e.live_session_id ? [e.live_session_id] : [])))];
  if (sitzungen.length === 0) return false;
  // Die Lektion hängt am Live-Termin, nicht am Stundenplan-Eintrag (wie getStundenplan).
  const { data: live } = await supabase.from("live_session").select("lesson_id").in("id", sitzungen);
  const lektionen = [...new Set((live ?? []).flatMap((l) => (l.lesson_id ? [l.lesson_id] : [])))];
  if (lektionen.length === 0) return false;
  // RLS: nur veröffentlichte Warm-ups.
  const { data: warmups } = await supabase.from("warmup").select("id").in("lesson_id", lektionen).limit(1);
  return !!warmups?.length;
}
