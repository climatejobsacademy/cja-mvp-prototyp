import { Inbox } from "lucide-react";

import { cn } from "@/lib/utils";

// Leerer Bereich: Symbol und eine kurze Zeile statt eines Satzes.
export function LeerHinweis({ children, className }: { children: string; className?: string }) {
  return (
    <p className={cn("flex items-center gap-2 text-sm text-ink-muted", className)}>
      <Inbox className="size-4 shrink-0" aria-hidden="true" />
      {children}
    </p>
  );
}
