
// Daten für das neue Lektionslayout (Entscheidungen 08.12.2026): Lektionsseite
// und Fokus-Seiten laden dasselbe, damit Panel und Übergänge überall gleich
// sind. Gilt nur für Selbstlern-Lektionen ohne SCORM-Paket (ab Modul IV);
// Lektionen mit Paket, Live- und Material-Lektionen behalten die alte Seite.

import { cache } from "react";

import {
  FORMAT_NAME,
  empfehlungLabel,
  ersteOffeneUebung,
  fragenFalschText,
  ordneEmpfehlungen,
  teilschrittAuswertung,
  type TeilschrittStand,
  testStand,
  zielHref,
  ersterUngeoeffneter,
  geoeffnetKachelStatus,
  geoeffnetStatus,
  materialInfo,
  uebenKachelStatus,
  uebungInfo,
  uebungStand,
  uebungStatusText,
  videoInfo,
  type Taetigkeit,
  type Treffer,
  type UebungStand,
} from "@/lib/lektion-layout";
import { getKompetenzFortschritt } from "@/lib/queries/competencies";
import { getLessonDetail, type LessonDetail } from "@/lib/queries/content";
import { ringAnteile } from "@/lib/kompetenz-anteil";
import { getLessonMaterialien, type Material } from "@/lib/queries/materialien";
import { getPruefungStand, type PruefungStand } from "@/lib/queries/pruefung";
import { requireCurrentLearner } from "@/lib/queries/session";
import { getUebungen } from "@/lib/queries/uebung";
import { getWissensCheck } from "@/lib/queries/wissens-check";
import { createClient } from "@/lib/supabase/server";
import { empfehlungZiel } from "@/lib/lern-ereignis";
import type { Uebung } from "@/lib/uebung";
import { WISSENS_CHECK_TITEL, type WissensCheck } from "@/lib/wissens-check";
import { ausschnittText, youtubeId } from "@/lib/youtube";

import type { LektionsVideo } from "./video-abschnitt";

export type EintragStatus = { art: "offen" | "begonnen" | "erledigt"; text: string };

export type PanelEintrag = {
  id: string;
  titel: string;
  info: string;
  status: EintragStatus | null;
  href: string;
  /** öffnet in neuem Tab (Dateien, Links) */
  extern: boolean;
  download: { href: string; name: string } | null;
  /** Links ohne Route Handler: „geöffnet“ beim Klick merken (0085) */
  merken: Merken | null;
};

export type Merken = { lessonId: string; resourceId: string };

export type PanelDaten = {
  taetigkeit: Taetigkeit;
  titel: string;
  eintraege: PanelEintrag[];
  fortschritt: { wert: number; von: number; text: string } | null;
  knopf: { label: string; href: string; extern: boolean; merken: Merken | null };
};

export type KachelDaten = {
  taetigkeit: Taetigkeit;
  info: string;
  status: EintragStatus | null;
  panel: PanelDaten;
  /** nach nicht bestandenem Test (0086): passender Inhalt und Grund; `haupt` = lila umrandet */
  empfehlung: { info: string; grund: string; haupt: boolean } | null;
};

export type LektionKompetenz = {
  name: string;
  prozent: number;
  dazu: number;
  /** Teilschritte, die diese Lektion abschließt */
  teilschritte: { id: string; name: string; erreicht: boolean }[];
  /** weitere Kompetenzen, an denen Teilschritte der Lektion hängen (selten) */
  weitere: string[];
};

export type LektionLayout = {
  lesson: LessonDetail;
  kacheln: KachelDaten[];
  videos: LektionsVideo[];
  uebungen: Uebung[];
  /** Wissens-Check (0088): letzter Eintrag im Panel „Üben“; null ohne Fragenpool */
  wissensCheck: WissensCheck | null;
  /** Einträge im Panel „Üben“: Übungen plus Wissens-Check */
  uebenAnzahl: number;
  pruefung: PruefungStand | null;
  kompetenz: LektionKompetenz | null;
  naechsteLektionId: string | null;
  /** Hauptknopf nach nicht bestandenem Test (0086); null ohne passenden Inhalt */
  empfehlung: { label: string; href: string; ziel: string } | null;
  /** Nach nicht bestandenem Test: Teilschritte „noch üben“ mit Verweisen und „sitzt“ (0089); sonst null */
  teilschritte: { ueben: TeilschrittStand[]; sitzt: TeilschrittStand[] } | null;
};

/** Neues Layout nur für Selbstlern-Lektionen ohne SCORM-Paket. */
export function mitNeuemLayout(lesson: Pick<LessonDetail, "contentType" | "scorm">): boolean {
  return lesson.contentType === "scorm" && !lesson.scorm;
}

