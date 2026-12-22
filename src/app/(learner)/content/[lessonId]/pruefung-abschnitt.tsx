"use client";

// Abschnitt „Prüfungsfragen“ einer Selbstlern-Lektion (SR-105, SR-100).
// Übersicht mit Stand und letztem Ergebnis, dann eine Frage nach der anderen:
// Antwort wählen, „Antwort abgeben“ (endgültig), sofort Rückmeldung mit
// Erklärungen. Ziehung, Wertung und Abschluss macht die Datenbank; nach dem
// letzten Durchgang lädt die Seite den neuen Stand vom Server.

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, ClipboardCheck, GraduationCap, Maximize2, X } from "lucide-react";

import { ZaehltNichtEtikett } from "@/components/zaehlt-nicht-etikett";
import { PruefungstrainerLink } from "@/components/lern-ereignis/lern-ereignis";
import { ZoomFenster } from "@/components/bild-zoom";
import { MarkierterText } from "@/components/fachsprache/vokabel-bereich";
import { FormelText } from "@/components/formel-text";
import { KartenBild } from "@/components/fachsprache/karten-bild";
import {
  GEWERTETE_DURCHGAENGE,
  durchgangText,
  ersteOffene,
  gesamtstand,
  mindestRichtig,
  optionName,
  prozent,
  rueckmeldung,
  type Antwort,
  type Durchgang,
  type Frage,
} from "@/lib/pruefung";
import type { PruefungStand } from "@/lib/queries/pruefung";
import { ChatAusImTest } from "@/components/lernhilfen/chat-hinweis-kontext";
import { cn } from "@/lib/utils";

import { LOB, Rueckmeldung, type Meldung } from "./native-lektion";
import { pruefungAntworten, pruefungStarten } from "./pruefung-actions";

const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";
const PRIMAER = cn(
  "inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full bg-brand px-5 text-[15px] font-bold text-white transition-[background-color] hover:bg-brand/90 disabled:cursor-not-allowed disabled:opacity-45 [&_svg]:size-[17px] motion-reduce:transition-none",
  FOKUS
);
const FLAECHE = "flex flex-col gap-5 rounded-zeile bg-self-tint p-5 md:p-6";
// Eine abgegebene Antwort bleibt; daher kein „Versuch’s nochmal“ wie in der Lektion.
const DANEBEN: Meldung[] = [
  { emoji: "🤔", text: "Nicht ganz." },
  { emoji: "💡", text: "Knapp daneben." },
  { emoji: "🧐", text: "Das war es nicht." },
];

type Lauf = { durchgangId: string; fragen: Frage[]; index: number };

export function PruefungAbschnitt({
  lessonId,
  stand,
  pruefungstrainerHref = null,
}: {
  lessonId: string;
  stand: PruefungStand;
  /** Prüfungstrainer (SR-118): nach jedem abgeschlossenen Durchgang ein Verweis, wenn er für die Kohorte an ist */
  pruefungstrainerHref?: string | null;
}) {
  const router = useRouter();
  const [lauf, setLauf] = useState<Lauf | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laedt, startTransition] = useTransition();

  const alle = stand.durchgaenge;
  const offen = alle.find((d) => d.richtig === null) ?? null;

  function starten() {
    setFehler(null);
    if (offen && stand.offeneFragen) {
      setLauf({
        durchgangId: offen.id,
        fragen: stand.offeneFragen,
        index: Math.min(ersteOffene(stand.offeneFragen), stand.offeneFragen.length - 1),
      });
      return;
    }
    startTransition(async () => {
      const r = await pruefungStarten(lessonId);
      if (!r.ok) {
        setFehler(r.fehler);
        return;
      }
      setLauf({ durchgangId: r.durchgangId, fragen: r.fragen, index: Math.min(ersteOffene(r.fragen), r.fragen.length - 1) });
    });
  }

  function beenden() {
    setLauf(null);
    startTransition(() => router.refresh());
  }

  return (
    <section aria-labelledby="pruefung-titel" className="flex flex-col gap-3">
      <h2 id="pruefung-titel" tabIndex={-1} className="flex scroll-mt-24 items-center gap-2 font-heading text-[22px] text-ink outline-none">
        <ClipboardCheck className="size-5 text-self" aria-hidden="true" />
        Prüfungsfragen
      </h2>
      {lauf && <ChatAusImTest />}
      {lauf ? (
        <DurchgangAnsicht
          lessonId={lessonId}
          lauf={lauf}
          setLauf={setLauf}
          beschriftung={durchgangText(offen ?? naechster(alle), offen ? alle : [...alle, naechster(alle)])}
          onEnde={beenden}
        />
      ) : (
        <Uebersicht
          alle={alle}
          ziehgroesse={stand.ziehgroesse}
          offeneFragen={stand.offeneFragen}
          laedt={laedt}
          onStart={starten}
          fehler={fehler}
          pruefungstrainerHref={pruefungstrainerHref}
        />
      )}
    </section>
  );
}

