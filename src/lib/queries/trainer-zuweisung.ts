import { createClient } from "@/lib/supabase/server";

// Zuweisen aus dem Pool (SR-121, 0108): alles für die Seite eines Praxistags.
// Wer zuweisen darf, prüfen RLS (praxistag, 0107) und die Funktionen (0108).

export type ZuweisungAufgabe = { id: string; titel: string };
export type ZuweisungPerson = { id: string; name: string };
export type BestehendeZuweisung = {
  id: string;
  aufgabe: string;
  reihenfolge: number | null;
  begonnen: boolean;
};

export type ZuweisungSeite = {
  id: string;
  datum: string;
  start: string | null;
  ende: string | null;
  standort: string | null;
  kohorte: string;
  /** Modul mit Zuweisung und kein Labortag */
  zuweisung: boolean;
  pool: ZuweisungAufgabe[];
  personen: ZuweisungPerson[];
  /** je Person, in der Reihenfolge des Tages */
  bestehend: Map<string, BestehendeZuweisung[]>;
};

export async function getZuweisungSeite(tagId: string): Promise<ZuweisungSeite | null> {
  const supabase = await createClient();
  const { data: tag } = await supabase
    .from("praxistag")
    .select("id, cohort_id, datum, start, ende, standort, labor, modul_id")
    .eq("id", tagId)
    .maybeSingle();
  if (!tag) return null;

  const [{ data: kohorte }, { data: modul }, { data: einschreibungen }, { data: teilnehmende }] = await Promise.all([
    supabase.from("cohort").select("name").eq("id", tag.cohort_id).maybeSingle(),
    tag.modul_id
      ? supabase.from("modul").select("praxis_zuweisung").eq("id", tag.modul_id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from("enrolment").select("learner_id").eq("cohort_id", tag.cohort_id).eq("status", "aktiv"),
    supabase.rpc("fn_trainer_teilnehmende"),
  ]);
  const zuweisung = !tag.labor && !!modul?.praxis_zuweisung;

  // Namen: Trainer:innen über fn_trainer_teilnehmende (öffnet person nicht);
  // AfCJ admin liest person direkt.
  const ids = (einschreibungen ?? []).map((e) => e.learner_id);
  const namen = new Map((teilnehmende ?? []).map((t) => [t.person_id, t.name]));
  const ohneNamen = ids.filter((id) => !namen.has(id));
  if (ohneNamen.length) {
    const { data: personen } = await supabase.from("person").select("id, name").in("id", ohneNamen);
    for (const p of personen ?? []) namen.set(p.id, p.name);
  }
  const personen = ids
    .map((id) => ({ id, name: namen.get(id) ?? "Lernende:r" }))
    .sort((a, b) => a.name.localeCompare(b.name, "de"));

  const [{ data: pool }, { data: zuweisungen }] = zuweisung
    ? await Promise.all([supabase.rpc("fn_praxis_pool", { p_tag: tagId }), supabase.rpc("fn_praxis_zuweisungen", { p_tag: tagId })])
    : [{ data: [] }, { data: [] }];
  const titel = new Map((pool ?? []).map((a) => [a.field_job_type_id, a.titel]));
  // Titel nicht mehr im Pool (z. B. Aufgabe inzwischen Entwurf): einzeln nachladen.
  const fehlend = [...new Set((zuweisungen ?? []).map((z) => z.field_job_type_id).filter((id) => !titel.has(id)))];
  if (fehlend.length) {
    const { data: typen } = await supabase.from("field_job_type").select("id, titel").in("id", fehlend);
    for (const t of typen ?? []) titel.set(t.id, t.titel);
  }
  const bestehend = new Map<string, BestehendeZuweisung[]>();
  for (const z of zuweisungen ?? []) {
    const liste = bestehend.get(z.learner_id) ?? [];
    liste.push({ id: z.zuweisung_id, aufgabe: titel.get(z.field_job_type_id) ?? "Praxisaufgabe", reihenfolge: z.reihenfolge, begonnen: z.begonnen });
    bestehend.set(z.learner_id, liste);
  }
  for (const liste of bestehend.values()) liste.sort((a, b) => (a.reihenfolge ?? 0) - (b.reihenfolge ?? 0));

  return {
    id: tag.id,
    datum: tag.datum,
    start: tag.start,
    ende: tag.ende,
    standort: tag.standort,
    kohorte: kohorte?.name ?? "",
    zuweisung,
    pool: (pool ?? []).map((a) => ({ id: a.field_job_type_id, titel: a.titel })),
    personen,
    bestehend,
  };
}
