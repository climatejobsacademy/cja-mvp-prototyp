"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { ChatOeffnenKnopf } from "@/app/(learner)/content/chat-oeffnen-knopf";
import { punktAktiv, type NavGruppe, type NavPunkt } from "@/lib/trainer-navigation";
import { cn } from "@/lib/utils";

// Linke Leiste in „Lernende“ und „Inhalte“ (SR-122, Canvas „Modul IV · Kern“,
// Rahmen4): Gruppen mit Unterpunkten, Zahl am Unterpunkt. Unter md steht sie
// als waagrechte Reihe über dem Inhalt. „Chat“ öffnet das Chat-Fenster.

const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

function Zahl({ punkt }: { punkt: NavPunkt }) {
  if (!punkt.zahl) return null;
  return (
    <span className="min-w-5 rounded-full bg-wartet px-[7px] text-center text-xs leading-5 font-bold text-white">
      {punkt.zahl}
      <span className="sr-only"> {punkt.zahlText}</span>
    </span>
  );
}

function Punkt({ punkt, pfad }: { punkt: NavPunkt; pfad: string }) {
  const an = punktAktiv(pfad, punkt.href);
  const klasse = cn(
    "flex min-h-11 w-full shrink-0 items-center justify-between gap-2 rounded-lg px-2.5 text-left text-[15px] whitespace-nowrap md:whitespace-normal",
    an ? "bg-white font-bold text-brand" : "font-semibold text-ink hover:bg-white/60",
    FOKUS
  );
  if (!punkt.href) {
    return (
      <ChatOeffnenKnopf wunsch={{}} label={punkt.zahl ? `${punkt.text}, ${punkt.zahl} ${punkt.zahlText}` : punkt.text} className={klasse}>
        <span>{punkt.text}</span>
        <Zahl punkt={punkt} />
      </ChatOeffnenKnopf>
    );
  }
  return (
    <Link href={punkt.href} aria-current={an ? "page" : undefined} className={klasse}>
      <span>{punkt.text}</span>
      <Zahl punkt={punkt} />
    </Link>
  );
}

export function BereichLeiste({ name, gruppen }: { name: string; gruppen: NavGruppe[] }) {
  const pfad = usePathname();
  return (
    <nav
      aria-label={`Navigation ${name}`}
      className="-mx-4 flex gap-4 overflow-x-auto bg-brand-tint px-4 py-2 md:mx-0 md:w-[232px] md:shrink-0 md:flex-col md:gap-5 md:self-start md:rounded-2xl md:px-3 md:py-4"
    >
      {gruppen.map((g) => (
        <div key={g.titel} className="flex shrink-0 items-center gap-1 md:flex-col md:items-stretch md:gap-0.5">
          <p className="hidden px-2.5 pb-1.5 text-[11px] font-semibold tracking-[0.06em] text-ink-muted uppercase md:block">{g.titel}</p>
          {g.punkte.map((p) => (
            <Punkt key={p.key} punkt={p} pfad={pfad} />
          ))}
        </div>
      ))}
    </nav>
  );
}