/** Platzhalter für den Durchgang, der gerade beginnt (für die Beschriftung). */
function naechster(alle: Durchgang[]): Durchgang {
  return { id: "neu", nummer: alle.length + 1, anzahlFragen: 0, richtig: null, gewertet: null, bestanden: null };
}

function Uebersicht({
  alle,
  ziehgroesse,
  offeneFragen,
  laedt,
  onStart,
  fehler,
  pruefungstrainerHref,
}: {
  pruefungstrainerHref: string | null;
  alle: Durchgang[];
  ziehgroesse: number;
  offeneFragen: Frage[] | null;
  laedt: boolean;
  onStart: () => void;
  fehler: string | null;
}) {
  const g = gesamtstand(alle);
  const fertige = alle.filter((d) => d.richtig !== null);
  const letzter = fertige.at(-1) ?? null;
  const r = letzter ? rueckmeldung(letzter, fertige) : null;
  const anzahl = g.offen?.anzahlFragen ?? letzter?.anzahlFragen ?? ziehgroesse;
  // Alle Versuche ohne Bestehen genutzt: kein weiterer Durchgang, auch nicht zur Übung (Produkt-Lead 11.12.2026).
  const vorbei = !g.offen && !g.naechsterZaehlt && !g.bestanden && fertige.length > 0;

  let knopf: string;
  if (g.offen && offeneFragen) {
    const beantwortet = offeneFragen.filter((f) => f.antwort !== null).length;
    knopf = beantwortet > 0 ? `Weitermachen (Frage ${beantwortet + 1} von ${offeneFragen.length})` : "Weitermachen";
  } else if (fertige.length === 0) knopf = "Prüfung starten";
  else if (g.naechsterZaehlt) knopf = `Durchgang ${g.gewertet + 1} von ${GEWERTETE_DURCHGAENGE} starten`;
  else knopf = "Üben (zählt nicht)";

  return (
    <div className={FLAECHE}>
      {r && letzter ? (
        <div className="flex flex-col gap-2" role="status">
          <p className="text-sm font-semibold text-ink-muted">{durchgangText(letzter, fertige)}</p>
          <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-heading text-[28px] leading-tight text-ink">{r.titel}</span>
            <span className="text-[17px] font-semibold text-ink">
              {r.prozent} % ({letzter.richtig} von {letzter.anzahlFragen} richtig)
            </span>
          </p>
          {r.anerkennung && <p className="text-[16px] font-semibold text-ink">{r.anerkennung}</p>}
          <p className="text-[15px] text-ink">{r.text}</p>
        </div>
      ) : (
        <p className="text-[15px] text-ink">
          Zum Abschluss der Lektion beantwortest du {anzahl} Fragen. Bestanden hast du ab {mindestRichtig(anzahl)} richtigen Antworten (70
          %). Du kannst jederzeit unterbrechen und später weitermachen, auch auf einem anderen Gerät.
        </p>
      )}

      {g.gewertet > 0 && (
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl bg-white p-3">
            <dt className="text-ink-muted">Abschlussergebnis</dt>
            <dd className="text-[20px] font-bold text-ink">{g.abschlussProzent} %</dd>
          </div>
          <div className="rounded-xl bg-white p-3">
            <dt className="text-ink-muted">Gewertete Durchgänge</dt>
            <dd className="text-[20px] font-bold text-ink">
              {g.gewertet} von {GEWERTETE_DURCHGAENGE}
            </dd>
          </div>
        </dl>
      )}

      {fertige.length > 1 && (
        <ul className="flex flex-col gap-1 text-sm text-ink-muted" aria-label="Bisherige Durchgänge">
          {fertige.map((d) => (
            <li key={d.id} className="flex justify-between gap-3">
              <span>{durchgangText(d, fertige)}</span>
              <span className="font-semibold text-ink">
                {prozent(d.richtig ?? 0, d.anzahlFragen)} %{d.bestanden ? " · bestanden" : ""}
              </span>
            </li>
          ))}
        </ul>
      )}

      {vorbei ? (
        <p className="text-[15px] text-ink">
          Alle {GEWERTETE_DURCHGAENGE} Versuche genutzt. Diese Lektion zählt jetzt nicht für deine Kompetenz.
        </p>
      ) : (
        <>
          {!g.offen && !g.naechsterZaehlt && fertige.length > 0 && (
            <ZaehltNichtEtikett>Übung, ändert dein Ergebnis nicht</ZaehltNichtEtikett>
          )}
          <button type="button" className={PRIMAER} onClick={onStart} disabled={laedt}>
            {laedt ? "Wird geladen …" : knopf}
            {!laedt && <ArrowRight aria-hidden="true" />}
          </button>
        </>
      )}
      {fehler && (
        <p className="text-sm text-destructive" role="alert">
          {fehler}
        </p>
      )}
      {/* SR-118 (Produkt-Lead 16.12.2026): nach jedem Ergebnis, bestanden oder nicht, immer derselbe Verweis. */}
      {letzter && pruefungstrainerHref && (
        <PruefungstrainerLink
          einstieg="abschlusstest"
          href={pruefungstrainerHref}
          className={cn(
            "flex min-h-11 items-center gap-3 self-start rounded-full bg-white px-4 py-2 text-[15px] font-semibold text-ink transition-[box-shadow] hover:shadow-card motion-reduce:transition-none",
            FOKUS
          )}
        >
          <GraduationCap className="size-5 flex-none text-self" aria-hidden="true" />
          Im Prüfungstrainer übst du die Fragen weiter
          <ArrowRight className="size-[17px] flex-none" aria-hidden="true" />
        </PruefungstrainerLink>
      )}
    </div>
  );
}

