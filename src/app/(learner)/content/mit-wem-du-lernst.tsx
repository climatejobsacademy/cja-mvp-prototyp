import { ChevronRight, Megaphone, MessageCircle } from "lucide-react";

import { PersonAvatar } from "@/components/person-avatar";
import { anfang } from "@/lib/kohorten-chat";
import { avatarReiheLabel, KOHORTE_AVATARE_MAX, kohortenAnzahlText } from "@/lib/kohorte";
import type { KohortenMitglied } from "@/lib/queries/kohorte";
import type { ChatKarte } from "@/lib/queries/kohorten-chat";
import type { TrainerAnzeige } from "@/lib/queries/trainer";
import { cn } from "@/lib/utils";

import { ChatOeffnenKnopf } from "./chat-oeffnen-knopf";

// Programmseite (SR-112, SR-113; löst "Deine Kohorte" und "Deine
// Ansprechpersonen" ab): eine Karte "Mit wem du lernst" mit der eigenen
// Gruppe und den Trainer:innen. Mitglieder kommen aus fn_meine_kohorte()
// (SR-30, 0034: gleiche Kohorte und Organisation, aktive Einschreibungen),
// Trainer:innen aus fn_meine_trainer() (0030), nur mit Vorname. Fotos nur,
// wenn die Person selbst eins hochgeladen hat. Ist der Kohorten-Chat an
// (SR-113), zeigt die Gruppe genau einen Einstieg: eine neue Nachricht zum
// Beantworten oder das Feld "Gespräch starten"; bei den Trainer:innen eine
// ungelesene Ankündigung. Keine Kanalnamen und keine Zahlen auf der Karte.

const KLEIN = "text-xs font-semibold tracking-[0.08em] text-ink-subtle uppercase";
const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

