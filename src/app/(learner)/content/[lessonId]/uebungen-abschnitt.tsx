"use client";

// Abschnitt „Übungen“ einer Selbstlern-Lektion (SR-114, SR-115). Je Übung eine
// Karte; nach dem Start eine Station nach der anderen: antworten, „Prüfen“,
// sofort Rückmeldung mit Erklärung (sonst Standardtext). Bei falsch
// „Nochmal versuchen“, ab dem zweiten Fehlversuch auch „Lösung zeigen“.
// Beliebig oft wiederholbar; „Übung neu starten“ setzt nur die Anzeige zurück,
// gespeichert bleibt jeder Versuch. Ausgewertet wird in der Datenbank.
// Formate: Reihenfolge, Fehler im Bild (Schritt 2), Beschriften im Bild und
// Schaltplan ergänzen (Schritt 3, gelöste Stellen erscheinen im Bild),
// Lückentext und Zuordnen (Schritt 4).

import { MarkierterText, VokabelPlatz } from "@/components/fachsprache/vokabel-bereich";
import { useEffect, useId, useRef, useState, useTransition, type RefObject } from "react";
import { ZaehltNichtEtikett } from "@/components/zaehlt-nicht-etikett";
import { ArrowDown, ArrowRight, ArrowUp, Check, CircleCheck, CircleDashed, Eye, GripVertical, Maximize2, Puzzle, RotateCcw, X } from "lucide-react";

import { ZoomFenster } from "@/components/bild-zoom";
import { KartenBild } from "@/components/fachsprache/karten-bild";
import {
  erklaerungText,
  geschafft,
  naechsteOffene,
  istPunktLoesung,
  istReihenfolgeLoesung,
  istWertLoesung,
  mitAuswahl,
  mitStellen,
  lueckenTeile,
  loesungZeigbar,
  prozentPunkt,
  startStation,
  verschiebe,
  type Antwort,
  type AuswahlOption,
  type UebungFormat,
  type Station,
  type Uebung,
} from "@/lib/uebung";
import { cn } from "@/lib/utils";
import { Abschluss } from "@/components/lernen/abschluss";
import { Knopf, KnopfLink } from "@/components/lernen/knopf";
import { Text, Titel as SeitenTitel } from "@/components/lernen/text";

import { FokusFuss, springeZu, zumAnfang } from "./fokus-seite";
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
      <ZaehltNichtEtikett>Zählt nicht für den Abschluss</ZaehltNichtEtikett>
      {uebungen.map((u) => (
        <UebungKarte key={u.id} uebung={u} />
      ))}
    </section>
  );
}

/**
 * Fokus-Seite (Lektionslayout 08.12.2026): Übung startet sofort (außer sie ist
 * schon ganz gelöst), Titel als H1, am Ende Ergebnis je Station. Die
 * Hauptaktion steht im Fuß des Fokus-Rahmens, am Ende der Übergang `weiter`.
 */
export type UebungFokus = { weiter: { label: string; href: string } };

