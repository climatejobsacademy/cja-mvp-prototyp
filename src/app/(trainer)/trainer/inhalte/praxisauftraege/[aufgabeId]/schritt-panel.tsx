"use client";

import { useId, useState } from "react";
import { ArrowDown, ArrowUp, CircleAlert, Eye, EyeOff } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { type KontrollTeil, type SchrittAnsicht, TEIL_TEXT, unterpunkteAusText, unterpunkteText } from "@/lib/kontrollschritte";
import type { AufgabeDatei } from "@/lib/queries/trainer-kontrollschritte";
import { cn } from "@/lib/utils";

import { HAUPTKNOPF, NEBENKNOPF } from "../../../knopf";
import type { SchrittEingabe } from "../kontrollschritte-actions";
import { Abzeichen } from "../stand-abzeichen";
import { AufgabeDateien } from "./aufgabe-dateien";

// Seitenleiste zum Bearbeiten eines Kontrollschritts (Canvas „Praxisaufträge
// pflegen“, Variante A). Speichern macht einen geprüften Schritt wieder zum
// Entwurf (Datenbank, 0111); „Speichern und prüfen“ ruft beides nacheinander.

const FELD =
  "min-h-11 w-full rounded-xl border border-ink/[0.13] bg-white px-3 py-2 text-[15px] font-normal text-ink outline-none focus-visible:ring-2 focus-visible:ring-brand";
const KLEIN =
  "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-sm font-semibold text-brand outline-none hover:bg-brand-soft focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50";

export type PanelZiel = { art: "neu"; teil: KontrollTeil } | { art: "schritt"; schritt: SchrittAnsicht; nr: number; ids: string[] };

export type PanelAktionen = {
  speichern: (e: SchrittEingabe, pruefen: boolean) => void;
  verschieben: (richtung: -1 | 1) => void;
  ausblenden: () => void;
};

