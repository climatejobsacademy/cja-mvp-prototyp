"use server";

// Prüfungstrainer (SR-118, 0102): Runde starten und Antworten auswerten.
// Ausgewählt, ausgewertet und gespeichert wird in der Datenbank; die Lösung
// kommt erst nach der Antwort. Zählt nicht für Abschlusstest und Kompetenzen.
// Nichts wird geloggt.

import { revalidatePath } from "next/cache";

import { bildPfade, frageAus, PRUEFUNG_BILD_GUELTIGKEIT_SEKUNDEN, type Antwort, type Frage } from "@/lib/pruefung";
import { alsFrageZeile, PRUEFUNGSTRAINER_PFAD } from "@/lib/pruefungstrainer";
import { FACHSPRACHE_BUCKET } from "@/lib/queries/fachsprache";
import { requireCurrentLearner } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";
import { mischen } from "@/lib/wissens-check";

type Fehler = { ok: false; fehler: string; /** Antwort liegt schon in der Datenbank, nur die Rückmeldung fehlt */ gespeichert?: true };

export async function rundeStarten(
  modulId: string | null,
  testHeute: string | null = null
): Promise<{ ok: true; rundeId: string; fragen: Frage[] } | Fehler> {
  await requireCurrentLearner();
  const supabase = await createClient();
  // Simuliertes Datum nie auf Production; zusätzlich gilt es nur mit dem Testschalter der Datenbank.
  const heute = process.env.VERCEL_ENV !== "production" && testHeute && /^\d{4}-\d{2}-\d{2}$/.test(testHeute) ? testHeute : null;
  const { data, error } = await supabase.rpc("fn_pruefungstrainer_runde_starten", { p_modul: modulId, p_heute: heute });
  if (error || !data) {
    return {
      ok: false,
      fehler:
        error?.code === "P0002"
          ? "Gerade gibt es keine Fragen zum Üben. Schau morgen wieder vorbei."
          : "Die Runde ließ sich nicht starten. Bitte versuch es noch einmal.",
    };
  }
  const zeilen = (data.fragen ?? []).map(alsFrageZeile);
  const pfade = bildPfade(zeilen);
  let links = new Map<string, string>();
  if (pfade.length > 0) {
    const { data: signiert } = await supabase.storage.from(FACHSPRACHE_BUCKET).createSignedUrls(pfade, PRUEFUNG_BILD_GUELTIGKEIT_SEKUNDEN);
    links = new Map((signiert ?? []).flatMap((e) => (e.path && e.signedUrl && !e.error ? [[e.path, e.signedUrl] as const] : [])));
  }
  // Reihenfolge der Fragen kommt aus der Datenbank (zuerst zum Wiederholen); nur die Optionen werden gemischt.
  const fragen = zeilen.map((z) => {
    const f = frageAus(z, links);
    return { ...f, optionen: mischen(f.optionen) };
  });
  return { ok: true, rundeId: data.runde_id, fragen };
}

export async function rundeAntworten(
  rundeId: string,
  frageId: string,
  option: number
): Promise<{ ok: true; antwort: Antwort; rundeFertig: boolean } | Fehler> {
  await requireCurrentLearner();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("fn_pruefungstrainer_antworten", { p_runde: rundeId, p_frage: frageId, p_option: option });
  if (error || !data) {
    // Codes aus fn_pruefungstrainer_antworten (0102): 22023 Runde abgeschlossen,
    // 23505 Frage schon beantwortet, P0002 Runde oder Frage nicht gefunden.
    // Die ersten beiden kommen vor, wenn nur unsere Antwort unterwegs verloren ging: Dann geht es weiter.
    if (error?.code === "22023" || error?.code === "23505") {
      return { ok: false, gespeichert: true, fehler: "Deine Antwort ist schon gespeichert. Die Erklärung fehlt hier leider. Mach einfach weiter." };
    }
    const fehler =
      error?.code === "P0002"
        ? "Diese Runde gibt es nicht mehr. Bitte lade die Seite neu."
        : "Deine Antwort ließ sich nicht prüfen. Bitte versuch es noch einmal.";
    return { ok: false, fehler };
  }
  // Stand und „heute geübt“ auf der Seite und auf Home neu laden.
  if (data.runde_fertig) {
    revalidatePath(PRUEFUNGSTRAINER_PFAD);
    revalidatePath("/home");
    revalidatePath("/schedule");
  }
  return {
    ok: true,
    rundeFertig: data.runde_fertig,
    antwort: {
      gewaehlt: option,
      richtig: data.richtig,
      richtigeOption: data.richtige_option,
      erklaerungRichtig: data.erklaerung_richtig,
      erklaerungGewaehlt: data.erklaerung_gewaehlt,
      loesungsweg: data.loesungsweg,
      quelle: data.quelle,
    },
  };
}
