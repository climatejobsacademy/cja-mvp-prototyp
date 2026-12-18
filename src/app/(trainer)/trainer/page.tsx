import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2 } from "lucide-react";

import { datumLang, heuteInBerlin, jetztInBerlin, plusTage, wochentagLang } from "@/lib/date";
import {
  getChatUngelesen,
  getNachtragOffen,
  getNaechsterLiveTermin,
  getSelbstlernen,
  getTrainerTag,
  requireCurrentTrainer,
  type EigenerPraxistag,
  type LiveTermin,
  type PraxisTermin,
} from "@/lib/queries/trainer-bereich";
import { getOffeneFreigaben } from "@/lib/queries/trainer-freigaben";
import { parseNowParameter } from "@/lib/stundenplan";
import {
  bestaetigtZaehlen,
  datumAusParameter,
  heuteKacheln,
  terminZustand,
  type KachelZiel,
  type NachtragStand,
  type TerminZustand,
} from "@/lib/trainer-tag";
import { chatKachel, selbstlernKachel, selbstlernKachelFehler } from "@/lib/trainer-lernende";
import { TRAINER_PFADE } from "@/lib/trainer-navigation";
import { cn } from "@/lib/utils";

import { NeuLaden } from "./lernende/auftraege/neu-laden";
import { WartetListe } from "./lernende/auftraege/wartet-liste";
import { KachelKarte } from "./kachel";
import { HAUPTKNOPF } from "./knopf";
import { SeitenKopf, TagPfeil } from "./seiten-kopf";
import { zeit, ZustandsMarke } from "./termin-karten";

// Trainer:innen "Heute" (SR-81, Paket G2; ergänzt 16.12.2026): Übersicht mit
// Kacheln „Anwesenheit“ und „Unterlagen“, Terminliste und Praxistagen der
// eigenen Kohorten an einem Tag, blätterbar. Jede Kachel führt auf eine
// eigene Seite (SR-122, 18.12.2026); alte Links mit ?ansicht= leiten dorthin
// weiter. Praxisberichte prüfen
// (SR-82) entfällt; die Rechte aus 0032 bleiben für die geplante
// Trainer-Übersicht (docs/decisions.md, 2026-11-30).

const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";
const grossAnfang = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Zeile in „Termine heute“: Uhrzeit, Titel, Stand von Unterlagen und Anwesenheit. */
function TerminZeile({ termin, zustand, href }: { termin: LiveTermin; zustand: TerminZustand; href: string }) {
  const { bestaetigt, gesamt } = bestaetigtZaehlen(termin.teilnehmende.map((t) => t.anwesenheit));
  const unterlagen = termin.lessonId
    ? termin.unterlagen.length === 0
      ? "keine Unterlagen"
      : termin.unterlagen.length === 1
        ? "1 Unterlage"
        : `${termin.unterlagen.length} Unterlagen`
    : null;
  const anwesenheit = zustand === "spaeter" ? null : gesamt > 0 && bestaetigt === gesamt ? "Anwesenheit bestätigt" : "Anwesenheit offen";
  const fehlt = (zustand === "vorbei" && termin.lessonId && termin.unterlagen.length === 0) || anwesenheit === "Anwesenheit offen";
  return (
    <li>
      <Link
        href={href}
        className={cn("flex min-h-14 flex-col gap-0.5 rounded-xl bg-white px-3.5 py-1.5 text-[15px] hover:bg-brand-soft/50 sm:flex-row sm:items-center sm:gap-4", FOKUS)}
      >
        <span className="w-[120px] shrink-0 font-bold text-brand">
          {zeit(termin.start)} – {zeit(termin.ende)}
        </span>
        <span className="min-w-0 flex-1 text-ink">
          {termin.titel} <ZustandsMarke zustand={zustand} />
        </span>
        <span className={cn("text-sm", fehlt ? "text-achtung" : "text-ink-muted")}>{[unterlagen, anwesenheit].filter(Boolean).join(" · ")}</span>
      </Link>
    </li>
  );
}

