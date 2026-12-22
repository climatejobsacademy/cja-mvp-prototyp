import Link from "next/link";
import { BookOpen, ChevronRight, Download, Dumbbell, FlaskConical, GraduationCap, MessageCircle, Video, Wrench } from "lucide-react";

import { PruefungstrainerLink } from "@/components/lern-ereignis/lern-ereignis";
import { Ring } from "@/components/fortschritts-ring";
import { Abschnitt, Titel, UMBRUCH } from "@/components/lernen/text";
import { Liste, Zeile, ZEILE_ANTIPPBAR, ZEILE_STIL, ZeileInhalt } from "@/components/lernen/zeile";
import type { EinstiegEintrag } from "@/lib/fachsprache-einstiege";
import { kompetenzHref } from "@/components/staerkt-pills";
import { praxisFertig, type NachholLektion, type Tageszustand, type WeitererEintrag } from "@/lib/home-tag";
import { unterlagenHref } from "@/lib/materialien";
import { PRUEFUNGSTRAINER_TITEL } from "@/lib/pruefungstrainer";
import type { NaechsterTermin } from "@/lib/queries/schedule";
import type { TrainerAnzeige } from "@/lib/queries/trainer";
import { woerterText } from "@/lib/sprachtrainer";
import { cn } from "@/lib/utils";

import { SONDER, sonderTitel, sonderZeit } from "../schedule/plan-bausteine";
import { Hauptaufgabe, nenntNaechstenTermin, type FreierTag } from "./hauptaufgabe";
import { lektionHref, praxisHref, praxisStand, TERMIN_NAME, terminWann, weiterText, zeitUndOrt } from "./home-hilfen";

// Home (SR-73, SR-79, SR-93, SR-109, SR-118): Begrüßung, die eine
// Hauptaufgabe, „Heute außerdem“, „Jeden Tag ein bisschen“, „Nächster Termin“
// und die Kompetenzringe des Moduls. Reine Darstellung ohne Datenbank, damit
// /vorschau/home alle Lagen mit Beispieldaten zeigen kann.

export type RingKompetenz = {
  id: string;
  name: string;
  /** Erreichte Teilschritte / alle Teilschritte (competency_fulfilment), 0-100 */
  prozent: number;
};

export type HomeDaten = {
  gruss: string;
  heute: string;
  zustand: Tageszustand;
  frei: FreierTag | null;
  testOffen: boolean;
  /** Was heute außer der Hauptaufgabe noch ansteht */
  weitere: WeitererEintrag[];
  /** Schalter PRAXISAUFGABE_LINK: Praxisaufträge lassen sich öffnen */
  praxisOffen: boolean;
  /** Offene Lektion von früher als Zeile am freien Tag */
  offen: NachholLektion | null;
  trainer: Map<string, TrainerAnzeige>;
  /** null, solange er für die Kohorte nicht freigeschaltet ist */
  pruefungstrainer: { href: string; mitFragen: boolean; erledigt: boolean } | null;
  /** `woerter` = Zahl der Wörter von heute, null an Tagen ohne neue Wörter; ganz null ohne Wörter im Modul */
  sprachtrainer: { href: string; woerter: number | null; erledigt: boolean } | null;
  /** Fachsprache-Einheiten alter Form (vor Modul IV) */
  fachsprache: EinstiegEintrag[];
  naechster: NaechsterTermin | null;
  /** Adresse des Stundenplans am Tag des nächsten Termins */
  naechsterHref: string;
  modul: { ueberzeile: string; name: string } | null;
  ringe: RingKompetenz[];
};

const TERMIN_ICON = { live: Video, feld: Wrench, asynchron: BookOpen } as const;

