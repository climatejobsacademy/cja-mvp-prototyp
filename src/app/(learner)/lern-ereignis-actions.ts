"use server";

// Evaluation Modul IV (0090–0092, 0103): Sprachtrainer geöffnet, Empfehlung geklickt, Vokabel geöffnet,
// Prüfungstrainer geöffnet (Einstieg).
// Fehler bleiben still und ändern nichts an der Navigation; nichts wird geloggt.

import { lernEreignisPruefen } from "@/lib/lern-ereignis";
import { createClient } from "@/lib/supabase/server";

export async function lernEreignisMelden(roh: unknown): Promise<void> {
  const e = lernEreignisPruefen(roh);
  if (!e) return;
  const supabase = await createClient();
  if (e.art === "vokabel_geoeffnet") {
    await supabase.rpc("fn_lern_ereignis_vokabel", { p_vokabel: e.vokabelId, p_ort: e.ziel });
    return;
  }
  if (e.art === "pruefungstrainer_geoeffnet") {
    await supabase.rpc("fn_lern_ereignis_pruefungstrainer", { p_einstieg: e.ziel });
    return;
  }
  await supabase.rpc("fn_lern_ereignis_melden", {
    p_art: e.art,
    p_lesson: e.art === "empfehlung_geklickt" ? e.lessonId : null,
    p_modul: e.art === "sprachtrainer_geoeffnet" ? e.modulId : null,
    p_ziel: e.ziel,
  });
}
