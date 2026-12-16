"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

// Reiter im Kopf des Trainer-Bereichs (SR-117): „Heute“ und „Lernende“; am
// Reiter „Lernende“ die Zahl neuer Chat-Nachrichten (Stand beim Laden der Seite).
export function TrainerReiter({ ungelesen }: { ungelesen: number }) {
  const pfad = usePathname();
  const reiter = [
    { href: "/trainer", text: "Heute", aktiv: !pfad.startsWith("/trainer/lernende") },
    { href: "/trainer/lernende", text: "Lernende", aktiv: pfad.startsWith("/trainer/lernende"), zahl: ungelesen },
  ];
  return (
    <nav aria-label="Bereiche" className="flex gap-1">
      {reiter.map((r) => (
        <Link
          key={r.href}
          href={r.href}
          aria-current={r.aktiv ? "page" : undefined}
          className={cn(
            "flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-brand",
            r.aktiv ? "bg-brand-tint text-brand" : "text-ink-muted hover:text-ink"
          )}
        >
          {r.text}
          {!!r.zahl && (
            <span className="rounded-full bg-brand px-1.5 text-[11px] leading-5 font-bold text-white">
              {r.zahl}
              <span className="sr-only"> neue Nachrichten</span>
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