export function SchrittPanel({
  ziel,
  aufgabeId,
  dateien,
  laeuft,
  fehler,
  aktionen,
  onClose,
}: {
  ziel: PanelZiel | null;
  aufgabeId: string;
  dateien: AufgabeDatei[];
  laeuft: boolean;
  fehler: string | null;
  aktionen: PanelAktionen;
  onClose: () => void;
}) {
  return (
    <Dialog open={ziel !== null} onOpenChange={(offen) => !offen && onClose()}>
      <DialogContent className="top-0 right-0 left-auto flex h-dvh w-full max-w-[540px] translate-x-0 translate-y-0 flex-col gap-4 overflow-y-auto rounded-none p-6 sm:max-w-[540px] data-open:zoom-in-100 data-closed:zoom-out-100">
        {ziel && (
          <Inhalt
            key={ziel.art === "neu" ? `neu-${ziel.teil}` : ziel.schritt.id}
            ziel={ziel}
            aufgabeId={aufgabeId}
            dateien={dateien}
            laeuft={laeuft}
            fehler={fehler}
            aktionen={aktionen}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Inhalt({
  ziel,
  aufgabeId,
  dateien,
  laeuft,
  fehler,
  aktionen,
  onClose,
}: {
  ziel: PanelZiel;
  aufgabeId: string;
  dateien: AufgabeDatei[];
  laeuft: boolean;
  fehler: string | null;
  aktionen: PanelAktionen;
  onClose: () => void;
}) {
  const id = useId();
  const s = ziel.art === "schritt" ? ziel.schritt : null;
  const [teil, setTeil] = useState<KontrollTeil>(s?.teil ?? (ziel.art === "neu" ? ziel.teil : "spannungsfrei"));
  const [titel, setTitel] = useState(s?.titel ?? "");
  const [anweisung, setAnweisung] = useState(s?.anweisung ?? "");
  const [unterpunkte, setUnterpunkte] = useState(unterpunkteText(s?.unterpunkte ?? []));
  const [hinweis, setHinweis] = useState(s?.hinweis ?? "");
  const geprueft = s?.status === "geprueft";
  const eingabe = (): SchrittEingabe => ({ teil, titel, anweisung, unterpunkte: unterpunkteAusText(unterpunkte), hinweis });

  return (
    <>
      <div className="flex flex-col gap-1 pr-12">
        <p className="text-[13px] font-semibold text-ink-muted">
          {s ? `Schritt ${ziel.art === "schritt" ? ziel.nr : ""} · ${TEIL_TEXT[s.teil]} · ${s.herkunft === "hand" ? "Von Hand" : "Vorlage"}` : "Neuer Schritt"}
        </p>
        <DialogTitle className="text-xl font-bold text-ink">{s ? s.titel : "Schritt anlegen"}</DialogTitle>
        <DialogDescription className="sr-only">Kontrollschritt bearbeiten</DialogDescription>
      </div>
      {s && (
        <div>
          <Abzeichen ton={geprueft ? "ok" : "entwurf"}>{geprueft ? "Geprüft · sichtbar für Lernende" : "Entwurf · nicht sichtbar für Lernende"}</Abzeichen>
        </div>
      )}

      <form
        className="flex flex-col gap-3"
        onSubmit={(ev) => {
          ev.preventDefault();
          const knopf = (ev.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
          aktionen.speichern(eingabe(), knopf?.value === "pruefen");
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
          Anweisung
          <textarea id={`${id}-anweisung`} className={cn(FELD, "min-h-24")} value={anweisung} maxLength={2000} onChange={(e) => setAnweisung(e.target.value)} />
        </label>
        <label htmlFor={`${id}-unter`} className="flex flex-col gap-1 text-sm font-semibold text-ink">
          Unterpunkte
          <textarea
            id={`${id}-unter`}
            className={cn(FELD, "min-h-20")}
            value={unterpunkte}
            aria-describedby={`${id}-unter-hilfe`}
            onChange={(e) => setUnterpunkte(e.target.value)}
          />
          <span id={`${id}-unter-hilfe`} className="text-xs font-normal text-ink-muted">
            Eine Zeile je Punkt
          </span>
        </label>
        <label htmlFor={`${id}-hinweis`} className="flex flex-col gap-1 text-sm font-semibold text-ink">
          Hinweis
          <textarea id={`${id}-hinweis`} className={cn(FELD, "min-h-16")} value={hinweis} maxLength={2000} onChange={(e) => setHinweis(e.target.value)} />
        </label>

        {s && !s.ausgeblendet && (
          <div className="flex flex-col gap-1.5 rounded-xl bg-brand-tint p-3">
            <span className="text-sm font-bold text-ink">Dateien</span>
            <AufgabeDateien
              aufgabeId={aufgabeId}
              art="kontrollschritt"
              schrittId={s.id}
              dateien={dateien.filter((d) => d.kontrollschrittId === s.id)}
              waehlenText="Datei hochladen"
            />
          </div>
        )}

        {fehler && (
          <p role="alert" className="flex items-center gap-1.5 text-sm font-semibold text-destructive">
            <CircleAlert className="size-4 shrink-0" aria-hidden="true" /> {fehler}
          </p>
        )}
        {geprueft && <p className="text-[13px] text-ink-muted">Nach dem Speichern wieder Entwurf.</p>}

        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
          {geprueft ? (
            <>
              <button type="submit" value="speichern" disabled={laeuft || !titel.trim()} className={HAUPTKNOPF}>
                Speichern
              </button>
              <button type="submit" value="pruefen" disabled={laeuft || !titel.trim()} className={NEBENKNOPF}>
                Speichern und prüfen
              </button>
            </>
          ) : (
            <>
              <button type="submit" value="pruefen" disabled={laeuft || !titel.trim()} className={HAUPTKNOPF}>
                {s ? "Speichern und prüfen" : "Anlegen und prüfen"}
              </button>
              <button type="submit" value="speichern" disabled={laeuft || !titel.trim()} className={NEBENKNOPF}>
                {s ? "Als Entwurf speichern" : "Als Entwurf anlegen"}
              </button>
            </>
          )}
          {!s && (
            <button type="button" onClick={onClose} className="min-h-11 rounded-full px-3 text-sm font-semibold text-ink-muted hover:text-ink">
              Abbrechen
            </button>
          )}
        </div>
      </form>

      {s && ziel.art === "schritt" && (
        <div className="flex flex-wrap items-center gap-2">
          {!s.ausgeblendet && (
            <>
              <button type="button" className={KLEIN} disabled={laeuft || ziel.nr <= 1} onClick={() => aktionen.verschieben(-1)}>
                <ArrowUp className="size-4" aria-hidden="true" /> Nach oben
              </button>
              <button type="button" className={KLEIN} disabled={laeuft || ziel.nr >= ziel.ids.length} onClick={() => aktionen.verschieben(1)}>
                <ArrowDown className="size-4" aria-hidden="true" /> Nach unten
              </button>
            </>
          )}
          <button type="button" className={cn(KLEIN, "ml-auto border-transparent text-ink-muted")} disabled={laeuft} onClick={aktionen.ausblenden}>
            {s.ausgeblendet ? <Eye className="size-4" aria-hidden="true" /> : <EyeOff className="size-4" aria-hidden="true" />}
            {s.ausgeblendet ? "Einblenden" : "Ausblenden"}
          </button>
        </div>
      )}
    </>
  );
}
