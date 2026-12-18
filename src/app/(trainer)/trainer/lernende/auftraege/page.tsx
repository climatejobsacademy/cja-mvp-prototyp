import { Inbox } from "lucide-react";

import { requireCurrentTrainer } from "@/lib/queries/trainer-bereich";
import { getOffeneFreigaben } from "@/lib/queries/trainer-freigaben";

import { SeitenKopf } from "../../seiten-kopf";
import { NeuLaden } from "./neu-laden";
import { WartetListe } from "./wartet-liste";

// Lernende › Praxis › Aufträge (SR-122; vorher Reiter „Freigaben“, SR-67, 0105): offene Anfragen der Praxistage
// dieser Woche, älteste zuerst. Ein Fall öffnet die Entscheidung. Die Liste
// lädt alle 15 Sekunden neu; erledigte Fälle verschwinden für alle.

export default async function FreigabenSeite() {
  const trainer = await requireCurrentTrainer();
  const liste = await getOffeneFreigaben();

  return (
    <div className="flex flex-col gap-6">
      <SeitenKopf titel="Wartet auf dich" hinweis="Praxis · Aufträge" />
      <NeuLaden sekunden={15} />
      <p className="-mt-3 text-[15px] text-ink-muted">
        {trainer.istAdmin ? "Alle Kohorten, " : "Deine Praxistage, "}nur diese Woche. Die Liste aktualisiert sich von selbst.
      </p>
      {liste.length === 0 ? (
        <p className="flex items-center gap-3 rounded-2xl bg-brand-tint p-5 text-[15px] text-ink-muted">
          <Inbox className="size-5 shrink-0" aria-hidden="true" /> Gerade wartet niemand auf eine Freigabe.
        </p>
      ) : (
        <WartetListe liste={liste} mitDatum />
      )}
    </div>
  );
}
