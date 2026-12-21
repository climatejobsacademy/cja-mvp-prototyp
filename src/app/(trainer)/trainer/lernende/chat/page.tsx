import { KohortenChat } from "@/components/chat/kohorten-chat";
import { chatKohortenFuerTrainer } from "@/lib/queries/kohorten-chat";
import { requireCurrentTrainer } from "@/lib/queries/trainer-bereich";

import { SeitenKopf } from "../../seiten-kopf";

// Lernende › Kommunikation › Chat (SR-117, SR-122; 18.12.2026): der
// Kohorten-Chat (SR-83) als eigene Seite statt Fenster. Auswahl der eigenen
// Kohorten mit freigeschaltetem Chat.

export default async function ChatSeite() {
  const [trainer, kohorten] = await Promise.all([requireCurrentTrainer(), chatKohortenFuerTrainer()]);
  return (
    <div className="flex flex-col gap-5">
      <SeitenKopf titel="Chat" hinweis="Kommunikation" />
      {kohorten.length === 0 ? (
        <p className="rounded-2xl bg-brand-tint p-5 text-[15px] text-ink-muted">Der Chat ist für deine Kohorten noch nicht freigeschaltet.</p>
      ) : (
        <KohortenChat vorname={trainer.rufname} modus="trainer" kohorten={kohorten} eingebettet />
      )}
    </div>
  );
}
