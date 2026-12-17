import { cache } from "react";

import type { PraxisFortschritt, PraxisPhase, PraxisFreigabeRow } from "@/lib/database.types";
import { heuteInBerlin, montagDerWoche, plusTage } from "@/lib/date";
import { PRUEFLISTE_STANDARD, type Pruefpunkt } from "@/lib/praxisflow-inhalte";
import type { FreigabeGate, PraxisDatei } from "@/lib/praxisflow-shared";
import { createClient } from "@/lib/supabase/server";

// Freigaben im Trainer-Bereich (SR-65, SR-67, SR-89; 0105). Liest nur mit der
// Session der Trainer:in bzw. von AfCJ admin; welche Anfragen, Praxisaufträge,
// Personen und Dateien sichtbar sind, entscheiden die Policies (0104, 0105).

const DATEI_LINK_SEKUNDEN = 3600;

type Client = Awaited<ReturnType<typeof createClient>>;

/** Namen der Lernenden: für Trainer:innen über fn_trainer_teilnehmende (person bleibt zu), AfCJ admin liest person. */
async function lernendenNamen(supabase: Client, personIds: string[]): Promise<Map<string, string>> {
  const [{ data: teilnehmende }, { data: personen }] = await Promise.all([
    supabase.rpc("fn_trainer_teilnehmende"),
    supabase.from("person").select("id, name").in("id", personIds),
  ]);
  const namen = new Map<string, string>();
  for (const t of teilnehmende ?? []) if (personIds.includes(t.person_id)) namen.set(t.person_id, t.name);
  for (const p of personen ?? []) namen.set(p.id, p.name);
  return namen;
}

export type OffeneFreigabe = {
  id: string;
  gate: FreigabeGate;
  angefragtAm: string;
  fieldJobId: string;
  datum: string;
  phase: PraxisPhase;
  titel: string;
  person: string;
};

/** Offene Anfragen für Praxistage der laufenden Woche (Mo–So, Berlin), älteste zuerst. */
export const getOffeneFreigaben = cache(async (heute: string = heuteInBerlin()): Promise<OffeneFreigabe[]> => {
  const supabase = await createClient();
  const { data: anfragen, error } = await supabase
    .from("praxis_freigabe")
    .select("id, gate, angefragt_am, field_job_id, learner_id")
    .is("entschieden_am", null)
    .order("angefragt_am", { ascending: true });
  if (error) throw new Error("Freigaben konnten nicht geladen werden");
  if (!anfragen?.length) return [];

  const montag = montagDerWoche(heute);
  const sonntag = plusTage(montag, 6);
  const jobIds = [...new Set(anfragen.map((a) => a.field_job_id))];
  const personIds = [...new Set(anfragen.map((a) => a.learner_id))];
  const [{ data: jobs, error: jobFehler }, namen] = await Promise.all([
    supabase
      .from("field_job")
      .select("id, datum, phase, field_job_type_id")
      .in("id", jobIds)
      .gte("datum", montag)
      .lte("datum", sonntag),
    lernendenNamen(supabase, personIds),
  ]);
  if (jobFehler) throw new Error("Praxisaufträge konnten nicht geladen werden");
  const typIds = [...new Set((jobs ?? []).map((j) => j.field_job_type_id))];
  const { data: typen } = typIds.length
    ? await supabase.from("field_job_type").select("id, titel").in("id", typIds)
    : { data: [] as { id: string; titel: string }[] };

  const jobListe = new Map((jobs ?? []).map((j) => [j.id, j]));
  const titel = new Map((typen ?? []).map((t) => [t.id, t.titel]));
  return anfragen.flatMap((a) => {
    const j = jobListe.get(a.field_job_id);
    if (!j) return [];
    return [
      {
        id: a.id,
        gate: a.gate,
        angefragtAm: a.angefragt_am,
        fieldJobId: j.id,
        datum: j.datum,
        phase: j.phase,
        titel: titel.get(j.field_job_type_id) ?? "Praxisauftrag",
        person: namen.get(a.learner_id) ?? "Lernende Person",
      },
    ];
  });
});

