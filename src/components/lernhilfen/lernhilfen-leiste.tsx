"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dumbbell, Megaphone, MessageCircle } from "lucide-react";

import { useChatHinweis } from "@/components/lernhilfen/chat-hinweis-kontext";
import { CHAT_OEFFNEN_EREIGNIS } from "@/lib/kohorten-chat";
import { badgeZahl, chatLabel, zeigtLeiste } from "@/lib/lernhilfen";
import { cn } from "@/lib/utils";

// Lernhilfen-Leiste (SR-107): auf Home, Stundenplan, Kompetenzen und Programm
// eine schwebende weiße Pill-Leiste, mobil mittig über der unteren Navigation,
// am Desktop unten rechts. Links „Wörter üben“ (immer gleich, ohne Zahl),
// rechts der Chat in drei Zuständen (ruhig, ungelesene Nachrichten, neue
// Ankündigung). Sie ersetzt auf diesen Seiten den runden Chat-Knopf; auf allen
// anderen Seiten bleibt er. Der Abstandhalter sorgt dafür, dass der letzte
// Inhalt über die Leiste hinaus scrollbar ist. Es wird nicht erfasst, wer tippt.

const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

export function LernhilfenLeiste({ woerterHref, chat }: { woerterHref: string | null; chat: boolean }) {
  const pathname = usePathname();
  const hinweis = useChatHinweis() ?? { art: "ruhig" as const };

  if (!zeigtLeiste(pathname) || (!woerterHref && !chat)) return null;

  function chatOeffnen() {
    const detail = hinweis.art === "ankuendigung" ? { kanal: "ankuendigungen" } : {};
    window.dispatchEvent(new CustomEvent(CHAT_OEFFNEN_EREIGNIS, { detail }));
  }

  return (
    <>
      <div aria-hidden="true" className="h-14 shrink-0 md:h-8" />
      <div
        role="group"
        aria-label="Lernhilfen"
        className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full border border-line bg-white p-1.5 shadow-card md:right-8 md:bottom-8 md:left-auto md:translate-x-0"
      >
        {woerterHref && (
          <Link
            href={woerterHref}
            className={cn(
              "inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-4 text-[15px] font-bold whitespace-nowrap text-ink hover:bg-subtle",
              FOKUS
            )}
          >
            <Dumbbell className="size-5" aria-hidden="true" />
            Wörter üben
          </Link>
        )}

        {chat &&
          (hinweis.art === "ankuendigung" ? (
            <button
              type="button"
              data-lernhilfen-chat
              onClick={chatOeffnen}
              aria-label={chatLabel(hinweis)}
              className={cn(
                "inline-flex min-h-11 max-w-[11rem] items-center gap-2 rounded-full bg-brand pr-2 pl-3 text-sm font-semibold text-white",
                FOKUS
              )}
            >
              <Megaphone className="size-5 shrink-0" aria-hidden="true" />
              <span aria-hidden="true" className="truncate">
                {hinweis.vorname ? `Neu von ${hinweis.vorname}` : "Neue Ankündigung"}
              </span>
              <span
                aria-hidden="true"
                className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-white px-1.5 text-xs font-bold text-brand"
              >
                {badgeZahl(hinweis.anzahl)}
              </span>
            </button>
          ) : (
            <button
              type="button"
              data-lernhilfen-chat
              onClick={chatOeffnen}
              aria-label={chatLabel(hinweis)}
              className={cn("relative flex size-11 items-center justify-center rounded-full text-brand hover:bg-brand-tint", FOKUS)}
            >
              <MessageCircle className="size-6" aria-hidden="true" />
              {hinweis.art === "nachrichten" && (
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-brand px-1 text-[11px] font-bold text-white"
                >
                  {badgeZahl(hinweis.anzahl)}
                </span>
              )}
            </button>
          ))}
      </div>
    </>
  );
}
