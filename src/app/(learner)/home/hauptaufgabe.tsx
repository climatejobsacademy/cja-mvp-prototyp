import { ArrowRight, Check } from "lucide-react";
import type { ReactNode } from "react";

import { Hauptkarte } from "@/components/lernen/hauptkarte";
import { KnopfLink, knopfStil } from "@/components/lernen/knopf";
import { Text, UMBRUCH } from "@/components/lernen/text";
import { PruefungstrainerLink } from "@/components/lern-ereignis/lern-ereignis";
import { TrainerZeile } from "@/components/trainer-zeile";
import type { FreieLage, NachholLektion, PraxisAktivitaet, Tageszustand } from "@/lib/home-tag";
import { unterlagenHref } from "@/lib/materialien";
import type { TrainerAnzeige } from "@/lib/queries/trainer";

import { SONDER, sonderZeit } from "../schedule/plan-bausteine";
import { lektionHref, praxisHref, praxisStand, zeitUndOrt } from "./home-hilfen";

// Die eine Hauptaufgabe auf Home (SR-93): genau eine lila Fläche mit höchstens
// einem Hauptknopf. Welche Lage gilt, entscheiden getDayState und freieLage.

/** Lage am freien Tag mit allem, was die Karte dafür braucht. */
export type FreierTag = {
  lage: FreieLage;
  /** Name des Feier- oder Puffertags */
  anlass: string | null;
  nachholen: NachholLektion | null;
  pruefungstrainerHref: string;
  woerterHref: string | null;
};

type Personen = Map<string, TrainerAnzeige>;

function Weiter({ href, neuesFenster, children }: { href: string; neuesFenster?: boolean; children: ReactNode }) {
  return (
    <KnopfLink art="haupt" breit href={href} {...(neuesFenster && { target: "_blank", rel: "noopener noreferrer" })}>
      {children}
      {neuesFenster && <span className="sr-only">(öffnet in neuem Tab)</span>}
      <ArrowRight aria-hidden="true" />
    </KnopfLink>
  );
}

function Mit({ art, ids, trainer }: { art: "live" | "praxis"; ids: (string | null | undefined)[]; trainer: Personen }) {
  const [erste, zweite] = ids.flatMap((id) => (id && trainer.has(id) ? [trainer.get(id)!] : []));
  return erste ? <TrainerZeile art={art} trainer={erste} zweite={zweite} className="gap-2 text-[17px]" /> : null;
}

