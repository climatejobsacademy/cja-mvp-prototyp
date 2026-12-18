import Link from "next/link";
import { CalendarDays } from "lucide-react";

import { datumLang, heuteInBerlin, jetztInBerlin, plusTage } from "@/lib/date";
import { getPraxistageAb, PRAXISTAGE_TAGE, type PraxistagZeile } from "@/lib/queries/trainer-rahmen";
import { parseNowParameter } from "@/lib/stundenplan";
import { praxistagStand, TRAINER_PFADE } from "@/lib/trainer-navigation";
import { cn } from "@/lib/utils";

import { KohortenEtikett, SeitenKopf } from "../../seiten-kopf";

// Lernende › Praxis › Praxistage (SR-122, SR-120, SR-121): heute und die
// kommenden Praxistage der Trainer:in (AfCJ admin: alle), je Tag Ort, Stand
// der Zuweisung und „Zuweisen“. Zuweisen geht auch im Voraus.

const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";
const zeit = (t: string | null) => (t ? t.slice(0, 5) : null);

function TagZeile({ tag, heute, nowQuery }: { tag: PraxistagZeile; heute: string; nowQuery: string }) {
  const vorsatz = tag.datum === heute ? "Heute" : tag.datum === plusTage(heute, 1) ? "Morgen" : null;
  const stand = praxistagStand(tag);
  const offen = tag.zuweisung && tag.auftraege === 0;
  return (
    <li className="flex flex-col gap-3 rounded-2xl bg-white px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-sm font-bold text-brand">
          {[vorsatz, datumLang(tag.datum), tag.start ? `${zeit(tag.start)} – ${zeit(tag.ende)}` : null].filter(Boolean).join(" · ")}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[15px] text-ink">
          <KohortenEtikett name={tag.kohorte} />
          {[tag.modul, tag.standort].filter(Boolean).join(" · ")}
        </p>
        <p className={cn("mt-1 text-sm", offen ? "font-semibold text-achtung" : "text-ink-muted")}>{stand}</p>
      </div>
      {tag.zuweisung && (
        <Link
          href={`${TRAINER_PFADE.praxistage}/${tag.id}${nowQuery}`}
          className={cn(
            "inline-flex min-h-12 shrink-0 items-center justify-center rounded-full px-5 text-[15px] font-semibold whitespace-nowrap",
            offen ? "bg-brand text-white hover:bg-brand/90" : "bg-brand-soft text-brand hover:bg-brand-soft/70",
            FOKUS
          )}
        >
          {offen ? "Zuweisen" : "Ansehen und zuweisen"}
          <span className="sr-only">, {datumLang(tag.datum)}, {tag.kohorte}</span>
        </Link>
      )}
    </li>
  );
}

export default async function PraxistageSeite({ searchParams }: { searchParams: Promise<{ now?: string }> }) {
  const { now } = await searchParams;
  const simuliert = process.env.VERCEL_ENV !== "production" ? parseNowParameter(now) : null;
  const heute = (simuliert ?? jetztInBerlin()).slice(0, 10) || heuteInBerlin();
  const nowQuery = simuliert && now ? `?now=${encodeURIComponent(now)}` : "";
  const tage = await getPraxistageAb(heute);

  return (
    <div className="flex flex-col gap-5">
      <SeitenKopf titel="Praxistage" hinweis="Praxis" />
      <p className="-mt-3 text-[15px] text-ink-muted">
        Deine Praxistage der nächsten {PRAXISTAGE_TAGE / 7} Wochen. Aufträge kannst du bis zum Praxistag und am Tag selbst zuweisen, auch schon am Abend vorher.
      </p>
      {tage === null ? (
        <p role="alert" className="rounded-2xl bg-achtung-tint p-5 text-[15px] text-ink">
          Die Praxistage konnten gerade nicht geladen werden. Bitte lade die Seite gleich noch einmal.
        </p>
      ) : tage.length === 0 ? (
        <p className="flex items-center gap-3 rounded-2xl bg-brand-tint p-5 text-[15px] text-ink-muted">
          <CalendarDays className="size-5 shrink-0" aria-hidden="true" /> In den nächsten Wochen hast du keine Praxistage.
        </p>
      ) : (
        <ul className="flex flex-col gap-2 rounded-[20px] bg-brand-tint p-3 md:p-4">
          {tage.map((t) => (
            <TagZeile key={t.id} tag={t} heute={heute} nowQuery={nowQuery} />
          ))}
        </ul>
      )}
    </div>
  );
}
