import Link from "next/link";

import type { Kachel } from "@/lib/trainer-tag";
import { cn } from "@/lib/utils";

import { HAUPTKNOPF, NEBENKNOPF } from "./knopf";

// Kachel auf „Heute“ (SR-81, SR-117): Titel, große Zahl, ein Satz, genau ein
// Knopf. Offen = Hauptknopf, erledigt = Nebenknopf („ansehen“). Jeder Knopf
// führt auf eine eigene Seite (SR-122), auch „Chat“.

const TON: Record<Kachel["ton"], string> = {
  offen: "text-ink",
  fertig: "text-brand",
  achtung: "text-achtung",
  neu: "text-brand",
  ruhig: "text-ink-muted",
};

export function KachelKarte({ kachel, href }: { kachel: Kachel; href: string | null }) {
  const knopf = cn(kachel.fertig ? NEBENKNOPF : HAUPTKNOPF, "w-fit");
  return (
    <section className="flex flex-col gap-2.5 rounded-[20px] bg-brand-tint p-[22px]">
      <h2 className="text-lg font-semibold text-ink">{kachel.titel}</h2>
      <p className={cn("font-heading leading-[1.15]", kachel.zahl.length > 9 ? "text-[28px]" : "text-[40px]", TON[kachel.ton])}>{kachel.zahl}</p>
      <p className="flex-1 text-[15px] text-ink-muted">{kachel.text}</p>
      {kachel.knopf && href && (
        <Link href={href} className={knopf}>
          {kachel.knopf.text}
        </Link>
      )}
    </section>
  );
}
