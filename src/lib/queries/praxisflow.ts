import { createClient } from "@/lib/supabase/server";
import { getPraxisaufgabeHilfen } from "@/lib/queries/praxisaufgabe-hilfen";
import { getPraxistag, naechsterOffener, type PraxistagAuftrag } from "@/lib/queries/praxistag";
import { getMeineTrainer } from "@/lib/queries/trainer";
import { type PruefpunktDatei, prueflisteAusFassung } from "@/lib/praxisflow-inhalte";
import type { FreigabeGate, PraxisflowDaten } from "@/lib/praxisflow-shared";

// Geführter Praxisflow (SR-64, SR-88, SR-89, SR-90). Liest nur mit der
// Session der lernenden Person: field_job (eigene Zeile), field_job_datei
// (nur eigene, SR-88) und signierte Links aus praxis-dateien. Kein
// Service-Role-Key, keine Dateipfade im Log.

// Eine Stunde wie die Profilfotos; danach Seite neu laden (Hinweis im Fenster).
const DATEI_LINK_SEKUNDEN = 3600;

/** Praxisauftrag im geführten Ablauf; null, wenn nicht eigener Praxisauftrag (oder Altwert einfach, seit 0068 nicht mehr vergeben). */
export async function getPraxisflow(fieldJobId: string, learnerId: string): Promise<PraxisflowDaten | null> {
  const supabase = await createClient();
  const { data: job, error: jobFehler } = await supabase
    .from("field_job")
    .select("id, organisation_id, learner_id, datum, phase, praxisflow, instructor_id, zweit_trainer_id, field_job_type_id, pruefprotokoll_id")
    .eq("id", fieldJobId)
    .maybeSingle();
  // Ein Fehler ist nicht dasselbe wie "einfacher Ablauf": nicht stillschweigend
  // in den alten Praxistag fallen (SR-64), sondern die Fehlerseite zeigen.
  if (jobFehler) throw new Error("Praxisauftrag konnte nicht geladen werden");
  if (!job || job.learner_id !== learnerId) return null;

  const { data: typ, error: typFehler } = await supabase
    .from("field_job_type")
    .select("titel, beschreibung, ablauf")
    .eq("id", job.field_job_type_id)
    .maybeSingle();
  if (typFehler) throw new Error("Auftrag konnte nicht geladen werden");
  if (!typ || typ.ablauf !== "gefuehrt") return null;

  const { data: dateien, error: dateiFehler } = await supabase
    .from("field_job_datei")
    .select("id, art, dateiname, mime_type, storage_pfad, created_at")
    .eq("field_job_id", fieldJobId)
    .order("created_at", { ascending: true });
  if (dateiFehler) throw new Error("Dateien konnten nicht geladen werden");

  const pfade = (dateien ?? []).map((d) => d.storage_pfad);
  const links = new Map<string, string>();
  if (pfade.length > 0) {
    const { data } = await supabase.storage.from("praxis-dateien").createSignedUrls(pfade, DATEI_LINK_SEKUNDEN);
    for (const e of data ?? []) if (e.path && e.signedUrl && !e.error) links.set(e.path, e.signedUrl);
  }

  // Kontrollschritte des Auftrags (SR-91, SR-123, 0111): festgehaltene Fassung oder
  // die geprüften Schritte der Aufgabe; sonst die Standardliste.
  const { data: fassung, error: fassungFehler } = await supabase.rpc("fn_praxis_kontrollschritte", { p_job: job.id });
  if (fassungFehler) throw new Error("Kontrollschritte konnten nicht geladen werden");
  let pruefliste = prueflisteAusFassung(fassung);

  // Hilfsunterlagen und Auftragsblatt zur Praxisaufgabe (SR-68, SR-124), vor den eigenen.
  const hilfen = await getPraxisaufgabeHilfen(job.field_job_type_id);

  // Dateien der geprüften Kontrollschritte (SR-124, 0112) an die Prüfpunkte
  // hängen. Fehler blenden nur die Dateien aus.
  if (hilfen.schrittDateien.size > 0) {
    const { data: zuordnung } = await supabase.rpc("fn_praxis_kontrollschritt_dateien", { p_job: job.id });
    const jeSchritt = new Map<string, PruefpunktDatei[]>();
    for (const z of zuordnung ?? []) {
      const d = hilfen.schrittDateien.get(z.unterlage_id);
      if (!d) continue;
      jeSchritt.set(z.kennung, [...(jeSchritt.get(z.kennung) ?? []), { id: z.unterlage_id, ...d }]);
    }
    // Neue Listen statt Änderung: die Standardliste ist eine geteilte Konstante.
    const mitDateien = (punkte: typeof pruefliste.spannungsfrei) => punkte.map((p) => (jeSchritt.has(p.id) ? { ...p, dateien: jeSchritt.get(p.id) } : p));
    if (jeSchritt.size > 0) {
      pruefliste = { ...pruefliste, spannungsfrei: mitDateien(pruefliste.spannungsfrei), unterSpannung: mitDateien(pruefliste.unterSpannung) };
    }
  }

  const trainerListe = await getMeineTrainer();
  const trainer = job.instructor_id ? (trainerListe.get(job.instructor_id) ?? null) : null;
  const trainer2 = job.zweit_trainer_id ? (trainerListe.get(job.zweit_trainer_id) ?? null) : null;

  // Nächster offener Praxisauftrag desselben Tages in fester Reihenfolge
  // (SR-64, SR-90); Labortage zählen nicht. Fehler hier blenden nur den Knopf aus.
  let naechster: PraxistagAuftrag | null = null;
  try {
    naechster = naechsterOffener(await getPraxistag(learnerId, job.datum), job.id);
  } catch {
    naechster = null;
  }

  const flow = job.praxisflow ?? {};
  const BERUEHRT = ["schritte", "werkzeuge", "materialien", "erledigt", "kontrolle", "deutungen", "einschaetzung", "durchlaeufe", "plan_freigegeben_am"];
  const ablauf: PraxisflowDaten["ablauf"] =
    flow.version === 2 ? "v2" : job.phase === "informieren" && !BERUEHRT.some((k) => k in flow) ? "neu" : "alt";
  // Offene Anfragen an den Trainer-Bereich (0105); nur eigene liest die Policy.
  // Dazu je Gate die letzte Entscheidung: war sie „Nicht freigegeben“ und gibt
  // es keine neue Anfrage, sieht die lernende Person das mit Kommentar (0106).
  let angefragt: FreigabeGate[] = [];
  const nichtFreigegeben: PraxisflowDaten["nichtFreigegeben"] = {};
  if (ablauf === "v2") {
    const { data: anfragen, error: anfrageFehler } = await supabase
      .from("praxis_freigabe")
      .select("gate, entschieden_am, ergebnis, kommentar")
      .eq("field_job_id", fieldJobId)
      .order("entschieden_am", { ascending: false, nullsFirst: true });
    if (anfrageFehler) throw new Error("Freigaben konnten nicht geladen werden");
    angefragt = (anfragen ?? []).filter((x) => x.entschieden_am === null).map((x) => x.gate);
    const gesehen = new Set<FreigabeGate>(angefragt);
    for (const a of anfragen ?? []) {
      if (gesehen.has(a.gate)) continue;
      gesehen.add(a.gate);
      if (a.ergebnis === "nicht_freigegeben") nichtFreigegeben[a.gate] = { kommentar: a.kommentar };
    }
  }

  return {
    ablauf,
    angefragt,
    nichtFreigegeben,
    fieldJobId: job.id,
    learnerId: job.learner_id,
    organisationId: job.organisation_id,
    titel: typ.titel,
    beschreibung: typ.beschreibung,
    datum: job.datum,
    phase: job.phase,
    fortschritt: job.praxisflow ?? {},
    dateien: [...hilfen.dateien, ...(dateien ?? []).map((d) => ({
      id: d.id,
      art: d.art,
      dateiname: d.dateiname,
      mimeType: d.mime_type,
      storagePfad: d.storage_pfad,
      url: links.get(d.storage_pfad) ?? null,
    }))],
    hilfeLinks: hilfen.links,
    trainer: trainer ? { name: trainer.name, fotoUrl: trainer.fotoUrl } : null,
    trainer2: trainer2 ? { name: trainer2.name, fotoUrl: trainer2.fotoUrl } : null,
    pruefliste,
    naechster: naechster ? { fieldJobId: naechster.fieldJobId, titel: naechster.titel } : null,
  };
}
