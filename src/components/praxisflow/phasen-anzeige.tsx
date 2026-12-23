import { ClipboardCheck, Hammer, ListOrdered, Search, Star, UserCheck, type LucideIcon } from "lucide-react";

/** Symbol je Phase im Rückblick am Ende von Kontrollieren (SR-64). */
export const PHASEN_SYMBOL: Record<string, LucideIcon> = {
  informieren: Search,
  planen: ListOrdered,
  entscheiden: UserCheck,
  ausfuehren: Hammer,
  kontrollieren: ClipboardCheck,
  bewerten: Star,
};
