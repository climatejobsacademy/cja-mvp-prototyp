"use client";

// Abschnitt „Übungen“ einer Selbstlern-Lektion (SR-114, SR-115). Je Übung eine
// Karte; nach dem Start eine Station nach der anderen: antworten, „Prüfen“,
// sofort Rückmeldung mit Erklärung (sonst Standardtext). Bei falsch
// „Nochmal versuchen“, ab dem zweiten Fehlversuch auch „Lösung zeigen“.
// Beliebig oft wiederholbar; „Übung neu starten“ setzt nur die Anzeige zurück,
// gespeichert bleibt jeder Versuch. Ausgewertet wird in der Datenbank.
// Formate in diesem Schritt: Reihenfolge und Fehler im Bild.

import { useEffect, useRef, useState, useTransition } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Maximize2,
  Puzzle,
  RotateCcw,
} from "lucide-react";

import { ZoomFenster } from "@/components/bild-zoom";
import {
  erklaerungText,
  geschafft,
  naechsteOffene,
  istPunktLoesung,
  istReihenfolgeLoesung,
  loesungZeigbar,
  prozentPunkt,
  startStation,
  verschiebe,
  type Antwort,
  type Station,
  type Uebung,
} from "@/lib/uebung";
import { cn } from "@/lib/utils";

import { LOB, Rueckmeldung, type Meldung } from "./native-lektion";
import { uebungAntworten, uebungLoesungZeigen } from "./uebung-actions";

const FOKUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";
const KNOPF = cn(
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-bold transition-[background-color] disabled:cursor-not-allowed disabled:opacity-45 [&_svg]:size-[17px] motion-reduce:transition-none",
  FOKUS,
);
const PRIMAER = cn(KNOPF, "bg-brand text-white hover:bg-brand/90");
const SEKUNDAER = cn(
  KNOPF,
  "border border-border bg-white text-ink hover:bg-subtle",
);
const FLAECHE = "flex flex-col gap-4 rounded-zeile bg-self-tint p-5 md:p-6";
const NOCHMAL: Meldung[] = [
  { emoji: "🤔", text: "Fast!" },
  { emoji: "🧐", text: "Noch nicht ganz." },
  { emoji: "💡", text: "Schau nochmal genau hin." },
];

export function UebungenAbschnitt({ uebungen }: { uebungen: Uebung[] }) {
  if (uebungen.length === 0) return null;
  return (
    <section aria-labelledby="uebungen-titel" className="flex flex-col gap-3">
      <h2
        id="uebungen-titel"
        className="flex items-center gap-2 font-heading text-[22px] text-ink"
      >
        <Puzzle className="size-5 text-self" aria-hidden="true" />
        {uebungen.length === 1 ? "Übung" : "Übungen"}
      </h2>
      <p className="text-sm text-ink-muted">
        Zum Üben, so oft du willst. Übungen zählen nicht für den Abschluss der
        Lektion.
      </p>
      {uebungen.map((u) => (
        <UebungKarte key={u.id} uebung={u} />
      ))}
    </section>
  );
}