function geoeffnetFortschritt(geoeffnet: boolean[]): PanelDaten["fortschritt"] {
  const n = geoeffnet.filter(Boolean).length;
  return { wert: n, von: geoeffnet.length, text: `${n} von ${geoeffnet.length} geöffnet` };
}

function lesenPanel(lessonId: string, unterlagen: Material[], offen: Set<string>): PanelDaten {
  const basis = `/content/${lessonId}/material`;
  const geoeffnet = unterlagen.map((m) => offen.has(m.id));
  const eintraege: PanelEintrag[] = unterlagen.map((m, i) =>
    m.art === "datei"
      ? {
          id: m.id,
          titel: m.titel,
          info: m.format,
          status: geoeffnetStatus(geoeffnet[i]),
          href: `${basis}/${m.id}?aktion=${m.vorschau ? "vorschau" : "download"}`,
          extern: true,
          download: { href: `${basis}/${m.id}?aktion=download`, name: m.dateiname },
          // Dateien merkt der Route Handler.
          merken: null,
        }
      : {
          id: m.id,
          titel: m.titel,
          info: "Link",
          status: geoeffnetStatus(geoeffnet[i]),
          href: m.url,
          extern: true,
          download: null,
          merken: { lessonId, resourceId: m.id },
        }
  );
  const i = ersterUngeoeffneter(geoeffnet);
  return {
    taetigkeit: "lesen",
    titel: materialInfo(unterlagen.map((m) => (m.art === "datei" ? m.format : null))),
    eintraege,
    fortschritt: unterlagen.length > 1 ? geoeffnetFortschritt(geoeffnet) : null,
    knopf: {
      label: unterlagen.length === 1 ? "Öffnen" : `Teil ${i + 1} öffnen`,
      href: eintraege[i]?.href ?? "",
      extern: true,
      merken: eintraege[i]?.merken ?? null,
    },
  };
}

function ansehenPanel(lessonId: string, videos: LektionsVideo[], offen: Set<string>): PanelDaten {
  const geoeffnet = videos.map((v) => offen.has(v.id));
  const i = ersterUngeoeffneter(geoeffnet);
  return {
    taetigkeit: "ansehen",
    titel: videoInfo(videos.length),
    eintraege: videos.map((v, j) => ({
      id: v.id,
      titel: v.titel,
      info: ausschnittText(v.url) ?? "Video",
      status: geoeffnetStatus(geoeffnet[j]),
      href: `/content/${lessonId}/ansehen/${j + 1}`,
      extern: false,
      download: null,
      // Videos merkt der Knopf „Video laden“ auf der Fokus-Seite.
      merken: null,
    })),
    fortschritt: videos.length > 1 ? geoeffnetFortschritt(geoeffnet) : null,
    knopf: { label: `Video ${i + 1} ansehen`, href: `/content/${lessonId}/ansehen/${i + 1}`, extern: false, merken: null },
  };
}

function uebenPanel(lessonId: string, uebungen: Uebung[], staende: UebungStand[], wissensCheck: WissensCheck | null): PanelDaten {
  const n = staende.length;
  const erledigt = staende.filter((s) => s.art === "erledigt").length;
  const i = ersteOffeneUebung(staende);
  const verb = staende[i]?.art === "begonnen" ? "weitermachen" : "starten";
  return {
    taetigkeit: "ueben",
    titel: uebungInfo(n),
    eintraege: [
      ...uebungen.map((u, j) => ({
      id: u.id,
      titel: u.titel,
      info: FORMAT_NAME[u.format] ?? "",
      status: { art: staende[j].art, text: uebungStatusText(staende[j]) },
      href: `/content/${lessonId}/ueben/${j + 1}`,
      extern: false,
      download: null,
      merken: null,
      })),
      // Wissens-Check immer zuletzt (0088): Fragen aus dem Abschlusstest mit sofortiger Erklärung.
      ...(wissensCheck
        ? [
            {
              id: "wissens-check",
              titel: WISSENS_CHECK_TITEL,
              info: `${wissensCheck.fragen.length} Fragen aus dem Abschlusstest`,
              status: { art: wissensCheck.stand.art, text: uebungStatusText(wissensCheck.stand) },
              href: `/content/${lessonId}/ueben/${n}`,
              extern: false,
              download: null,
              merken: null,
            },
          ]
        : []),
    ],
    fortschritt: { wert: erledigt, von: n, text: `${erledigt} von ${n} geübt` },
    knopf: { label: `Übung ${i + 1} ${verb}`, href: `/content/${lessonId}/ueben/${i + 1}`, extern: false, merken: null },
  };
}

