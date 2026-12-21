"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { Check, ChevronDown, ChevronRight, CircleAlert, CircleMinus, GripVertical, Paperclip, Plus } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { type KontrollTeil, type SchrittAnsicht, TEIL_TEXT, gruppiere, offeneEntwuerfe, standAufgabe, verschiebe, zaehle } from "@/lib/kontrollschritte";
import { type AufgabeDatei, OHNE_PRUEFUNG, type Vorlage } from "@/lib/queries/trainer-kontrollschritte";
import { cn } from "@/lib/utils";

import { HAUPTKNOPF, NEBENKNOPF } from "../../../knopf";
import {
  type Ergebnis,
  schrittAnlegen,
  schrittAusblenden,
  schrittPruefen,
  schrittSpeichern,
  schritteSortieren,
  vorlageWaehlen,
} from "../kontrollschritte-actions";
import { Abzeichen, type Ton } from "../stand-abzeichen";
import { AufgabeDateien } from "./aufgabe-dateien";
import { type PanelZiel, SchrittPanel } from "./schritt-panel";

// Inhalte › Praxisaufträge › Aufgabe (SR-123, SR-124), Oberfläche nach Canvas
// „Praxisaufträge pflegen“, Variante A: Kopf mit Stand und einer Hauptaktion,
// Reiter für Kontrollschritte und Unterlagen, Schritte als Zeilen, Bearbeiten
// in der Seitenleiste. Regeln (Berechtigung, „geprüft“, Reihenfolge) prüft die
// Datenbank (0111, 0112); hier steht nur die Bedienung.

const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";
const KLEIN =
  "inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-sm font-semibold text-brand outline-none hover:bg-brand-soft focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-50";
const FELD =
  "min-h-12 w-full rounded-xl border border-ink/[0.13] bg-white px-3 text-[15px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-brand";
const REITER =
  "inline-flex min-h-12 items-center gap-2 border-b-[3px] border-transparent px-4 text-[15px] font-semibold text-ink outline-none focus-visible:ring-2 focus-visible:ring-brand data-active:border-brand data-active:font-bold data-active:text-brand";

type Panel = { art: "neu"; teil: KontrollTeil } | { art: "schritt"; id: string } | null;

function Fehler({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <p role="alert" className="flex items-center gap-1.5 text-sm font-semibold text-destructive">
      <CircleAlert className="size-4 shrink-0" aria-hidden="true" /> {text}
    </p>
  );
}

