import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { datumLang, heuteInBerlin } from "@/lib/date";
import { requireCurrentTrainer } from "@/lib/queries/trainer-bereich";
import { getZuweisungSeite } from "@/lib/queries/trainer-zuweisung";
import { cn } from "@/lib/utils";

import { SeitenKopf } from "../../../seiten-kopf";
import { ZuruecknehmenKnopf, ZuweisenFormular } from "./zuweisen-formular";

// Praxistag im Trainer-Bereich (SR-120, SR-121; 0107, 0108): Aufgaben aus dem
// Pool zuweisen und nicht begonnene Zuweisungen zurücknehmen. Zuweisen geht
// bis zum Praxistag und am Tag selbst; die Datenbank prüft das ebenso.

const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";
const zeit = (t: string | null) => (t ? t.slice(0, 5) : null);

export default async function PraxistagZuweisen({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ now?: string }>;
}) {
  await requireCurrentTrainer();
  const [{ id }, { now }] = await Promise.all([params, searchParams]);
  const seite = await getZuweisungSeite(id);
  if (!seite) notFound();

  const vorbei = seite.datum < heuteInBerlin();
  const zurueck = `/trainer/lernende/praxistage${now && process.env.VERCEL_ENV !== "production" ? `?now=${encodeURIComponent(now)}` : ""}`;
  const zugewiesen = seite.personen.filter((p) => seite.bestehend.has(p.id));

  return (
    <div className="flex flex-col gap-5">
      <Link href={zurueck} className={cn("inline-flex w-fit items-center gap-1.5 rounded text-[15px] font-semibold text-brand hover:underline", FOKUS)}>
        <ArrowLeft className="size-4" aria-hidden="true" /> Alle Praxistage
      </Link>
      <SeitenKopf
        titel="Aufträge zuweisen"
        kohorten={seite.kohorte ? [seite.kohorte] : []}
        hinweis={
          <span>
            {[datumLang(seite.datum), seite.start ? `${zeit(seite.start)} – ${zeit(seite.ende)}` : null, seite.standort].filter(Boolean).join(" · ")}
          </span>
        }
      />

      {!seite.zuweisung ? (
        <p className="rounded-2xl bg-brand-tint px-[18px] py-3.5 text-[15px] text-ink">
          An diesem Tag stehen die Praxisaufträge fest im Plan; zuweisen ist hier nicht nötig.
        </p>
      ) : vorbei ? (
        <p className="rounded-2xl bg-brand-tint px-[18px] py-3.5 text-[15px] text-ink">
          Der Praxistag ist vorbei. Zuweisen geht nur bis zum Praxistag und am Tag selbst.
        </p>
      ) : (
        <ZuweisenFormular tagId={seite.id} pool={seite.pool} personen={seite.personen} />
      )}

      {seite.zuweisung && (
        <section aria-labelledby="zugewiesen" className="flex flex-col gap-3 rounded-[20px] bg-brand-tint px-4 py-5 md:px-[22px]">
          <h2 id="zugewiesen" className="text-lg font-semibold text-ink">
            Schon zugewiesen
          </h2>
          {zugewiesen.length === 0 ? (
            <p className="text-[15px] text-ink-muted">Noch nichts. Die Lernenden sehen ihre Aufträge ab dem Praxistag.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {zugewiesen.map((p) => (
                <li key={p.id} className="rounded-xl bg-white px-3.5 py-2.5">
                  <p className="text-[15px] font-semibold text-ink">{p.name}</p>
                  <ol className="mt-1 flex flex-col">
                    {(seite.bestehend.get(p.id) ?? []).map((z, i) => (
                      <li key={z.id} className="flex min-h-11 items-center justify-between gap-3 border-t border-line text-[15px] text-ink first:border-t-0">
                        <span className="min-w-0">
                          <span className="mr-2 text-ink-muted tabular-nums">{i + 1}.</span>
                          {z.aufgabe}
                        </span>
                        {z.begonnen ? (
                          <span className="shrink-0 text-[13px] font-semibold text-brand">begonnen</span>
                        ) : (
                          <ZuruecknehmenKnopf tagId={seite.id} zuweisungId={z.id} aufgabe={z.aufgabe} />
                        )}
                      </li>
                    ))}
                  </ol>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