export function UebungKarte({ uebung, fokus }: { uebung: Uebung; fokus?: UebungFokus }) {
  const [stationen, setStationen] = useState<Station[]>(uebung.stationen);
  const [index, setIndex] = useState<number | null>(() =>
    fokus && geschafft(uebung.stationen) < uebung.stationen.length ? startStation(uebung.stationen) : null,
  );
  const [runde, setRunde] = useState(0);
  const [fertig, setFertig] = useState(false);
  const titelRef = useRef<HTMLHeadingElement & HTMLDivElement>(null);
  const aufgabeRef = useRef<HTMLParagraphElement>(null);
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
        geloestMit: null,
      })),
    );
    setRunde((r) => r + 1);
    setFertig(false);
    setIndex(0);
    if (fokus) zumAnfang(aufgabeRef);
  }

  function ergebnis(i: number, richtig: boolean, wert: string | null) {
    setStationen((alt) =>
      alt.map((s, j) =>
        j === i
          ? {
              ...s,
              versuche: s.versuche + 1,
              zuletztRichtig: richtig,
              fehlversuche: s.fehlversuche + (richtig ? 0 : 1),
              // wie 0084: nur eine richtige letzte Antwort bleibt im Bild stehen
              geloestMit: richtig ? wert : null,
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
      if (fokus) zumAnfang(aufgabeRef);
      return;
    }
    setIndex(null);
    setFertig(true);
    if (fokus) zumAnfang(titelRef);
    else requestAnimationFrame(() => titelRef.current?.focus());
  }

  return (
    <div className={fokus ? "flex flex-col gap-5" : FLAECHE}>
      {fokus ? (
        <div className="flex flex-col gap-2">
          <VokabelPlatz>
            <div ref={titelRef} tabIndex={-1} className="outline-none">
              <SeitenTitel klein>
                <MarkierterText text={uebung.titel} />
              </SeitenTitel>
            </div>
          </VokabelPlatz>
          {uebung.anleitung && (
            <Text className="whitespace-pre-line">
              <MarkierterText text={uebung.anleitung} />
            </Text>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          <VokabelPlatz>
            <h3 ref={titelRef} tabIndex={-1} className="text-[19px] leading-snug font-semibold text-ink outline-none">
              <MarkierterText text={uebung.titel} />
            </h3>
          </VokabelPlatz>
          {uebung.anleitung && (
            <p className="text-[15px] whitespace-pre-line text-ink">
              <MarkierterText text={uebung.anleitung} />
            </p>
          )}
        </div>
      )}

      {index === null && fokus && (fertig || (begonnen && zahl === n)) ? (
        <FokusEnde
          stationen={stationen}
          weiter={fokus.weiter}
          onNeuStarten={neuStarten}
        />
      ) : index === null ? (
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
          fokus={!!fokus}
          aufgabeRef={aufgabeRef}
          uebung={uebung}
          station={stationen[index]}
          alleStationen={stationen}
          nummer={index + 1}
          anzahl={n}
          onErgebnis={(richtig, wert) => ergebnis(index, richtig, wert)}
          onLoesung={() => loesungGesehen(index)}
          onWeiter={weiter}
          onNeuStarten={neuStarten}
        />
      )}
    </div>
  );
}

/** Ende auf der Fokus-Seite: „x von y richtig“, Stand je Station, Übergang. */
function FokusEnde({
  stationen,
  weiter,
  onNeuStarten,
}: {
  stationen: Station[];
  weiter: { label: string; href: string };
  onNeuStarten: () => void;
}) {
  const zahl = geschafft(stationen);
  return (
    <div className="flex flex-col items-start gap-5">
      <div role="status" className="w-full">
        <Abschluss ebene={2} titel={zahl === stationen.length ? "Stark gemacht!" : "Gut gemacht!"} ergebnis={`${zahl} von ${stationen.length} richtig`} />
      </div>
      <ul role="list" className="w-full divide-y divide-line rounded-zeile border border-line bg-card px-4">
        {stationen.map((s, i) => {
          const art = s.zuletztRichtig ? "richtig" : s.loesungGesehen ? "loesung" : "offen";
          const Icon = art === "richtig" ? CircleCheck : art === "loesung" ? Eye : CircleDashed;
          return (
            <li key={s.id} className="flex min-h-11 items-center justify-between gap-3 py-2 text-[16px] text-ink">
              <span className="flex items-center gap-2">
                <Icon className={cn("size-5 shrink-0", art === "richtig" && "text-progress")} aria-hidden="true" />
                Aufgabe {i + 1}
              </span>
              <span className="text-right font-semibold">
                {art === "richtig" ? "Richtig" : art === "loesung" ? "Lösung angesehen" : "Nicht gelöst"}
              </span>
            </li>
          );
        })}
      </ul>
      <Knopf art="neben" onClick={onNeuStarten}>
        Übung neu starten <RotateCcw aria-hidden="true" />
      </Knopf>
      <FokusFuss fertig>
        <KnopfLink art="haupt" breit href={weiter.href}>
          {weiter.label} <ArrowRight aria-hidden="true" />
        </KnopfLink>
      </FokusFuss>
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
  alleStationen,
  nummer,
  anzahl,
  onErgebnis,
  onLoesung,
  onWeiter,
  onNeuStarten,
  fokus,
  aufgabeRef,
}: {
  uebung: Uebung;
  station: Station;
  alleStationen: Station[];
  nummer: number;
  anzahl: number;
  onErgebnis: (richtig: boolean, wert: string | null) => void;
  onLoesung: () => void;
  onWeiter: () => void;
  onNeuStarten: () => void;
  /** Auf der Fokus-Seite steht die Hauptaktion im Fuß des Rahmens. */
  fokus: boolean;
  aufgabeRef: RefObject<HTMLParagraphElement | null>;
}) {
  // Reihenfolge als Indizes in station.schritte (gleiche Texte bleiben unterscheidbar).
  const [reihenfolge, setReihenfolge] = useState<number[]>(() =>
    station.schritte.map((_, i) => i),
  );
  const [punkt, setPunkt] = useState<{ x: number; y: number } | null>(null);
  const [wahl, setWahl] = useState<string | null>(null);
  const frageId = useId();
  const karteId = useId();
  const [ergebnisStand, setErgebnis] = useState<Ergebnis | null>(null);
  const [loesung, setLoesung] = useState<{
    wert: unknown;
    text: string | null;
  } | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laedt, startTransition] = useTransition();
  const aktionen = useRef<HTMLDivElement>(null);
  const loesungRef = useRef<HTMLDivElement>(null);
  const ersterLauf = useRef(true);

  // Nach Prüfen, Nochmal und Lösung verschwindet der fokussierte Knopf: Fokus auf die nächste Aktion.
  useEffect(() => {
    if (ersterLauf.current) {
      ersterLauf.current = false;
      return;
    }
    const knopf = aktionen.current?.querySelector<HTMLButtonElement>("button:not(:disabled)");
    if (knopf) knopf.focus();
    // „Prüfen“ ist nach „Nochmal versuchen“ ohne Auswahl gesperrt: zurück zur Aufgabe.
    else if (fokus) springeZu(aufgabeRef.current);
    if (loesung && fokus) loesungRef.current?.scrollIntoView({ block: "nearest" });
  }, [ergebnisStand, loesung, fokus, aufgabeRef]);

  const gesperrt = ergebnisStand !== null || loesung !== null || laedt;
  const antwort: Antwort | null =
    uebung.format === "reihenfolge"
      ? { reihenfolge: reihenfolge.map((i) => station.schritte[i]) }
      : mitAuswahl(uebung.format)
        ? wahl === null
          ? null
          : { wert: wahl }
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
      onErgebnis(r.richtig, wahl);
    });
  }

  function nochmal() {
    setErgebnis(null);
    setFehler(null);
    // Falsche Auswahl nicht stehen lassen (die Stelle im Bild darf man dagegen nachjustieren).
    setWahl(null);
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
      // Die falsche Auswahl trüge sonst neben der Lösung einen Haken.
      setWahl(null);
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
  const loesungWert =
    loesung && istWertLoesung(loesung.wert) ? loesung.wert.wert : null;
  const fertigMitStation = ergebnisStand?.richtig || loesung !== null;
  // Was an der aktuellen Stelle im Bild steht: die richtige Antwort oder die Lösung.
  // Nach „Weiter“ bleiben nur eigene richtige Antworten im Bild (wie 0084); eine nur
  // angezeigte Lösung zeigt danach wieder die Nummer, die Stelle gilt als offen.
  const wertImBild = loesungWert ?? (ergebnisStand?.richtig ? wahl : null);
  const frage =
    uebung.format === "zuordnen"
      ? "Was passt dazu?"
      : uebung.format === "lueckentext"
        ? `Welches Wort gehört in Lücke ${nummer}?`
        : (station.text ??
          (uebung.format === "schaltplan"
            ? `Welches Symbol gehört in Feld ${nummer}?`
            : `Was gehört an Stelle ${nummer}?`));
  // Beim Zuordnen und Lückentext steht die Frage zwischen Inhalt und Auswahl.
  const frageUnten = uebung.format === "zuordnen" || uebung.format === "lueckentext";
  const mitLoesungKnopf = fokus && !!ergebnisStand && !fertigMitStation && loesungZeigbar(station.fehlversuche);
  // Der Absatz ist der Name der Auswahl: Die Erklärung steht darunter, nicht darin.
  const frageAbsatz = (
    <VokabelPlatz>
      <p id={frageId} className="text-[17px] leading-snug font-semibold whitespace-pre-line text-ink">
        <MarkierterText text={(mitAuswahl(uebung.format) ? frage : station.text) ?? ""} />
      </p>
    </VokabelPlatz>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <p ref={aufgabeRef} tabIndex={-1} className="text-[16px] font-semibold text-ink outline-none">
          Aufgabe {nummer} von {anzahl}
        </p>
        <div
          className={cn("h-1.5 overflow-hidden rounded-full", fokus ? "bg-progress-track" : "bg-white")}
          aria-hidden="true"
        >
          <div
            className="h-full rounded-full bg-self"
            style={{ width: `${((nummer - 1) / anzahl) * 100}%` }}
          />
        </div>
      </div>

      {(station.text || mitAuswahl(uebung.format)) && !frageUnten && frageAbsatz}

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
          onSetzen={(von, nach) =>
            setReihenfolge((alt) => {
              const neu = [...alt];
              const [e] = neu.splice(von, 1);
              neu.splice(nach, 0, e);
              return neu;
            })
          }
          gesperrt={gesperrt}
          loesung={!!loesungReihenfolge}
        />
      ) : mitAuswahl(uebung.format) ? (
        <>
          {mitStellen(uebung.format) && uebung.bild ? (
            <StellenBild
              bild={uebung.bild}
              format={uebung.format}
              optionen={uebung.optionen}
              stationen={alleStationen}
              aktuell={nummer - 1}
              wertAktuell={wertImBild}
            />
          ) : (
            uebung.bild && <KartenBild bild={uebung.bild} />
          )}
          {uebung.format === "lueckentext" && uebung.lueckentext && (
            <LueckenText text={uebung.lueckentext} stationen={alleStationen} aktuell={nummer - 1} wertAktuell={wertImBild} />
          )}
          {uebung.format === "zuordnen" && (
            <ZuordnenKarte id={karteId} station={station} stationen={alleStationen} aktuell={nummer - 1} />
          )}
          {frageUnten && frageAbsatz}
          <Auswahl
              frageId={uebung.format === "zuordnen" ? `${karteId} ${frageId}` : frageId}
              format={uebung.format}
              optionen={uebung.optionen}
              wahl={wahl}
              setWahl={setWahl}
              gesperrt={gesperrt}
              ergebnis={ergebnisStand}
              loesung={loesungWert}
            />
        </>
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

      {/* Mit „Lösung zeigen“ darunter mehr Abstand zum Fuß, damit der Knopf beim Hinscrollen sichtbar ist. */}
      <div role="status" aria-live="polite" className={cn(mitLoesungKnopf && "[&_*]:scroll-mb-56!")}>
        {ergebnisStand && (
          <Rueckmeldung
            meldung={ergebnisStand.meldung}
            richtig={ergebnisStand.richtig}
          >
            <p className="whitespace-pre-line">
              <MarkierterText text={ergebnisStand.text} />
            </p>
          </Rueckmeldung>
        )}
        {loesung && (
          <div ref={loesungRef} className="flex flex-col gap-1 rounded-xl bg-white p-4 text-[16px] text-ink">
            <p className="font-semibold">
              So ist es richtig
              {loesungReihenfolge
                ? ": die Schritte stehen jetzt in der richtigen Reihenfolge."
                : loesungWert
                  ? `: ${loesungWert}.`
                  : ": die markierte Stelle."}
            </p>
            {loesung.text && (
              <p className="whitespace-pre-line">
                <MarkierterText text={loesung.text} />
              </p>
            )}
          </div>
        )}
      </div>

      {fokus ? (
        <>
          {mitLoesungKnopf && (
            <Knopf art="neben" className="self-start" onClick={loesungZeigen} disabled={laedt}>
              {laedt ? "Wird geladen …" : "Lösung zeigen"}
            </Knopf>
          )}
          <FokusFuss>
            <div ref={aktionen} className="flex flex-col">
              {fertigMitStation ? (
                <Knopf art="haupt" breit onClick={onWeiter}>
                  {letzte ? "Übung abschließen" : "Nächste Aufgabe"} <ArrowRight aria-hidden="true" />
                </Knopf>
              ) : ergebnisStand ? (
                <Knopf art="haupt" breit onClick={nochmal}>
                  Nochmal versuchen
                </Knopf>
              ) : (
                <Knopf art="haupt" breit onClick={pruefen} disabled={!antwort || laedt}>
                  {laedt ? "Wird geprüft …" : "Prüfen"}
                </Knopf>
              )}
            </div>
          </FokusFuss>
          {(nummer > 1 || station.versuche > 0) && (
            <Knopf art="text" className="self-start" onClick={onNeuStarten} disabled={laedt}>
              <RotateCcw aria-hidden="true" /> Übung neu starten
            </Knopf>
          )}
        </>
      ) : (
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
      )}
      {uebung.format === "fehler" && !punkt && !gesperrt && (
        <p className="-mt-2 text-[16px] text-ink">
          Tippe zuerst auf die Stelle im Bild.
        </p>
      )}
      {ergebnisStand && !ergebnisStand.gespeichert && (
        <p className="text-[16px] text-ink">
          Vorschau: Antworten werden nicht gespeichert.
        </p>
      )}
      {fehler && (
        <p className="text-[16px] text-destructive" role="alert">
          {fehler}
        </p>
      )}
    </div>
  );
}