function DurchgangAnsicht({
  lessonId,
  lauf,
  setLauf,
  beschriftung,
  onEnde,
}: {
  lessonId: string;
  lauf: Lauf;
  setLauf: (l: Lauf) => void;
  beschriftung: string;
  onEnde: () => void;
}) {
  const [wahl, setWahl] = useState<number | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [speichert, startTransition] = useTransition();
  const frage = lauf.fragen[lauf.index];
  const antwort = frage.antwort;
  const n = lauf.fragen.length;
  const alleBeantwortet = lauf.fragen.every((f) => f.antwort !== null);

  function abgeben() {
    if (wahl === null) return;
    setFehler(null);
    startTransition(async () => {
      const r = await pruefungAntworten(lessonId, lauf.durchgangId, frage.id, wahl);
      if (!r.ok) {
        setFehler(r.fehler);
        return;
      }
      const fragen = lauf.fragen.map((f, i) => (i === lauf.index ? { ...f, antwort: r.antwort } : f));
      setLauf({ ...lauf, fragen });
    });
  }

  function weiter() {
    setWahl(null);
    setFehler(null);
    if (alleBeantwortet) {
      onEnde();
      return;
    }
    const naechste = lauf.fragen.findIndex((f, i) => i > lauf.index && f.antwort === null);
    setLauf({ ...lauf, index: naechste >= 0 ? naechste : ersteOffene(lauf.fragen) });
  }

  return (
    <div className={FLAECHE}>
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3 text-sm font-semibold text-ink-muted">
          <span>
            Frage {lauf.index + 1} von {n}
          </span>
          <span>{beschriftung}</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-white" aria-hidden="true">
          <div className="h-full rounded-full bg-self" style={{ width: `${(lauf.fragen.filter((f) => f.antwort).length / n) * 100}%` }} />
        </div>
      </div>

      {/* Bild zur Frage über dem Fragetext, antippen zum Vergrößern (SR-105, ergänzt 03.12.2026). */}
      {frage.bild && <KartenBild key={frage.id} bild={frage.bild} />}

      <h3 className="text-[20px] leading-snug font-semibold text-ink md:text-[22px]">
        <FormelText text={frage.text} />
      </h3>

      <FrageOptionen frage={frage} antwort={antwort} wahl={wahl} onWahl={setWahl} gesperrt={speichert} />

      <div role="status" aria-live="polite">
        {antwort && <FrageRueckmeldung frage={frage} antwort={antwort} />}
      </div>

      {antwort ? (
        <button type="button" className={PRIMAER} onClick={weiter}>
          {alleBeantwortet ? "Ergebnis ansehen" : "Nächste Frage"}
          <ArrowRight aria-hidden="true" />
        </button>
      ) : (
        <button type="button" className={PRIMAER} onClick={abgeben} disabled={wahl === null || speichert}>
          {speichert ? "Wird gespeichert …" : "Antwort abgeben"}
        </button>
      )}
      {!antwort && <p className="-mt-2 text-sm text-ink-muted">Eine abgegebene Antwort lässt sich nicht mehr ändern.</p>}
      {fehler && (
        <p className="text-sm text-destructive" role="alert">
          {fehler}
        </p>
      )}
    </div>
  );
}

