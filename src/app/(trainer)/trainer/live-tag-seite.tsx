import Link from "next/link";

import { datumLang, heuteInBerlin, jetztInBerlin, plusTage } from "@/lib/date";
import { getTrainerTag, requireCurrentTrainer } from "@/lib/queries/trainer-bereich";
import { parseNowParameter } from "@/lib/stundenplan";
import { TRAINER_PFADE } from "@/lib/trainer-navigation";
import { datumAusParameter, terminZustand } from "@/lib/trainer-tag";
import { cn } from "@/lib/utils";

import { SeitenKopf, TagPfeil } from "./seiten-kopf";
import { LiveKarte, UnterlagenKarte, zeit } from "./termin-karten";

// Eigene Seiten für Anwesenheit (Lernende › Allgemein) und Unterlagen
// (Inhalte › Theorie), SR-81 und SR-122: Live-Termine eines Tages, Tage
// blättern. Vorher Detailansichten auf „Heute“ (?ansicht=…).

const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";
const grossAnfang = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export type LiveTagArt = "anwesenheit" | "unterlagen";

export async function LiveTagSeite({ art, datumParam, now }: { art: LiveTagArt; datumParam?: string; now?: string }) {
  const trainer = await requireCurrentTrainer();
  // ?now nur außerhalb von Production (wie „Heute“).
  const simuliert = process.env.VERCEL_ENV !== "production" ? parseNowParameter(now) : null;
  const jetzt = simuliert ?? jetztInBerlin();
  const heute = jetzt.slice(0, 10) || heuteInBerlin();
  const datum = datumAusParameter(datumParam, heute);
  const tag = await getTrainerTag(trainer.personId, datum);

  const basis = art === "anwesenheit" ? TRAINER_PFADE.anwesenheit : TRAINER_PFADE.unterlagen;
  const link = (d: string) => `${basis}?datum=${d}${simuliert && now ? `&now=${encodeURIComponent(now)}` : ""}`;
  const zustand = (t: { start: string | null; ende: string | null }) => terminZustand(jetzt, datum, t.start, t.ende);
  const vorsatz = datum === heute ? "Heute" : datum === plusTage(heute, 1) ? "Morgen" : datum === plusTage(heute, -1) ? "Gestern" : null;
  const kohorten = [...new Set(tag.live.flatMap((t) => t.kohorten).filter(Boolean))];

  return (
    <div className="flex flex-col gap-5">
      <SeitenKopf
        titel={art === "anwesenheit" ? "Anwesenheit" : "Unterlagen"}
        kohorten={kohorten}
        hinweis={<span>{art === "anwesenheit" ? "Allgemein" : "Theorie"}</span>}
      />
      <nav aria-label="Tag wählen" className="-mt-2 flex flex-wrap items-center gap-2">
        <TagPfeil richtung="zurueck" href={link(plusTage(datum, -1))} />
        <p className="min-w-0 text-lg font-semibold text-ink" aria-live="polite">
          {[vorsatz, grossAnfang(datumLang(datum))].filter(Boolean).join(" · ")}
        </p>
        <TagPfeil richtung="vor" href={link(plusTage(datum, 1))} />
        {datum !== heute && (
          <Link href={link(heute)} className={cn("ml-1 rounded text-[15px] font-semibold text-brand underline-offset-4 hover:underline", FOKUS)}>
            zu heute
          </Link>
        )}
      </nav>
      {tag.live.length === 0 ? (
        <p className="rounded-2xl bg-brand-tint p-5 text-[15px] text-ink-muted">An diesem Tag gibt es in deinen Kohorten keine Live-Termine.</p>
      ) : art === "anwesenheit" ? (
        tag.live.map((t) =>
          zustand(t) === "spaeter" && datum > heute ? (
            <section key={t.id} id={`termin-${t.id}`} className="rounded-2xl bg-brand-tint p-5 text-[15px] text-ink-muted">
              {zeit(t.start)} {t.titel}: Erfassen kannst du die Anwesenheit ab Beginn des Termins.
            </section>
          ) : (
            <LiveKarte key={t.id} termin={t} zustand={zustand(t)} />
          )
        )
      ) : (
        tag.live.map((t) => <UnterlagenKarte key={t.id} termin={t} datum={datum} />)
      )}
    </div>
  );
}