export type FreigabeFall = {
  anfrage: Pick<PraxisFreigabeRow, "id" | "gate" | "angefragt_am" | "entschieden_am" | "ergebnis">;
  fieldJobId: string;
  person: string;
  titel: string;
  datum: string;
  phase: PraxisPhase;
  fortschritt: PraxisFortschritt;
  dateien: PraxisDatei[];
  pruefliste: { spannungsfrei: Pruefpunkt[]; unterSpannung: Pruefpunkt[] };
};

/** Ein Fall mit allem, was für die Entscheidung nötig ist; null = nicht sichtbar. */
export async function getFreigabeFall(id: string): Promise<FreigabeFall | null> {
  const supabase = await createClient();
  const { data: anfrage, error } = await supabase
    .from("praxis_freigabe")
    .select("id, gate, angefragt_am, entschieden_am, ergebnis, field_job_id, learner_id")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Freigabe konnte nicht geladen werden");
  if (!anfrage) return null;

  const [{ data: job, error: jobFehler }, namen, { data: dateien, error: dateiFehler }] = await Promise.all([
    supabase
      .from("field_job")
      .select("id, datum, phase, praxisflow, field_job_type_id, pruefprotokoll_id")
      .eq("id", anfrage.field_job_id)
      .maybeSingle(),
    lernendenNamen(supabase, [anfrage.learner_id]),
    // Die Policy (0104) zeigt Trainer:innen nur Plan-Dateien und Prüfprotokoll.
    supabase
      .from("field_job_datei")
      .select("id, art, dateiname, mime_type, storage_pfad, created_at")
      .eq("field_job_id", anfrage.field_job_id)
      .in("art", ["plan", "protokoll"])
      .order("created_at", { ascending: true }),
  ]);
  if (jobFehler || dateiFehler) throw new Error("Praxisauftrag konnte nicht geladen werden");
  if (!job) return null;

  const { data: typ } = await supabase.from("field_job_type").select("titel").eq("id", job.field_job_type_id).maybeSingle();

  const pfade = (dateien ?? []).map((d) => d.storage_pfad);
  const links = new Map<string, string>();
  if (pfade.length > 0) {
    const { data } = await supabase.storage.from("praxis-dateien").createSignedUrls(pfade, DATEI_LINK_SEKUNDEN);
    for (const e of data ?? []) if (e.path && e.signedUrl && !e.error) links.set(e.path, e.signedUrl);
  }

  let pruefliste = PRUEFLISTE_STANDARD;
  if (job.pruefprotokoll_id) {
    const { data: punkte } = await supabase
      .from("pruefprotokoll_punkt")
      .select("kennung, nr, teil, titel, text")
      .eq("pruefprotokoll_id", job.pruefprotokoll_id)
      .order("nr", { ascending: true });
    const zu = (p: NonNullable<typeof punkte>[number]): Pruefpunkt => ({ id: p.kennung, titel: p.titel, text: p.text ?? "" });
    pruefliste = {
      spannungsfrei: (punkte ?? []).filter((p) => p.teil === "spannungsfrei").map(zu),
      unterSpannung: (punkte ?? []).filter((p) => p.teil === "unter_spannung").map(zu),
    };
  }

  return {
    anfrage: {
      id: anfrage.id,
      gate: anfrage.gate,
      angefragt_am: anfrage.angefragt_am,
      entschieden_am: anfrage.entschieden_am,
      ergebnis: anfrage.ergebnis,
    },
    fieldJobId: job.id,
    person: namen.get(anfrage.learner_id) ?? "Lernende Person",
    titel: typ?.titel ?? "Praxisauftrag",
    datum: job.datum,
    phase: job.phase,
    fortschritt: job.praxisflow ?? {},
    dateien: (dateien ?? []).map((d) => ({
      id: d.id,
      art: d.art,
      dateiname: d.dateiname,
      mimeType: d.mime_type,
      storagePfad: d.storage_pfad,
      url: links.get(d.storage_pfad) ?? null,
    })),
    pruefliste,
  };
}
