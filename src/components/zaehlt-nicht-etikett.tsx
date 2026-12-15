import { CircleSlash } from "lucide-react";

import { cn } from "@/lib/utils";

// Kleines Etikett für alles, was nur zum Üben da ist und nicht gewertet wird
// (Übungen, weitere Prüfungsdurchgänge). Ersetzt die Erklärsätze, überall gleich.
export function ZaehltNichtEtikett({ children = "Zählt nicht", className }: { children?: string; className?: string }) {
  return (
    <span className={cn("inline-flex w-fit items-center gap-1.5 rounded-full bg-subtle px-3 py-1 text-sm text-ink-muted", className)}>
      <CircleSlash className="size-4" aria-hidden="true" />
      {children}
    </span>
  );
}
