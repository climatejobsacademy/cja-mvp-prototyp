import { datumLang } from "@/lib/date";
import type { LiveTermin } from "@/lib/queries/trainer-bereich";
import { bestaetigtZaehlen, type TerminZustand } from "@/lib/trainer-tag";
import { ankuendigungText } from "@/lib/trainer-unterlagen";
import { cn } from "@/lib/utils";

import { AnwesenheitListe } from "./anwesenheit-liste";
import { UnterlagenBereich } from "./unterlagen-bereich";

// Karten zu Live-Terminen (SR-81), geteilt von „Heute“ und den Seiten
// „Allgemein › Anwesenheit“ und „Theorie › Unterlagen“ (SR-122).

export const zeit = (t: string | null) => (t ? t.slice(0, 5) : null);

export function ZustandsMarke({ zustand }: { zustand: TerminZustand }) {
  if (zustand !== "jetzt") return null;
  return (
    <span className="rounded-full bg-lime px-2 py-0.5 text-xs font-semibold text-on-lime shadow-glow-charge-sm">jetzt</span>
  );
}

/** Kopf einer Termin-Karte (Canvas): „08:00 – 12:00 · Live“, Titel, rechts ein Etikett. */
function TerminKopf({
  termin,
  zustand,
  vorsatz = "",
  children,
}: {
  termin: LiveTermin;
  zustand?: TerminZustand;
  vorsatz?: string;
  children?: React.ReactNode;
}) {
  const info = [termin.kohorten.join(", "), termin.eigener ? "dein Termin" : null].filter(Boolean).join(" · ");
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-brand">
          {zeit(termin.start)} – {zeit(termin.ende)} · Live
          {zustand && <ZustandsMarke zustand={zustand} />}
        </p>
        <h2 className="mt-0.5 text-xl leading-snug font-semibold text-ink">
          {vorsatz}
          {termin.titel}
        </h2>
        {termin.thema && <p className="text-sm text-ink-muted">{termin.thema}</p>}
        {info && <p className="mt-0.5 text-sm text-ink-muted">{info}</p>}
      </div>
      {children}
    </div>
  );
}

export function LiveKarte({ termin, zustand }: { termin: LiveTermin; zustand: TerminZustand }) {
  const { bestaetigt, gesamt } = bestaetigtZaehlen(termin.teilnehmende.map((t) => t.anwesenheit));
  return (
    <section
      id={`termin-${termin.id}`}
      aria-label={`Live-Unterricht ${termin.titel}, ${zeit(termin.start)} bis ${zeit(termin.ende)} Uhr`}
      className={cn("scroll-mt-4 rounded-2xl bg-brand-tint p-4 md:p-5", zustand === "jetzt" && "ring-2 ring-lime")}
    >
      <TerminKopf termin={termin} zustand={zustand}>
        <span className={cn("shrink-0 rounded-full bg-white px-3 py-1.5 text-sm font-bold whitespace-nowrap", bestaetigt === gesamt ? "text-brand" : "text-ink")}>
          {bestaetigt} von {gesamt} bestätigt
        </span>
      </TerminKopf>
      <AnwesenheitListe liveSessionId={termin.id} teilnehmende={termin.teilnehmende} />
    </section>
  );
}

/** Unterlagen eines Live-Termins (Detailansicht „Unterlagen“). */
export function UnterlagenKarte({ termin, datum }: { termin: LiveTermin; datum: string }) {
  return (
    <section
      id={`termin-${termin.id}`}
      aria-label={`Unterlagen zu ${termin.titel}, ${zeit(termin.start)} Uhr`}
      className="scroll-mt-4 rounded-2xl bg-brand-tint p-4 md:p-5"
    >
      <TerminKopf termin={termin} vorsatz="Unterlagen · ">
        <span className="shrink-0 rounded-full bg-white px-3 py-1.5 text-sm font-bold whitespace-nowrap text-ink">
          {termin.unterlagen.length === 1 ? "1 Unterlage" : `${termin.unterlagen.length} Unterlagen`}
        </span>
      </TerminKopf>
      {termin.lessonId ? (
        <UnterlagenBereich
          liveSessionId={termin.id}
          lessonId={termin.lessonId}
          unterlagen={termin.unterlagen}
          chatAktiv={termin.chatAktiv}
          ankuendigung={ankuendigungText(termin.titel, datumLang(datum))}
        />
      ) : (
        <p className="mt-2 text-sm text-ink-muted">Zu diesem Termin gibt es keinen Platz für Unterlagen.</p>
      )}
    </section>
  );
}

