import {
  einstiegeJeTag,
  einstiegeZusammen,
  lektionIdsFuerEinstiege,
  warmupsJeTag,
  type EinstiegEintrag,
  type TagMitTerminen,
} from "@/lib/fachsprache-einstiege";
import {
  einheitFuerLektion as einheitFuerLektionRegel,
  einheitenFuerLektionen as einheitenFuerLektionenRegel,
  ladeEinheitSeite,
  type EinheitenListeQuelle,
  type EinheitLink,
  type EinheitQuelle,
  type SeitenErgebnis,
} from "@/lib/fachsprache-laden";
import { parseInhalt } from "@/lib/fachsprache";
import type { Vokabel } from "@/lib/vokabeln";
import { vokabelnFuerProgramm } from "@/lib/vokabelklick-quelle";
import { glossarAus, type GlossarEintrag } from "@/lib/glossar";
import { fachspracheEinheitAn } from "@/lib/schalter";
import { createClient } from "@/lib/supabase/server";
import { getWarmupsFuerLektionen } from "@/lib/queries/warmup";

// Fachsprache-Einheit (Stufe 2, Migration 0051, SR-84): Abfragen mit dem
// Client der angemeldeten Person. Die RLS entscheidet, was lesbar ist
// (fachsprache_einheit_lesen: veröffentlicht und Lektion lesbar; AfCJ admin
// alles), kein Service-Role-Key. Nur Lesen und Links signieren; kein Lernstand,
// keine competency_evidence (Regel 6). Bewusst kein Logging von Pfaden oder
// Dateinamen (Regel 9). Die Regeln stehen in src/lib/fachsprache-laden.ts.

export const FACHSPRACHE_BUCKET = "fachsprache-bilder";

type SupabaseServer = Awaited<ReturnType<typeof createClient>>;

function einheitQuelle(supabase: SupabaseServer): EinheitQuelle {
  return {
    async einheit(id) {
      const { data } = await supabase
        .from("fachsprache_einheit")
        .select("id, lesson_id, titel, dauer_minuten, inhalt, status")
        .eq("id", id)
        .maybeSingle();
      return data ?? null;
    },
    async istAfcjAdmin() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return false;
      const { data } = await supabase
        .from("role_assignment")
        .select("id")
        .eq("person_id", user.id)
        .eq("rolle", "afcj_admin")
        .limit(1);
      return (data ?? []).length > 0;
    },
    async signierteLinks(pfade, gueltigSekunden) {
      const { data } = await supabase.storage.from(FACHSPRACHE_BUCKET).createSignedUrls(pfade, gueltigSekunden);
      return new Map((data ?? []).flatMap((e) => (e.path && e.signedUrl && !e.error ? [[e.path, e.signedUrl] as const] : [])));
    },
  };
}

function listeQuelle(supabase: SupabaseServer): EinheitenListeQuelle {
  return {
    async fuerLektionen(lessonIds) {
      const { data } = await supabase
        .from("fachsprache_einheit")
        .select("id, lesson_id, titel, status, dauer_minuten")
        .in("lesson_id", lessonIds)
        .eq("status", "veroeffentlicht");
      return data ?? [];
    },
  };
}

/** Einheit für die Seite /fachsprache/[einheitId]; "nicht_gefunden" heißt 404. */
export async function getEinheitSeite(einheitId: string): Promise<SeitenErgebnis> {
  const schalterAn = fachspracheEinheitAn();
  // Ohne Schalter wird weder ein Client angelegt noch gefragt.
  if (!schalterAn) return { art: "nicht_gefunden" };
  const supabase = await createClient();
  return ladeEinheitSeite({ schalterAn, einheitId }, einheitQuelle(supabase));
}

/**
 * Für Etappe 2 (Home, Stundenplan): zu jeder Lektion die veröffentlichte
 * Einheit samt Link; leer bei ausgeschaltetem Schalter. Noch nirgends
 * eingebaut.
 */
export async function getEinheitenFuerLektionen(
  lessonIds: string[],
  von?: "stundenplan" | "home"
): Promise<Map<string, EinheitLink>> {
  const schalterAn = fachspracheEinheitAn();
  if (!schalterAn || lessonIds.length === 0) return new Map();
  const supabase = await createClient();
  return einheitenFuerLektionenRegel({ schalterAn, lessonIds, von }, listeQuelle(supabase));
}

/** Die veröffentlichte Einheit einer Lektion samt Link, sonst null (auch bei ausgeschaltetem Schalter). */
export async function getEinheitFuerLektion(lessonId: string, von?: "stundenplan" | "home"): Promise<EinheitLink | null> {
  const schalterAn = fachspracheEinheitAn();
  if (!schalterAn) return null;
  const supabase = await createClient();
  return einheitFuerLektionRegel({ schalterAn, lessonId, von }, listeQuelle(supabase));
}

/**
 * Einstiege für Home und Stundenplan: je Tag die veröffentlichten Einheiten
 * bzw. Warm-ups zu den Live-Lektionen des Tages (Regeln in
 * src/lib/fachsprache-einstiege.ts; ein Tag mit Warm-up zeigt keine Einheit
 * alter Form, SR-84 ergänzt 02.12.2026). Leer bei ausgeschaltetem Schalter,
 * nicht lesbaren Inhalten oder Entwürfen, ohne Fehlermeldung; ohne
 * Live-Lektion wird nicht gefragt. Mit dem Client der angemeldeten Person (RLS).
 */