function WeitereZeile({ eintrag: e, trainer, praxisOffen }: { eintrag: WeitererEintrag; trainer: HomeDaten["trainer"]; praxisOffen: boolean }) {
  switch (e.art) {
    case "live": {
      const mit = e.live.trainerId ? trainer.get(e.live.trainerId) : null;
      return (
        <Zeile
          icon={Video}
          titel={e.live.thema ?? e.live.titel}
          zusatz={`${zeitUndOrt(e.live.start, e.live.ende, null)}, Live${mit ? ` mit ${mit.rufname}` : "-Unterricht"}`}
          href={e.live.lessonId ? lektionHref(e.live.lessonId) : undefined}
        />
      );
    }
    case "praxis": {
      const p = e.praxis;
      const zeit = zeitUndOrt(p.start, p.ende, null);
      return (
        <Zeile
          icon={p.labor ? FlaskConical : Wrench}
          titel={p.titel}
          erledigt={praxisFertig(p)}
          zusatz={praxisFertig(p) ? undefined : [zeit, praxisStand(p)].filter(Boolean).join(", ")}
          href={praxisOffen ? praxisHref(p.fieldJobId) : undefined}
        />
      );
    }
    case "praxistag":
      return (
        <Zeile
          icon={Wrench}
          titel="Praxistag"
          zusatz={zeitUndOrt(e.praxistag.start, e.praxistag.ende, e.praxistag.standort) ?? undefined}
        />
      );
    case "selbstlernen":
      return (
        <Zeile
          icon={BookOpen}
          titel={e.lektion.thema ?? e.lektion.titel}
          zusatz={e.lektion.festigt ? "Wissen festigen" : "Selbstlernen"}
          href={lektionHref(e.lektion.lessonId)}
        />
      );
    case "sonder": {
      const { text, Icon } = SONDER[e.sonder.art];
      return <Zeile icon={Icon} titel={sonderTitel(e.sonder)} zusatz={sonderTitel(e.sonder) === text && !e.sonder.start ? undefined : sonderZeit(e.sonder)} />;
    }
    case "nachLive": {
      const { hatUnterlagen, lessonId, thema, titel } = e.live;
      return (
        <Zeile
          icon={hatUnterlagen ? Download : Video}
          titel={hatUnterlagen ? "Unterlagen von heute" : "Zur Lektion von heute"}
          zusatz={thema ?? titel}
          href={unterlagenHref(lektionHref(lessonId), !!hatUnterlagen) ?? lektionHref(lessonId)}
        />
      );
    }
    case "nachLabor":
      return (
        <Zeile
          icon={FlaskConical}
          titel="Unterlagen vom Labortag"
          zusatz={e.praxis.titel}
          href={praxisOffen ? praxisHref(e.praxis.fieldJobId) : undefined}
        />
      );
  }
}

/** „Jeden Tag ein bisschen“ (SR-109): freiwillig. Was schon in der Hauptaufgabe steht, steht hier nicht noch einmal. */
function JedenTag({ daten: d }: { daten: HomeDaten }) {
  const einladung = d.frei?.lage;
  const pt = einladung === "pruefungstrainer" ? null : d.pruefungstrainer;
  const st = einladung === "woerter" ? null : d.sprachtrainer;
  if (!pt && !st && d.fachsprache.length === 0) return null;
  return (
    <Abschnitt id="jeden-tag" titel="Jeden Tag ein bisschen">
      <Liste>
        {pt && (
          <PruefungstrainerLink einstieg="home" href={pt.href} className={cn(ZEILE_STIL, ZEILE_ANTIPPBAR)}>
            <ZeileInhalt
              icon={GraduationCap}
              titel={PRUEFUNGSTRAINER_TITEL}
              erledigt={pt.erledigt}
              angabe={!pt.erledigt && pt.mitFragen ? "10 Min" : undefined}
              pfeil
            />
          </PruefungstrainerLink>
        )}
        {st && (
          <Zeile
            icon={Dumbbell}
            titel="Sprachtrainer"
            erledigt={st.erledigt}
            angabe={!st.erledigt && st.woerter ? woerterText(st.woerter) : undefined}
            href={st.href}
          />
        )}
        {d.fachsprache.map((e) => (
          <Zeile
            key={e.einheitId}
            icon={MessageCircle}
            titel="Fachsprache"
            zusatz={e.titel}
            erledigt={e.erledigt}
            angabe={!e.erledigt && e.dauerMinuten ? `${e.dauerMinuten} Min` : undefined}
            href={e.href}
          />
        ))}
      </Liste>
    </Abschnitt>
  );
}