/** Hinweis oben auf „Heute“: Anwesenheit vergangener eigener Termine fehlt (SR-81, ohne Frist). */
function NachtragHinweis({ stand, href }: { stand: NachtragStand; href: string }) {
  const t = stand.aeltester;
  return (
    <section
      aria-label="Anwesenheit nachtragen"
      className="flex flex-col gap-3 rounded-2xl bg-achtung-tint px-[18px] py-3.5 sm:flex-row sm:items-center sm:gap-4"
    >
      <span aria-hidden="true" className="hidden size-9 shrink-0 items-center justify-center rounded-full bg-achtung text-lg font-bold text-white sm:flex">
        !
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-base font-bold text-achtung">
          {stand.anzahl === 1 ? "Anwesenheit fehlt noch" : `Anwesenheit fehlt noch bei ${stand.anzahl} Terminen`}
        </h2>
        <p className="text-[15px] text-ink">
          {stand.anzahl > 1 && "Der älteste: "}
          {datumLang(t.datum)}
          {t.start && ` · ${zeit(t.start)}`} {t.titel} · {t.erfasst} von {t.gesamt} erfasst
        </p>
      </div>
      <Link
        href={href}
        className={cn("inline-flex min-h-12 shrink-0 items-center justify-center rounded-full bg-achtung px-5 text-[15px] font-semibold whitespace-nowrap text-white hover:bg-achtung/90", FOKUS)}
      >
        Jetzt nachtragen
      </Link>
    </section>
  );
}

