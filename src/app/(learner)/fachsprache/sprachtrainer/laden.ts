import { datumKurz, heuteInBerlin, montagDerWoche } from "@/lib/date";
import { getModuleDerKohorte, type ModulMitZeitraum } from "@/lib/queries/modul";
import { requireCurrentLearner } from "@/lib/queries/session";
import { getModulIdFuerWarmup, getSprachtrainerVokabeln } from "@/lib/queries/sprachtrainer";
import { getStundenplanDerPerson } from "@/lib/queries/stundenplan";
import { fachspracheEinheitAn } from "@/lib/schalter";
import { filterAus, filterOptionen, gefiltert, type TrainerFilter, type TrainerVokabel } from "@/lib/sprachtrainer";
import { zeitraumText } from "@/lib/stundenplan";

// Gemeinsames Laden für Sprachtrainer und Druckliste (SR-101): Modul aus
// `modul`, sonst aus `warmup` (Einstieg am Ende des Warm-ups), sonst das
// aktuelle, sonst das erste Modul der Kohorte. Wörter aus den Warm-ups, die im
// Stundenplan des Moduls liegen; Filter aus `woche` bzw. `tag`.

export type SprachtrainerParameter = {
  modul?: string;
  warmup?: string;
  woche?: string | string[];
  tag?: string | string[];
};

export type FilterLink = {
  label: string;
  filter: TrainerFilter;
  aktiv: boolean;
};

export type SprachtrainerDaten = {
  modul: ModulMitZeitraum;
  filter: TrainerFilter;
  /** Alle Wörter des Moduls */
  alle: TrainerVokabel[];
  /** Wörter der Auswahl */
  auswahl: TrainerVokabel[];
  /** "Woche 2 · 11. – 15. Jan." bzw. "Di, 05.01."; null ohne Filter */
  filterText: string | null;
  wochen: FilterLink[];
  /** Tage der gewählten Woche (bzw. der Woche des gewählten Tags); leer ohne Filter */
  tage: FilterLink[];
};

/** null = 404 (Schalter aus, kein Modul). */
export async function ladeSprachtrainer(p: SprachtrainerParameter, mitBildern: boolean): Promise<SprachtrainerDaten | null> {
  if (!fachspracheEinheitAn()) return null;
  const learner = await requireCurrentLearner();
  const heute = heuteInBerlin();
  const modulListe = await getModuleDerKohorte(learner.programmeId, learner.cohortId, heute);

  const ausWarmup = !p.modul && p.warmup ? await getModulIdFuerWarmup(p.warmup) : null;
  const modul =
    modulListe.find((m) => m.id === (p.modul ?? ausWarmup)) ??
    (p.modul ? undefined : (modulListe.find((m) => m.status === "aktuell") ?? modulListe[0]));
  if (!modul) return null;

  const plan = modul.von && modul.bis ? await getStundenplanDerPerson(modul.von, modul.bis) : [];
  const alle = await getSprachtrainerVokabeln(plan, mitBildern);
  const filter = filterAus(p.tag, p.woche);
  const optionen = filterOptionen(alle);

  const wocheLabel = (montag: string) => {
    const nr = optionen.wochen.indexOf(montag) + 1;
    return `${nr > 0 ? `Woche ${nr} · ` : ""}${zeitraumText(montag, true)}`;
  };
  const gewaehlteWoche = filter.art === "woche" ? filter.montag : filter.art === "tag" ? montagDerWoche(filter.datum) : null;

  return {
    modul,
    filter,
    alle,
    auswahl: gefiltert(alle, filter),
    filterText: filter.art === "woche" ? wocheLabel(filter.montag) : filter.art === "tag" ? datumKurz(filter.datum) : null,
    wochen: optionen.wochen.map((montag) => ({
      label: wocheLabel(montag),
      filter: { art: "woche", montag },
      aktiv: gewaehlteWoche === montag,
    })),
    tage: gewaehlteWoche
      ? optionen.tage
          .filter((t) => montagDerWoche(t) === gewaehlteWoche)
          .map((datum) => ({
            label: datumKurz(datum),
            filter: { art: "tag", datum },
            aktiv: filter.art === "tag" && filter.datum === datum,
          }))
      : [],
  };
}