/**
 * Reihenfolge: Schritte am Griff ziehen (Maus und Finger, wie die Arbeitsschritte
 * im Praxisflow) oder mit den Pfeil-Knöpfen ordnen (Tastatur, Screenreader).
 */
function ReihenfolgeEingabe({
  eintraege,
  onBewegen,
  onSetzen,
  gesperrt,
  loesung,
}: {
  eintraege: { key: string; text: string }[];
  onBewegen: (i: number, richtung: -1 | 1) => void;
  onSetzen: (von: number, nach: number) => void;
  gesperrt: boolean;
  loesung: boolean;
}) {
  const liste = useRef<HTMLOListElement>(null);
  const [gezogen, setGezogen] = useState<string | null>(null);

  // Zeile unter dem Zeiger: die erste, deren Mitte unterhalb liegt.
  function zielIndex(y: number) {
    const zeilen = Array.from(liste.current?.children ?? []);
    const i = zeilen.findIndex((z) => {
      const r = z.getBoundingClientRect();
      return y < r.top + r.height / 2;
    });
    return i < 0 ? zeilen.length - 1 : i;
  }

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
            "flex min-h-12 items-center gap-3 rounded-xl bg-white py-2 ring-1 ring-line pr-2 pl-4 text-[16px] text-ink",
            !loesung && "pl-1",
            loesung && "ring-2 ring-brand",
            gezogen === key && "shadow-card ring-2 ring-self",
          )}
        >
          {!loesung && (
            <span
              aria-hidden="true"
              title="Ziehen zum Verschieben"
              className={cn(
                "-mr-2 flex size-10 flex-none touch-none items-center justify-center text-ink-subtle",
                gesperrt ? "opacity-30" : "cursor-grab active:cursor-grabbing",
              )}
              onPointerDown={(ev) => {
                if (gesperrt) return;
                ev.preventDefault(); // sonst markiert der Browser beim Ziehen Text
                ev.currentTarget.setPointerCapture(ev.pointerId);
                setGezogen(key);
              }}
              onPointerMove={(ev) => {
                if (gezogen !== key) return;
                const ziel = zielIndex(ev.clientY);
                if (ziel !== i) onSetzen(i, ziel);
              }}
              onPointerUp={() => setGezogen(null)}
              onPointerCancel={() => setGezogen(null)}
            >
              <GripVertical className="size-5" />
            </span>
          )}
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
        </ZoomFenster>
      </div>
      <p className="sr-only" aria-live="polite">
        {punkt
          ? `Gewählte Stelle: ${Math.round(punkt.x)} % von links, ${Math.round(punkt.y)} % von oben.`
          : ""}
      </p>
      {bild.quelle && (
        <figcaption className="text-[13px] leading-snug break-words text-ink">
          {bild.quelle}
        </figcaption>
      )}
    </figure>
  );
}