function entwuerfeText(n: number): string {
  return n === 1 ? "1 Entwurf" : `${n} Entwürfe`;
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
  const [panel, setPanel] = useState<Panel>(null);
  const [panelFehler, setPanelFehler] = useState<string | null>(null);
  const [alleFrage, setAlleFrage] = useState(false);
  const [vorlageOffen, setVorlageOffen] = useState<"" | "wahl" | "ohne">("");
  const id = useId();

  const g = gruppiere(schritte);
  const z = zaehle(schritte);
  const stand = standAufgabe(schritte, ohnePruefung);
  const entwuerfe = offeneEntwuerfe(schritte);
  const blatt = dateien.some((d) => d.art === "auftragsblatt");
  const hilfen = dateien.filter((d) => d.art === "hilfe").length;
  const ohneVorlage = vorlagen.find((v) => v.kennung === OHNE_PRUEFUNG) ?? null;
  const echteVorlagen = vorlagen.filter((v) => v.kennung !== OHNE_PRUEFUNG);

  function ausfuehren(aufruf: () => Promise<Ergebnis>, danach?: () => void, imPanel = false) {
    starten(async () => {
      setFehler(null);
      setPanelFehler(null);
      setErfolg(null);
      const r = await aufruf();
      if (!r.ok) return imPanel ? setPanelFehler(r.fehler) : setFehler(r.fehler);
      danach?.();
      router.refresh();
    });
  }

  /** Mehrere Aufrufe nacheinander; der erste Fehler bricht ab. */
  function nacheinander(aufrufe: (() => Promise<Ergebnis>)[]): () => Promise<Ergebnis> {
    return async () => {
      for (const a of aufrufe) {
        const r = await a();
        if (!r.ok) return r;
      }
      return { ok: true };
    };
  }

  // Panel-Ziel immer aus den aktuellen Daten, damit Nummer und Reihenfolge nach dem Verschieben stimmen.
  let ziel: PanelZiel | null = null;
  if (panel?.art === "neu") ziel = panel;
  if (panel?.art === "schritt") {
    const s = schritte.find((x) => x.id === panel.id);
    if (s) {
      const ids = (s.teil === "spannungsfrei" ? g.spannungsfrei : g.unterSpannung).map((x) => x.id);
      ziel = { art: "schritt", schritt: s, ids, nr: s.ausgeblendet ? 0 : ids.indexOf(s.id) + 1 + (s.teil === "unter_spannung" ? g.spannungsfrei.length : 0) };
    }
  }

  const chips: { ton: Ton; text: string }[] = [];
  if (stand === "ohne_pruefung") chips.push({ ton: "rand", text: "Ohne Prüfung" });
  else if (z.sichtbar === 0) chips.push({ ton: "neutral", text: "Noch keine Kontrollschritte" });
  else {
    chips.push({ ton: z.geprueft === z.sichtbar ? "ok" : "neutral", text: z.geprueft === z.sichtbar ? `Alle ${z.sichtbar} Schritte geprüft` : `${z.geprueft} von ${z.sichtbar} geprüft` });
    if (z.entwuerfe > 0) chips.push({ ton: "entwurf", text: entwuerfeText(z.entwuerfe) });
  }
  if (!blatt) chips.push({ ton: "warn", text: "Auftragsblatt fehlt" });
  const lead =
    stand === "ohne_pruefung"
      ? "Lernende machen nur den Rückblick."
      : stand === "geprueft"
        ? `Lernende sehen ${z.geprueft === 1 ? "1 Schritt" : `${z.geprueft} Schritte`}.`
        : "Lernende sehen die Standardliste.";

  function teilAbschnitt(teil: KontrollTeil, liste: SchrittAnsicht[], start: number) {
    const geprueft = liste.filter((s) => s.status === "geprueft").length;
    return (
      <section aria-labelledby={`${id}-${teil}`} className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id={`${id}-${teil}`} className="text-lg font-bold text-ink">
            {TEIL_TEXT[teil]}
          </h2>
          {liste.length > 0 && (
            <span className="text-sm text-ink-muted">
              {geprueft} von {liste.length} geprüft
            </span>
          )}
        </div>
        {liste.length > 0 && (
          <ol className="flex flex-col gap-1.5">
            {liste.map((s, i) => {
              const n = dateien.filter((d) => d.kontrollschrittId === s.id).length;
              const entwurf = s.status === "entwurf";
              return (
                <li key={s.id} className="flex min-h-14 items-center gap-1 rounded-xl border border-line bg-white pr-2 pl-1">
                  <GripVertical className="size-4 shrink-0 text-ink-subtle" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => setPanel({ art: "schritt", id: s.id })}
                    className={cn("flex min-h-13 min-w-0 flex-1 items-center gap-3 rounded-lg px-2 text-left text-[15px] text-ink hover:bg-brand-tint", FOKUS)}
                  >
                    <span className="w-6 shrink-0 font-bold text-brand">{start + i + 1}</span>
                    <span className="min-w-0 flex-1 font-semibold">{s.titel}</span>
                    <span className="hidden shrink-0 text-[13px] text-ink-muted sm:inline">{s.herkunft === "hand" ? "Von Hand" : "Vorlage"}</span>
                    <span className="hidden w-10 shrink-0 items-center gap-1 text-[13px] text-ink-muted sm:inline-flex">
                      <Paperclip className="size-3.5" aria-hidden="true" />
                      {n}
                      <span className="sr-only">{n === 1 ? "Datei" : "Dateien"}</span>
                    </span>
                    <Abzeichen ton={entwurf ? "entwurf" : "ok"} klein>
                      {entwurf ? "Entwurf" : "Geprüft"}
                    </Abzeichen>
                    <ChevronRight className="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
                  </button>
                  {entwurf && (
                    <button
                      type="button"
                      className={KLEIN}
                      disabled={laeuft}
                      onClick={() => ausfuehren(() => schrittPruefen(aufgabeId, s.id))}
                      aria-label={`${s.titel} prüfen`}
                    >
                      Prüfen
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        )}
        <button
          type="button"
          onClick={() => setPanel({ art: "neu", teil })}
          className={cn("inline-flex min-h-11 items-center gap-1.5 self-start rounded-full px-3 text-[15px] font-semibold text-brand hover:bg-brand-soft", FOKUS)}
        >
          <Plus className="size-4" aria-hidden="true" /> Schritt hinzufügen
        </button>
      </section>
    );
  }

  const hatSchritte = z.sichtbar > 0;

  return (
    <div className="flex flex-col gap-5">
      <section aria-label="Stand der Aufgabe" className="flex flex-wrap items-center gap-4 rounded-[20px] bg-brand-tint px-4 py-4 md:px-5">
        <div className="flex min-w-64 flex-1 flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            {chips.map((c) => (
              <Abzeichen key={c.text} ton={c.ton}>
                {c.text}
              </Abzeichen>
            ))}
          </div>
          <p className="text-[15px] text-ink">{lead}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {entwuerfe.length > 0 && !ohnePruefung && (
            <button type="button" className={HAUPTKNOPF} disabled={laeuft} onClick={() => setAlleFrage(true)}>
              <Check className="size-[18px]" aria-hidden="true" /> {entwuerfeText(entwuerfe.length)} prüfen
            </button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger className={NEBENKNOPF}>
              Mehr <ChevronDown className="size-4" aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72 p-1.5">
              <DropdownMenuItem className="min-h-11 px-3 text-[15px] font-semibold" onClick={() => setVorlageOffen("wahl")}>
                {vorlageId && !ohnePruefung ? "Andere Vorlage wählen …" : "Vorlage wählen …"}
              </DropdownMenuItem>
              {ohneVorlage && !ohnePruefung && (
                <DropdownMenuItem className="min-h-11 px-3 text-[15px] font-semibold" onClick={() => setVorlageOffen("ohne")}>
                  Ohne Prüfung festlegen …
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {(fehler || erfolg) && (
          <div className="w-full">
            <Fehler text={fehler} />
            {erfolg && (
              <p role="status" className="text-sm font-semibold text-brand">
                {erfolg}
              </p>
            )}
          </div>
        )}
      </section>

      <TabsPrimitive.Root defaultValue="schritte" className="flex flex-col gap-5">
        <TabsPrimitive.List aria-label="Bereiche der Aufgabe" className="flex flex-wrap gap-1 border-b border-line">
          <TabsPrimitive.Tab value="schritte" className={REITER}>
            Kontrollschritte
            {hatSchritte && !ohnePruefung && <span className="rounded-full bg-brand-tint px-2 text-[13px] font-bold text-brand">{z.sichtbar}</span>}
          </TabsPrimitive.Tab>
          <TabsPrimitive.Tab value="unterlagen" className={REITER}>
            Auftragsblatt &amp; Hilfsmittel
            {blatt ? (
              <span className="rounded-full bg-brand-tint px-2 text-[13px] font-bold text-brand">{hilfen + 1}</span>
            ) : (
              <span className="rounded-full bg-achtung-tint px-2 text-[13px] font-bold text-coral-text">! fehlt</span>
            )}
          </TabsPrimitive.Tab>
        </TabsPrimitive.List>

        <TabsPrimitive.Panel value="schritte" className="flex flex-col gap-6 outline-none">
          {ohnePruefung ? (
            <section className="flex items-start gap-4 rounded-[20px] bg-brand-tint p-5">
              <CircleMinus className="mt-0.5 size-7 shrink-0 text-brand" aria-hidden="true" />
              <div className="flex flex-col gap-2">
                <h2 className="text-xl font-bold text-ink">Diese Aufgabe hat keine Prüfung</h2>
                <p className="text-[15px] text-ink-muted">Kein Messen, keine Freigabe, kein Prüfprotokoll.</p>
                <button type="button" className={cn(NEBENKNOPF, "self-start")} onClick={() => setVorlageOffen("wahl")}>
                  Doch prüfen: Vorlage wählen
                </button>
              </div>
            </section>
          ) : !hatSchritte ? (
            <Start
              vorlagen={echteVorlagen}
              laeuft={laeuft}
              onVorlage={(v) =>
                ausfuehren(
                  () => vorlageWaehlen(aufgabeId, v),
                  () => setErfolg("Vorlage übernommen. Die Schritte sind Entwürfe."),
                )
              }
              onNeu={() => setPanel({ art: "neu", teil: "spannungsfrei" })}
              onOhne={ohneVorlage ? () => ausfuehren(() => vorlageWaehlen(aufgabeId, ohneVorlage.id)) : null}
            />
          ) : (
            <>
              {teilAbschnitt("spannungsfrei", g.spannungsfrei, 0)}
              {teilAbschnitt("unter_spannung", g.unterSpannung, g.spannungsfrei.length)}
            </>
          )}
          {g.ausgeblendet.length > 0 && (
            <details className="border-t border-line pt-2">
              <summary className={cn("flex min-h-11 cursor-pointer items-center gap-2 rounded text-[15px] font-semibold text-ink-muted", FOKUS)}>
                Ausgeblendet ({g.ausgeblendet.length})
              </summary>
              <ul className="mt-1.5 flex flex-col gap-1.5">
                {g.ausgeblendet.map((s) => (
                  <li key={s.id} className="flex min-h-13 items-center gap-3 rounded-xl border border-dashed border-ink/25 pr-2 pl-4 text-ink-muted">
                    <span className="flex-1">
                      {s.titel} · {s.herkunft === "hand" ? "Von Hand" : "Vorlage"}
                    </span>
                    <button type="button" className={KLEIN} disabled={laeuft} onClick={() => ausfuehren(() => schrittAusblenden(aufgabeId, s.id, false))}>
                      Einblenden
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </TabsPrimitive.Panel>

        <TabsPrimitive.Panel value="unterlagen" className="flex flex-col gap-6 outline-none">
          <section aria-labelledby={`${id}-blatt`} className="flex flex-col gap-2">
            <h2 id={`${id}-blatt`} className="text-lg font-bold text-ink">
              Auftragsblatt
            </h2>
            <AufgabeDateien aufgabeId={aufgabeId} art="auftragsblatt" einzeln dateien={dateien.filter((d) => d.art === "auftragsblatt")} waehlenText="Auftragsblatt hochladen" />
          </section>
          <section aria-labelledby={`${id}-hilfen`} className="flex flex-col gap-2">
            <h2 id={`${id}-hilfen`} className="text-lg font-bold text-ink">
              Hilfsmittel
            </h2>
            <AufgabeDateien aufgabeId={aufgabeId} art="hilfe" dateien={dateien.filter((d) => d.art === "hilfe")} waehlenText="Hilfsmittel hochladen" />
          </section>
        </TabsPrimitive.Panel>
      </TabsPrimitive.Root>

      <SchrittPanel
        ziel={ziel}
        aufgabeId={aufgabeId}
        dateien={dateien}
        laeuft={laeuft}
        fehler={panelFehler}
        onClose={() => {
          setPanel(null);
          setPanelFehler(null);
        }}
        aktionen={{
          speichern: (e, pruefen) => {
            if (ziel?.art === "schritt") {
              const sid = ziel.schritt.id;
              const aufrufe = [() => schrittSpeichern(aufgabeId, sid, e)];
              if (pruefen) aufrufe.push(() => schrittPruefen(aufgabeId, sid));
              ausfuehren(nacheinander(aufrufe), () => setPanel(null), true);
            } else {
              const neu = crypto.randomUUID();
              const aufrufe = [() => schrittAnlegen(aufgabeId, neu, e)];
              if (pruefen) aufrufe.push(() => schrittPruefen(aufgabeId, neu));
              ausfuehren(nacheinander(aufrufe), () => setPanel(null), true);
            }
          },
          verschieben: (richtung) => {
            if (ziel?.art !== "schritt") return;
            const neu = verschiebe(ziel.ids, ziel.schritt.id, richtung);
            if (neu) ausfuehren(() => schritteSortieren(aufgabeId, ziel.schritt.teil, neu), undefined, true);
          },
          ausblenden: () => {
            if (ziel?.art !== "schritt") return;
            const s = ziel.schritt;
            ausfuehren(() => schrittAusblenden(aufgabeId, s.id, !s.ausgeblendet), () => setPanel(null), true);
          },
        }}
      />

      <Dialog open={alleFrage} onOpenChange={setAlleFrage}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-ink">{entwuerfeText(entwuerfe.length)} prüfen?</DialogTitle>
            <DialogDescription>Danach für Lernende sichtbar, in allen Kohorten.</DialogDescription>
          </DialogHeader>
          <ul className="list-disc pl-5 text-[15px] text-ink">
            {entwuerfe.map((s) => (
              <li key={s.id}>{s.titel}</li>
            ))}
          </ul>
          <DialogFooter>
            <button type="button" className={NEBENKNOPF} onClick={() => setAlleFrage(false)}>
              Abbrechen
            </button>
            <button
              type="button"
              className={HAUPTKNOPF}
              disabled={laeuft}
              onClick={() => {
                const ids = entwuerfe.map((s) => s.id);
                setAlleFrage(false);
                ausfuehren(nacheinander(ids.map((sid) => () => schrittPruefen(aufgabeId, sid))));
              }}
            >
              Ja, prüfen
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <VorlageDialog
        offen={vorlageOffen}
        vorlagen={echteVorlagen}
        ohneId={ohneVorlage?.id ?? null}
        aktuell={vorlageId}
        hatSchritte={hatSchritte}
        laeuft={laeuft}
        onClose={() => setVorlageOffen("")}
        onWahl={(v) => {
          setVorlageOffen("");
          ausfuehren(
            () => vorlageWaehlen(aufgabeId, v),
            () => setErfolg(v === ohneVorlage?.id ? null : "Vorlage übernommen. Die Schritte sind Entwürfe."),
          );
        }}
      />
    </div>
  );
}

function Start({
  vorlagen,
  laeuft,
  onVorlage,
  onNeu,
  onOhne,
}: {
  vorlagen: Vorlage[];
  laeuft: boolean;
  onVorlage: (id: string) => void;
  onNeu: () => void;
  onOhne: (() => void) | null;
}) {
  const id = useId();
  const [gewaehlt, setGewaehlt] = useState(vorlagen[0]?.id ?? "");
  return (
    <section aria-labelledby={`${id}-start`} className="flex flex-col gap-3">
      <h2 id={`${id}-start`} className="text-xl font-bold text-ink">
        Noch keine Kontrollschritte
      </h2>
      {vorlagen.length > 0 && (
        <div className="flex flex-col gap-3 rounded-[20px] bg-brand-tint p-5">
          <h3 className="text-[17px] font-bold text-ink">Mit einer Vorlage starten</h3>
          <div className="flex flex-wrap items-end gap-2">
            <label htmlFor={id} className="flex min-w-60 flex-1 flex-col gap-1 text-sm font-semibold text-ink">
              Vorlage
              <select id={id} className={FELD} value={gewaehlt} onChange={(e) => setGewaehlt(e.target.value)}>
                {vorlagen.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.titel}
                    {v.norm ? ` (${v.norm})` : ""}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className={HAUPTKNOPF} disabled={laeuft || !gewaehlt} onClick={() => onVorlage(gewaehlt)}>
              Vorlage übernehmen
            </button>
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={NEBENKNOPF} disabled={laeuft} onClick={onNeu}>
          Ersten Schritt anlegen
        </button>
        {onOhne && (
          <button type="button" className={NEBENKNOPF} disabled={laeuft} onClick={onOhne}>
            Ohne Prüfung festlegen
          </button>
        )}
      </div>
    </section>
  );
}

function VorlageDialog({
  offen,
  vorlagen,
  ohneId,
  aktuell,
  hatSchritte,
  laeuft,
  onClose,
  onWahl,
}: {
  offen: "" | "wahl" | "ohne";
  vorlagen: Vorlage[];
  ohneId: string | null;
  aktuell: string | null;
  hatSchritte: boolean;
  laeuft: boolean;
  onClose: () => void;
  onWahl: (id: string) => void;
}) {
  const id = useId();
  const [gewaehlt, setGewaehlt] = useState("");
  const ohne = offen === "ohne";
  const wert = gewaehlt || (vorlagen.find((v) => v.id !== aktuell)?.id ?? "");
  return (
    <Dialog
      open={offen !== ""}
      onOpenChange={(o) => {
        if (!o) {
          setGewaehlt("");
          onClose();
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-ink">{ohne ? "Ohne Prüfung festlegen?" : "Vorlage wählen"}</DialogTitle>
          <DialogDescription>
            {ohne
              ? "Kein Messen, keine Freigabe, kein Prüfprotokoll. Bisherige Schritte werden ausgeblendet."
              : hatSchritte
                ? "Bisherige Schritte werden ausgeblendet, die neuen kommen als Entwurf."
                : "Die Schritte kommen als Entwurf."}
          </DialogDescription>
        </DialogHeader>
        {!ohne && (
          <label htmlFor={id} className="flex flex-col gap-1 text-sm font-semibold text-ink">
            Vorlage
            <select id={id} className={FELD} value={wert} onChange={(e) => setGewaehlt(e.target.value)}>
              {vorlagen.map((v) => (
                <option key={v.id} value={v.id} disabled={v.id === aktuell}>
                  {v.titel}
                  {v.norm ? ` (${v.norm})` : ""}
                  {v.id === aktuell ? " · aktuell" : ""}
                </option>
              ))}
            </select>
          </label>
        )}
        <DialogFooter>
          <button type="button" className={NEBENKNOPF} onClick={onClose}>
            Abbrechen
          </button>
          <button
            type="button"
            className={HAUPTKNOPF}
            disabled={laeuft || (ohne ? !ohneId : !wert || wert === aktuell)}
            onClick={() => {
              const ziel = ohne ? ohneId : wert;
              setGewaehlt("");
              if (ziel) onWahl(ziel);
            }}
          >
            {ohne ? "Festlegen" : "Übernehmen"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
