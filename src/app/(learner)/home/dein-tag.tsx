import Link from "next/link";
import type { ReactNode } from "react";

import { WoerterVonHeute } from "@/components/fachsprache/einstieg-kaestchen";
import type { EinstiegEintrag } from "@/lib/fachsprache-einstiege";

import type { HeuteNochEintrag, Tageszustand } from "@/lib/home-tag";
import type { NaechsterTermin } from "@/lib/queries/schedule";
import type { TrainerAnzeige } from "@/lib/queries/trainer";
import { woerterVonHeute } from "@/lib/sprachtrainer";
import { cn } from "@/lib/utils";

import { naechsterTagText, naechsterTerminText, nochOffenText } from "./home-hilfen";
import {
  ErledigtLeiste,
  FlexLeiste,
  FokusErledigt,
  FokusFlex,
  FokusLive,
  FokusPraxis,
  FokusRuhig,
  HeuteErledigtLeiste,
  HeuteNochKarte,
  type GestaerkteKompetenz,
  type StaerktKompetenz,
  type TitelStil,
} from "./tages-karten";

// Home v12/v13 (docs/design_handoff_home_v6; SR-73): Bereich "Dein Tag" --
// ordnet dem Tageszustand A-F die Fokus-Karte und die Leiste darunter zu.

/** Kompetenzen (Id + Name), die eine Lektion bzw. ein Praxistag stärkt. */
export type StaerktFn = (art: "lektion" | "praxis", id: string | null) => StaerktKompetenz[];

function karten(
  zustand: Tageszustand,
  heute: string,
  naechster: NaechsterTermin | null,
  staerkt: StaerktFn,
  gestaerkt: GestaerkteKompetenz[],
  trainer: Map<string, TrainerAnzeige>,
  stil: TitelStil,
  abends: boolean
): { fokus: ReactNode; flex: ReactNode; erledigt: ReactNode } {
  const person = (id: string | null) => (id ? (trainer.get(id) ?? null) : null);
  switch (zustand.zustand) {
    case "A":
      return {
        fokus: (
          <FokusLive
            live={zustand.live}
            laeuft={false}
            staerkt={staerkt("lektion", zustand.live.lessonId)}
            trainer={person(zustand.live.trainerId)}
            stil={stil}
          />
        ),
        flex: zustand.danach && <FlexLeiste lektion={zustand.danach} festigt={zustand.danach.festigt} />,
        erledigt: null,
      };
    case "B":
      return {
        fokus: (
          <FokusLive
            live={zustand.live}
            laeuft
            staerkt={staerkt("lektion", zustand.live.lessonId)}
            trainer={person(zustand.live.trainerId)}
            stil={stil}
          />
        ),
        flex: zustand.danach && <FlexLeiste lektion={zustand.danach} festigt={zustand.danach.festigt} />,
        erledigt: null,
      };
    case "C": {
      const hatteLive = zustand.erledigt.some((e) => e.typ === "live");
      return {
        fokus: (
          <FokusFlex
            lektion={zustand.fokus}
            staerkt={staerkt("lektion", zustand.fokus.lessonId)}
            nurSelbstlernen={!hatteLive}
            stil={stil}
          />
        ),
        // Die Selbstlern-Lektion ist hier selbst die Jetzt-Karte: rechts nur die Wörter.
        flex: null,
        // Ohne Live-Unterricht heute keine "Erledigt"-Leiste.
        erledigt: hatteLive && <ErledigtLeiste erledigt={zustand.erledigt} />,
      };
    }
    case "D":
      return {
        fokus: (
          <FokusErledigt
            naechsterTag={naechster ? naechsterTagText(naechster, heute) : null}
            gestaerkt={gestaerkt}
            abends={abends}
          />
        ),
        flex: null,
        erledigt: <HeuteErledigtLeiste erledigt={zustand.erledigt} />,
      };
    case "E":
      return {
        fokus: (
          <FokusPraxis
            praxis={zustand.praxis}
            alle={zustand.alle}
            alleFertig={zustand.alleFertig}
            staerkt={staerkt("praxis", zustand.praxis.fieldJobId)}
            trainer={person(zustand.praxis.trainerId)}
            trainer2={person(zustand.praxis.zweitTrainerId ?? null)}
            stil={stil}
          />
        ),
        flex: zustand.danach ? (
          <FlexLeiste lektion={zustand.danach} festigt={zustand.danach.festigt} />
        ) : (
          zustand.nachholen && (
            <FlexLeiste lektion={zustand.nachholen} kopf={nochOffenText(zustand.nachholen.datum, heute)} />
          )
        ),
        erledigt: null,
      };
    case "F":
      return {
        fokus: <FokusRuhig naechsterTermin={naechster ? naechsterTerminText(naechster) : null} />,
        flex: zustand.nachholen && (
          <FlexLeiste lektion={zustand.nachholen} kopf={nochOffenText(zustand.nachholen.datum, heute)} />
        ),
        erledigt: null,
      };
  }
}