function Kompetenzen({ modul, ringe }: { modul: NonNullable<HomeDaten["modul"]>; ringe: RingKompetenz[] }) {
  return (
    <Abschnitt
      id="kompetenzen"
      titel={modul.ueberzeile.startsWith("Modul") ? `Das lernst du in ${modul.ueberzeile}` : `Das lernst du: ${modul.name}`}
    >
      <Liste>
        {ringe.map((k) => (
          <Link key={k.id} href={kompetenzHref(k.id)} className={cn(ZEILE_STIL, ZEILE_ANTIPPBAR)}>
            <Ring prozent={k.prozent} groesse={56} />
            <span className={cn(UMBRUCH, "flex-1 text-[17px] font-semibold")}>
              {k.name}
              <span className="sr-only">, {k.prozent} Prozent</span>
            </span>
            <ChevronRight className="size-5 shrink-0" aria-hidden="true" />
          </Link>
        ))}
      </Liste>
    </Abschnitt>
  );
}

export function HomeAnsicht({ daten: d }: { daten: HomeDaten }) {
  const terminZeile = d.naechster && !nenntNaechstenTermin(d.zustand, d.frei);
  return (
    <div className="flex flex-col gap-5 text-ink md:gap-8">
      <Titel>{d.gruss}</Titel>
      {/* Handy: Hauptaufgabe, Jeden Tag, Termin, Kompetenzen. Laptop: die beiden mittleren rechts (SR-109). */}
      <div className="grid grid-cols-1 gap-6 min-[960px]:grid-cols-[1.35fr_1fr] min-[960px]:grid-rows-[auto_1fr] min-[960px]:gap-x-8">
        <div className="flex min-w-0 flex-col gap-6">
          <Hauptaufgabe
            zustand={d.zustand}
            frei={d.frei}
            trainer={d.trainer}
            testOffen={d.testOffen}
            praxisOffen={d.praxisOffen}
            weiterGehtEs={d.naechster && weiterText(d.naechster, d.heute)}
          />
          {d.weitere.length > 0 && (
            <Abschnitt id="heute-ausserdem" titel="Heute außerdem">
              <Liste>
                {d.weitere.map((e, i) => (
                  <WeitereZeile key={i} eintrag={e} trainer={d.trainer} praxisOffen={d.praxisOffen} />
                ))}
              </Liste>
            </Abschnitt>
          )}
          {d.offen && (
            <Abschnitt id="wenn-du-magst" titel="Wenn du magst">
              <Liste>
                <Zeile icon={BookOpen} titel={d.offen.titel} zusatz="Selbstlernen" href={lektionHref(d.offen.lessonId)} />
              </Liste>
            </Abschnitt>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-6 empty:hidden min-[960px]:row-span-2">
          <JedenTag daten={d} />
          {d.naechster && terminZeile && (
            <Abschnitt id="naechster-termin" titel="Nächster Termin">
              <Liste>
                <Zeile
                  icon={TERMIN_ICON[d.naechster.art]}
                  titel={TERMIN_NAME[d.naechster.art]}
                  zusatz={terminWann(d.naechster, d.heute)}
                  href={d.naechsterHref}
                />
              </Liste>
            </Abschnitt>
          )}
        </div>
        {d.modul && d.ringe.length > 0 && <Kompetenzen modul={d.modul} ringe={d.ringe} />}
      </div>
    </div>
  );
}