/** Erfolgsmoment am Praxistag: Ergebnis je Auftrag. */
function Ergebnisse({ auftraege }: { auftraege: PraxisAktivitaet[] }) {
  return (
    <ul role="list" className="flex flex-col gap-2">
      {auftraege.map((p) => (
        <li key={p.id} className="flex items-start gap-2 text-[17px]">
          <Check className="mt-0.5 size-5 shrink-0" strokeWidth={3} aria-hidden="true" />
          <span className={UMBRUCH}>
            <strong>{p.titel}</strong>
            <span className="block text-[16px]">{praxisStand(p)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function FreieKarte({ frei, testOffen, weiterGehtEs }: { frei: FreierTag; testOffen: boolean; weiterGehtEs: string | null }) {
  const oben = frei.anlass ? `Heute ist frei: ${frei.anlass}` : "Heute ist frei";
  switch (frei.lage) {
    case "offen":
      return (
        <Hauptkarte
          oben="Aus den letzten Tagen"
          angabe={testOffen ? "Test offen" : undefined}
          titel={frei.nachholen!.titel}
          aktion={<Weiter href={lektionHref(frei.nachholen!.lessonId)}>Weiterlernen</Weiter>}
        />
      );
    case "pruefungstrainer":
      return (
        <Hauptkarte
          oben={oben}
          titel="Lust auf 10 Minuten?"
          aktion={
            <PruefungstrainerLink einstieg="home" href={frei.pruefungstrainerHref} className={knopfStil("haupt", true)}>
              Prüfungstrainer starten <ArrowRight aria-hidden="true" />
            </PruefungstrainerLink>
          }
        />
      );
    case "woerter":
      return (
        <Hauptkarte oben={oben} titel="Lust auf 10 Minuten?" aktion={<Weiter href={frei.woerterHref!}>Wörter dieser Woche üben</Weiter>} />
      );
    case "geuebt":
      return <Hauptkarte oben={frei.anlass ?? undefined} titel="Heute ist frei" text="Stark, du hast heute schon geübt!" />;
    case "frei":
      return <Hauptkarte oben={frei.anlass ?? undefined} titel="Heute ist frei" text={weiterGehtEs ?? "Genieß deinen Tag!"} />;
  }
}

/** Steht der nächste Termin schon in der Karte? Dann entfällt die Zeile „Nächster Termin“. */
export function nenntNaechstenTermin(zustand: Tageszustand, frei: FreierTag | null): boolean {
  if (zustand.zustand === "D") return true;
  if (zustand.zustand === "E") return zustand.alleFertig;
  return zustand.zustand === "F" && frei?.lage === "frei";
}

export function Hauptaufgabe({
  zustand,
  frei,
  trainer,
  testOffen,
  weiterGehtEs,
  praxisOffen,
}: {
  zustand: Tageszustand;
  /** nur in Zustand F */
  frei: FreierTag | null;
  trainer: Personen;
  /** Begonnene Lektion, bei der nur noch der Abschlusstest fehlt */
  testOffen: boolean;
  /** „Weiter geht es morgen um 13:00 Uhr mit Live-Unterricht.“ */
  weiterGehtEs: string | null;
  /** Schalter PRAXISAUFGABE_LINK: Praxisaufträge lassen sich öffnen */
  praxisOffen: boolean;
}) {
  switch (zustand.zustand) {
    case "A":
    case "B": {
      const { live } = zustand;
      const laeuft = zustand.zustand === "B";
      const ziel = live.joinLink ?? (live.lessonId ? lektionHref(live.lessonId) : null);
      const unterlagen = live.lessonId ? unterlagenHref(lektionHref(live.lessonId), !!live.hatUnterlagen) : null;
      return (
        <Hauptkarte
          oben={laeuft ? "Läuft gerade" : `Heute um ${live.start.slice(0, 5)} Uhr`}
          titel={live.thema ?? live.titel}
          aktion={
            <>
              {ziel && (
                <Weiter href={ziel} neuesFenster={!!live.joinLink}>
                  {laeuft ? "Jetzt beitreten" : "Zum Live-Unterricht"}
                </Weiter>
              )}
              {unterlagen && (
                <KnopfLink art="neben" breit href={unterlagen}>
                  Unterlagen
                </KnopfLink>
              )}
            </>
          }
        >
          <Mit art="live" ids={[live.trainerId]} trainer={trainer} />
        </Hauptkarte>
      );
    }
    case "C": {
      const l = zustand.fokus;
      return (
        <Hauptkarte
          oben={l.festigt ? "Wissen festigen" : "Selbstlernen"}
          angabe={testOffen ? "Test offen" : undefined}
          titel={l.thema ?? l.titel}
          aktion={<Weiter href={lektionHref(l.lessonId)}>Weiterlernen</Weiter>}
        />
      );
    }
    case "D":
      return <Hauptkarte titel="Für heute ist alles geschafft" text={weiterGehtEs ?? "Gut gemacht!"} />;
    case "E": {
      if (zustand.alleFertig) {
        return (
          <Hauptkarte oben="Stark gemacht!" titel={zustand.alle.length > 1 ? "Alle Praxisaufträge geschafft" : "Praxisauftrag geschafft"}>
            <Ergebnisse auftraege={zustand.alle} />
            {weiterGehtEs && <Text>{weiterGehtEs}</Text>}
          </Hauptkarte>
        );
      }
      const p = zustand.praxis;
      const wo = zeitUndOrt(p.start, p.ende, p.standort);
      return (
        <Hauptkarte
          oben={p.labor ? "Heute ist Labortag" : "Heute ist Praxistag"}
          titel={p.titel}
          aktion={
            praxisOffen && (
              <Weiter href={praxisHref(p.fieldJobId)}>
                {p.labor ? "Unterlagen öffnen" : p.phase === "informieren" ? "Praxisauftrag starten" : "Praxisauftrag fortsetzen"}
              </Weiter>
            )
          }
        >
          {!p.labor && <Text className="font-bold">{praxisStand(p)}</Text>}
          {wo && <Text>{wo}</Text>}
          <Mit art="praxis" ids={[p.trainerId, p.zweitTrainerId]} trainer={trainer} />
        </Hauptkarte>
      );
    }
    case "P": {
      const p = zustand.praxistag;
      const wo = zeitUndOrt(p.start, p.ende, p.standort);
      return (
        <Hauptkarte titel="Heute ist Praxistag">
          {wo && <Text className="font-bold">{wo}</Text>}
          <Mit art="praxis" ids={[p.trainerId, p.zweitTrainerId]} trainer={trainer} />
          <Text>Du bekommst deine Aufträge von deinen Trainer:innen. Danach stehen sie hier.</Text>
        </Hauptkarte>
      );
    }
    case "S": {
      const { sonder } = zustand;
      return (
        <Hauptkarte oben={`Heute: ${SONDER[sonder.art].text}`} titel={sonder.titel}>
          {sonder.thema && <Text>{sonder.thema}</Text>}
          <Text className="font-bold">{sonderZeit(sonder)}</Text>
          {sonder.art === "pruefung" && <Text>Viel Erfolg! Du schaffst das.</Text>}
        </Hauptkarte>
      );
    }
    case "F":
      return frei && <FreieKarte frei={frei} testOffen={testOffen} weiterGehtEs={weiterGehtEs} />;
  }
}
