import Link from "next/link";

import { ChatOeffnenKnopf } from "@/app/(learner)/content/chat-oeffnen-knopf";
import type { Kachel } from "@/lib/trainer-tag";
import { cn } from "@/lib/utils";

// Kachel auf „Heute“ (SR-81, SR-117): Titel, große Zahl, ein Satz, genau ein
// Knopf. Offen = grüner Hauptknopf, erledigt = weißer Knopf („ansehen“).
// Ziel „chat“ öffnet das Chat-Fenster (KohortenChat im Layout) statt einer Seite.

const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

const TON: Record<Kachel["ton"], string> = {
  offen: "text-ink",
  fertig: "text-progress",
  achtung: "text-coral-text",
  ruhig: "text-ink-muted",
};

export function KachelKarte({ kachel, href }: { kachel: Kachel; href: string | null }) {
  const knopf = cn(
    "mt-1 inline-flex min-h-11 items-center justify-center rounded-full px-5 text-sm font-semibold",
    kachel.fertig ? "border border-line bg-white text-ink hover:bg-subtle" : "bg-primary text-primary-foreground hover:bg-primary/90",
    FOKUS
  );
  return (
    <section className="flex flex-col gap-2 rounded-karte border border-line bg-white p-5">
      <h2 className="text-base font-semibold text-ink">{kachel.titel}</h2>
      <p className={cn("font-heading leading-tight", kachel.zahl.length > 9 ? "text-2xl" : "text-4xl", TON[kachel.ton])}>{kachel.zahl}</p>
      <p className="flex-1 text-sm text-ink-muted">{kachel.text}</p>
      {kachel.knopf?.ziel === "chat" ? (
        <ChatOeffnenKnopf wunsch={{}} label={kachel.knopf.text} className={knopf}>
          {kachel.knopf.text}
        </ChatOeffnenKnopf>
      ) : (
        kachel.knopf &&
        href && (
          <Link href={href} className={knopf}>
            {kachel.knopf.text}
          </Link>
        )
      )}
    </section>
  );
}
