"use server";

// „geöffnet“ für Videos und Links (Lektionslayout, 0085). Dateien merkt der
// Route Handler beim Öffnen. Fehler ändern nichts am Öffnen; nichts wird geloggt.

import { revalidatePath } from "next/cache";

import { requireCurrentLearner } from "@/lib/queries/session";
import { createClient } from "@/lib/supabase/server";

export async function materialGeoeffnet(lessonId: string, resourceId: string): Promise<void> {
  await requireCurrentLearner();
  const supabase = await createClient();
  const { error } = await supabase.rpc("fn_material_geoeffnet", { p_resource: resourceId });
  if (!error) revalidatePath(`/content/${lessonId}`);
}
