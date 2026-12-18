import { redirect } from "next/navigation";

import { TRAINER_PFADE } from "@/lib/trainer-navigation";

// SR-122: der Bereich öffnet mit seinem ersten Unterpunkt.
export default function Bereich() {
  redirect(TRAINER_PFADE.anwesenheit);
}