export function DeinTag({
  zustand,
  heute,
  naechster,
  staerkt,
  gestaerkt,
  trainer,
  stil,
  abends,
  heuteNoch,
  woerter,
}: {
  zustand: Tageszustand;
  heute: string;
  naechster: NaechsterTermin | null;
  staerkt: StaerktFn;
  gestaerkt: GestaerkteKompetenz[];
  /** Trainer:innen im eigenen Plan (fn_meine_trainer, SR-78) */
  trainer: Map<string, TrainerAnzeige>;
  /** Modul für die kleine Zeile über dem Titel (Modul-Ebene, 0028) */
  stil: TitelStil;
  /** Ab 17 Uhr (SR-93): bei erledigtem Tag wird „Als Nächstes“ zum Fokus */
  abends: boolean;
  /** Restliche feste Termine von heute ohne den der Jetzt-Karte */
  heuteNoch: HeuteNochEintrag[];
  /** „Wörter von heute“ (SR-109): Fachsprache-Einstiege des Tages */
  woerter: EinstiegEintrag[];
}) {
  const { fokus, flex, erledigt } = karten(zustand, heute, naechster, staerkt, gestaerkt, trainer, stil, abends);
  // Layout „Richtung Jetzt-Karte“ (Produkt-Lead 10.12.2026): links die
  // Jetzt-Karte und „Heute noch“, rechts (mobil darunter) „Ohne feste Zeit“
  // mit „Wörter von heute“ und der Selbstlern-Karte. Nichts von morgen außer
  // dem, was die Jetzt-Karte selbst sagt.
  const { warmup, einheiten } = woerterVonHeute(woerter);
  const mitWoertern = !!warmup || einheiten.length > 0;
  const rechts = mitWoertern || !!flex;
  return (
    <section aria-labelledby="dein-tag" className="flex min-w-0 flex-col gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="dein-tag" className="text-lg font-bold text-ink">
          Dein Tag
        </h2>
        <Link
          href="/schedule?ansicht=woche"
          className="rounded-sm text-sm font-semibold text-ink outline-none hover:text-brand focus-visible:ring-2 focus-visible:ring-brand"
        >
          Woche ansehen →
        </Link>
      </div>
      <div className={cn("grid items-start gap-5", rechts && "min-[960px]:grid-cols-[2fr_1fr]")}>
        <div className="flex min-w-0 flex-col gap-3">
          {fokus}
          <HeuteNochKarte eintraege={heuteNoch} trainer={trainer} />
          {erledigt}
        </div>
        {rechts && (
          <div className="flex min-w-0 flex-col gap-3">
            <h3 className="text-[15px] font-bold text-ink-muted">Ohne feste Zeit</h3>
            {mitWoertern && <WoerterVonHeute einheiten={woerter} />}
            {flex}
          </div>
        )}
      </div>
    </section>
  );
}
