"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { bereichAusPfad, type BereichReiter } from "@/lib/trainer-navigation";
import { cn } from "@/lib/utils";

// Bereiche oben im Trainer-Bereich (SR-122): „Heute“, „Lernende“ und, mit
// Praxistag, „Inhalte“. Die Zahl an „Lernende“ fasst offene Freigaben und
// neue Nachrichten zusammen (Stand beim Laden der Seite).
export function TrainerReiter({ reiter }: { reiter: BereichReiter[] }) {
  const aktiv = bereichAusPfad(usePathname());
  return (
    <nav aria-label="Bereiche" className="flex gap-1">
      {reiter.map((r) => {
        const an = r.key === aktiv;
        return (
          <Link
            key={r.key}
            href={r.href}
            aria-current={an ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-2 border-b-[3px] px-2 pt-[3px] text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-brand sm:min-h-[68px] sm:px-4",
              an ? "border-brand font-bold text-brand" : "border-transparent font-semibold text-ink hover:text-brand"
            )}
          >
            {r.text}
            {r.zahl > 0 && (
              <span className="min-w-5 rounded-full bg-wartet px-[7px] text-center text-xs leading-5 font-bold text-white">
                {r.zahl}
                <span className="sr-only">: {r.zahlText}</span>
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
