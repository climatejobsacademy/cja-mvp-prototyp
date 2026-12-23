"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { ArrowDown, ArrowUp, Check, Pencil, Plus, X } from "lucide-react";

import { Knopf } from "@/components/lernen/knopf";
import { Abschnitt, Text, Titel, UMBRUCH } from "@/components/lernen/text";
import { Liste, ZEILE_ANTIPPBAR, ZEILE_STIL, Zeile } from "@/components/lernen/zeile";
import {
  ArbeitsTabelle,
  MaterialTabelle,
  PLAN_FELD,
  arbeitsZeileFertig,
  arbeitsZeileLeer,
  leereArbeitsZeile,
  leereMaterialZeile,
  materialZeileFertig,
  materialZeileLeer,
  type ArbeitsZeile,
  type MaterialZeile,
} from "@/components/praxisflow/plan-tabellen";
import { FOKUS } from "@/components/praxisflow/stile";
import type { PraxisFortschritt } from "@/lib/database.types";
import { TEXTE } from "@/lib/praxisflow-inhalte";
import type { AktionErgebnis, PraxisDatei } from "@/lib/praxisflow-shared";
import { cn } from "@/lib/utils";

import type { Flow } from "./praxisflow-flow";
import { DateiZeile, Schritt } from "./praxisflow-schritt";

// Material und Arbeitsschritte eintragen (SR-64), in Planen und in Entscheiden
// gleich. Ab Tablet-Breite eine Tabelle, am Handy eine Liste: Ein Tipp auf eine
// Zeile öffnet ein Fenster mit großen Feldern. Der Hauptknopf ist nie gesperrt;
// fehlt etwas, führt er zum Feld.

const T = TEXTE.planen;

export type PlanEingaben = {
  material: MaterialZeile[];
  arbeit: ArbeitsZeile[];
  setMaterial: (zeilen: MaterialZeile[]) => void;
  setArbeit: (zeilen: ArbeitsZeile[]) => void;
  neueId: () => string;
  /** Übernehmen am Handy: eintragen und gleich speichern */
  uebernehmen: (teil: { material?: MaterialZeile[]; arbeit?: ArbeitsZeile[] }) => void;
  /** Plan speichern, dann weiter */
  sichern: (danach: () => void) => void;
  /** Plan speichern und das Ergebnis zurückgeben (vor der Anfrage zur Freigabe) */
  speichern: () => Promise<AktionErgebnis<unknown>>;
  /** Änderbar bis zur Anfrage und nach „Nicht freigegeben“, nie nach der Freigabe */
  bearbeitbar: boolean;
  /** Die Trainer:in prüft den Plan gerade */
  wartet: boolean;
  /** Halbe Zeilen markieren, auch bevor jemand weiter wollte */
  pruefen: boolean;
};

type Teil = {
  flow: Flow;
  plan: PlanEingaben;
  /** Beschriftung des Hauptknopfs */
  weiter: ReactNode;
  /** Plan ist gespeichert und vollständig */
  onWeiter: () => void;
};

type Feld<Z> = { key: Extract<keyof Z, string>; label: string; pflicht?: boolean; max: number };
const MATERIAL_FELDER: Feld<MaterialZeile>[] = [
  { key: "bezeichnung", label: "Was?", pflicht: true, max: 200 },
  { key: "stueck", label: "Wie viel?", pflicht: true, max: 30 },
  { key: "masse", label: "Maße, Daten", max: 200 },
  { key: "preis", label: "Preis", max: 30 },
];
const ARBEITS_FELDER: Feld<ArbeitsZeile>[] = [
  { key: "schritt", label: "Was machst du?", pflicht: true, max: 300 },
  { key: "hilfsmittel", label: "Werkzeug, Hilfsmittel oder Vorschrift", max: 300 },
];