/** Bild mit nummerierten Stellen (Beschriften, Schaltplan); gelöste Stellen zeigen Begriff bzw. Symbol. */
function StellenBild({
  bild,
  format,
  optionen,
  stationen,
  aktuell,
  wertAktuell,
}: {
  bild: NonNullable<Uebung["bild"]>;
  format: "beschriften" | "schaltplan";
  optionen: AuswahlOption[];
  stationen: Station[];
  aktuell: number;
  wertAktuell: string | null;
}) {
  const symbol = (wert: string) => optionen.find((o) => o.wert === wert)?.bild ?? null;
  return (
    <figure className="flex flex-col gap-1">
      {/* Ohne overflow-hidden: Schilder am Rand dürfen über das Bild hinausragen statt abgeschnitten zu werden. */}
      <div className="relative self-start rounded-xl bg-white">
        {/* Signierter Link, bewusst einfaches <img> wie in KartenBild. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bild.url} alt={bild.alt} draggable={false} className="block max-h-[28rem] w-auto max-w-full rounded-xl select-none" />
        {stationen.map((s, j) => {
          if (!s.stelle) return null;
          const istAktuell = j === aktuell;
          const wert = istAktuell ? wertAktuell : s.zuletztRichtig ? s.geloestMit : null;
          const sym = wert && format === "schaltplan" ? symbol(wert) : null;
          // Am Rand nach innen ausrichten, damit nichts abgeschnitten wird (Schilder sind breiter).
          const rand = wert && !sym ? 15 : 8;
          const waagerecht = s.stelle.x < rand ? "translate-x-0" : s.stelle.x > 100 - rand ? "-translate-x-full" : "-translate-x-1/2";
          const senkrecht = s.stelle.y < 8 ? "translate-y-0" : s.stelle.y > 92 ? "-translate-y-full" : "-translate-y-1/2";
          return (
            <span
              key={s.id}
              aria-hidden="true"
              className={cn("pointer-events-none absolute", waagerecht, senkrecht)}
              style={{ left: `${s.stelle.x}%`, top: `${s.stelle.y}%` }}
            >
              {wert ? (
                sym ? (
                  // Symbol im leeren Feld des Schaltplans
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={sym.url}
                    alt=""
                    className={cn(
                      "block size-10 rounded-md bg-white object-contain p-0.5 shadow-card sm:size-12",
                      istAktuell && "ring-2 ring-brand"
                    )}
                  />
                ) : (
                  <span
                    className={cn(
                      "block max-w-36 rounded-full bg-white px-2.5 py-1 text-center text-[13px] leading-tight font-semibold text-ink shadow-card",
                      istAktuell && "ring-2 ring-brand"
                    )}
                  >
                    {wert}
                  </span>
                )
              ) : istAktuell ? (
                <span className="relative flex size-8 items-center justify-center">
                  <span className="absolute inset-0 rounded-full bg-brand/40 motion-safe:animate-ping" />
                  <span className="relative flex size-8 items-center justify-center rounded-full border-2 border-white bg-brand text-sm font-bold text-white shadow-card">
                    {j + 1}
                  </span>
                </span>
              ) : (
                <span className="flex size-7 items-center justify-center rounded-full border-2 border-white bg-ink/60 text-xs font-bold text-white shadow-card">
                  {j + 1}
                </span>
              )}
            </span>
          );
        })}
      </div>
      {/* Vergrößern unter dem Bild, damit der Knopf keine Stelle oben rechts verdeckt. */}
      <div className="flex items-start justify-between gap-3">
        {bild.quelle ? <figcaption className="text-[13px] leading-snug break-words text-ink">{bild.quelle}</figcaption> : <span />}
        <ZoomFenster
          src={bild.url}
          alt={bild.alt}
          className="inline-flex min-h-11 flex-none cursor-zoom-in items-center gap-1.5 rounded-full px-3 text-[16px] font-semibold text-self outline-none hover:bg-white focus-visible:ring-2 focus-visible:ring-brand"
        >
          <Maximize2 className="size-4" aria-hidden="true" />
          Vergrößern
        </ZoomFenster>
      </div>
    </figure>
  );
}

