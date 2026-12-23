import { datumKurz, heuteInBerlin } from "@/lib/date";
import { getModuleDerKohorte, type ModulMitZeitraum } from "@/lib/queries/modul";
import { requireCurrentLearner } from "@/lib/queries/session";
import { getModulIdFuerWarmup, getSprachtrainerWoerter } from "@/lib/queries/sprachtrainer";
import { getStundenplanDerPerson } from "@/lib/queries/stundenplan";
import { fachspracheEinheitAn } from "@/lib/schalter";
import { auswahlAus, filterOptionen, gefiltert, REITER, reiterFilter, type Reiter, type TrainerFilter, type TrainerVokabel, vokabelEinstieg, zurueckZiel } from "@/lib/sprachtrainer";
import { parseNowParameter, zeitraumText } from "@/lib/stundenplan";

// Gemeinsames Laden für Sprachtrainer und Druckliste (SR-101, Reiter SR-110):
// Modul aus `modul`, sonst aus `warmup` (Einstieg am Ende des Warm-ups), sonst
// das aktuelle, sonst das erste Modul der Kohorte. Wörter aus den Warm-ups,
// die im Stundenplan des Moduls liegen; Auswahl aus `reiter`, für alte
// Adressen aus `woche` bzw. `tag`, sonst nach der Startlogik.

export type SprachtrainerParameter = {
  modul?: string;
  warmup?: string;
  reiter?: string | string[];
  /** Wort-Kennung aus der Worterklärung (SR-24 Ergänzung E): Tag des Warm-ups bzw. ganzes Modul */
  vokabel?: string | string[];
  /** Seite einer Lektion, von der man kam (Worterklärung); nur geprüfte Adressen, siehe zurueckZiel */
  zurueck?: string | string[];
  woche?: string | string[];
  tag?: string | string[];
  /** Simuliertes „jetzt“ zum Testen wie auf Home (?now=2027-01-04T08:00), nie auf Production */
  now?: string | string[];
};

export type SprachtrainerDaten = {
  modul: ModulMitZeitraum;
  /** Gewählter Reiter; null bei alter Adresse mit `woche` oder `tag` */
  reiter: Reiter | null;
  filter: TrainerFilter;
  /** Alle Wörter des Moduls */
  alle: TrainerVokabel[];
  /** Wörter der Auswahl */
  auswahl: TrainerVokabel[];
  /** "Di, 08.12." bzw. "Woche 2 · 7. – 13. Dez."; null für das ganze Modul */
  filterText: string | null;
  /** Warm-ups von heute, nur im Reiter „Heute“; nach der letzten Karte erledigt */
  heuteWarmups: string[];
  /** Auswahl und Titelzeile jedes Reiters: der Reiterwechsel läuft im Browser, ohne neuen Serveraufruf */
  reiterAuswahl: Record<Reiter, { auswahl: TrainerVokabel[]; filterText: string | null }>;
  /** Warm-ups von heute, unabhängig vom Reiter (nur für „Heute“ wird erledigt gemeldet) */
  heuteWarmupsAlle: string[];
  /** "&now=…", wenn ein simuliertes Datum aktiv ist; sonst "" (für Reiter- und Listen-Links) */
  nowZusatz: string;
  /** Einstieg aus der Worterklärung eines Worts; die Messung meldet dann das Ziel `vokabel` */
  vonVokabel: boolean;
  /** Wohin „Zurück“ führt; null = Startseite */
  zurueck: { href: string; label: string } | null;
};

/** null = 404 (Schalter aus, kein Modul). */
export async function ladeSprachtrainer(p: SprachtrainerParameter, mitBildern: boolean): Promise<SprachtrainerDaten | null> {
  if (!fachspracheEinheitAn()) return null;
  const learner = await requireCurrentLearner();
  const now = typeof p.now === "string" ? p.now : undefined;
  const simuliert = process.env.VERCEL_ENV !== "production" ? parseNowParameter(now) : null;
  const heute = simuliert ? simuliert.slice(0, 10) : heuteInBerlin();
  const zurueck = zurueckZiel(p.zurueck);
  // Zusatz für Reiter- und Listen-Links: simuliertes „jetzt“ und Rücksprung bleiben beim Umschalten erhalten.
  const nowZusatz = (simuliert && now ? `&now=${encodeURIComponent(now)}` : "") + (zurueck ? `&zurueck=${encodeURIComponent(zurueck.href)}` : "");
  const modulListe = await getModuleDerKohorte(learner.programmeId, learner.cohortId, heute);

  const ausWarmup = !p.modul && p.warmup ? await getModulIdFuerWarmup(p.warmup) : null;
  const modul =
    modulListe.find((m) => m.id === (p.modul ?? ausWarmup)) ??
    (p.modul ? undefined : (modulListe.find((m) => m.status === "aktuell") ?? modulListe[0]));
  if (!modul) return null;

  const plan = modul.von && modul.bis ? await getStundenplanDerPerson(modul.von, modul.bis) : [];
  const { vokabeln: alle, heuteWarmups, heuteErledigt } = await getSprachtrainerWoerter(plan, heute, mitBildern);
  const vokabelId = typeof p.vokabel === "string" ? p.vokabel : null;
  const { reiter, filter } = vokabelId ? vokabelEinstieg(alle, vokabelId) : auswahlAus(p, alle, heute, heuteErledigt);
  const optionen = filterOptionen(alle);

  const wocheLabel = (montag: string) => {
    const nr = optionen.wochen.indexOf(montag) + 1;
    return `${nr > 0 ? `Woche ${nr} · ` : ""}${zeitraumText(montag, true)}`;
  };

  const textFuer = (f: TrainerFilter) =>
    f.art === "woche" ? wocheLabel(f.montag) : f.art === "tag" ? datumKurz(f.datum) : null;
  const reiterAuswahl = Object.fromEntries(
    REITER.map((r) => {
      const f = reiterFilter(r, heute);
      return [r, { auswahl: gefiltert(alle, f), filterText: textFuer(f) }];
    })
  ) as SprachtrainerDaten["reiterAuswahl"];

  return {
    modul,
    reiter,
    reiterAuswahl,
    heuteWarmupsAlle: heuteWarmups,
    filter,
    alle,
    auswahl: gefiltert(alle, filter),
    filterText: filter.art === "woche" ? wocheLabel(filter.montag) : filter.art === "tag" ? datumKurz(filter.datum) : null,
    heuteWarmups: reiter === "heute" ? heuteWarmups : [],
    nowZusatz,
    vonVokabel: vokabelId !== null,
    zurueck,
  };
}
