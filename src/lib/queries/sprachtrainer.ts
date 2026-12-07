import { BILD_GUELTIGKEIT_SEKUNDEN } from "@/lib/fachsprache-laden";
import { lektionIdsFuerEinstiege, warmupsJeTag, type TagMitTerminen } from "@/lib/fachsprache-einstiege";
import { getWarmupLinks } from "@/lib/queries/warmup";
import { fachspracheEinheitAn } from "@/lib/schalter";
import { trainerVokabeln, type TrainerVokabel, type WarmupKarte } from "@/lib/sprachtrainer";
import { createClient } from "@/lib/supabase/server";
import { vokabelBildPfad } from "@/lib/warmup-laden";

// Sprachtrainer (SR-101, umgeschrieben 02.12.2026): Abfragen mit dem Client
// der angemeldeten Person. Die RLS entscheidet, was lesbar ist (warmup_lesen:
// veröffentlicht und Lektion lesbar; vokabel nur aus lesbaren Warm-ups), kein
// Service-Role-Key. Nur Lesen und Bildlinks signieren; nichts wird gespeichert,
// kein Logging von Pfaden oder Dateinamen (Regel 9). Regeln in
// src/lib/sprachtrainer.ts.

// Derselbe Bucket wie FACHSPRACHE_BUCKET in queries/fachsprache.ts.
const BUCKET = "fachsprache-bilder";

export type SprachtrainerWoerter = {
  vokabeln: TrainerVokabel[];
  /** Warm-ups des Tages `heute` (SR-110, Reiter „Heute“) */
  heuteWarmups: string[];
  /** true, wenn es heute Warm-ups gibt und die Person alle durchgeblättert hat */
  heuteErledigt: boolean;
};

const KEINE: SprachtrainerWoerter = { vokabeln: [], heuteWarmups: [], heuteErledigt: false };

/**
 * Wörter der Warm-ups, die an den Tagen `tage` (Stundenplan eines Moduls) zu
 * Live-Lektionen gehören, dazu die Warm-ups von `heute` und ob die Person sie
 * erledigt hat (RLS: nur eigene Zeilen). Leer bei ausgeschaltetem Schalter.
 * Ohne `mitBildern` werden keine Bildlinks signiert.
 */
export async function getSprachtrainerWoerter(
  tage: TagMitTerminen[],
  heute: string,
  mitBildern = true
): Promise<SprachtrainerWoerter> {
  if (!fachspracheEinheitAn()) return KEINE;
  const warmups = await getWarmupLinks(lektionIdsFuerEinstiege(tage));
  if (warmups.size === 0) return KEINE;

  // Tage je Warm-up aus denselben Regeln wie die Einstiege im Stundenplan.
  const warmupTage = new Map<string, string[]>();
  for (const [datum, eintraege] of warmupsJeTag(tage, warmups)) {
    for (const e of eintraege) warmupTage.set(e.einheitId, [...(warmupTage.get(e.einheitId) ?? []), datum]);
  }
  if (warmupTage.size === 0) return KEINE;
  const heuteWarmups = [...warmupTage].flatMap(([id, daten]) => (daten.includes(heute) ? [id] : []));

  const supabase = await createClient();
  const [{ data: zuordnung }, { data: erledigt }] = await Promise.all([
    supabase.from("warmup_vokabel").select("warmup_id, vokabel_id").in("warmup_id", [...warmupTage.keys()]),
    heuteWarmups.length > 0
      ? supabase.from("warmup_erledigt").select("warmup_id").in("warmup_id", heuteWarmups)
      : Promise.resolve({ data: [] as { warmup_id: string }[] }),
  ]);
  const erledigtIds = new Set((erledigt ?? []).map((e) => e.warmup_id));
  const heuteErledigt = heuteWarmups.length > 0 && heuteWarmups.every((id) => erledigtIds.has(id));
  if (!zuordnung || zuordnung.length === 0) return { vokabeln: [], heuteWarmups, heuteErledigt };
  const { data: vokabeln } = await supabase
    .from("vokabel")
    .select("id, programme_id, wort, erklaerung, beispiel, bild, bild_alt, bild_quelle")
    .in("id", [...new Set(zuordnung.map((z) => z.vokabel_id))]);
  const jeId = new Map((vokabeln ?? []).map((v) => [v.id, v]));

  let links = new Map<string, string>();
  if (mitBildern) {
    const pfade = [...new Set((vokabeln ?? []).flatMap((v) => (v.bild ? [vokabelBildPfad(v.programme_id, v.bild)] : [])))];
    if (pfade.length > 0) {
      const { data } = await supabase.storage.from(BUCKET).createSignedUrls(pfade, BILD_GUELTIGKEIT_SEKUNDEN);
      links = new Map((data ?? []).flatMap((e) => (e.path && e.signedUrl && !e.error ? [[e.path, e.signedUrl] as const] : [])));
    }
  }

  const karten: WarmupKarte[] = zuordnung.flatMap((z) => {
    const v = jeId.get(z.vokabel_id);
    if (!v) return [];
    const url = v.bild ? links.get(vokabelBildPfad(v.programme_id, v.bild)) : undefined;
    return [
      {
        warmupId: z.warmup_id,
        vokabelId: v.id,
        wort: v.wort,
        erklaerung: v.erklaerung,
        beispiel: v.beispiel,
        bild: url ? { url, alt: v.bild_alt ?? "", quelle: v.bild_quelle } : null,
      },
    ];
  });
  return { vokabeln: trainerVokabeln(warmupTage, karten), heuteWarmups, heuteErledigt };
}

/** Modul (modul.id) eines Warm-ups über Lektion, Kurs und Woche; null, wenn nicht lesbar oder ohne Zuordnung. */
export async function getModulIdFuerWarmup(warmupId: string): Promise<string | null> {
  if (!fachspracheEinheitAn()) return null;
  const supabase = await createClient();
  const { data: warmup } = await supabase.from("warmup").select("lesson_id").eq("id", warmupId).maybeSingle();
  if (!warmup) return null;
  const { data: lektion } = await supabase.from("lesson").select("course_id").eq("id", warmup.lesson_id).maybeSingle();
  if (!lektion) return null;
  const { data: kurs } = await supabase.from("course").select("module_id").eq("id", lektion.course_id).maybeSingle();
  if (!kurs?.module_id) return null;
  const { data: woche } = await supabase.from("module").select("modul_id").eq("id", kurs.module_id).maybeSingle();
  return woche?.modul_id ?? null;
}