function PraxisKarte({ termin, zustand }: { termin: PraxisTermin; zustand: TerminZustand }) {
  return (
    <section
      aria-label={`Praxisauftrag ${termin.titel}`}
      className={cn("flex flex-col gap-2.5 rounded-[20px] bg-brand-tint px-4 py-5 md:px-[22px]", zustand === "jetzt" && "ring-2 ring-lime")}
    >
      <div>
        <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-brand">
          {[termin.start ? `${zeit(termin.start)} – ${zeit(termin.ende)}` : "ganztägig", "Praxistag", termin.kohorten.join(", "), termin.eigener ? "dein Termin" : null]
            .filter(Boolean)
            .join(" · ")}
          <ZustandsMarke zustand={zustand} />
        </p>
        <h2 className="mt-0.5 text-xl leading-snug font-semibold text-ink">{termin.titel}</h2>
      </div>
      <ul className="grid rounded-xl bg-white px-3.5 py-1 sm:grid-cols-2 sm:gap-x-7">
        {termin.lernende.map((l) => (
          <li key={l.personId} className="flex min-h-11 items-center justify-between gap-3 border-b border-line text-[15px] text-ink">
            <span className="min-w-0 truncate">{l.name}</span>
            <span className={cn("shrink-0 text-[13px]", l.durchgefuehrt ? "font-semibold text-brand" : "text-ink-muted")}>
              {l.durchgefuehrt ? "erledigt" : "geplant"}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Eigener Praxistag (SR-120): auch ohne Auftrag sichtbar; in Modulen mit
 * Zuweisung führt der Knopf zum Zuweisen aus dem Pool (SR-121).
 */
function PraxistagKarte({ tag, href, zustand }: { tag: EigenerPraxistag; href: string; zustand: TerminZustand }) {
  return (
    <section
      aria-label={`Praxistag ${tag.kohorte}`}
      className={cn(
        "flex flex-col gap-3 rounded-[20px] bg-brand-tint px-4 py-5 sm:flex-row sm:items-center sm:justify-between md:px-[22px]",
        zustand === "jetzt" && "ring-2 ring-lime"
      )}
    >
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-brand">
          {[tag.start ? `${zeit(tag.start)} – ${zeit(tag.ende)}` : "ganztägig", tag.labor ? "Labortag" : "Praxistag", tag.kohorte, tag.standort, "dein Termin"]
            .filter(Boolean)
            .join(" · ")}
          <ZustandsMarke zustand={zustand} />
        </p>
        <h2 className="mt-0.5 text-xl leading-snug font-semibold text-ink">
          {tag.zuweisung ? "Praxisaufträge vor Ort zuweisen" : tag.labor ? "Labortag" : "Praxistag"}
        </h2>
      </div>
      {tag.zuweisung && (
        <Link
          href={href}
          className={HAUPTKNOPF}
        >
          Aufträge zuweisen
        </Link>
      )}
    </section>
  );
}

export default async function TrainerHeute({
  searchParams,
}: {
  searchParams: Promise<{ datum?: string; now?: string; ansicht?: string }>;
}) {
  const trainer = await requireCurrentTrainer();
  const { datum: datumParam, now, ansicht: ansichtParam } = await searchParams;
  // ?now nur außerhalb von Production (wie Home und Stundenplan).
  const simuliert = process.env.VERCEL_ENV !== "production" ? parseNowParameter(now) : null;
  const jetzt = simuliert ?? jetztInBerlin();
  const heute = jetzt.slice(0, 10) || heuteInBerlin();
  const datum = datumAusParameter(datumParam, heute);
  const nowZusatz = simuliert && now ? `&now=${encodeURIComponent(now)}` : "";
  // Eigene Seiten für Anwesenheit und Unterlagen (SR-122); alte Detail-Links leiten weiter.
  const seite = (art: "anwesenheit" | "unterlagen", d: string, anker?: string) =>
    `${art === "anwesenheit" ? TRAINER_PFADE.anwesenheit : TRAINER_PFADE.unterlagen}?datum=${d}${nowZusatz}${anker ? `#${anker}` : ""}`;
  if (ansichtParam === "anwesenheit" || ansichtParam === "unterlagen") redirect(seite(ansichtParam, datum));
  const [tag, nachtrag] = await Promise.all([
    getTrainerTag(trainer.personId, datum),
    datum === heute ? getNachtragOffen(trainer.personId, heute) : Promise.resolve(null),
  ]);
  const [naechster, selbstlernen, chat, wartet] = await Promise.all([
    tag.live.length === 0 && tag.praxis.length === 0 && tag.praxistage.length === 0 ? getNaechsterLiveTermin(datum, heute) : Promise.resolve(null),
    // SR-117: Selbstlernen und Chat zeigen immer den Stand von jetzt, auch an anderen Tagen.
    getSelbstlernen(heute),
    getChatUngelesen(),
    // SR-67: offene Freigaben oben auf „Heute“ (Canvas „Wartet auf dich“), nur am heutigen Tag.
    datum === heute ? getOffeneFreigaben(heute) : Promise.resolve([]),
  ]);

  const link = (d: string) => `/trainer?datum=${d}${nowZusatz}`;
  const zustand = (t: { start: string | null; ende: string | null }) => terminZustand(jetzt, datum, t.start, t.ende);
  // Kleine Zeile über dem Datum (Canvas): „Heute“, „Morgen“, „Gestern“, sonst nichts.
  const titel = datum === heute ? "Heute" : datum === plusTage(heute, 1) ? "Morgen" : datum === plusTage(heute, -1) ? "Gestern" : "";

  // Kohorten des Tages als Etiketten oben (Canvas: Kohorten-Wahl; eine Auswahl gibt es noch nicht).
  const kohorten = [...new Set([...[...tag.live, ...tag.praxis].flatMap((t) => t.kohorten), ...tag.praxistage.map((p) => p.kohorte)].filter(Boolean))];
  const kopf = (hinweis: string) => (
    <SeitenKopf
      titel={grossAnfang(datumLang(datum))}
      kohorten={kohorten}
      hinweis={
        <>
          {hinweis && <span>{hinweis}</span>}
          {datum !== heute && (
            <Link href={link(heute)} className={cn("rounded text-brand underline-offset-4 hover:underline", FOKUS)}>
              zu heute
            </Link>
          )}
        </>
      }
      vor={<TagPfeil richtung="zurueck" href={link(plusTage(datum, -1))} />}
      nach={<TagPfeil richtung="vor" href={link(plusTage(datum, 1))} />}
    />
  );
  // ---------- Übersicht ----------
  const nurPraxis = tag.live.length === 0 && (tag.praxis.length > 0 || tag.praxistage.length > 0);
  // Praxistage mit Zuweisung immer; andere nur, wenn an dem Tag noch kein Auftrag ihrer Kohorte steht (SR-120).
  const praxistagKarten = tag.praxistage.filter((p) => p.zuweisung || !tag.praxis.some((t) => t.kohorten.includes(p.kohorte)));
  const zuweisenLink = (id: string) => `/trainer/lernende/praxistage/${id}${simuliert && now ? `?now=${encodeURIComponent(now)}` : ""}`;
  const kacheln = heuteKacheln(
    tag.live.map((t) => {
      const { bestaetigt, gesamt } = bestaetigtZaehlen(t.teilnehmende.map((x) => x.anwesenheit));
      return {
        id: t.id,
        titel: t.titel,
        start: t.start,
        zustand: zustand(t),
        erfasst: bestaetigt,
        gesamt,
        unterlagenPlatz: !!t.lessonId,
        unterlagen: t.unterlagen.length,
      };
    }),
    naechster
      ? {
          text: `${datumLang(naechster.datum)}${naechster.start ? `, ${zeit(naechster.start)}` : ""}`,
          tag: wochentagLang(naechster.datum),
        }
      : null
  );
  const ziel = (z: KachelZiel): string | null => {
    if (z === "anwesenheit") return seite("anwesenheit", datum);
    if (z === "unterlagen") return seite("unterlagen", datum);
    if (z === "lernende") return TRAINER_PFADE.selbstlernen;
    if (z === "chat") return TRAINER_PFADE.chat;
    if (!naechster) return null;
    return z === "naechster" ? link(naechster.datum) : seite("unterlagen", naechster.datum);
  };

  // Eine Person in zwei Kohorten zählt einmal.
  const staende = [...new Map((selbstlernen ?? []).flatMap((k) => k.staende).map((s) => [s.personId, s])).values()];
  const slKachel = selbstlernen === null ? selbstlernKachelFehler() : selbstlernKachel(staende, heute);
  const chKachel = chatKachel(chat.kohorten, chat.ungelesen);
  // „Alles erledigt“ erst, wenn auch Selbstlernen und Chat ruhig sind (SR-81, ergänzt 16.12.2026).
  const alleErledigt = kacheln.allesErledigt && slKachel.fertig && chKachel.fertig && wartet.length === 0;

  return (
    <div className="flex flex-col gap-5">
      {kopf(titel)}

      {nachtrag && <NachtragHinweis stand={nachtrag} href={seite("anwesenheit", nachtrag.aeltester.datum, `termin-${nachtrag.aeltester.id}`)} />}

      {wartet.length > 0 && (
        <section aria-labelledby="wartet-titel" className="flex flex-col gap-2 rounded-[20px] bg-brand-soft px-4 py-5 md:px-[22px]">
          <NeuLaden sekunden={15} />
          <h2 id="wartet-titel" className="mb-1 flex items-center gap-2 text-xl font-semibold text-ink">
            Wartet auf dich
            <span className="min-w-5 rounded-full bg-wartet px-[7px] text-center text-xs leading-5 font-bold text-white">{wartet.length}</span>
          </h2>
          <WartetListe liste={wartet} />
          <Link href={TRAINER_PFADE.auftraege} className={cn("mt-1 w-fit rounded text-[15px] font-semibold text-brand underline-offset-4 hover:underline", FOKUS)}>
            Alle Aufträge und Freigaben
          </Link>
        </section>
      )}

      {alleErledigt && (
        <p role="status" className="flex items-center gap-3 rounded-2xl bg-brand-soft px-[18px] py-3.5 text-base font-semibold text-brand">
          <CheckCircle2 className="size-[22px] shrink-0" aria-hidden="true" />
          {datum === heute ? "Alles erledigt für heute. Danke dir!" : "An diesem Tag ist alles erledigt. Danke dir!"}
        </p>
      )}

      <div className="grid gap-[18px] sm:grid-cols-2 lg:grid-cols-4">
        {(nurPraxis ? [slKachel, chKachel] : [kacheln.anwesenheit, kacheln.unterlagen, slKachel, chKachel]).map((k) => (
          <KachelKarte key={k.titel} kachel={k} href={k.knopf ? ziel(k.knopf.ziel) : null} />
        ))}
      </div>

      {tag.live.length > 0 && (
        <section aria-labelledby="termine-titel" className="flex flex-col gap-2 rounded-[20px] bg-brand-tint px-4 py-5 md:px-[22px]">
          <h2 id="termine-titel" className="mb-1 text-lg font-semibold text-ink">
            {datum === heute ? "Termine heute" : "Termine an diesem Tag"}
          </h2>
          <ul className="flex flex-col gap-2">
            {tag.live.map((t) => (
              <TerminZeile
                key={t.id}
                termin={t}
                zustand={zustand(t)}
                href={seite(zustand(t) === "spaeter" ? "unterlagen" : "anwesenheit", datum, `termin-${t.id}`)}
              />
            ))}
          </ul>
        </section>
      )}

      {praxistagKarten.map((p) => (
        <PraxistagKarte key={p.id} tag={p} href={zuweisenLink(p.id)} zustand={zustand(p)} />
      ))}
      {praxistagKarten.length > 0 && (
        <Link href={TRAINER_PFADE.praxistage} className={cn("-mt-2 w-fit rounded text-[15px] font-semibold text-brand underline-offset-4 hover:underline", FOKUS)}>
          Alle deine Praxistage
        </Link>
      )}

      {tag.praxis.length > 0 && (
        <>
          {tag.praxis.map((t) => (
            <PraxisKarte key={t.id} termin={t} zustand={zustand(t)} />
          ))}
        </>
      )}
    </div>
  );
}
