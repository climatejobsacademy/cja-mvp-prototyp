import { LogOut } from "lucide-react";

import { signOut } from "@/app/(learner)/actions";
import { KohortenChat } from "@/components/chat/kohorten-chat";
import { Wortmarke } from "@/components/nav/app-nav";
import { chatKohortenFuerTrainer } from "@/lib/queries/kohorten-chat";
import { getChatUngelesen, requireCurrentTrainer } from "@/lib/queries/trainer-bereich";
import { getOffeneFreigaben } from "@/lib/queries/trainer-freigaben";

import { TrainerReiter } from "./trainer/reiter";

// Bereich für Trainer:innen (SR-81, Paket G2): eigener schmaler Kopf ohne
// Lernenden-Navigation; mobil zuerst (Werkstatt, Handy). Rollen-Gate in
// requireCurrentTrainer (src/lib/trainer-tag.ts).
export default async function TrainerLayout({ children }: { children: React.ReactNode }) {
  const trainer = await requireCurrentTrainer();
  // Kohorten-Chat (SR-83, PR 3): nur Kohorten mit freigeschaltetem Chat, die die Person moderiert.
  const chatKohorten = await chatKohortenFuerTrainer();
  // SR-117: Zahl neuer Nachrichten am Reiter „Lernende“.
  const { ungelesen } = await getChatUngelesen();
  // SR-67: offene Freigaben dieser Woche am Reiter „Freigaben“.
  const freigaben = (await getOffeneFreigaben()).length;

  return (
    <div className="backend flex min-h-full flex-1 flex-col bg-page">
      <header className="sticky top-0 z-20 border-b border-line bg-white">
        {/* Bis sm stehen die Reiter in einer zweiten Zeile (360 px ohne waagrechtes Scrollen, SR-67). */}
        <div className="mx-auto flex min-h-[60px] max-w-5xl flex-wrap items-center gap-x-3 px-4 md:px-6">
          <Wortmarke href="/trainer" />
          <div className="order-last w-full pb-2 sm:order-none sm:w-auto sm:pb-0">
            <TrainerReiter ungelesen={ungelesen} freigaben={freigaben} />
          </div>
          <span className="flex-1" />
          <span className="hidden truncate text-sm text-ink-muted sm:inline">{trainer.rufname}</span>
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-tint text-sm font-bold text-brand"
          >
            {trainer.rufname.trim().charAt(0).toUpperCase() || "T"}
          </span>
          <form action={signOut}>
            <button
              type="submit"
              className="flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm text-ink-muted outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-brand"
            >
              <LogOut className="size-4" aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">Abmelden</span>
            </button>
          </form>
        </div>
      </header>
      <div className="mx-auto w-full max-w-5xl flex-1 px-4 pt-5 pb-10 md:px-6 md:py-10">{children}</div>
      {chatKohorten.length > 0 && <KohortenChat vorname={trainer.rufname} modus="trainer" kohorten={chatKohorten} />}
    </div>
  );
}
