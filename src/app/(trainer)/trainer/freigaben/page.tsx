import Link from "next/link";
import { ChevronRight, Inbox } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { datumKurz } from "@/lib/date";
import { requireCurrentTrainer } from "@/lib/queries/trainer-bereich";
import { getOffeneFreigaben } from "@/lib/queries/trainer-freigaben";
import { GATE_TEXT, phaseText, wartetSeit } from "@/lib/trainer-freigaben";

import { NeuLaden } from "./neu-laden";

// Trainer:innen „Freigaben“ (SR-67, 0105): offene Anfragen der Praxistage
// dieser Woche, älteste zuerst. Ein Fall öffnet die Entscheidung. Die Liste
// lädt alle 15 Sekunden neu; erledigte Fälle verschwinden für alle.

export default async function FreigabenSeite() {
  const trainer = await requireCurrentTrainer();
  const liste = await getOffeneFreigaben();
  const jetzt = new Date();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Wartet auf Freigabe" />
      <NeuLaden sekunden={15} />
      <p className="text-sm text-ink-muted">
        {trainer.istAdmin ? "Alle Kohorten, " : "Deine Praxistage, "}nur diese Woche. Die Liste aktualisiert sich von selbst.
      </p>
      {liste.length === 0 ? (
        <p className="flex items-center gap-3 rounded-karte border border-line bg-white p-5 text-[15px] text-ink-muted">
          <Inbox className="size-5 shrink-0" aria-hidden="true" /> Gerade wartet niemand auf eine Freigabe.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {liste.map((f) => (
            <li key={f.id}>
              <Link
                href={`/trainer/freigaben/${f.id}`}
                className="flex min-h-16 items-center gap-3 rounded-karte border border-line bg-white p-4 outline-none hover:bg-brand-tint focus-visible:ring-2 focus-visible:ring-brand"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-praxis-tint px-2.5 py-0.5 text-xs font-bold text-ink">{GATE_TEXT[f.gate]}</span>
                    <span className="text-xs text-ink-muted">{wartetSeit(f.angefragtAm, jetzt)}</span>
                  </span>
                  <span className="truncate text-base font-semibold text-ink">{f.person}</span>
                  <span className="truncate text-sm text-ink-muted">
                    {f.titel} · {phaseText(f.phase)} · {datumKurz(f.datum)}
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-ink-muted" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
