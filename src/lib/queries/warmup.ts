import { fachspracheEinheitAn } from "@/lib/schalter";
import { createClient } from "@/lib/supabase/server";
import {
  ladeWarmupSeite,
  warmupsFuerLektionen,
  type WarmupErgebnis,
  type WarmupLink,
  type WarmupListeQuelle,
  type WarmupQuelle,
} from "@/lib/warmup-laden";

// Fachsprache-Warm-up als Flashcards (SR-84, ergänzt 02.12.2026; Tabellen aus
// 0076, SR-104): Abfragen mit dem Client der angemeldeten Person. Die RLS
// entscheidet, was lesbar ist (warmup_lesen: veröffentlicht und Lektion
// lesbar; AfCJ admin alles), kein Service-Role-Key. Nur Lesen und Bildlinks
// signieren. Kein Logging von Pfaden oder Dateinamen (Regel 9). Regeln in
// src/lib/warmup-laden.ts. Schalter: derselbe wie die Fachsprache-Einheit
// (FACHSPRACHE_EINHEIT).

// Derselbe Bucket wie FACHSPRACHE_BUCKET in queries/fachsprache.ts (dort nicht
// importiert, weil fachsprache.ts diese Datei importiert).
const BUCKET = "fachsprache-bilder";

type SupabaseServer = Awaited<ReturnType<typeof createClient>>;

function seitenQuelle(supabase: SupabaseServer): WarmupQuelle {
  return {
    async warmup(id) {
      const { data } = await supabase.from("warmup").select("id, lesson_id, status").eq("id", id).maybeSingle();
      if (!data) return null;
      const { data: lektion } = await supabase.from("lesson").select("name").eq("id", data.lesson_id).maybeSingle();
      return { ...data, lektion: lektion?.name ?? null };
    },
    async karten(warmupId) {
      const { data: liste } = await supabase.from("warmup_vokabel").select("vokabel_id, reihenfolge").eq("warmup_id", warmupId);
      if (!liste || liste.length === 0) return [];
      const { data: vokabeln } = await supabase
        .from("vokabel")
        .select("id, programme_id, wort, erklaerung, beispiel, bild, bild_alt, bild_quelle")
        .in("id", liste.map((l) => l.vokabel_id));
      const jeId = new Map((vokabeln ?? []).map((v) => [v.id, v]));
      return liste.flatMap((l) => {
        const v = jeId.get(l.vokabel_id);
        return v ? [{ reihenfolge: l.reihenfolge, ...v }] : [];
      });
    },
    async istAfcjAdmin() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return false;
      const { data } = await supabase.from("role_assignment").select("id").eq("person_id", user.id).eq("rolle", "afcj_admin").limit(1);
      return (data ?? []).length > 0;
    },
    async signierteLinks(pfade, gueltigSekunden) {
      const { data } = await supabase.storage.from(BUCKET).createSignedUrls(pfade, gueltigSekunden);
      return new Map((data ?? []).flatMap((e) => (e.path && e.signedUrl && !e.error ? [[e.path, e.signedUrl] as const] : [])));
    },
  };
}

function listeQuelle(supabase: SupabaseServer): WarmupListeQuelle {
  return {
    async fuerLektionen(lessonIds) {
      const { data } = await supabase.from("warmup").select("id, lesson_id, status").in("lesson_id", lessonIds).eq("status", "veroeffentlicht");
      return data ?? [];
    },
    async kartenzahl(warmupIds) {
      const { data } = await supabase.from("warmup_vokabel").select("warmup_id").in("warmup_id", warmupIds);
      const zahl = new Map<string, number>();
      for (const z of data ?? []) zahl.set(z.warmup_id, (zahl.get(z.warmup_id) ?? 0) + 1);
      return zahl;
    },
    async lektionsnamen(lessonIds) {
      const { data } = await supabase.from("lesson").select("id, name").in("id", lessonIds);
      return new Map((data ?? []).map((l) => [l.id, l.name]));
    },
  };
}

/** Warm-up für die Seite /fachsprache/warmup/[warmupId]; "nicht_gefunden" heißt 404. */
export async function getWarmupSeite(warmupId: string): Promise<WarmupErgebnis> {
  const schalterAn = fachspracheEinheitAn();
  if (!schalterAn) return { art: "nicht_gefunden" };
  const supabase = await createClient();
  return ladeWarmupSeite({ schalterAn, warmupId }, seitenQuelle(supabase));
}

/**
 * Zu jeder Lektion das veröffentlichte Warm-up mit mindestens einer Karte, ohne
 * „erledigt“ (Sprachtrainer, SR-101). Leer bei ausgeschaltetem Schalter.
 */
export async function getWarmupLinks(lessonIds: string[]): Promise<Map<string, WarmupLink>> {
  const schalterAn = fachspracheEinheitAn();
  if (!schalterAn || lessonIds.length === 0) return new Map();
  const supabase = await createClient();
  return warmupsFuerLektionen({ schalterAn, lessonIds }, listeQuelle(supabase));
}

/**
 * Zu jeder Lektion das veröffentlichte Warm-up, dazu die Ids, die die
 * angemeldete Person schon durchgeblättert hat (RLS: nur eigene Zeilen).
 * Leer bei ausgeschaltetem Schalter.
 */
export async function getWarmupsFuerLektionen(
  lessonIds: string[]
): Promise<{ warmups: Map<string, WarmupLink>; erledigt: Set<string> }> {
  const leer = { warmups: new Map<string, WarmupLink>(), erledigt: new Set<string>() };
  const warmups = await getWarmupLinks(lessonIds);
  if (warmups.size === 0) return leer;
  const supabase = await createClient();
  const { data } = await supabase
    .from("warmup_erledigt")
    .select("warmup_id")
    .in("warmup_id", [...warmups.values()].map((w) => w.warmupId));
  return { warmups, erledigt: new Set((data ?? []).map((e) => e.warmup_id)) };
}
