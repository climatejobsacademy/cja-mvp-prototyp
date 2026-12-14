"use server";

// Vokabelklick im Chat (SR-24 Ergänzung C): die Fachwörter des Programms der angemeldeten
// Person, geladen erst beim Öffnen des Chats. Es geht kein Chat-Text an den Server; die
// Markierung passiert nur in der Anzeige im Browser.

import { getVokabelnFuerProgramm } from "@/lib/queries/fachsprache";
import { requireCurrentLearner } from "@/lib/queries/session";
import type { Vokabel } from "@/lib/vokabeln";

export async function vokabelnFuerChat(): Promise<Vokabel[]> {
  const learner = await requireCurrentLearner();
  return getVokabelnFuerProgramm(learner.programmeId);
}