function UebungKarte({ uebung }: { uebung: Uebung }) {
  const [stationen, setStationen] = useState<Station[]>(uebung.stationen);
  const [index, setIndex] = useState<number | null>(null);
  const [runde, setRunde] = useState(0);
  const [fertig, setFertig] = useState(false);
  const titelRef = useRef<HTMLHeadingElement>(null);
  const n = stationen.length;
  const zahl = geschafft(stationen);
  const begonnen = stationen.some(
    (s) => s.versuche > 0 || s.zuletztRichtig !== null,
  );

  function starten() {
    setFertig(false);
    setIndex(startStation(stationen));
  }

  // Nur die Anzeige: gespeicherte Versuche bleiben (SR-115); Fehlversuche der neuen Runde zählen neu.
  function neuStarten() {
    setStationen((alt) =>
      alt.map((s) => ({
        ...s,
        zuletztRichtig: null,
        fehlversuche: 0,
        loesungGesehen: false,
      })),
    );
    setRunde((r) => r + 1);
    setFertig(false);
    setIndex(0);
  }

  function ergebnis(i: number, richtig: boolean) {
    setStationen((alt) =>
      alt.map((s, j) =>
        j === i
          ? {
              ...s,
              versuche: s.versuche + 1,
              zuletztRichtig: richtig,
              fehlversuche: s.fehlversuche + (richtig ? 0 : 1),
            }
          : s,
      ),
    );
  }

  function loesungGesehen(i: number) {
    setStationen((alt) =>
      alt.map((s, j) => (j === i ? { ...s, loesungGesehen: true } : s)),
    );
  }

  function weiter() {
    if (index === null) return;
    // Nur noch nicht gelöste Aufgaben dieser Runde (nach „Weitermachen“ nicht alles nochmal).
    const naechste = naechsteOffene(stationen, index);
    if (naechste >= 0) {
      setIndex(naechste);
      return;
    }
    setIndex(null);
    setFertig(true);
    requestAnimationFrame(() => titelRef.current?.focus());
  }

  return (
    <div className={FLAECHE}>
      <div className="flex flex-col gap-1">
        <h3
          ref={titelRef}
          tabIndex={-1}
          className="text-[19px] leading-snug font-semibold text-ink outline-none"
        >
          {uebung.titel}
        </h3>
        {uebung.anleitung && (
          <p className="text-[15px] whitespace-pre-line text-ink">
            {uebung.anleitung}
          </p>
        )}
      </div>

      {index === null ? (
        <div className="flex flex-col gap-3">
          {fertig ? (
            <p className="text-[16px] font-semibold text-ink" role="status">
              {zahl === n
                ? n === 1
                  ? "Geschafft! Aufgabe gelöst. 🎉"
                  : `Geschafft! Alle ${n} Aufgaben gelöst. 🎉`
                : `Gut gemacht, du bist durch. ${zahl} von ${n} Aufgaben richtig gelöst.`}
            </p>
          ) : (
            begonnen && (
              <p className="text-sm text-ink-muted">
                {zahl} von {n} Aufgaben gelöst
              </p>
            )
          )}
          <div className="flex flex-wrap gap-2">
            {fertig || (begonnen && zahl === n) ? (
              <button type="button" className={PRIMAER} onClick={neuStarten}>
                <RotateCcw aria-hidden="true" />
                Übung neu starten
              </button>
            ) : (
              <button type="button" className={PRIMAER} onClick={starten}>
                {begonnen ? "Weitermachen" : "Übung starten"}
                <ArrowRight aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <StationAnsicht
          key={`${stationen[index].id}-${runde}`}
          uebung={uebung}
          station={stationen[index]}
          nummer={index + 1}
          anzahl={n}
          onErgebnis={(richtig) => ergebnis(index, richtig)}
          onLoesung={() => loesungGesehen(index)}
          onWeiter={weiter}
          onNeuStarten={neuStarten}
        />
      )}
    </div>
  );
}

type Ergebnis = {
  richtig: boolean;
  text: string;
  gespeichert: boolean;
  meldung: Meldung;
};

function StationAnsicht({
  uebung,
  station,
  nummer,
  anzahl,
  onErgebnis,
  onLoesung,
  onWeiter,
  onNeuStarten,
}: {
  uebung: Uebung;
  station: Station;
  nummer: number;
  anzahl: number;
  onErgebnis: (richtig: boolean) => void;
  onLoesung: () => void;
  onWeiter: () => void;
  onNeuStarten: () => void;
}) {
  // Reihenfolge als Indizes in station.schritte (gleiche Texte bleiben unterscheidbar).
  const [reihenfolge, setReihenfolge] = useState<number[]>(() =>
    station.schritte.map((_, i) => i),
  );
  const [punkt, setPunkt] = useState<{ x: number; y: number } | null>(null);
  const [ergebnisStand, setErgebnis] = useState<Ergebnis | null>(null);
  const [loesung, setLoesung] = useState<{
    wert: unknown;
    text: string | null;
  } | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laedt, startTransition] = useTransition();
  const aktionen = useRef<HTMLDivElement>(null);
  const ersterLauf = useRef(true);

  // Nach Prüfen, Nochmal und Lösung verschwindet der fokussierte Knopf: Fokus auf die nächste Aktion.
  useEffect(() => {
    if (ersterLauf.current) {
      ersterLauf.current = false;
      return;
    }
    aktionen.current
      ?.querySelector<HTMLButtonElement>("button:not(:disabled)")
      ?.focus();
  }, [ergebnisStand, loesung]);

  const gesperrt = ergebnisStand !== null || loesung !== null || laedt;
  const antwort: Antwort | null =
    uebung.format === "reihenfolge"
      ? { reihenfolge: reihenfolge.map((i) => station.schritte[i]) }
      : punkt;
  const letzte = nummer === anzahl;

  function pruefen() {
    if (!antwort) return;
    setFehler(null);
    startTransition(async () => {
      const r = await uebungAntworten(station.id, antwort);
      if (!r.ok) {
        setFehler(r.fehler);
        return;
      }
      const nr = nummer + station.versuche;
      setErgebnis({
        richtig: r.richtig,
        text: erklaerungText(r.richtig, r.erklaerung),
        gespeichert: r.gespeichert,
        meldung: r.richtig
          ? LOB[nr % LOB.length]
          : NOCHMAL[nr % NOCHMAL.length],
      });
      onErgebnis(r.richtig);
    });
  }

  function nochmal() {
    setErgebnis(null);
    setFehler(null);
  }

  function loesungZeigen() {
    setFehler(null);
    startTransition(async () => {
      const r = await uebungLoesungZeigen(station.id);
      if (!r.ok) {
        setFehler(r.fehler);
        return;
      }
      setErgebnis(null);
      setLoesung({ wert: r.loesung, text: r.erklaerung?.trim() || null });
      onLoesung();
    });
  }

  const loesungReihenfolge =
    loesung && istReihenfolgeLoesung(loesung.wert)
      ? loesung.wert.reihenfolge
      : null;
  const loesungPunkt =
    loesung && istPunktLoesung(loesung.wert) ? loesung.wert : null;
  const fertigMitStation = ergebnisStand?.richtig || loesung !== null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold text-ink-muted">
          Aufgabe {nummer} von {anzahl}
        </p>
        <div
          className="h-1.5 overflow-hidden rounded-full bg-white"
          aria-hidden="true"
        >
          <div
            className="h-full rounded-full bg-self"
            style={{ width: `${((nummer - 1) / anzahl) * 100}%` }}
          />
        </div>
      </div>

      {station.text && (
        <p className="text-[17px] leading-snug font-semibold whitespace-pre-line text-ink">
          {station.text}
        </p>
      )}

      {uebung.format === "reihenfolge" ? (
        <ReihenfolgeEingabe
          eintraege={
            loesungReihenfolge
              ? loesungReihenfolge.map((text, i) => ({ key: `l${i}`, text }))
              : reihenfolge.map((i) => ({
                  key: String(i),
                  text: station.schritte[i],
                }))
          }
          onBewegen={(i, richtung) =>
            setReihenfolge((alt) => verschiebe(alt, i, richtung))
          }
          gesperrt={gesperrt}
          loesung={!!loesungReihenfolge}
        />
      ) : (
        uebung.bild && (
          <FehlerImBild
            bild={uebung.bild}
            punkt={punkt}
            setPunkt={setPunkt}
            gesperrt={gesperrt}
            loesung={loesungPunkt}
          />
        )
      )}

      <div role="status" aria-live="polite">
        {ergebnisStand && (
          <Rueckmeldung
            meldung={ergebnisStand.meldung}
            richtig={ergebnisStand.richtig}
          >
            <p className="whitespace-pre-line">{ergebnisStand.text}</p>
          </Rueckmeldung>
        )}
        {loesung && (
          <div className="flex flex-col gap-1 rounded-xl bg-white p-4 text-[15px] text-ink">
            <p className="font-semibold">
              So ist es richtig
              {loesungReihenfolge
                ? ": die Schritte stehen jetzt in der richtigen Reihenfolge."
                : ": die markierte Stelle."}
            </p>
            {loesung.text && (
              <p className="whitespace-pre-line">{loesung.text}</p>
            )}
          </div>
        )}
      </div>

      <div ref={aktionen} className="flex flex-wrap gap-2">
        {fertigMitStation ? (
          <button type="button" className={PRIMAER} onClick={onWeiter}>
            {letzte ? "Übung abschließen" : "Nächste Aufgabe"}
            <ArrowRight aria-hidden="true" />
          </button>
        ) : ergebnisStand ? (
          <>
            <button type="button" className={PRIMAER} onClick={nochmal}>
              Nochmal versuchen
            </button>
            {loesungZeigbar(station.fehlversuche) && (
              <button
                type="button"
                className={SEKUNDAER}
                onClick={loesungZeigen}
                disabled={laedt}
              >
                {laedt ? "Wird geladen …" : "Lösung zeigen"}
              </button>
            )}
          </>
        ) : (
          <button
            type="button"
            className={PRIMAER}
            onClick={pruefen}
            disabled={!antwort || laedt}
          >
            {laedt ? "Wird geprüft …" : "Prüfen"}
          </button>
        )}
        {nummer > 1 || station.versuche > 0 ? (
          <button
            type="button"
            className={cn(
              KNOPF,
              "text-ink-muted hover:bg-white hover:text-ink",
            )}
            onClick={onNeuStarten}
            disabled={laedt}
          >
            <RotateCcw aria-hidden="true" />
            Übung neu starten
          </button>
        ) : null}
      </div>
      {uebung.format === "fehler" && !punkt && !gesperrt && (
        <p className="-mt-2 text-sm text-ink-muted">
          Tippe zuerst auf die Stelle im Bild.
        </p>
      )}
      {ergebnisStand && !ergebnisStand.gespeichert && (
        <p className="text-sm text-ink-muted">
          Vorschau: Antworten werden nicht gespeichert.
        </p>
      )}
      {fehler && (
        <p className="text-sm text-destructive" role="alert">
          {fehler}
        </p>
      )}
    </div>
  );
}

