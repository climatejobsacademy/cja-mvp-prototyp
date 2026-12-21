"use server";

import { revalidatePath } from "next/cache";

import { datumLang } from "@/lib/date";
import { lektionTitel } from "@/lib/lektion-titel";
import { MATERIAL_BUCKET } from "@/lib/queries/materialien";
import { requireCurrentTrainer } from "@/lib/queries/trainer-bereich";
import { createClient } from "@/lib/supabase/server";
import { ANKUENDIGUNG_SPERRE_MINUTEN, ankuendigungText, titelAusDateiname, unterlageTyp } from "@/lib/trainer-unterlagen";

// Unterlagen zu Live-Terminen (SR-81, ergänzt 16.12.2026). Die Datei lädt der
// Browser direkt in den Ordner termin/<Termin>/ (Policy 0097); hier entstehen
// file_asset und lesson_resource an der Live-Lektion des Termins. Ob die
// Trainer:in den Termin betreuen darf, entscheidet die Datenbank
// (fn_trainer_darf_session). Es wird nichts geloggt (Regel 9).

type Ergebnis = { ok: true } | { ok: false; fehler: string };

const KEIN_RECHT = "Dafür fehlt dir gerade die Berechtigung.";

export async function unterlageSpeichern(liveSessionId: string, pfad: string, dateiname: string, typ: string): Promise<Ergebnis> {
  const trainer = await requireCurrentTrainer();
  if (!pfad.startsWith(`termin/${liveSessionId}/`) || pfad.includes("..")) return { ok: false, fehler: KEIN_RECHT };

  const supabase = await createClient();
  const aufraeumen = () => supabase.storage.from(MATERIAL_BUCKET).remove([pfad]);

  // Kanonischer MIME-Typ aus der Endung, nicht der Wert vom Browser.
  const mimeTyp = unterlageTyp(dateiname, typ);
  if (mimeTyp === null) {
    await aufraeumen();
    return { ok: false, fehler: "Dieses Format geht hier nicht." };
  }

  const { data: termin } = await supabase.from("live_session").select("lesson_id").eq("id", liveSessionId).maybeSingle();
  if (!termin?.lesson_id) {
    await aufraeumen();
    return { ok: false, fehler: "Zu diesem Termin gibt es keinen Platz für Unterlagen." };
  }

  const { data: letzte } = await supabase
    .from("lesson_resource")
    .select("reihenfolge")
    .eq("lesson_id", termin.lesson_id)
    .order("reihenfolge", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: asset, error: assetFehler } = await supabase
    .from("file_asset")
    .insert({ dateiname: dateiname.slice(0, 255), dateityp: mimeTyp, storage_pfad: pfad, hochgeladen_von: trainer.personId })
    .select("id")
    .single();
  if (assetFehler || !asset) {
    await aufraeumen();
    return { ok: false, fehler: assetFehler?.code === "42501" ? KEIN_RECHT : "Speichern hat nicht geklappt." };
  }

  const { error } = await supabase.from("lesson_resource").insert({
    lesson_id: termin.lesson_id,
    reihenfolge: (letzte?.reihenfolge ?? 0) + 1,
    typ: "datei",
    file_asset_id: asset.id,
    titel: titelAusDateiname(dateiname),
  });
  if (error) {
    await supabase.from("file_asset").delete().eq("id", asset.id);
    await aufraeumen();
    return { ok: false, fehler: error.code === "42501" ? KEIN_RECHT : "Speichern hat nicht geklappt." };
  }

  revalidatePath("/trainer", "layout");
  return { ok: true };
}

export async function unterlageEntfernen(resourceId: string): Promise<Ergebnis> {
  await requireCurrentTrainer();
  const supabase = await createClient();

  const { data: ressource } = await supabase.from("lesson_resource").select("file_asset_id").eq("id", resourceId).maybeSingle();
  if (!ressource?.file_asset_id) return { ok: false, fehler: "Die Unterlage gibt es nicht mehr." };
  const { data: asset } = await supabase.from("file_asset").select("storage_pfad").eq("id", ressource.file_asset_id).maybeSingle();
  if (!asset?.storage_pfad.startsWith("termin/")) return { ok: false, fehler: KEIN_RECHT };

  // Erst die Zeile, dann die Datei: scheitert das Löschen der Datei, ist die
  // Unterlage trotzdem weg und nur ein unsichtbarer Rest bleibt im Speicher.
  const { data: geloescht, error } = await supabase.from("lesson_resource").delete().eq("id", resourceId).select("id");
  if (error || !geloescht?.length) return { ok: false, fehler: KEIN_RECHT };
  await supabase.from("file_asset").delete().eq("id", ressource.file_asset_id);
  await supabase.storage.from(MATERIAL_BUCKET).remove([asset.storage_pfad]);

  revalidatePath("/trainer", "layout");
  return { ok: true };
}

/**
 * Ankündigung im Kanal „Ankündigungen“ aller Kohorten des Termins mit
 * eingeschaltetem Chat. Gibt es dort von dieser Person in den letzten
 * Minuten schon dieselbe Nachricht, entsteht keine zweite.
 */
export async function unterlagenAnkuendigen(liveSessionId: string): Promise<Ergebnis> {
  const trainer = await requireCurrentTrainer();
  const supabase = await createClient();

  const { data: termin } = await supabase.from("live_session").select("lesson_id, datum").eq("id", liveSessionId).maybeSingle();
  if (!termin?.lesson_id) return { ok: false, fehler: "Zu diesem Termin gibt es keine Unterlagen." };
  const { data: lektion } = await supabase.from("lesson").select("name, thema").eq("id", termin.lesson_id).maybeSingle();
  if (!lektion) return { ok: false, fehler: "Zu diesem Termin gibt es keine Unterlagen." };
  const text = ankuendigungText(lektionTitel(lektion.name, lektion.thema).titel, datumLang(termin.datum));

  const [{ data: eintraege }, { data: teilnehmende }] = await Promise.all([
    supabase.from("schedule_entry").select("cohort_id, enrolment_id").eq("live_session_id", liveSessionId),
    supabase.rpc("fn_trainer_teilnehmende"),
  ]);
  const kohorteVonEnrolment = new Map((teilnehmende ?? []).map((t) => [t.enrolment_id, t.cohort_id]));
  const kohortenIds = [
    ...new Set(
      (eintraege ?? []).map((e) => e.cohort_id ?? kohorteVonEnrolment.get(e.enrolment_id ?? "") ?? null).filter((x): x is string => !!x)
    ),
  ];
  if (!kohortenIds.length) return { ok: true };
  const { data: kohorten } = await supabase.from("cohort").select("id").in("id", kohortenIds).eq("chat_aktiv", true);

  const seit = new Date(Date.now() - ANKUENDIGUNG_SPERRE_MINUTEN * 60_000).toISOString();
  let fehlgeschlagen = false;
  for (const k of kohorten ?? []) {
    const { data: schon } = await supabase
      .from("chat_nachricht")
      .select("id")
      .eq("cohort_id", k.id)
      .eq("kanal", "ankuendigungen")
      .eq("person_id", trainer.personId)
      .eq("text", text)
      .gte("created_at", seit)
      .limit(1);
    if (schon?.length) continue;
    const { error } = await supabase.from("chat_nachricht").insert({ cohort_id: k.id, kanal: "ankuendigungen", text });
    if (error) fehlgeschlagen = true;
  }
  if (fehlgeschlagen) return { ok: false, fehler: "Die Unterlagen sind da, die Ankündigung im Chat hat aber nicht überall geklappt." };
  return { ok: true };
}
