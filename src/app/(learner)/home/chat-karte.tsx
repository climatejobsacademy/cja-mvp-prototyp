"use client";

import { ArrowRight, Coffee, Megaphone, MessageCircle, Pin } from "lucide-react";

import { zeitpunktKurzInBerlin } from "@/lib/date";
import { anfang, CHAT_OEFFNEN_EREIGNIS } from "@/lib/kohorten-chat";
import type { ChatHomeKarte } from "@/lib/queries/kohorten-chat";

// Home-Karte zum Kohorten-Chat (SR-106, Entscheidung Produkt-Lead 2026-12-03):
// steht unter "Dein Tag", auch am freien Tag. Zeigt die angeheftete bzw.
// neueste Ankündigung (gekürzt) und die Zahl neuer Nachrichten im Treffpunkt;
// ohne beides nur ein kurzer Einstieg. Der Knopf öffnet das Chat-Fenster aus
// dem Layout über ein Ereignis am window. Ohne freigeschalteten Chat liefert
// getChatHomeKarte null, dann rendert die Seite die Karte nicht.

const KNOPF =
  "inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-brand px-5 text-[15px] font-bold text-white outline-none transition-[filter] duration-150 hover:brightness-110 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 motion-reduce:transition-none";

export function ChatKarte({ karte }: { karte: ChatHomeKarte }) {
  const { ankuendigung, neuImTreffpunkt } = karte;
  const oeffnen = (kanal?: "ankuendigungen" | "treffpunkt") =>
    window.dispatchEvent(new CustomEvent(CHAT_OEFFNEN_EREIGNIS, { detail: { kanal } }));

  return (
    <section aria-labelledby="chat-karte-titel" className="flex flex-col gap-4 rounded-karte bg-card p-5 text-ink shadow-card md:p-6">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="flex size-10 flex-none items-center justify-center rounded-full bg-brand-tint text-brand">
          <MessageCircle className="size-5" />
        </span>
        <h2 id="chat-karte-titel" className="text-lg font-bold">
          Chat deiner Kohorte
        </h2>
      </div>

      {ankuendigung && (
        <button
          type="button"
          onClick={() => oeffnen("ankuendigungen")}
          className="flex flex-col gap-1 rounded-zeile bg-brand-tint/60 px-4 py-3 text-left outline-none hover:bg-brand-tint focus-visible:ring-2 focus-visible:ring-brand"
        >
          <span className="flex items-center gap-1.5 text-xs font-semibold text-brand">
            {ankuendigung.angeheftet ? (
              <Pin className="size-3.5" aria-hidden="true" />
            ) : (
              <Megaphone className="size-3.5" aria-hidden="true" />
            )}
            {ankuendigung.angeheftet ? "Angeheftete Ankündigung" : "Neueste Ankündigung"}
            <span className="font-normal text-ink-muted">· {zeitpunktKurzInBerlin(ankuendigung.zeit)}</span>
          </span>
          <span className="line-clamp-3 text-[15px] leading-snug">
            {ankuendigung.name && <span className="font-semibold">{ankuendigung.name}: </span>}
            {anfang(ankuendigung.text, 180)}
          </span>
        </button>
      )}

      {neuImTreffpunkt > 0 ? (
        <button
          type="button"
          onClick={() => oeffnen("treffpunkt")}
          className="flex items-center gap-3 rounded-zeile px-1 py-1 text-left text-[15px] outline-none hover:text-brand focus-visible:ring-2 focus-visible:ring-brand"
        >
          <span
            aria-hidden="true"
            className="flex size-8 flex-none items-center justify-center rounded-full bg-praxis-tint text-praxis-text"
          >
            <Coffee className="size-4" />
          </span>
          <span className="flex-1">
            <b>{neuImTreffpunkt > 99 ? "99+" : neuImTreffpunkt}</b> {neuImTreffpunkt === 1 ? "neue Nachricht" : "neue Nachrichten"} im
            Treffpunkt
          </span>
          <ArrowRight className="size-4 flex-none" aria-hidden="true" />
        </button>
      ) : (
        !ankuendigung && <p className="text-[15px] text-ink-muted">Frag nach, teile Tipps und tausch dich mit deiner Kohorte aus.</p>
      )}

      <button type="button" onClick={() => oeffnen()} className={KNOPF}>
        Chat öffnen <ArrowRight className="size-4" aria-hidden="true" />
      </button>
    </section>
  );
}
