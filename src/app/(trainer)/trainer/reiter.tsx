"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

// Reiter im Kopf des Trainer-Bereichs (SR-117, SR-67): „Heute“, „Freigaben“
// und „Lernende“; als Zahl offene Freigaben dieser Woche bzw. neue
// Chat-Nachrichten (Stand beim Laden der Seite).
export function TrainerReiter({ ungelesen, freigaben }: { ungelesen: number; freigaben: number }) {
  const pfad = usePathname();
  const reiter = [
    { href: "/trainer", text: "Heute", aktiv: !pfad.startsWith("/trainer/lernende") && !pfad.startsWith("/trainer/freigaben") },
    { href: "/trainer/freigaben", text: "Freigaben", aktiv: pfad.startsWith("/trainer/freigaben"), zahl: freigaben, zahlText: "offene Freigaben" },
    { href: "/trainer/lernende", text: "Lernende", aktiv: pfad.startsWith("/trainer/lernende"), zahl: ungelesen, zahlText: "neue Nachrichten" },
  ];
  return (
    <nav aria-label="Bereiche" className="flex gap-1 sm:ml-4 sm:gap-2">
      {reiter.map((r) => (
        <Link
          key={r.href}
          href={r.href}
          aria-current={r.aktiv ? "page" : undefined}
          className={cn(
            "flex min-h-11 items-center gap-1.5 border-b-[3px] px-2 pt-[3px] text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-brand sm:min-h-[60px] sm:px-3",
            r.aktiv ? "border-brand text-ink" : "border-transparent text-ink-muted hover:text-ink"
          )}
        >
          {r.text}
          {!!r.zahl && (
            <span className="min-w-5 rounded-full bg-wartet px-1.5 text-center text-[11px] leading-5 font-bold text-white">
              {r.zahl}
              <span className="sr-only"> {r.zahlText}</span>
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
