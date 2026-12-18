import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, CalendarDays } from "lucide-react";

import { WoerterVonHeute } from "@/components/fachsprache/einstieg-kaestchen";
import type { EinstiegEintrag } from "@/lib/fachsprache-einstiege";

import type { HeuteNochEintrag, Tageszustand } from "@/lib/home-tag";
import type { NaechsterTermin } from "@/lib/queries/schedule";
import type { TrainerAnzeige } from "@/lib/queries/trainer";
import { woerterVonHeute } from "@/lib/sprachtrainer";
import { cn } from "@/lib/utils";

import { naechsterTagText, naechsterTerminText, nochOffenText } from "./home-hilfen";
import { PruefungstrainerKachel, type PruefungstrainerEinstieg } from "./pruefungstrainer-kachel";
import {
  ErledigtLeiste,
  FlexLeiste,
  FokusErledigt,
  FokusFlex,
  FokusLive,
  FokusPraxis,
  FokusPraxistagVorOrt,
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
        flex: zustand.danach && <FlexLeiste kompakt lektion={zustand.danach} festigt={zustand.danach.festigt} />,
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
        flex: zustand.danach && <FlexLeiste kompakt lektion={zustand.danach} festigt={zustand.danach.festigt} />,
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
          <FlexLeiste kompakt lektion={zustand.danach} festigt={zustand.danach.festigt} />
        ) : (
          zustand.nachholen && (
            <FlexLeiste kompakt lektion={zustand.nachholen} kopf={nochOffenText(zustand.nachholen.datum, heute)} />
          )
        ),
        erledigt: null,
      };
    case "P":
      return {
        fokus: (
          <FokusPraxistagVorOrt
            praxistag={zustand.praxistag}
            trainer={person(zustand.praxistag.trainerId)}
            trainer2={person(zustand.praxistag.zweitTrainerId)}
          />
        ),
        flex: zustand.danach ? (
          <FlexLeiste kompakt lektion={zustand.danach} festigt={zustand.danach.festigt} />
        ) : (
          zustand.nachholen && (
            <FlexLeiste kompakt lektion={zustand.nachholen} kopf={nochOffenText(zustand.nachholen.datum, heute)} />
          )
        ),
        erledigt: null,
      };
    case "F":
      return {
        fokus: <FokusRuhig naechsterTermin={naechster ? naechsterTerminText(naechster) : null} />,
        flex: zustand.nachholen && (
          <FlexLeiste kompakt lektion={zustand.nachholen} kopf={nochOffenText(zustand.nachholen.datum, heute)} />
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
  pruefungstrainer,
  wocheHref,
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
  /** Prüfungstrainer (SR-118), null = für die Kohorte aus oder noch keine Fragen */
  pruefungstrainer: PruefungstrainerEinstieg | null;
  /** Wochenansicht im Stundenplan (mit simuliertem Datum beim Testen) */
  wocheHref: string;
}) {
  const { fokus, flex, erledigt } = karten(zustand, heute, naechster, staerkt, gestaerkt, trainer, stil, abends);
  // Layout „Richtung Jetzt-Karte“ (Produkt-Lead 10.12.2026), überarbeitet im
  // Canvas Prüfungstrainer (16.12.2026): Überschriften „Dein Tag“ und
  // „Flexibel“ in einer Zeile und gleich groß; links Jetzt-Karte, „Heute noch“
  // und rechtsbündig „Deine Woche ansehen“; rechts die Kacheln Sprachtrainer,
  // Selbstlernen und Prüfungstrainer ohne Untertitel, zusammen so hoch wie die
  // Jetzt-Karte. Mobil steht „Flexibel“ unter dem Tag. Nichts von morgen außer
  // dem, was die Jetzt-Karte selbst sagt.
  const { warmup, einheiten } = woerterVonHeute(woerter);
  const mitWoertern = !!warmup || einheiten.length > 0;
  const rechts = mitWoertern || !!flex || !!pruefungstrainer;
  return (
    <section
      aria-labelledby="dein-tag"
      className={cn(
        "grid min-w-0 gap-x-5 gap-y-3 [grid-template-areas:'kopf''fokus''rest']",
        rechts &&
          "[grid-template-areas:'kopf''fokus''rest''flexkopf''flex'] min-[960px]:grid-cols-[2fr_1fr] min-[960px]:[grid-template-areas:'kopf_flexkopf''fokus_flex''rest_.']"
      )}
    >
      <h2 id="dein-tag" className="text-lg font-bold text-ink [grid-area:kopf]">
        Dein Tag
      </h2>
      {/* Sind die Kacheln höher, wächst die Jetzt-Karte mit statt Leerraum darunter. */}
      <div className="flex min-w-0 flex-col [grid-area:fokus] min-[960px]:[&>*]:flex-1">{fokus}</div>
      <div className="flex min-w-0 flex-col gap-3 [grid-area:rest]">
        <HeuteNochKarte eintraege={heuteNoch} trainer={trainer} />
        {erledigt}
        <Link
          href={wocheHref}
          className="flex min-h-11 items-center gap-3 self-end rounded-sm text-base font-bold text-ink outline-none hover:text-brand focus-visible:ring-2 focus-visible:ring-brand"
        >
          <CalendarDays className="size-[22px] text-brand" aria-hidden="true" />
          Deine Woche ansehen
          <ArrowRight className="size-[17px]" aria-hidden="true" />
        </Link>
      </div>
      {rechts && (
        <>
          <h2 id="flexibel" className="mt-4 text-lg font-bold text-ink [grid-area:flexkopf] min-[960px]:mt-0">
            Flexibel
          </h2>
          {/* Desktop: gleich hohe Zeilen, die sich die Höhe der Jetzt-Karte teilen (Produkt-Lead 16.12.2026). */}
          <div
            aria-labelledby="flexibel"
            role="group"
            className="flex min-w-0 flex-col gap-3 [grid-area:flex] min-[960px]:grid min-[960px]:auto-rows-fr"
          >
            {mitWoertern && <WoerterVonHeute einheiten={woerter} />}
            {flex}
            {pruefungstrainer && <PruefungstrainerKachel einstieg={pruefungstrainer} />}
          </div>
        </>
      )}
    </section>
  );
}
