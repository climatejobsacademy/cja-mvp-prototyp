import { MessageCircle } from "lucide-react";

import { ChatOeffnenKnopf } from "@/app/(learner)/content/chat-oeffnen-knopf";
import { PageHeader } from "@/components/page-header";
import { heuteInBerlin, jetztInBerlin } from "@/lib/date";
import { chatKohortenFuerTrainer } from "@/lib/queries/kohorten-chat";
import { getChatUngelesen, getSelbstlernen, requireCurrentTrainer, type SelbstlernKohorte } from "@/lib/queries/trainer-bereich";
import { parseNowParameter } from "@/lib/stundenplan";
import { kohortenKennzahlen, selbstlernZeile } from "@/lib/trainer-lernende";
import { cn } from "@/lib/utils";

// Trainer:innen „Lernende“ (SR-117): Selbstlernen & Prüfungen je Kohorte
// (drei Kennzahlen, je Person eine Zeile) und der Kohorten-Chat. Nur lesen;
// Zahlen aus fn_trainer_selbstlernen (0099), Namen aus fn_trainer_teilnehmende.

const KNOPF =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

function Kennzahl({ zahl, text, achtung }: { zahl: string; text: string; achtung?: boolean }) {
  return (
    <div className="rounded-karte border border-line bg-white p-4">
      <p className={cn("font-heading text-3xl leading-tight", achtung ? "text-coral-text" : "text-ink")}>{zahl}</p>
      <p className="mt-1 text-sm text-ink-muted">{text}</p>
    </div>
  );
}

function KohorteSelbstlernen({ kohorte, heute }: { kohorte: SelbstlernKohorte; heute: string }) {
  const k = kohortenKennzahlen(kohorte.staende, heute);
  const zeilen = kohorte.staende.map((s) => selbstlernZeile(s, heute));
  return (
    <section aria-labelledby={`kohorte-${kohorte.id}`} className="flex flex-col gap-4">
      <h2 id={`kohorte-${kohorte.id}`} className="text-lg font-semibold text-ink">
        {kohorte.name}
      </h2>
      <div className="grid gap-3 sm:grid-cols-3">
        <Kennzahl
          zahl={`Ø ${k.lektionenSchnitt}`}
          text={`von ${k.lektionenGeplant} Lektionen fertig pro Lernende:r (bis heute dran)`}
        />
        <Kennzahl zahl={`${k.woerterGeuebt} von ${k.gesamt}`} text="haben in den letzten 7 Tagen Wörter geübt" />
        <Kennzahl
          zahl={String(k.inaktiv)}
          text={k.inaktiv === 1 ? "Lernende:r seit 5 Tagen oder länger nicht aktiv" : "Lernende seit 5 Tagen oder länger nicht aktiv"}
          achtung={k.inaktiv > 0}
        />
      </div>
      <div className="overflow-x-auto rounded-karte border border-line bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <caption className="sr-only">Selbstlernen und Prüfungen in {kohorte.name}, {k.gesamt} Lernende</caption>
          <thead className="border-b border-line text-xs text-ink-muted">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">Name</th>
              <th scope="col" className="px-4 py-3 font-semibold">Lektionen fertig</th>
              <th scope="col" className="px-4 py-3 font-semibold">Prüfungsfragen</th>
              <th scope="col" className="px-4 py-3 font-semibold">Wörter geübt (7 Tage)</th>
              <th scope="col" className="px-4 py-3 font-semibold">Zuletzt aktiv</th>
              <th scope="col" className="px-4 py-3 font-semibold">Hinweis</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {zeilen.map((z) => (
              <tr key={z.personId}>
                <th scope="row" className="px-4 py-3 font-semibold text-ink">{z.name}</th>
                <td className="px-4 py-3 text-ink">{z.lektionen}</td>
                <td className="px-4 py-3 text-ink">{z.pruefungen}</td>
                <td className="px-4 py-3 text-ink">{z.woerter}</td>
                <td className="px-4 py-3 text-ink">{z.zuletzt}</td>
                <td className="px-4 py-3">
                  {z.hinweis === "inaktiv" ? (
                    <span className="font-semibold text-coral-text">Länger nicht aktiv</span>
                  ) : z.hinweis === "alle-lektionen" ? (
                    <span className="font-semibold text-progress">Alle Lektionen</span>
                  ) : (
                    <span className="text-ink-muted" aria-label="kein Hinweis">–</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default async function TrainerLernende({ searchParams }: { searchParams: Promise<{ now?: string }> }) {
  await requireCurrentTrainer();
  const { now } = await searchParams;
  // ?now nur außerhalb von Production (wie „Heute“).
  const simuliert = process.env.VERCEL_ENV !== "production" ? parseNowParameter(now) : null;
  const heute = (simuliert ?? jetztInBerlin()).slice(0, 10) || heuteInBerlin();

  const chatKohorten = await chatKohortenFuerTrainer();
  const [kohorten, chat] = await Promise.all([getSelbstlernen(heute), getChatUngelesen(chatKohorten)]);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Lernende" />

      <section aria-labelledby="selbstlernen-titel" className="flex flex-col gap-6">
        <div>
          <h2 id="selbstlernen-titel" className="font-heading text-2xl text-ink">
            Selbstlernen &amp; Prüfungen
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Wie die Lernenden deiner Kohorten das Selbstlernen nutzen. Du siehst nur Zahlen, keine Antworten.
          </p>
        </div>
        {kohorten === null ? (
          <p role="alert" className="rounded-karte bg-subtle p-5 text-sm text-ink-muted">
            Die Zahlen zum Selbstlernen konnten gerade nicht geladen werden. Bitte lade die Seite gleich noch einmal.
          </p>
        ) : kohorten.length === 0 ? (
          <p className="rounded-karte bg-subtle p-5 text-sm text-ink-muted">
            Sobald du einen Termin in einer Kohorte hast, siehst du hier ihre Lernenden.
          </p>
        ) : (
          kohorten.map((k) => <KohorteSelbstlernen key={k.id} kohorte={k} heute={heute} />)
        )}
      </section>

      <section id="chat" aria-labelledby="chat-titel" className="flex flex-col gap-3 rounded-karte bg-brand-tint p-5">
        <h2 id="chat-titel" className="font-heading text-2xl text-ink">
          Chat
        </h2>
        {chat.kohorten === 0 ? (
          <p className="text-sm text-ink-muted">Der Chat ist für deine Kohorten noch nicht freigeschaltet.</p>
        ) : (
          <>
            <p className="text-sm text-ink">
              {chat.ungelesen === 0
                ? "Keine neuen Nachrichten."
                : chat.ungelesen === 1
                  ? "1 neue Nachricht im Kohorten-Chat."
                  : `${chat.ungelesen} neue Nachrichten im Kohorten-Chat.`}
            </p>
            <ChatOeffnenKnopf wunsch={{}} label="Chat öffnen" className={cn(KNOPF, "w-fit")}>
              <MessageCircle className="size-4" aria-hidden="true" />
              Chat öffnen
            </ChatOeffnenKnopf>
          </>
        )}
      </section>
    </div>
  );
}