/** Reihenfolge: Schritte mit Pfeil-Knöpfen ordnen (ohne Ziehen; Handy und Tastatur). */
function ReihenfolgeEingabe({
  eintraege,
  onBewegen,
  gesperrt,
  loesung,
}: {
  eintraege: { key: string; text: string }[];
  onBewegen: (i: number, richtung: -1 | 1) => void;
  gesperrt: boolean;
  loesung: boolean;
}) {
  const liste = useRef<HTMLOListElement>(null);

  function bewegen(i: number, richtung: -1 | 1) {
    onBewegen(i, richtung);
    // Fokus wandert mit dem Schritt; am Rand auf den anderen Pfeil.
    const ziel = i + richtung;
    requestAnimationFrame(() => {
      const knopf =
        liste.current?.querySelector<HTMLButtonElement>(
          `[data-pos="${ziel}"][data-richtung="${richtung}"]:not(:disabled)`,
        ) ??
        liste.current?.querySelector<HTMLButtonElement>(
          `[data-pos="${ziel}"][data-richtung="${-richtung}"]`,
        );
      knopf?.focus();
    });
  }

  return (
    <ol
      ref={liste}
      className="flex flex-col gap-2"
      aria-label={
        loesung ? "Richtige Reihenfolge" : "Schritte in deiner Reihenfolge"
      }
    >
      {eintraege.map(({ key, text: s }, i) => (
        <li
          key={key}
          className={cn(
            "flex min-h-12 items-center gap-3 rounded-xl bg-white py-2 pr-2 pl-4 text-[16px] text-ink",
            loesung && "ring-2 ring-brand",
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "flex size-7 flex-none items-center justify-center rounded-full text-sm font-bold",
              loesung ? "bg-brand text-white" : "bg-self-tint text-self",
            )}
          >
            {i + 1}
          </span>
          <span className="min-w-0 flex-1">{s}</span>
          {!loesung && (
            <span className="flex flex-none gap-1">
              <button
                type="button"
                data-pos={i}
                data-richtung={-1}
                onClick={() => bewegen(i, -1)}
                disabled={gesperrt || i === 0}
                aria-label={`„${s}“ nach oben`}
                className={cn(
                  "inline-flex size-11 items-center justify-center rounded-full text-ink hover:bg-subtle disabled:opacity-30",
                  FOKUS,
                )}
              >
                <ArrowUp className="size-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                data-pos={i}
                data-richtung={1}
                onClick={() => bewegen(i, 1)}
                disabled={gesperrt || i === eintraege.length - 1}
                aria-label={`„${s}“ nach unten`}
                className={cn(
                  "inline-flex size-11 items-center justify-center rounded-full text-ink hover:bg-subtle disabled:opacity-30",
                  FOKUS,
                )}
              >
                <ArrowDown className="size-5" aria-hidden="true" />
              </button>
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}

const SCHRITT_TASTATUR = 2;

/** Fehler im Bild: Stelle antippen (Prozent der Bildfläche); Tastatur: Pfeiltasten verschieben die Markierung. */
function FehlerImBild({
  bild,
  punkt,
  setPunkt,
  gesperrt,
  loesung,
}: {
  bild: NonNullable<Uebung["bild"]>;
  punkt: { x: number; y: number } | null;
  setPunkt: (p: { x: number; y: number }) => void;
  gesperrt: boolean;
  loesung: { x: number; y: number; r: number } | null;
}) {
  function tippen(e: React.MouseEvent<HTMLButtonElement>) {
    if (gesperrt) return;
    // Tastatur-Klick (Enter/Leertaste) hat keine Koordinaten: Mitte als Start.
    if (e.detail === 0) {
      setPunkt(punkt ?? { x: 50, y: 50 });
      return;
    }
    setPunkt(
      prozentPunkt(
        e.clientX,
        e.clientY,
        e.currentTarget.getBoundingClientRect(),
      ),
    );
  }

  function taste(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (gesperrt) return;
    const d: Record<string, [number, number]> = {
      ArrowLeft: [-SCHRITT_TASTATUR, 0],
      ArrowRight: [SCHRITT_TASTATUR, 0],
      ArrowUp: [0, -SCHRITT_TASTATUR],
      ArrowDown: [0, SCHRITT_TASTATUR],
    };
    const v = d[e.key];
    if (!v) return;
    e.preventDefault();
    const p = punkt ?? { x: 50, y: 50 };
    setPunkt({
      x: Math.min(100, Math.max(0, p.x + v[0])),
      y: Math.min(100, Math.max(0, p.y + v[1])),
    });
  }

  return (
    <figure className="flex flex-col gap-1">
      <div className="relative self-start overflow-hidden rounded-xl bg-white">
        <button
          type="button"
          onClick={tippen}
          onKeyDown={taste}
          disabled={gesperrt}
          aria-label={`${bild.alt ? `${bild.alt}. ` : ""}Stelle wählen: antippen oder mit den Pfeiltasten verschieben.`}
          className={cn(
            "relative block cursor-crosshair disabled:cursor-default",
            FOKUS,
          )}
        >
          {/* Signierter Link, bewusst einfaches <img> wie in KartenBild. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={bild.url}
            alt=""
            draggable={false}
            className="block max-h-[28rem] w-auto max-w-full select-none"
          />
          {loesung && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute rounded-full border-4 border-brand bg-brand/15"
              style={{
                left: `${loesung.x - loesung.r}%`,
                top: `${loesung.y - loesung.r}%`,
                width: `${2 * loesung.r}%`,
                height: `${2 * loesung.r}%`,
              }}
            />
          )}
          {punkt && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute size-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-brand shadow-card ring-2 ring-brand/40"
              style={{ left: `${punkt.x}%`, top: `${punkt.y}%` }}
            />
          )}
        </button>
        <ZoomFenster
          src={bild.url}
          alt={bild.alt}
          className="absolute top-2 right-2 inline-flex size-11 cursor-zoom-in items-center justify-center rounded-full bg-white text-self shadow-card outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <Maximize2 className="size-5" aria-hidden="true" />
          <span className="sr-only">Bild vergrößern</span>
        </ZoomFenster>
      </div>
      <p className="sr-only" aria-live="polite">
        {punkt
          ? `Gewählte Stelle: ${Math.round(punkt.x)} % von links, ${Math.round(punkt.y)} % von oben.`
          : ""}
      </p>
      {bild.quelle && (
        <figcaption className="text-[11px] leading-snug break-words text-ink-muted">
          {bild.quelle}
        </figcaption>
      )}
    </figure>
  );
}
