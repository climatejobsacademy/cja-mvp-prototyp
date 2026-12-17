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
/** „Sandra Ott“ → „SO“, ein Wort → erster Buchstabe. */
function kuerzel(name: string): string {
  const teile = name.trim().split(/\s+/).filter(Boolean);
  const k = teile.length > 1 ? teile[0][0] + teile[teile.length - 1][0] : (teile[0]?.[0] ?? "T");
  return k.toUpperCase();
}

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
        {/* Canvas „kleinster Zuschnitt“: volle Breite, 68 px hoch. Bis sm stehen die Reiter in einer zweiten Zeile (360 px ohne waagrechtes Scrollen, SR-67). */}
        <div className="flex min-h-[68px] flex-wrap items-center gap-x-3 px-4 sm:gap-x-6 md:px-6">
          <Wortmarke href="/trainer" />
          <div className="order-last w-full pb-2 sm:order-none sm:w-auto sm:pb-0">
            <TrainerReiter ungelesen={ungelesen} freigaben={freigaben} />
          </div>
          <span className="flex-1" />
          <span className="hidden min-w-0 text-right sm:block">
            <span className="block truncate text-sm font-bold text-ink">{trainer.rufname}</span>
            <span className="block text-xs text-ink-muted">{trainer.istAdmin ? "AfCJ admin" : "Trainer:in"}</span>
          </span>
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[13px] font-bold text-brand"
          >
            {kuerzel(trainer.name || trainer.rufname)}
          </span>
          <form action={signOut}>
            <button
              type="submit"
              className="flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm text-ink-muted outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-brand"
            >
              <LogOut className="size-4" aria-hidden="true" />
              <span className="sr-only">Abmelden</span>
            </button>
          </form>
        </div>
      </header>
      <div className="mx-auto w-full max-w-[1280px] flex-1 px-4 pt-5 pb-10 md:px-9 md:pt-7">{children}</div>
      {chatKohorten.length > 0 && <KohortenChat vorname={trainer.rufname} modus="trainer" kohorten={chatKohorten} />}
    </div>
  );
}