/** Auswahl wie bei den Prüfungsfragen; beim Schaltplan Kacheln mit Symbol und Name. */
function Auswahl({
  frageId,
  format,
  optionen,
  wahl,
  setWahl,
  gesperrt,
  ergebnis,
  loesung,
}: {
  frageId: string;
  format: UebungFormat;
  optionen: AuswahlOption[];
  wahl: string | null;
  setWahl: (w: string) => void;
  gesperrt: boolean;
  ergebnis: Ergebnis | null;
  loesung: string | null;
}) {
  const kacheln = format === "schaltplan";
  return (
    <div role="radiogroup" aria-labelledby={frageId} className={kacheln ? "grid grid-cols-2 gap-2 sm:grid-cols-3" : "flex flex-col gap-2"}>
      {optionen.map((o) => {
        const gewaehlt = wahl === o.wert;
        const istRichtig = loesung !== null ? o.wert === loesung : gewaehlt && ergebnis?.richtig === true;
        const istFalsch = gewaehlt && ergebnis !== null && !ergebnis.richtig;
        const offen = ergebnis === null && loesung === null;
        const markierbar = !offen && !kacheln;
        const klassen = cn(
                "flex min-h-12 w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-[16px] transition-colors motion-reduce:transition-none",
                kacheln && "h-full flex-col justify-center gap-2 px-3 text-center",
                offen && gewaehlt && "bg-brand-tint font-semibold text-ink ring-2 ring-brand",
                offen && !gewaehlt && "bg-white text-ink ring-1 ring-control hover:bg-subtle",
                istRichtig && "bg-brand font-semibold text-white",
                istFalsch && "bg-white text-ink ring-2 ring-praxis-text",
                !offen && !istRichtig && !istFalsch && "bg-white text-ink opacity-60",
                FOKUS
        );
        const inhalt = (
          <>
              {!kacheln && (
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
              )}
              {kacheln && o.bild && (
                // Symbol mit Name darunter; der Name ist der zugängliche Text, das Bild daher alt="".
                // eslint-disable-next-line @next/next/no-img-element
                <img src={o.bild.url} alt="" className="size-14 rounded-md bg-white object-contain p-1" />
              )}
              <span className="min-w-0 break-words">{markierbar ? <MarkierterText text={o.wert} /> : o.wert}</span>
          </>
        );
        return (
          <div key={o.wert} className="relative">
            {/* Erst nach dem Beantworten (Auswahl gesperrt) sind Fachwörter in den Antworten antippbar
                (SR-24 Ergänzung B2); davor bleibt die Antwort ein einziger Knopf. */}
            {markierbar ? (
              <VokabelPlatz>
                <div role="radio" aria-checked={gewaehlt} aria-disabled="true" className={klassen}>
                  {inhalt}
                </div>
              </VokabelPlatz>
            ) : (
              <button type="button" role="radio" aria-checked={gewaehlt} disabled={gesperrt} onClick={() => setWahl(o.wert)} className={klassen}>
                {inhalt}
              </button>
            )}
            {kacheln && o.bild && (
              <ZoomFenster
                src={o.bild.url}
                alt={`Symbol ${o.wert}`}
                className="absolute top-1 right-1 inline-flex size-11 cursor-zoom-in items-center justify-center rounded-full bg-white/90 text-self outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <Maximize2 className="size-4" aria-hidden="true" />
              </ZoomFenster>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Lückentext: gelöste Lücken zeigen das Wort, die aktuelle ist markiert, offene tragen ihre Nummer. */
function LueckenText({
  text,
  stationen,
  aktuell,
  wertAktuell,
}: {
  text: string;
  stationen: Station[];
  aktuell: number;
  wertAktuell: string | null;
}) {
  const nummer = new Map(stationen.map((s, i) => [s.kennung, i]));
  return (
    <p className="rounded-xl bg-white p-4 text-[17px] leading-loose whitespace-pre-line text-ink">
      {lueckenTeile(text).map((t, i) => {
        if ("text" in t) return <span key={i}>{t.text}</span>;
        const j = nummer.get(t.kennung);
        if (j === undefined) {
          return (
            <span key={i} className="mx-0.5 inline-block min-w-16 border-b-2 border-line align-baseline">
              <span className="sr-only">Lücke</span>&nbsp;
            </span>
          );
        }
        const s = stationen[j];
        const istAktuell = j === aktuell;
        const wert = istAktuell ? wertAktuell : s.zuletztRichtig ? s.geloestMit : null;
        if (wert) {
          return (
            <span
              key={i}
              className={cn("mx-0.5 rounded-md bg-brand-tint px-1.5 py-0.5 font-semibold text-ink", istAktuell && "ring-2 ring-brand")}
            >
              <span className="sr-only">Lücke {j + 1}: </span>
              {wert}
            </span>
          );
        }
        return (
          <span
            key={i}
            className={cn(
              "mx-0.5 inline-flex min-w-20 items-baseline justify-center rounded-md border-b-2 px-2 text-[16px] font-bold",
              istAktuell ? "border-brand bg-brand text-white" : "border-ink-muted bg-subtle text-ink-muted"
            )}
          >
            {istAktuell ? `Lücke ${j + 1}` : <><span aria-hidden="true">___ ({j + 1})</span><span className="sr-only">Lücke {j + 1}</span></>}
          </span>
        );
      })}
    </p>
  );
}

/** Zuordnen: das, was zugeordnet wird, und die schon gelösten Paare. */
function ZuordnenKarte({
  id,
  station,
  stationen,
  aktuell,
}: {
  id: string;
  station: Station;
  stationen: Station[];
  aktuell: number;
}) {
  // Lädt das Bild nicht (z. B. Link abgelaufen), steht seine Beschreibung als Text da.
  const [bildFehlt, setBildFehlt] = useState<string | null>(null);
  const bild = station.bild && bildFehlt !== station.id ? station.bild : null;
  const text = station.text ?? (station.bild && !bild ? station.bild.alt : null);
  const paare = stationen.flatMap((s, j) => {
    const links = s.text ?? s.bild?.alt;
    return j !== aktuell && s.zuletztRichtig && s.geloestMit && links ? [{ id: s.id, links, rechts: s.geloestMit }] : [];
  });
  return (
    <div className="flex flex-col gap-3">
      {/* Gehört zum Namen der Auswahl: Screenreader hören, was zugeordnet wird. */}
      <VokabelPlatz>
        <div id={id} className="flex flex-col gap-3 rounded-xl bg-white p-4">
          {bild && <KartenBild key={station.id} bild={bild} onFehler={() => setBildFehlt(station.id)} />}
          {text && (
            <p className="text-[18px] leading-snug font-semibold whitespace-pre-line text-ink">
              <MarkierterText text={text} />
            </p>
          )}
        </div>
      </VokabelPlatz>
      {paare.length > 0 && (
        <div className="flex flex-col gap-1">
          <p className="text-[16px] font-semibold text-ink">Schon zugeordnet</p>
          <ul className="flex flex-col gap-1 text-[16px] text-ink">
            {paare.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-2">
                <span>{p.links}</span>
                <ArrowRight className="size-3.5 text-ink-muted" aria-hidden="true" />
                <span className="sr-only">passt zu</span>
                <span className="font-semibold">{p.rechts}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