function Gruppe({ kohortenName, mitglieder }: { kohortenName: string; mitglieder: KohortenMitglied[] }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <ul aria-hidden="true" className="flex">
          {mitglieder.slice(0, KOHORTE_AVATARE_MAX).map((m) => (
            <li key={m.personId} className="-mr-2">
              <PersonAvatar
                name={m.anzeigename}
                fotoUrl={m.fotoUrl}
                className="size-10 border-[3px] border-brand-tint"
                fallbackClassName="bg-white text-sm"
              />
            </li>
          ))}
          {mitglieder.length > KOHORTE_AVATARE_MAX && (
            <li className="-mr-2 flex size-10 items-center justify-center rounded-full border-[3px] border-brand-tint bg-white text-[13px] font-bold">
              +{mitglieder.length - KOHORTE_AVATARE_MAX}
            </li>
          )}
        </ul>
        <p className="pl-2 text-sm font-semibold">
          {kohortenAnzahlText(mitglieder.length)} · {kohortenName}
          <span className="sr-only">. Dabei: {avatarReiheLabel(mitglieder.map((m) => m.anzeigename))}</span>
        </p>
      </div>
      <details className="group/liste">
        <summary
          className={cn(
            "inline-flex min-h-11 w-fit cursor-pointer items-center rounded-sm text-sm font-semibold text-ink marker:content-none hover:text-brand [&::-webkit-details-marker]:hidden",
            FOKUS
          )}
        >
          <span className="group-open/liste:hidden">Alle Namen anzeigen</span>
          <span className="hidden group-open/liste:inline">Namen ausblenden</span>
        </summary>
        <ul className="mt-1 grid gap-3 sm:grid-cols-2">
          {mitglieder.map((m) => (
            <li key={m.personId} className="flex items-center gap-3">
              <PersonAvatar name={m.anzeigename} fotoUrl={m.fotoUrl} className="size-9" fallbackClassName="bg-subtle text-sm" />
              <span className="min-w-0 truncate text-[15px] font-medium">{m.anzeigename}</span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

export function MitWemDuLernst({
  kohortenName,
  mitglieder,
  trainer,
  chat,
}: {
  kohortenName: string;
  /** Andere Lernende der eigenen Kohorte (ohne die eigene Person) */
  mitglieder: KohortenMitglied[];
  trainer: TrainerAnzeige[];
  /** null = Kohorten-Chat für die Kohorte aus */
  chat: ChatKarte | null;
}) {
  const foto = new Map<string, string | null>([
    ...mitglieder.map((m) => [m.personId, m.fotoUrl] as const),
    ...trainer.map((t) => [t.personId, t.fotoUrl] as const),
  ]);
  // Einstiege zum Schreiben nur mit Schreibrecht (z. B. nicht nach Ende der Einschreibung).
  const schreiben = chat?.darfSchreiben === true;
  const neu = schreiben ? (chat?.neu ?? null) : null;
  const ankuendigung = chat?.ankuendigung ?? null;
  const ankuendigungVon = ankuendigung
    ? (trainer.find((t) => t.personId === ankuendigung.personId)?.rufname ?? ankuendigung.name?.split(" ")[0] ?? "Ankündigung")
    : null;

  return (
    // Frischer Look (Produkt-Lead 11.12.2026): Gruppe auf hellem Lila, Symbol wie der Chat-Knopf der Lernhilfen-Leiste.
    <section
      aria-labelledby="mit-wem-titel"
      className={cn(
        "grid overflow-hidden rounded-karte bg-card text-ink shadow-card",
        trainer.length > 0 && "md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
      )}
    >
      <div className="flex min-w-0 flex-col gap-4 bg-brand-tint p-5 md:p-7">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-lernhilfe-chat text-white">
            <MessageCircle className="size-[22px]" />
          </span>
          <h2 id="mit-wem-titel" className="text-xl font-bold">
            Mit wem du lernst
          </h2>
        </div>
        <h3 className={cn(KLEIN, "text-ink-muted")}>Deine Gruppe</h3>
        {mitglieder.length === 0 ? (
          <p className="text-[15px]">Du bist als Erste:r in {kohortenName}. Die anderen siehst du hier, sobald sie dabei sind.</p>
        ) : (
          <>
            {chat && neu && (
              <ChatOeffnenKnopf
                wunsch={{
                  kanal: "treffpunkt",
                  nachrichtId: neu.id,
                  antworten: true,
                }}
                label={`Neu im Chat. ${neu.name ?? "Jemand"}, ${neu.vor}: ${anfang(neu.text, 160)}. Antworten.`}
                className={cn("flex w-full flex-col gap-2.5 rounded-zeile bg-white p-4 text-left hover:bg-white/80", FOKUS)}
              >
                <span className="flex items-center gap-1.5 text-xs font-bold text-brand">
                  <MessageCircle className="size-4" />
                  Neu im Chat
                </span>
                <span className="flex items-center gap-2.5">
                  <PersonAvatar
                    name={neu.name ?? "?"}
                    fotoUrl={neu.personId ? (foto.get(neu.personId) ?? null) : null}
                    className="size-8"
                    fallbackClassName="bg-brand-tint text-[13px]"
                  />
                  <span className="text-[15px] font-semibold">{neu.name ?? "Jemand"}</span>
                  <span className="text-[13px] text-ink-muted">{neu.vor}</span>
                </span>
                <span className="line-clamp-2 text-[15px] break-words">{neu.text}</span>
                <span className="flex items-center gap-0.5 self-end text-sm font-semibold text-brand">
                  Antworten
                  <ChevronRight className="size-4" />
                </span>
              </ChatOeffnenKnopf>
            )}
            {schreiben && !neu && (
              <div className="flex flex-col gap-2.5">
                <p className="text-[15px]">Etwas unklar? Starte ein Gespräch mit deiner Gruppe.</p>
                <ChatOeffnenKnopf
                  wunsch={{ kanal: "treffpunkt", schreiben: true }}
                  label="Gespräch starten. Öffnet den Chat."
                  className={cn(
                    "flex h-[52px] w-full items-center gap-3 rounded-full bg-white pr-1.5 pl-5 text-left hover:bg-white/80",
                    FOKUS
                  )}
                >
                  <span className="min-w-0 flex-1 truncate text-[15px] text-ink-muted">Schreib deiner Gruppe …</span>
                  <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                    <MessageCircle className="size-5" />
                  </span>
                </ChatOeffnenKnopf>
              </div>
            )}
            <Gruppe kohortenName={kohortenName} mitglieder={mitglieder} />
          </>
        )}
      </div>

      {trainer.length > 0 && (
        <div className="flex min-w-0 flex-col gap-4 border-t border-line p-5 md:border-t-0 md:p-7">
          <h3 className={KLEIN}>Deine Trainer:innen</h3>
          <ul className="flex flex-col gap-3">
            {trainer.map((t) => (
              <li key={t.personId} className="flex items-center gap-3">
                <PersonAvatar name={t.rufname} fotoUrl={t.fotoUrl} className="size-10" fallbackClassName="bg-subtle text-sm" />
                <span className="min-w-0 truncate text-[15px] font-semibold">{t.rufname}</span>
              </li>
            ))}
          </ul>
          {chat && ankuendigung && (
            <ChatOeffnenKnopf
              wunsch={{ kanal: "ankuendigungen", nachrichtId: ankuendigung.id }}
              label={`Ankündigung von ${ankuendigungVon}: ${anfang(ankuendigung.text, 160)}. Lesen.`}
              className={cn(
                "flex min-h-11 w-full items-center gap-2.5 rounded-zeile bg-subtle px-3 py-2 text-left hover:bg-subtle/70",
                FOKUS
              )}
            >
              <Megaphone className="size-4 shrink-0 text-brand" />
              <span className="min-w-0 flex-1 truncate text-sm">
                <span className="font-semibold">{ankuendigungVon}:</span> {ankuendigung.text}
              </span>
              <span className="shrink-0 text-sm font-semibold text-brand">Lesen</span>
            </ChatOeffnenKnopf>
          )}
        </div>
      )}
    </section>
  );
}
