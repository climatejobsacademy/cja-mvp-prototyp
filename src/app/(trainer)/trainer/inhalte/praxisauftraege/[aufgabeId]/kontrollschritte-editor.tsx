"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, CircleAlert, Eye, EyeOff, Pencil, Plus, ShieldCheck } from "lucide-react";

import {
  type KontrollTeil,
  type SchrittAnsicht,
  STAND_TEXT,
  TEIL_TEXT,
  gruppiere,
  standAufgabe,
  unterpunkteAusText,
  unterpunkteText,
  verschiebe,
} from "@/lib/kontrollschritte";
import type { AufgabeDatei, Vorlage } from "@/lib/queries/trainer-kontrollschritte";
import { cn } from "@/lib/utils";

import { HAUPTKNOPF, NEBENKNOPF } from "../../../knopf";
import { AufgabeDateien } from "./aufgabe-dateien";
import {
  type Ergebnis,
  type SchrittEingabe,
  schrittAnlegen,
  schrittAusblenden,
  schrittPruefen,
  schrittSpeichern,
  schritteSortieren,
  vorlageWaehlen,
} from "../kontrollschritte-actions";

// Inhalte › Praxisaufträge › Aufgabe (SR-123): Vorlage wählen und die
// Kontrollschritte pflegen. Die Datenbank entscheidet über Berechtigung,
// Status „geprüft“ und Reihenfolge; hier steht nur die Bedienung. Eine
// Änderung gilt für die Aufgabe im Programm und damit für alle Kohorten.

const KASTEN = "flex flex-col gap-3 rounded-[20px] bg-brand-tint px-4 py-5 md:px-[22px]";
const FELD =
  "min-h-11 w-full rounded-xl border border-ink/[0.13] bg-white px-3 py-2 text-[15px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-brand";
const KLEIN = "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-sm font-semibold text-brand outline-none hover:bg-brand-soft focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50";

function Fehler({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <p role="alert" className="flex items-center gap-1.5 text-sm font-semibold text-destructive">
      <CircleAlert className="size-4 shrink-0" aria-hidden="true" /> {text}
    </p>
  );
}

type Ausfuehren = (aufruf: () => Promise<Ergebnis>, danach?: () => void) => void;

function StepForm({
  start,
  speichernText,
  laeuft,
  onSpeichern,
  onAbbrechen,
}: {
  start: SchrittEingabe;
  speichernText: string;
  laeuft: boolean;
  onSpeichern: (e: SchrittEingabe) => void;
  onAbbrechen: () => void;
}) {
  const id = useId();
  const [teil, setTeil] = useState<KontrollTeil>(start.teil);
  const [titel, setTitel] = useState(start.titel);
  const [anweisung, setAnweisung] = useState(start.anweisung);
  const [unterpunkte, setUnterpunkte] = useState(unterpunkteText(start.unterpunkte));
  const [hinweis, setHinweis] = useState(start.hinweis);

  return (
    <form
      className="flex flex-col gap-3 rounded-xl bg-white p-3.5"
      onSubmit={(ev) => {
        ev.preventDefault();
        onSpeichern({ teil, titel, anweisung, unterpunkte: unterpunkteAusText(unterpunkte), hinweis });
      }}
    >
      <label htmlFor={`${id}-titel`} className="flex flex-col gap-1 text-sm font-semibold text-ink">
        Titel
        <input id={`${id}-titel`} className={FELD} value={titel} maxLength={200} required onChange={(e) => setTitel(e.target.value)} />
      </label>
      <label htmlFor={`${id}-teil`} className="flex flex-col gap-1 text-sm font-semibold text-ink">
        Teil
        <select id={`${id}-teil`} className={FELD} value={teil} onChange={(e) => setTeil(e.target.value as KontrollTeil)}>
          <option value="spannungsfrei">{TEIL_TEXT.spannungsfrei}</option>
          <option value="unter_spannung">{TEIL_TEXT.unter_spannung}</option>
        </select>
      </label>
      <label htmlFor={`${id}-anweisung`} className="flex flex-col gap-1 text-sm font-semibold text-ink">
        Anweisung: was ist zu tun?
        <textarea id={`${id}-anweisung`} className={cn(FELD, "min-h-24")} value={anweisung} maxLength={2000} onChange={(e) => setAnweisung(e.target.value)} />
      </label>
      <label htmlFor={`${id}-unter`} className="flex flex-col gap-1 text-sm font-semibold text-ink">
        Unterpunkte (eine Zeile je Punkt)
        <textarea id={`${id}-unter`} className={cn(FELD, "min-h-20")} value={unterpunkte} onChange={(e) => setUnterpunkte(e.target.value)} />
      </label>
      <label htmlFor={`${id}-hinweis`} className="flex flex-col gap-1 text-sm font-semibold text-ink">
        Hinweis (Kasten unter der Anweisung)
        <textarea id={`${id}-hinweis`} className={cn(FELD, "min-h-16")} value={hinweis} maxLength={2000} onChange={(e) => setHinweis(e.target.value)} />
      </label>
      <p className="text-sm text-ink-muted">Grenzwerte schlagen Lernende später in den Dateien des Schritts nach. Bitte hier keine festen Zahlen als Vorgabe eintragen.</p>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={laeuft || !titel.trim()} className={HAUPTKNOPF}>
          {speichernText}
        </button>
        <button type="button" onClick={onAbbrechen} className={NEBENKNOPF}>
          Abbrechen
        </button>
      </div>
    </form>
  );
}

