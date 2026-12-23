import { heuteInBerlin, jetztInBerlin, montagDerWoche, plusTage } from "@/lib/date";
import { begruessungText, freieLage, getDayState, istWochenende, weitereHeute } from "@/lib/home-tag";
import { pruefungstrainerFreigeschaltet, pruefungstrainerHref } from "@/lib/pruefungstrainer";
import { getKompetenzFortschritt } from "@/lib/queries/competencies";
import { getEinstiegeHeute, getTagesAgendaHeute } from "@/lib/queries/heute";
import { geschlosseneLektionen, getNachholLektion, modulHatWoerter, testNochOffen } from "@/lib/queries/home";
import { getAktuellesModul, getModulKompetenzen } from "@/lib/queries/modul";
import { getPruefungstrainerAb, getPruefungstrainerStand } from "@/lib/queries/pruefungstrainer";
import { getNaechsterTermin } from "@/lib/queries/schedule";
import { requireCurrentLearner } from "@/lib/queries/session";
import { getSprachtrainerWoerter } from "@/lib/queries/sprachtrainer";
import { getStundenplan } from "@/lib/queries/stundenplan";
import { getMeineTrainer } from "@/lib/queries/trainer";
import { PRAXISAUFGABE_LINK } from "@/lib/schalter";
import { mitReiterHeute, reiterHref, sprachtrainerHref, woerterVonHeute } from "@/lib/sprachtrainer";
import { parseNowParameter } from "@/lib/stundenplan";

import type { FreierTag } from "./hauptaufgabe";
import { HomeAnsicht, type HomeDaten } from "./home-ansicht";
import { aktivitaeten } from "./home-hilfen";
import { TestzeitHinweis } from "./testzeit-hinweis";

// Home (SR-73, SR-93, SR-109): lädt die Daten und übergibt sie an HomeAnsicht.
// Welche Hauptaufgabe gilt, entscheiden getDayState und freieLage.

// Ladezeit (23.12.2026): eine Minute im Browser merken, damit Hin- und Herspringen
// sofort geht. Speichern (Server Actions mit revalidatePath) und router.refresh() leeren ihn.
export const unstable_dynamicStaleTime = 60;