const materialTitel = (z: { bezeichnung: string; masse?: string | null }) => [z.bezeichnung || "Ohne Namen", z.masse].filter(Boolean).join(", ");
const zahl = (v: unknown) => String(v ?? "").replace(/^(\d+)\.(\d+)$/, "$1,$2");
const materialZusatz = (z: { stueck: unknown; preis?: unknown }) =>
  [zahl(z.stueck) || "Menge fehlt", zahl(z.preis) && `Preis: ${zahl(z.preis)}`].filter(Boolean).join(" · ");

export function MaterialTeil({ flow, plan, weiter, onWeiter }: Teil) {
  const { material, setMaterial, neueId, uebernehmen } = plan;
  const [versucht, setVersucht] = useState(false);
  const pruefen = versucht || plan.pruefen;
  const [offen, setOffen] = useState<MaterialZeile | null>(null);
  const zeilen = material.filter((z) => !materialZeileLeer(z));
  const fehlt = zeilen.find((z) => !materialZeileFertig(z));

  function fertig() {
    if (!fehlt) return plan.sichern(onWeiter);
    setVersucht(true);
    zumFeld(fehlt.id, fehlt.bezeichnung.trim() ? "stueck" : "bezeichnung", () => setOffen(fehlt));
  }

  return (
    <Schritt breit k={flow.k} frage={T.materialTitel} text={T.materialText} aktionen={<Knoepfe flow={flow} text={weiter} onClick={fertig} />}>
      {pruefen && fehlt && <Fehlt>In einer Zeile fehlt noch etwas. Schreib dazu, was und wie viel, oder lösche die Zeile.</Fehlt>}
      <div className="max-md:hidden">
        <MaterialTabelle zeilen={material} onChange={setMaterial} neueId={neueId} pruefen={pruefen} />
      </div>
      <div className="flex flex-col gap-4 md:hidden">
        {zeilen.length > 0 && (
          <Liste>
            {zeilen.map((z) => (
              <ZeileBearbeiten key={z.id} titel={materialTitel(z)} zusatz={materialZusatz(z)} onClick={() => setOffen(z)} />
            ))}
          </Liste>
        )}
        <Knopf art="neben" breit onClick={() => setOffen(leereMaterialZeile(neueId()))}>
          <Plus aria-hidden="true" /> Material hinzufügen
        </Knopf>
      </div>
      <ZeilenFenster titel="Material" felder={MATERIAL_FELDER} zeile={offen} zeilen={zeilen} onZu={() => setOffen(null)} onUebernehmen={(liste) => uebernehmen({ material: liste })} />
    </Schritt>
  );
}

export function ArbeitTeil({ flow, plan, weiter, onWeiter }: Teil) {
  const { arbeit, setArbeit, neueId, uebernehmen } = plan;
  const [versucht, setVersucht] = useState(false);
  const pruefen = versucht || plan.pruefen;
  const [offen, setOffen] = useState<ArbeitsZeile | null>(null);
  const zeilen = arbeit.filter((z) => !arbeitsZeileLeer(z));
  const fehlt = zeilen.find((z) => !arbeitsZeileFertig(z));
  const leer = zeilen.length === 0;
  const neu = () => setOffen(leereArbeitsZeile(neueId()));

  function fertig() {
    if (!leer && !fehlt) return plan.sichern(onWeiter);
    setVersucht(true);
    if (fehlt) return zumFeld(fehlt.id, "schritt", () => setOffen(fehlt));
    // Noch kein Schritt: am Laptop in die erste Zeile, am Handy ins Fenster
    if (arbeit.length > 0) return zumFeld(arbeit[0].id, "schritt", neu);
    const id = neueId();
    setArbeit([leereArbeitsZeile(id)]);
    setTimeout(() => zumFeld(id, "schritt", neu), 0);
  }

  return (
    <Schritt breit k={flow.k} frage={T.arbeitTitel} text={T.arbeitText} aktionen={<Knoepfe flow={flow} text={weiter} onClick={fertig} />}>
      {pruefen && (leer || fehlt) && (
        <Fehlt>{leer ? "Schreib mindestens einen Arbeitsschritt auf." : "In einer Zeile fehlt der Arbeitsschritt. Ergänze ihn oder lösche die Zeile."}</Fehlt>
      )}
      <div className="max-md:hidden">
        <ArbeitsTabelle zeilen={arbeit} onChange={setArbeit} neueId={neueId} pruefen={pruefen} />
      </div>
      <div className="flex flex-col gap-4 md:hidden">
        {!leer && (
          <Liste>
            {zeilen.map((z, i) => (
              <ZeileBearbeiten key={z.id} nr={i + 1} titel={z.schritt || "Arbeitsschritt fehlt"} zusatz={z.hilfsmittel} onClick={() => setOffen(z)} />
            ))}
          </Liste>
        )}
        <Knopf art="neben" breit onClick={neu}>
          <Plus aria-hidden="true" /> Schritt hinzufügen
        </Knopf>
      </div>
      <ZeilenFenster titel="Arbeitsschritt" felder={ARBEITS_FELDER} zeile={offen} zeilen={zeilen} sortierbar onZu={() => setOffen(null)} onUebernehmen={(liste) => uebernehmen({ arbeit: liste })} />
    </Schritt>
  );
}