/**
 * Kompetenz-Ring der Lektion: Teilschritte über die Zuordnung Lektion →
 * Teilschritt (content_competency_mapping), über die sich der Ring auch füllt.
 * Hängen sie an mehreren Kompetenzen, zählt die mit den meisten; die übrigen
 * werden nur genannt (Entscheidung 08.12.2026).
 */
async function getLektionKompetenz(lessonId: string, learnerId: string, programmeId: string, zaehltNoch: Promise<boolean>): Promise<LektionKompetenz | null> {
  const supabase = await createClient();
  const { data: zuordnung } = await supabase.from("content_competency_mapping").select("competency_step_id").eq("lesson_id", lessonId);
  const schrittIds = new Set((zuordnung ?? []).map((z) => z.competency_step_id));
  if (schrittIds.size === 0) return null;

  const kompetenzen = (await getKompetenzFortschritt(learnerId, programmeId))
    .map((k) => ({ k, eigene: k.steps.filter((s) => schrittIds.has(s.id)) }))
    .filter((x) => x.eigene.length > 0)
    .sort((a, b) => b.eigene.length - a.eigene.length);
  const haupt = kompetenzen[0];
  if (!haupt) return null;

  const teilschritte = haupt.eigene.map((s) => ({ id: s.id, name: s.name, erreicht: s.status === "abgeschlossen" }));
  const ring = ringAnteile(haupt.k.steps, schrittIds, await zaehltNoch);
  return {
    name: haupt.k.name,
    prozent: ring.prozent,
    dazu: ring.dazu,
    teilschritte,
    weitere: kompetenzen.slice(1).map((x) => x.k.name),
  };
}

/** Einträge, die die Person schon geöffnet hat (0085, RLS: nur eigene Zeilen). */
async function getGeoeffnet(resourceIds: string[]): Promise<Set<string>> {
  if (resourceIds.length === 0) return new Set();
  const supabase = await createClient();
  const { data } = await supabase.from("material_geoeffnet").select("resource_id").in("resource_id", resourceIds);
  return new Set((data ?? []).map((z) => z.resource_id));
}

/**
 * Treffer für Empfehlungen (0086): Videos und Übungen zu den Teilschritten der
 * falsch beantworteten Fragen des letzten Durchgangs, als Nummer in der
 * Lektion. Links, die keine Videos sind, fallen weg.
 */
async function getTreffer(lessonId: string, videos: LektionsVideo[], uebungen: Uebung[]): Promise<Treffer[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("fn_lektion_empfehlung", { p_lesson: lessonId });
  if (error || !data) return [];
  return data.flatMap((z) => {
    const i = z.art === "video" ? videos.findIndex((v) => v.id === z.ziel_id) : uebungen.findIndex((u) => u.id === z.ziel_id);
    return i < 0 ? [] : [{ art: z.art === "video" ? ("ansehen" as const) : ("ueben" as const), nr: i + 1, falsche: z.falsche }];
  });
}

/** Auswertung je Teilschritt des letzten Durchgangs (0089); leer bei Fehler. */
async function getTeilschrittZeilen(lessonId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("fn_lektion_teilschritt_auswertung", { p_lesson: lessonId });
  return error || !data ? [] : data;
}

/** Nächste Lektion im selben Thema (Kurs) nach Reihenfolge; sonst null. */
async function getNaechsteLektionId(lessonId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data: l } = await supabase.from("lesson").select("course_id, reihenfolge").eq("id", lessonId).maybeSingle();
  if (!l?.course_id) return null;
  const { data: naechste } = await supabase
    .from("lesson")
    .select("id")
    .eq("course_id", l.course_id)
    .gt("reihenfolge", l.reihenfolge)
    .order("reihenfolge", { ascending: true })
    .limit(1)
    .maybeSingle();
  return naechste?.id ?? null;
}

/**
 * Alles für die Fokus-Seiten (und über baueLektionLayout die Lektionsseite). null, wenn die Lektion fehlt oder
 * nicht das neue Layout hat (die Fokus-Seiten antworten dann mit 404).
 */
export const ladeLektionLayout = cache(async (lessonId: string): Promise<LektionLayout | null> => {
  const learner = await requireCurrentLearner();
  const [lesson, materialien] = await Promise.all([
    getLessonDetail(lessonId, learner.personId, { cohortId: learner.cohortId, enrolmentId: learner.enrolmentId }),
    getLessonMaterialien(lessonId, { mitGroesse: false }),
  ]);
  if (!lesson || !mitNeuemLayout(lesson)) return null;
  return baueLektionLayout(lesson, materialien);
});

