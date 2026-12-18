import { ClipboardList } from "lucide-react";

import { getPraxisaufgabenJeModul } from "@/lib/queries/trainer-rahmen";

import { SeitenKopf } from "../../seiten-kopf";

// Inhalte › Praxisaufträge (SR-122): die veröffentlichten Praxisaufgaben der
// Module, in denen die Trainer:in Praxistage hat (AfCJ admin: alle), nach
// Woche. Nur lesen; Auftragsblatt und Kontrollschritte pflegen folgt als
// eigene Story an dieser Stelle.

export default async function InhaltePraxisauftraege() {
  const liste = await getPraxisaufgabenJeModul();

  return (
    <div className="flex flex-col gap-5">
      <SeitenKopf titel="Praxisaufträge" hinweis="Inhalte" />
      <p className="-mt-3 text-[15px] text-ink-muted">Die Praxisaufträge deiner Module. In Modulen mit Zuweisung ist das der Pool, aus dem du an Praxistagen zuweist.</p>
      {liste === null ? (
        <p role="alert" className="rounded-2xl bg-achtung-tint p-5 text-[15px] text-ink">
          Die Praxisaufträge konnten gerade nicht geladen werden. Bitte lade die Seite gleich noch einmal.
        </p>
      ) : liste.length === 0 ? (
        <p className="flex items-center gap-3 rounded-2xl bg-brand-tint p-5 text-[15px] text-ink-muted">
          <ClipboardList className="size-5 shrink-0" aria-hidden="true" /> Zu deinen Praxistagen gibt es noch keine Praxisaufträge.
        </p>
      ) : (
        liste.map((m) => (
          <section key={m.id} aria-labelledby={`modul-${m.id}`} className="flex flex-col gap-3 rounded-[20px] bg-brand-tint px-4 py-5 md:px-[22px]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id={`modul-${m.id}`} className="text-xl font-semibold text-ink">
                {m.titel}
              </h2>
              <span className="text-sm text-ink-muted">{m.zuweisung ? "Pool: Aufträge per Zuweisung" : "Aufträge fest im Plan"}</span>
            </div>
            {m.wochen.length === 0 ? (
              <p className="text-[15px] text-ink-muted">Noch keine veröffentlichten Praxisaufträge.</p>
            ) : (
              m.wochen.map((w) => (
                <div key={w.id} className="flex flex-col gap-1.5">
                  <h3 className="text-sm font-semibold text-ink-muted">{w.name}</h3>
                  <ul className="flex flex-col gap-1.5">
                    {w.aufgaben.map((a) => (
                      <li key={a.id} className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-white px-3.5 text-[15px] text-ink">
                        <span className="min-w-0">{a.titel}</span>
                        {a.labor && <span className="shrink-0 text-[13px] text-ink-muted">Labortag, nicht im Pool</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </section>
        ))
      )}
    </div>
  );
}