/** Zum Feld in der Tabelle; ist sie nicht zu sehen (Handy), stattdessen das Fenster öffnen. */
function zumFeld(id: string, key: string, sonst: () => void) {
  const feld = document.getElementById(`plan-${id}-${key}`);
  if (feld?.offsetParent) feld.focus();
  else sonst();
}

function Knoepfe({ flow, text, onClick }: { flow: Flow; text: ReactNode; onClick: () => void }) {
  return (
    <>
      <Knopf art="haupt" breit disabled={flow.laeuft} onClick={onClick}>
        {text}
      </Knopf>
      {flow.k.zurueck && (
        <Knopf art="neben" breit disabled={flow.laeuft} onClick={flow.k.zurueck}>
          Zurück
        </Knopf>
      )}
    </>
  );
}

function Fehlt({ children }: { children: string }) {
  return (
    <p role="alert" className="rounded-zeile border border-destructive/40 bg-destructive/10 px-4 py-3 text-[17px]">
      {children}
    </p>
  );
}

function Nummer({ children }: { children: number }) {
  return <span className="flex size-8 shrink-0 items-center justify-center rounded-full border-[1.5px] border-control text-[16px] font-bold">{children}</span>;
}

function ZeileBearbeiten({ nr, titel, zusatz, onClick }: { nr?: number; titel: string; zusatz?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={cn(ZEILE_STIL, ZEILE_ANTIPPBAR)}>
      {nr && <Nummer>{nr}</Nummer>}
      <span className={cn(UMBRUCH, "flex-1 text-[17px] font-semibold")}>
        {titel}
        {zusatz && <span className="block text-[16px] font-normal">{zusatz}</span>}
        <span className="sr-only">, bearbeiten</span>
      </span>
      <Pencil className="size-5 shrink-0" aria-hidden="true" />
    </button>
  );
}