/** Antwortoptionen einer Frage; auch für den Wissens-Check (0088). */
export function FrageOptionen({
  frage,
  antwort,
  wahl,
  onWahl,
  gesperrt,
}: {
  frage: Frage;
  antwort: Antwort | null;
  wahl: number | null;
  onWahl: (nr: number) => void;
  gesperrt: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={frage.text} className="flex flex-col gap-2">
      {frage.optionen.map((o) => {
        const gewaehlt = antwort ? antwort.gewaehlt === o.nr : wahl === o.nr;
        const istRichtig = antwort !== null && o.nr === antwort.richtigeOption;
        const istFalsch = antwort !== null && gewaehlt && !antwort.richtig;
        return (
          <div key={o.nr} className="relative">
            <button
              type="button"
              role="radio"
              aria-checked={gewaehlt}
              disabled={antwort !== null || gesperrt}
              onClick={() => onWahl(o.nr)}
              // Option nur mit Bild: Name aus der Bildbeschreibung (SR-105, 0081).
              aria-label={o.text ? undefined : optionName(o)}
              className={cn(
                "flex min-h-12 w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-[16px] transition-colors motion-reduce:transition-none",
                o.bild && "pr-16",
                !antwort && gewaehlt && "bg-brand-tint font-semibold text-ink ring-2 ring-brand",
                !antwort && !gewaehlt && "bg-white text-ink ring-1 ring-control hover:bg-subtle",
                istRichtig && "bg-brand font-semibold text-white",
                istFalsch && "bg-white text-ink ring-2 ring-praxis-text",
                antwort && !istRichtig && !istFalsch && "bg-white text-ink opacity-60",
                FOKUS
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-6 flex-none items-center justify-center rounded-full border-2",
                  istRichtig
                    ? "border-white bg-white text-brand"
                    : istFalsch
                      ? "border-praxis-text bg-white text-praxis-text"
                      : gewaehlt
                        ? "border-brand bg-white text-brand"
                        : "border-control bg-white"
                )}
              >
                {istFalsch ? (
                  <X className="size-3.5" strokeWidth={3} />
                ) : istRichtig || gewaehlt ? (
                  <Check className="size-3.5" strokeWidth={3} />
                ) : null}
              </span>
              {o.bild ? (
                <span className="flex min-w-0 flex-1 flex-col gap-2">
                  {/* Signierter Link, bewusst einfaches <img> wie in KartenBild. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={o.bild.url}
                    alt={o.text ? o.bild.alt : ""}
                    className="max-h-40 w-auto max-w-full self-start rounded-lg bg-white object-contain"
                  />
                  {o.text && <FormelText text={o.text} />}
                  {o.bild.quelle && <span className="text-[11px] leading-snug font-normal break-words opacity-80">{o.bild.quelle}</span>}
                </span>
              ) : (
                <FormelText text={o.text} />
              )}
            </button>
            {/* Vergrößern, ohne die Option zu wählen (eigener Knopf, nicht im Optionsknopf). */}
            {o.bild && (
              <ZoomFenster
                src={o.bild.url}
                alt={o.bild.alt}
                className="absolute top-2 right-2 inline-flex size-11 cursor-zoom-in items-center justify-center rounded-full bg-white text-self shadow-card outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <Maximize2 className="size-5" aria-hidden="true" />
              </ZoomFenster>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Rückmeldung mit Erklärungen zu einer beantworteten Frage; auch für den Wissens-Check. */
export function FrageRueckmeldung({ frage, antwort }: { frage: Frage; antwort: Antwort }) {
  const richtigeText = frage.optionen.find((o) => o.nr === antwort.richtigeOption)?.text;
  return (
    <Rueckmeldung
      meldung={antwort.richtig ? LOB[frage.position % LOB.length] : DANEBEN[frage.position % DANEBEN.length]}
      richtig={antwort.richtig}
    >
      <div className="flex flex-col gap-2">
        {antwort.richtig ? (
          <p>
            <MarkierterText text={antwort.erklaerungRichtig} />
          </p>
        ) : (
          <>
            <p>
              <span className="font-semibold">Richtig ist: {richtigeText?.replace(/\.$/, "")}.</span> <MarkierterText text={antwort.erklaerungRichtig} />
            </p>
            {antwort.erklaerungGewaehlt && (
              <p>
                <span className="font-semibold">Deine Antwort:</span> <MarkierterText text={antwort.erklaerungGewaehlt} />
              </p>
            )}
          </>
        )}
        {antwort.loesungsweg && (
          <p className="whitespace-pre-line">
            <span className="font-semibold">Lösungsweg:</span> <FormelText text={antwort.loesungsweg} />
          </p>
        )}
        {antwort.quelle && <p className="text-[16px]">Quelle: {antwort.quelle}</p>}
      </div>
    </Rueckmeldung>
  );
}