function SchrittKarte({
  schritt,
  aufgabeId,
  ids,
  laeuft,
  ausfuehren,
  dateien,
}: {
  schritt: SchrittAnsicht;
  aufgabeId: string;
  ids: string[];
  laeuft: boolean;
  ausfuehren: Ausfuehren;
  dateien: AufgabeDatei[];
}) {
  const [bearbeiten, setBearbeiten] = useState(false);
  const nummer = ids.indexOf(schritt.id) + 1;

  if (bearbeiten) {
    return (
      <li className="list-none">
        <StepForm
          start={{ teil: schritt.teil, titel: schritt.titel, anweisung: schritt.anweisung ?? "", unterpunkte: schritt.unterpunkte, hinweis: schritt.hinweis ?? "" }}
          speichernText="Speichern"
          laeuft={laeuft}
          onSpeichern={(e) => ausfuehren(() => schrittSpeichern(aufgabeId, schritt.id, e), () => setBearbeiten(false))}
          onAbbrechen={() => setBearbeiten(false)}
        />
      </li>
    );
  }

  function verschieben(richtung: -1 | 1) {
    const neu = verschiebe(ids, schritt.id, richtung);
    if (neu) ausfuehren(() => schritteSortieren(aufgabeId, schritt.teil, neu));
  }

  return (
    <li className="flex list-none flex-col gap-2 rounded-xl bg-white p-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="text-[15px] font-semibold text-ink">
          {schritt.ausgeblendet ? "" : `${nummer}. `}
          {schritt.titel}
        </h4>
        <span className="flex flex-wrap gap-1.5 text-[13px] text-ink-muted">
          <span className="rounded-full bg-brand-tint px-2.5 py-0.5">{schritt.herkunft === "hand" ? "Von Hand" : "Aus Vorlage"}</span>
          <span className={cn("rounded-full px-2.5 py-0.5", schritt.status === "geprueft" ? "bg-brand-soft font-semibold text-brand" : "bg-achtung-tint text-ink")}>
            {schritt.status === "geprueft" ? "Geprüft" : "Entwurf"}
          </span>
        </span>
      </div>
      {schritt.anweisung && <p className="whitespace-pre-line text-[15px] text-ink">{schritt.anweisung}</p>}
      {schritt.unterpunkte.length > 0 && (
        <ul className="list-disc pl-5 text-[15px] text-ink">
          {schritt.unterpunkte.map((u, i) => (
            <li key={i}>{u}</li>
          ))}
        </ul>
      )}
      {schritt.hinweis && <p className="rounded-lg bg-brand-tint px-3 py-2 text-sm text-ink">{schritt.hinweis}</p>}
      {!schritt.ausgeblendet && (
        <div className="flex flex-col gap-1.5 rounded-lg bg-brand-tint/60 p-2.5">
          <span className="text-sm font-semibold text-ink">Dateien zum Schritt</span>
          <AufgabeDateien
            aufgabeId={aufgabeId}
            art="kontrollschritt"
            schrittId={schritt.id}
            dateien={dateien.filter((d) => d.kontrollschrittId === schritt.id)}
            waehlenText="Grenzwert-Tabelle oder Bild"
          />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {!schritt.ausgeblendet && (
          <>
            <button type="button" className={KLEIN} onClick={() => setBearbeiten(true)} disabled={laeuft}>
              <Pencil className="size-4" aria-hidden="true" /> Bearbeiten
            </button>
            {schritt.status === "entwurf" && (
              <button type="button" className={KLEIN} disabled={laeuft} onClick={() => ausfuehren(() => schrittPruefen(aufgabeId, schritt.id))}>
                <ShieldCheck className="size-4" aria-hidden="true" /> Prüfen
              </button>
            )}
            <button type="button" className={KLEIN} disabled={laeuft || nummer <= 1} aria-label={`${schritt.titel} nach oben`} onClick={() => verschieben(-1)}>
              <ArrowUp className="size-4" aria-hidden="true" />
            </button>
            <button type="button" className={KLEIN} disabled={laeuft || nummer >= ids.length} aria-label={`${schritt.titel} nach unten`} onClick={() => verschieben(1)}>
              <ArrowDown className="size-4" aria-hidden="true" />
            </button>
          </>
        )}
        <button type="button" className={KLEIN} disabled={laeuft} onClick={() => ausfuehren(() => schrittAusblenden(aufgabeId, schritt.id, !schritt.ausgeblendet))}>
          {schritt.ausgeblendet ? <Eye className="size-4" aria-hidden="true" /> : <EyeOff className="size-4" aria-hidden="true" />}
          {schritt.ausgeblendet ? "Einblenden" : "Ausblenden"}
        </button>
      </div>
    </li>
  );
}

function TeilAbschnitt({
  teil,
  schritte,
  aufgabeId,
  laeuft,
  ausfuehren,
  dateien,
}: {
  teil: KontrollTeil;
  schritte: SchrittAnsicht[];
  aufgabeId: string;
  laeuft: boolean;
  ausfuehren: Ausfuehren;
  dateien: AufgabeDatei[];
}) {
  const [neu, setNeu] = useState<string | null>(null);
  const ids = schritte.map((s) => s.id);
  return (
    <section aria-label={TEIL_TEXT[teil]} className={KASTEN}>
      <h3 className="text-xl font-semibold text-ink">{TEIL_TEXT[teil]}</h3>
      {schritte.length === 0 && neu === null && <p className="text-[15px] text-ink-muted">Noch kein Schritt in diesem Teil.</p>}
      <ol className="flex flex-col gap-2">
        {schritte.map((s) => (
          <SchrittKarte key={s.id} schritt={s} aufgabeId={aufgabeId} ids={ids} laeuft={laeuft} ausfuehren={ausfuehren} dateien={dateien} />
        ))}
      </ol>
      {neu !== null ? (
        <StepForm
          start={{ teil, titel: "", anweisung: "", unterpunkte: [], hinweis: "" }}
          speichernText="Schritt anlegen"
          laeuft={laeuft}
          onSpeichern={(e) => ausfuehren(() => schrittAnlegen(aufgabeId, neu, e), () => setNeu(null))}
          onAbbrechen={() => setNeu(null)}
        />
      ) : (
        <div>
          <button type="button" className={NEBENKNOPF} disabled={laeuft} onClick={() => setNeu(crypto.randomUUID())}>
            <Plus className="size-4" aria-hidden="true" /> Schritt hinzufügen
          </button>
        </div>
      )}
    </section>
  );
}

export function KontrollschritteEditor({
  aufgabeId,
  schritte,
  vorlagen,
  vorlageId,
  ohnePruefung,
  dateien,
}: {
  aufgabeId: string;
  schritte: SchrittAnsicht[];
  vorlagen: Vorlage[];
  vorlageId: string | null;
  ohnePruefung: boolean;
  dateien: AufgabeDatei[];
}) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [fehler, setFehler] = useState<string | null>(null);
  const [erfolg, setErfolg] = useState<string | null>(null);
  const [gewaehlt, setGewaehlt] = useState<string>(vorlageId ?? "");
  const wahlId = useId();

  const g = gruppiere(schritte);
  const stand = standAufgabe(schritte, ohnePruefung);
  const hatSchritte = g.spannungsfrei.length + g.unterSpannung.length > 0;

  const ausfuehren: Ausfuehren = (aufruf, danach) => {
    starten(async () => {
      setFehler(null);
      setErfolg(null);
      const r = await aufruf();
      if (!r.ok) return setFehler(r.fehler);
      danach?.();
      router.refresh();
    });
  };

  function vorlageUebernehmen() {
    if (!gewaehlt) return;
    if (hatSchritte && !window.confirm("Die bisherigen Schritte werden ausgeblendet, die Schritte der Vorlage entstehen als Entwurf. Bis du einen Schritt geprüft hast, gilt für Lernende die Standardliste. Fortfahren?")) return;
    ausfuehren(() => vorlageWaehlen(aufgabeId, gewaehlt), () => setErfolg("Vorlage übernommen. Die Schritte sind noch Entwürfe: prüfe sie, damit Lernende sie sehen."));
  }

  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby={`${wahlId}-unterlagen`} className={KASTEN}>
        <h2 id={`${wahlId}-unterlagen`} className="text-xl font-semibold text-ink">
          Auftragsblatt und Hilfsmittel
        </h2>
        <p className="text-[15px] text-ink-muted">
          Lernende sehen sie in Informieren. Ist ein Auftragsblatt da, müssen sie keinen eigenen Arbeitsauftrag hochladen.
        </p>
        <h3 className="text-sm font-semibold text-ink">Auftragsblatt</h3>
        <AufgabeDateien aufgabeId={aufgabeId} art="auftragsblatt" einzeln dateien={dateien.filter((d) => d.art === "auftragsblatt")} waehlenText="Auftragsblatt hochladen" />
        <h3 className="text-sm font-semibold text-ink">Hilfsmittel</h3>
        <AufgabeDateien aufgabeId={aufgabeId} art="hilfe" dateien={dateien.filter((d) => d.art === "hilfe")} waehlenText="Hilfsmittel hochladen" />
      </section>

      <section aria-labelledby={`${wahlId}-kopf`} className={KASTEN}>
        <h2 id={`${wahlId}-kopf`} className="text-xl font-semibold text-ink">
          Prüfprotokoll-Vorlage
        </h2>
        <p className="text-[15px] text-ink-muted">
          Stand für Lernende: <strong className="text-ink">{STAND_TEXT[stand]}</strong>. Sie sehen nur geprüfte Schritte. Eine Änderung gilt für diese Aufgabe in allen Kohorten, laufende Aufträge behalten die Liste, mit der sie das Messen begonnen haben.
        </p>
        <div className="flex flex-wrap items-end gap-2">
          <label htmlFor={wahlId} className="flex min-w-60 flex-1 flex-col gap-1 text-sm font-semibold text-ink">
            Vorlage
            <select id={wahlId} className={FELD} value={gewaehlt} onChange={(e) => setGewaehlt(e.target.value)}>
              <option value="">Bitte wählen</option>
              {vorlagen.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.titel}
                  {v.norm ? ` (${v.norm})` : ""}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className={HAUPTKNOPF} disabled={laeuft || !gewaehlt || gewaehlt === vorlageId} onClick={vorlageUebernehmen}>
            Vorlage übernehmen
          </button>
        </div>
        {ohnePruefung && <p className="rounded-lg bg-white px-3 py-2 text-sm text-ink">Bei „Ohne Prüfung“ gibt es kein Messen, keine Freigabe zum Zuschalten und kein Prüfprotokoll, nur den Rückblick.</p>}
        <Fehler text={fehler} />
        {erfolg && (
          <p role="status" className="text-sm font-semibold text-brand">
            {erfolg}
          </p>
        )}
      </section>

      <TeilAbschnitt teil="spannungsfrei" schritte={g.spannungsfrei} aufgabeId={aufgabeId} laeuft={laeuft} ausfuehren={ausfuehren} dateien={dateien} />
      <TeilAbschnitt teil="unter_spannung" schritte={g.unterSpannung} aufgabeId={aufgabeId} laeuft={laeuft} ausfuehren={ausfuehren} dateien={dateien} />

      {g.ausgeblendet.length > 0 && (
        <section aria-label="Ausgeblendete Schritte" className={KASTEN}>
          <h3 className="text-xl font-semibold text-ink">Ausgeblendet</h3>
          <p className="text-[15px] text-ink-muted">Lernende sehen diese Schritte nicht. Gespeicherte Antworten bleiben erhalten.</p>
          <ul className="flex flex-col gap-2">
            {g.ausgeblendet.map((s) => (
              <SchrittKarte key={s.id} schritt={s} aufgabeId={aufgabeId} ids={[]} laeuft={laeuft} ausfuehren={ausfuehren} dateien={dateien} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
