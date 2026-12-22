// Karte „Wissen festigen“ auf der Live-Lektion (Produkt-Lead 09.12.2026): die
// zugehörige Selbstlern-Lektion mit Inhalt in Kurzform und eigenem Stand.
// Gelesen mit der Session der Person (RLS).

import type { UnitProgressStatus } from "@/lib/database.types";
import { materialInfo, videoInfo } from "@/lib/lektion-layout";
import { getLessonMaterialien } from "@/lib/queries/materialien";
import { lektionHatPruefung } from "@/lib/queries/pruefung";
import { createClient } from "@/lib/supabase/server";
import { youtubeId } from "@/lib/youtube";

export type FestigenUeberblick = {
  status: UnitProgressStatus;
  /** z. B. „1 PDF · 4 Videos · Abschlusstest“; leer, wenn noch nichts hinterlegt ist */
  inhalt: string;
};

export async function getFestigenUeberblick(lessonId: string, learnerId: string): Promise<FestigenUeberblick> {
  const supabase = await createClient();
  const [materialien, pruefung, { data: progress }] = await Promise.all([
    getLessonMaterialien(lessonId, { mitGroesse: false }),
    lektionHatPruefung(lessonId),
    supabase.from("unit_progress").select("status").eq("learner_id", learnerId).eq("lesson_id", lessonId).maybeSingle(),
  ]);
  const videos = materialien.filter((m) => m.art === "link" && youtubeId(m.url)).length;
  const dateien = materialien.filter((m) => !(m.art === "link" && youtubeId(m.url)));
  const teile = [
    dateien.length > 0 ? materialInfo(dateien.map((m) => (m.art === "datei" ? m.format : null))) : null,
    videos > 0 ? videoInfo(videos) : null,
    pruefung ? "Abschlusstest" : null,
  ].filter((t): t is string => t !== null);
  return { status: (progress?.status as UnitProgressStatus | undefined) ?? "offen", inhalt: teile.join(" · ") };
}