/** Wie ladeLektionLayout, mit schon geladener Lektion (Lektionsseite). */
export async function baueLektionLayout(lesson: LessonDetail, materialien: Material[]): Promise<LektionLayout> {
  const learner = await requireCurrentLearner();

  const videos = materialien.flatMap((m) => (m.art === "link" && youtubeId(m.url) ? [{ id: m.id, titel: m.titel, url: m.url }] : []));
  const unterlagen = materialien.filter((m) => !(m.art === "link" && youtubeId(m.url)));

  const pruefungLaden = getPruefungStand(lesson.id, learner.personId);
  // Erledigt oder nach drei Versuchen geschlossen: Die Lektion bringt nichts mehr dazu.
  const zaehltNoch = pruefungLaden.then((p) => lesson.status !== "abgeschlossen" && !(p && testStand(p.durchgaenge).art === "verbraucht"));
  // Den Fehler meldet schon pruefungLaden unten, hier nicht ein zweites Mal.
  zaehltNoch.catch(() => {});
  const [uebungen, wissensCheck, pruefung, kompetenz, naechsteLektionId, offen] = await Promise.all([
    getUebungen(lesson.id),
    getWissensCheck(lesson.id),
    pruefungLaden,
    getLektionKompetenz(lesson.id, learner.personId, learner.programmeId, zaehltNoch),
    getNaechsteLektionId(lesson.id),
    getGeoeffnet(materialien.map((m) => m.id)),
  ]);
  const staende = uebungen.map((u) => uebungStand(u.stationen));
  const uebenStaende = wissensCheck ? [...staende, wissensCheck.stand] : staende;

  // Empfehlungen nach jedem nicht bestandenen Versuch, auch nach dem dritten (Produkt-Lead 11.12.2026).
  const testArt = pruefung ? testStand(pruefung.durchgaenge).art : null;
  const nichtBestanden = testArt === "nicht_bestanden" || testArt === "verbraucht";
  const [treffer, zeilen] = nichtBestanden
    ? await Promise.all([getTreffer(lesson.id, videos, uebungen), getTeilschrittZeilen(lesson.id)])
    : [[], []];
  const { haupt, jeTaetigkeit } = ordneEmpfehlungen(treffer);
  const teilschritte = zeilen.length > 0 ? teilschrittAuswertung(zeilen, videos, uebungen) : null;
  const kachelEmpfehlung = (t: Treffer | undefined): KachelDaten["empfehlung"] =>
    t
      ? {
          info: t.art === "ansehen" ? `Video ${t.nr} · ${videos[t.nr - 1].titel}` : `Übung ${t.nr} · ${uebungen[t.nr - 1].titel}`,
          grund: t === haupt ? fragenFalschText(t.falsche) : "passt dazu",
          haupt: t === haupt,
        }
      : null;

  // Feste Reihenfolge Lesen · Ansehen · Üben; Kachel ohne Inhalt entfällt.
  const kacheln: KachelDaten[] = [];
  if (unterlagen.length > 0) {
    const panel = lesenPanel(lesson.id, unterlagen, offen);
    const status = geoeffnetKachelStatus(unterlagen.map((m) => offen.has(m.id)), "lesen");
    kacheln.push({ taetigkeit: "lesen", info: panel.titel, status, panel, empfehlung: null });
  }
  if (videos.length > 0) {
    const panel = ansehenPanel(lesson.id, videos, offen);
    const status = geoeffnetKachelStatus(videos.map((v) => offen.has(v.id)), "ansehen");
    kacheln.push({ taetigkeit: "ansehen", info: panel.titel, status, panel, empfehlung: kachelEmpfehlung(jeTaetigkeit.ansehen) });
  }
  if (uebenStaende.length > 0) {
    const panel = uebenPanel(lesson.id, uebungen, uebenStaende, wissensCheck);
    kacheln.push({ taetigkeit: "ueben", info: panel.titel, status: uebenKachelStatus(uebenStaende), panel, empfehlung: kachelEmpfehlung(jeTaetigkeit.ueben) });
  }

  const empfehlung = haupt
    ? { label: empfehlungLabel(haupt), href: zielHref(lesson.id, { art: haupt.art, nr: haupt.nr }), ziel: empfehlungZiel("haupt", haupt.art, haupt.nr) }
    : null;
  return { lesson, kacheln, videos, uebungen, wissensCheck, uebenAnzahl: uebenStaende.length, pruefung, kompetenz, naechsteLektionId, empfehlung, teilschritte };
}