/** Fenster von unten: eine Zeile anlegen, ändern, verschieben oder löschen. */
function ZeilenFenster<Z extends { id: string }>({
  titel,
  felder,
  zeile,
  zeilen,
  sortierbar = false,
  onZu,
  onUebernehmen,
}: {
  titel: string;
  felder: Feld<Z>[];
  /** Die offene Zeile, null = Fenster zu. Steht sie nicht in `zeilen`, ist sie neu. */
  zeile: Z | null;
  zeilen: Z[];
  sortierbar?: boolean;
  onZu: () => void;
  onUebernehmen: (zeilen: Z[]) => void;
}) {
  // Nach dem Löschen gibt es die Zeile nicht mehr: Fokus auf die Frage.
  const geloescht = useRef(false);
  return (
    // Ein Tipp daneben schließt nicht, sonst wäre Getipptes schnell weg.
    <Dialog.Root open={!!zeile} disablePointerDismissal onOpenChange={(auf) => !auf && onZu()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-ink/40" />
        <Dialog.Popup
          // Neue Zeile: gleich losschreiben
          initialFocus={() => (zeile && !zeilen.some((z) => z.id === zeile.id) ? document.getElementById(`zeile-${felder[0].key}`) : true)}
          finalFocus={() => {
            const weg = geloescht.current;
            geloescht.current = false;
            return weg ? document.getElementById("frage") : true;
          }}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[95dvh] flex-col overflow-hidden rounded-t-karte bg-white pb-[env(safe-area-inset-bottom)] text-ink shadow-card outline-hidden md:top-1/2 md:bottom-auto md:max-w-lg md:-translate-y-1/2 md:rounded-karte"
        >
          <div className="flex items-center gap-2 px-4 pt-3 pb-1">
            <Dialog.Title render={<div className="min-w-0 flex-1" />}>
              <Titel ebene={2} klein>
                {titel}
              </Titel>
            </Dialog.Title>
            <Dialog.Close aria-label="Schließen ohne Übernehmen" className={cn("-mr-2 flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-subtle", FOKUS)}>
              <X className="size-6" aria-hidden="true" />
            </Dialog.Close>
          </div>
          {zeile && (
            <ZeilenFormular
              key={zeile.id}
              felder={felder}
              zeile={zeile}
              zeilen={zeilen}
              sortierbar={sortierbar}
              onLoeschen={() => {
                geloescht.current = true;
                onUebernehmen(zeilen.filter((z) => z.id !== zeile.id));
                onZu();
              }}
              onFertig={(liste) => {
                onUebernehmen(liste);
                onZu();
              }}
            />
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ZeilenFormular<Z extends { id: string }>({
  felder,
  zeile,
  zeilen,
  sortierbar,
  onLoeschen,
  onFertig,
}: {
  felder: Feld<Z>[];
  zeile: Z;
  zeilen: Z[];
  sortierbar: boolean;
  onLoeschen: () => void;
  onFertig: (zeilen: Z[]) => void;
}) {
  const alt = zeilen.findIndex((z) => z.id === zeile.id);
  const neu = alt < 0;
  const [wert, setWert] = useState(zeile);
  const [platz, setPlatz] = useState(neu ? zeilen.length : alt);
  const [pruefen, setPruefen] = useState(false);
  const letzter = neu ? zeilen.length : zeilen.length - 1;
  const text = (key: Feld<Z>["key"]) => String(wert[key] ?? "");

  function absenden(e: FormEvent) {
    e.preventDefault();
    const fehlt = felder.find((f) => f.pflicht && !text(f.key).trim());
    if (fehlt) {
      setPruefen(true);
      document.getElementById(`zeile-${fehlt.key}`)?.focus();
      return;
    }
    const liste = zeilen.filter((z) => z.id !== zeile.id);
    liste.splice(platz, 0, wert);
    onFertig(liste);
  }

  return (
    <form noValidate onSubmit={absenden} className="flex flex-col gap-4 overflow-y-auto px-4 pt-2 pb-4">
      {felder.map((f) => {
        const leer = pruefen && !!f.pflicht && !text(f.key).trim();
        return (
          <div key={f.key} className="flex flex-col gap-1.5">
            <label htmlFor={`zeile-${f.key}`} className="flex items-baseline justify-between gap-3 text-[17px] font-semibold">
              <span className={UMBRUCH}>{f.label}</span>
              <span className="shrink-0 text-[16px] font-normal">{f.pflicht ? "Pflicht" : "Freiwillig"}</span>
            </label>
            <input
              id={`zeile-${f.key}`}
              type="text"
              autoComplete="off"
              maxLength={f.max}
              value={text(f.key)}
              onChange={(e) => setWert({ ...wert, [f.key]: e.target.value })}
              aria-required={f.pflicht || undefined}
              aria-invalid={leer || undefined}
              aria-describedby={leer ? `zeile-${f.key}-fehler` : undefined}
              className={PLAN_FELD}
            />
            {leer && (
              <p id={`zeile-${f.key}-fehler`} className="text-[16px] font-semibold text-destructive">
                Bitte ausfüllen.
              </p>
            )}
          </div>
        );
      })}
      {sortierbar && letzter > 0 && (
        <div className="flex items-center justify-between gap-3">
          <p role="status" className="text-[17px] font-semibold">
            Schritt {platz + 1} von {letzter + 1}
          </p>
          <div className="flex gap-2">
            <Verschieben label="Nach oben" gesperrt={platz === 0} onClick={() => setPlatz(platz - 1)}>
              <ArrowUp className="size-5" aria-hidden="true" />
            </Verschieben>
            <Verschieben label="Nach unten" gesperrt={platz === letzter} onClick={() => setPlatz(platz + 1)}>
              <ArrowDown className="size-5" aria-hidden="true" />
            </Verschieben>
          </div>
        </div>
      )}
      <Knopf art="haupt" type="submit" breit className="shrink-0">
        <Check aria-hidden="true" /> Übernehmen
      </Knopf>
      {!neu && (
        <Knopf art="text" onClick={onLoeschen} className="self-center">
          Zeile löschen
        </Knopf>
      )}
    </form>
  );
}

function Verschieben({ label, gesperrt, onClick, children }: { label: string; gesperrt: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      // aria-disabled statt disabled: Der Fokus bleibt am Rand der Liste stehen
      aria-disabled={gesperrt || undefined}
      onClick={() => !gesperrt && onClick()}
      className={cn("flex size-12 items-center justify-center rounded-full border-[1.5px] border-control bg-white hover:bg-subtle aria-disabled:cursor-not-allowed aria-disabled:opacity-50", FOKUS)}
    >
      {children}
    </button>
  );
}

/** Der Plan zum Lesen, ganz oder nur ein Teil. */
export function PlanAnsicht({ f, dateien = [], nur }: { f: PraxisFortschritt; dateien?: PraxisDatei[]; nur?: "material" | "arbeit" }) {
  const material = f.materialplan ?? [];
  const arbeit = f.arbeitsplan ?? [];
  return (
    <div className="flex flex-col gap-5">
      {dateien.length > 0 && (
        <Abschnitt id="plan-zeichnung" titel="Zeichnung">
          <Liste>
            {dateien.map((d) => (
              <DateiZeile key={d.id} datei={d} />
            ))}
          </Liste>
        </Abschnitt>
      )}
      {nur !== "arbeit" && (
        <Abschnitt id="plan-material" titel="Material">
          {material.length === 0 ? (
            <Text>Kein Material eingetragen.</Text>
          ) : (
            <Liste>
              {material.map((m) => (
                <Zeile key={m.id} titel={materialTitel(m)} zusatz={materialZusatz(m)} />
              ))}
            </Liste>
          )}
        </Abschnitt>
      )}
      {nur !== "material" && (
        <Abschnitt id="plan-arbeit" titel="Arbeitsschritte">
          {arbeit.length === 0 ? (
            <Text>Keine Arbeitsschritte eingetragen.</Text>
          ) : (
            <Liste>
              {arbeit.map((a, i) => (
                <div key={a.id} className={ZEILE_STIL}>
                  <Nummer>{i + 1}</Nummer>
                  <span className={cn(UMBRUCH, "flex-1 text-[17px] font-semibold")}>
                    {a.schritt}
                    {a.hilfsmittel && <span className="block text-[16px] font-normal">{a.hilfsmittel}</span>}
                  </span>
                </div>
              ))}
            </Liste>
          )}
        </Abschnitt>
      )}
    </div>
  );
}