export default async function HomePage({ searchParams }: { searchParams: Promise<{ now?: string }> }) {
  const learner = await requireCurrentLearner();
  const { now } = await searchParams;

  // Simuliertes "jetzt" zum Testen der Lagen, z. B. /home?now=2026-10-09T13:05
  // (Berliner Zeit). Nur lokal und in Previews, nie auf Production.
  const simuliert = process.env.VERCEL_ENV !== "production" ? parseNowParameter(now) : null;
  const jetzt = simuliert ?? jetztInBerlin();
  const heute = simuliert ? simuliert.slice(0, 10) : heuteInBerlin();
  const testNow = simuliert && now ? now : null;
  const nowZusatz = testNow ? `&now=${encodeURIComponent(testNow)}` : "";
  const { organisationId, cohortId, enrolmentId, personId } = learner;

  // Hängt nur am Modul, nicht an den übrigen Abfragen (Ladezeit, 23.12.2026).
  const modulLaden = getAktuellesModul(learner.programmeId, cohortId, heute);
  const [tag, naechster, modul, alleKompetenzen, trainer, einstiege, ptAb, ptStand, geschlossen, modulKompetenzen, modulWoerter] = await Promise.all([
    getTagesAgendaHeute(organisationId, cohortId, enrolmentId, personId, heute),
    getNaechsterTermin(organisationId, cohortId, enrolmentId, heute),
    modulLaden,
    getKompetenzFortschritt(personId, learner.programmeId),
    getMeineTrainer(),
    getEinstiegeHeute(organisationId, cohortId, enrolmentId, personId, heute),
    getPruefungstrainerAb(cohortId),
    // Das simulierte Datum übernimmt die Datenbank nur mit Testschalter (Staging).
    getPruefungstrainerStand(null, testNow ? heute : null),
    geschlosseneLektionen(personId),
    modulLaden.then((m) => getModulKompetenzen(m ? [m.id] : [])),
    modulLaden.then((m) => (m ? modulHatWoerter(cohortId, enrolmentId, m) : false)),
  ]);

  // Wörter von heute öffnen den Reiter „Heute“ (SR-109), sonst gilt die Startlogik (SR-110).
  const { warmup, einheiten } = woerterVonHeute(mitReiterHeute(einstiege, tag.datum, modul?.id ?? null, nowZusatz).get(tag.datum) ?? []);
  const heuteAktiv = aktivitaeten(tag, geschlossen);
  const vorlaeufig = getDayState(jetzt, heuteAktiv);
  const istFrei = vorlaeufig.zustand === "F";

  // Offenes von früher gibt es nur am freien Tag: am Wochenende die zuletzt geplante, sonst die älteste Lektion.
  const nachholen = istFrei
    ? await getNachholLektion(organisationId, cohortId, enrolmentId, personId, heute, geschlossen, !istWochenende(heute))
    : null;
  const mitWoertern = !!warmup || modulWoerter;
  const zustand = getDayState(jetzt, { ...heuteAktiv, nachholen });

  const pruefungstrainer: HomeDaten["pruefungstrainer"] =
    ptStand && (ptStand.sichtbar || pruefungstrainerFreigeschaltet(ptAb, heute))
      ? { href: pruefungstrainerHref(null, testNow), mitFragen: ptStand.gesamt > 0, erledigt: ptStand.runde_heute }
      : null;

  let frei: FreierTag | null = null;
  if (zustand.zustand === "F") {
    // Die Wörter der Woche braucht es nur, wenn der Prüfungstrainer nicht einladen kann.
    const mitWochenWoertern =
      !!modul && mitWoertern && !pruefungstrainer?.mitFragen && (await hatWochenWoerter(modul, heute, { organisationId, cohortId, enrolmentId, learnerId: personId }));
    frei = {
      lage: freieLage(heute, nachholen, pruefungstrainer, mitWochenWoertern),
      // Feier- und Puffertag nennen den Anlass; anderes wäre selbst die Hauptaufgabe.
      anlass: tag.sonder[0]?.titel ?? null,
      nachholen,
      pruefungstrainerHref: pruefungstrainerHref(null, testNow),
      woerterHref: modul ? reiterHref(modul.id, "woche", undefined, nowZusatz) : null,
    };
  }

  // „Test offen“ nur, wenn die Lektion schon begonnen ist: Alles davor ist freiwillig, offen bleibt der Test.
  const lektion = zustand.zustand === "C" ? zustand.fokus : frei?.lage === "offen" ? nachholen : null;
  const testOffen = !!lektion?.begonnen && (await testNochOffen(lektion.lessonId, personId));

  // Ringe in der Reihenfolge von modul_competency; nur erreichte Teilschritte zählen (competency_fulfilment).
  const kompetenzById = new Map(alleKompetenzen.map((k) => [k.id, k]));
  const ringe = (modul ? (modulKompetenzen.get(modul.id) ?? []) : []).flatMap((mk) => {
    const k = kompetenzById.get(mk.competencyId);
    return k ? [{ id: k.id, name: k.name, prozent: k.fortschrittProzent }] : [];
  });

  return (
    <div data-breit className="flex flex-col gap-6">
      {simuliert && <TestzeitHinweis heute={heute} jetzt={jetzt} />}
      <HomeAnsicht
        daten={{
          gruss: begruessungText(learner.rufname.trim(), jetzt),
          heute,
          zustand,
          frei,
          testOffen,
          weitere: weitereHeute(jetzt, heuteAktiv, zustand),
          praxisOffen: PRAXISAUFGABE_LINK,
          offen: frei && frei.lage !== "offen" ? nachholen : null,
          trainer,
          pruefungstrainer,
          sprachtrainer:
            modul && mitWoertern
              ? {
                  href: warmup?.href ?? sprachtrainerHref(modul.id, undefined, undefined, nowZusatz),
                  woerter: warmup?.woerter ?? null,
                  erledigt: warmup?.erledigt ?? false,
                }
              : null,
          fachsprache: einheiten,
          naechster,
          naechsterHref: naechster ? `/schedule?ansicht=tag&datum=${naechster.datum}${nowZusatz}` : "/schedule",
          modul,
          ringe,
        }}
      />
    </div>
  );
}

/** Hat die laufende Woche Wörter des aktuellen Moduls? Wie der Reiter „Diese Woche“, ohne Bildlinks. */
async function hatWochenWoerter(
  modul: { von: string | null; bis: string | null },
  heute: string,
  person: Parameters<typeof getStundenplan>[0]
): Promise<boolean> {
  const montag = montagDerWoche(heute);
  const plan = await getStundenplan(person, montag, plusTage(montag, 6));
  const imModul = plan.filter((t) => (!modul.von || t.datum >= modul.von) && (!modul.bis || t.datum <= modul.bis));
  return imModul.length > 0 && (await getSprachtrainerWoerter(imModul, heute, false)).vokabeln.length > 0;
}