export async function getEinstiegeJeTag(
  tage: TagMitTerminen[],
  von: "stundenplan" | "home"
): Promise<Map<string, EinstiegEintrag[]>> {
  if (!fachspracheEinheitAn()) return new Map();
  const lessonIds = lektionIdsFuerEinstiege(tage);
  if (lessonIds.length === 0) return new Map();
  const [einheiten, warmups] = await Promise.all([einheitenEinstiege(tage, lessonIds, von), getWarmupsFuerLektionen(lessonIds)]);
  return einstiegeZusammen(einheiten, warmupsJeTag(tage, warmups.warmups, von, warmups.erledigt));
}

async function einheitenEinstiege(
  tage: TagMitTerminen[],
  lessonIds: string[],
  von: "stundenplan" | "home"
): Promise<Map<string, EinstiegEintrag[]>> {
  const links = await getEinheitenFuerLektionen(lessonIds);
  if (links.size === 0) return new Map();
  // SR-84 (0074): erledigt nur für die angemeldete Person (RLS: eigene Zeilen).
  const supabase = await createClient();
  const { data: erledigt } = await supabase
    .from("fachsprache_erledigt")
    .select("einheit_id")
    .in("einheit_id", [...links.values()].map((l) => l.einheitId));
  return einstiegeJeTag(tage, links, von, new Set((erledigt ?? []).map((e) => e.einheit_id)));
}

/**
 * Glossar der Woche (SR-101): Wortkarten aller veröffentlichten Einheiten der
 * Live-Lektionen in `tage` (eine Stundenplan-Woche), alphabetisch, jedes Wort
 * einmal (src/lib/glossar.ts). null bei ausgeschaltetem Schalter (Seite 404),
 * sonst eine Liste, die leer sein kann. Mit dem Client der angemeldeten
 * Person: die RLS liefert nur lesbare, veröffentlichte Einheiten.
 */
export async function getGlossarWoche(tage: TagMitTerminen[]): Promise<GlossarEintrag[] | null> {
  if (!fachspracheEinheitAn()) return null;
  const lessonIds = lektionIdsFuerEinstiege(tage);
  if (lessonIds.length === 0) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("fachsprache_einheit")
    .select("inhalt")
    .in("lesson_id", lessonIds)
    .eq("status", "veroeffentlicht");
  const karten = (data ?? []).flatMap((z) => parseInhalt(z.inhalt)?.wortkarten ?? []);
  return glossarAus(karten);
}

/**
 * Vokabelklick (SR-24, ergänzt 02.12.2026): Wörter der Vokabelquelle des
 * Programms, zu dem die Lektion gehört, die in mindestens einem
 * veröffentlichten Warm-up stehen, mit signierten Bild-Links. Die
 * Fachsprache-Einheiten alter Form sind keine Quelle mehr. Leer bei
 * ausgeschaltetem Schalter oder ohne Warm-ups; mit dem Client der angemeldeten
 * Person (RLS aus 0076). Es wird nicht erfasst, wer welches Wort antippt.
 * Regeln: src/lib/vokabelklick-quelle.ts.
 */
export async function getVokabelnFuerLektion(lessonId: string): Promise<Vokabel[]> {
  const schalterAn = fachspracheEinheitAn();
  if (!schalterAn) return [];
  const supabase = await createClient();

  const { data: lektion } = await supabase.from("lesson").select("course_id").eq("id", lessonId).maybeSingle();
  if (!lektion?.course_id) return [];
  const { data: kurs } = await supabase.from("course").select("programme_id, module_id").eq("id", lektion.course_id).maybeSingle();
  if (!kurs) return [];
  let programmeId = kurs.programme_id;
  if (!programmeId && kurs.module_id) {
    const { data: woche } = await supabase.from("module").select("programme_id").eq("id", kurs.module_id).maybeSingle();
    programmeId = woche?.programme_id ?? null;
  }

  return vokabelnFuerProgramm(
    { schalterAn, programmeId },
    {
      async veroeffentlichteWarmups() {
        const { data } = await supabase.from("warmup").select("id").eq("status", "veroeffentlicht");
        return (data ?? []).map((w) => w.id);
      },
      async vokabelIdsIn(warmupIds) {
        const { data } = await supabase.from("warmup_vokabel").select("vokabel_id").in("warmup_id", warmupIds);
        return (data ?? []).map((z) => z.vokabel_id);
      },
      async vokabeln(ids) {
        const { data } = await supabase
          .from("vokabel")
          .select("id, programme_id, wort, erklaerung, beispiel, formen, bild, bild_alt")
          .in("id", ids);
        return data ?? [];
      },
      async signierteLinks(pfade, gueltigSekunden) {
        const { data } = await supabase.storage.from(FACHSPRACHE_BUCKET).createSignedUrls(pfade, gueltigSekunden);
        return new Map((data ?? []).flatMap((e) => (e.path && e.signedUrl && !e.error ? [[e.path, e.signedUrl] as const] : [])));
      },
    }
  );
}
