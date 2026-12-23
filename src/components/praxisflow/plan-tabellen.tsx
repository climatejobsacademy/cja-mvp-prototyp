"use client";

import { useRef } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";

import { Knopf } from "@/components/lernen/knopf";
import { cn } from "@/lib/utils";

import { FOKUS, ICON_BUTTON } from "./stile";

// Planen und Entscheiden (SR-64, 14.12.2026): Materialplan und Arbeitsplan als
// Tabellen (Spalten, eine Zeile je Eintrag), ab Tablet-Breite. Am Handy gibt es
// dafür eine Liste mit Bearbeiten-Fenster (praxisflow-plan.tsx). Pflicht:
// Bezeichnung und Menge, bzw. der Arbeitsschritt; alles andere ist freiwillig.
// Menge und Preis sind Freitext („5 m“, „3 Stück“, „12,50 €“). Geprüft wird in
// der Datenbank, hier nur, was die Oberfläche zum Weiterklicken braucht. Enter
// springt in die nächste Zeile, in der letzten Zeile legt es eine neue an.

export type MaterialZeile = { id: string; bezeichnung: string; stueck: string; masse: string; preis: string };
export type ArbeitsZeile = { id: string; schritt: string; hilfsmittel: string };

export const leereMaterialZeile = (id: string): MaterialZeile => ({ id, bezeichnung: "", stueck: "", masse: "", preis: "" });
export const leereArbeitsZeile = (id: string): ArbeitsZeile => ({ id, schritt: "", hilfsmittel: "" });

const leer = (t: string) => t.trim() === "";
export const materialZeileLeer = (z: MaterialZeile) => leer(z.bezeichnung) && leer(z.stueck) && leer(z.masse) && leer(z.preis);
export const arbeitsZeileLeer = (z: ArbeitsZeile) => leer(z.schritt) && leer(z.hilfsmittel);

export const materialZeileFertig = (z: MaterialZeile) => !leer(z.bezeichnung) && !leer(z.stueck);
export const arbeitsZeileFertig = (z: ArbeitsZeile) => !leer(z.schritt);

/** Fehlt in einer angefangenen Zeile ein Pflichtfeld? */
export function materialUnvollstaendig(zeilen: MaterialZeile[]): boolean {
  return zeilen.some((z) => !materialZeileLeer(z) && !materialZeileFertig(z));
}
export function arbeitsplanUnvollstaendig(zeilen: ArbeitsZeile[]): boolean {
  return zeilen.some((z) => !arbeitsZeileLeer(z) && !arbeitsZeileFertig(z));
}

/** Eingabefeld im Plan, in der Tabelle und im Fenster am Handy */
export const PLAN_FELD = cn(
  "min-h-12 w-full min-w-0 rounded-zeile border-[1.5px] border-control bg-white px-3 py-2 text-[17px] text-ink aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive",
  FOKUS
);
const TH = "px-1 pb-2 text-left align-bottom text-[16px] leading-snug font-bold";
const TD = "px-1 py-1 align-top";
const KARTE = "flex flex-col gap-3 rounded-karte border border-line bg-white p-5 text-ink";

/** Enter: in die gleiche Spalte der nächsten Zeile; in der letzten Zeile eine neue anlegen. */
function useEnter(tabelle: React.RefObject<HTMLTableElement | null>, neueZeile: () => void, anzahl: number) {
  return (ev: React.KeyboardEvent<HTMLInputElement>, zeile: number, spalte: number) => {
    if (ev.key !== "Enter") return;
    ev.preventDefault();
    const fokus = (z: number) =>
      (tabelle.current?.querySelector(`[data-z="${z}"][data-s="${spalte}"]`) as HTMLInputElement | null)?.focus();
    if (zeile < anzahl - 1) fokus(zeile + 1);
    else {
      neueZeile();
      setTimeout(() => fokus(zeile + 1), 0);
    }
  };
}

/** Pflicht steht als Wort an der Spalte, nicht als Sternchen. */
function Pflicht() {
  return <span className="font-normal">(Pflicht)</span>;
}

/** `pruefen`: fehlende Pflichtfelder markieren, erst nachdem jemand weiter wollte. */
export function MaterialTabelle({
  zeilen,
  onChange,
  neueId,
  pruefen = false,
}: {
  zeilen: MaterialZeile[];
  onChange: (zeilen: MaterialZeile[]) => void;
  neueId: () => string;
  pruefen?: boolean;
}) {
  const tabelle = useRef<HTMLTableElement>(null);
  const aendern = (id: string, teil: Partial<MaterialZeile>) => onChange(zeilen.map((z) => (z.id === id ? { ...z, ...teil } : z)));
  const neu = () => onChange([...zeilen, leereMaterialZeile(neueId())]);
  const enter = useEnter(tabelle, neu, zeilen.length);
  const feld = (z: MaterialZeile, i: number, spalte: number, key: keyof Omit<MaterialZeile, "id">, label: string, max: number, pflicht = false) => (
    <input
      type="text"
      id={`plan-${z.id}-${key}`}
      data-z={i}
      data-s={spalte}
      aria-label={`${label}, Zeile ${i + 1}`}
      aria-required={pflicht || undefined}
      aria-invalid={(pruefen && pflicht && !materialZeileLeer(z) && leer(z[key])) || undefined}
      maxLength={max}
      value={z[key]}
      onChange={(e) => aendern(z.id, { [key]: e.target.value })}
      onKeyDown={(e) => enter(e, i, spalte)}
      className={PLAN_FELD}
    />
  );
  return (
    <div className={KARTE}>
      <table ref={tabelle} className="w-full border-collapse">
        <caption className="sr-only">Materialplan</caption>
        <thead>
          <tr>
            <th scope="col" className={cn(TH, "w-[36%]")}>Was? <Pflicht /></th>
            <th scope="col" className={cn(TH, "w-[21%]")}>Wie viel? <Pflicht /></th>
            <th scope="col" className={cn(TH, "w-[22%]")}>Maße, Daten</th>
            <th scope="col" className={TH}>Preis</th>
            <th scope="col" className="w-11"><span className="sr-only">Zeile löschen</span></th>
          </tr>
        </thead>
        <tbody>
          {zeilen.map((z, i) => (
            <tr key={z.id}>
              <td className={TD}>{feld(z, i, 0, "bezeichnung", "Was?", 200, true)}</td>
              <td className={TD}>{feld(z, i, 1, "stueck", "Wie viel?", 30, true)}</td>
              <td className={TD}>{feld(z, i, 2, "masse", "Maße, Daten", 200)}</td>
              <td className={TD}>{feld(z, i, 3, "preis", "Preis", 30)}</td>
              <td className={TD}>
                <button type="button" aria-label={`Zeile ${i + 1} löschen`} onClick={() => onChange(zeilen.filter((x) => x.id !== z.id))} className={cn(ICON_BUTTON, "text-ink")}>
                  <Trash2 aria-hidden="true" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Knopf art="neben" onClick={neu} className="self-start">
        <Plus aria-hidden="true" /> Material hinzufügen
      </Knopf>
    </div>
  );
}

export function ArbeitsTabelle({
  zeilen,
  onChange,
  neueId,
  pruefen = false,
}: {
  zeilen: ArbeitsZeile[];
  onChange: (zeilen: ArbeitsZeile[]) => void;
  neueId: () => string;
  pruefen?: boolean;
}) {
  const tabelle = useRef<HTMLTableElement>(null);
  const aendern = (id: string, teil: Partial<ArbeitsZeile>) => onChange(zeilen.map((z) => (z.id === id ? { ...z, ...teil } : z)));
  const neu = () => onChange([...zeilen, leereArbeitsZeile(neueId())]);
  const enter = useEnter(tabelle, neu, zeilen.length);
  const schieben = (i: number, richtung: -1 | 1) => {
    const j = i + richtung;
    if (j < 0 || j >= zeilen.length) return;
    const kopie = [...zeilen];
    [kopie[i], kopie[j]] = [kopie[j], kopie[i]];
    onChange(kopie);
  };
  const feld = (z: ArbeitsZeile, i: number, spalte: number, key: keyof Omit<ArbeitsZeile, "id">, label: string, pflicht = false) => (
    <input
      type="text"
      id={`plan-${z.id}-${key}`}
      data-z={i}
      data-s={spalte}
      aria-label={`${label}, Zeile ${i + 1}`}
      aria-required={pflicht || undefined}
      // Ohne einen einzigen Schritt fehlt der erste
      aria-invalid={(pruefen && pflicht && leer(z[key]) && (!arbeitsZeileLeer(z) || (i === 0 && zeilen.every(arbeitsZeileLeer)))) || undefined}
      maxLength={300}
      value={z[key]}
      onChange={(e) => aendern(z.id, { [key]: e.target.value })}
      onKeyDown={(e) => enter(e, i, spalte)}
      className={PLAN_FELD}
    />
  );
  return (
    <div className={KARTE}>
      <table ref={tabelle} className="w-full border-collapse">
        <caption className="sr-only">Arbeitsplan</caption>
        <thead>
          <tr>
            <th scope="col" className="w-10"><span className="sr-only">Nummer</span></th>
            <th scope="col" className={cn(TH, "w-[42%]")}>Was machst du? <Pflicht /></th>
            <th scope="col" className={TH}>Werkzeug, Hilfsmittel oder Vorschrift</th>
            <th scope="col" className="w-[132px]"><span className="sr-only">Zeile verschieben oder löschen</span></th>
          </tr>
        </thead>
        <tbody>
          {zeilen.map((z, i) => (
            <tr key={z.id}>
              <td className={cn(TD, "pt-3")}>
                <span className="flex size-8 items-center justify-center rounded-full border-[1.5px] border-control text-[16px] font-bold">{i + 1}</span>
              </td>
              <td className={TD}>{feld(z, i, 0, "schritt", "Was machst du?", true)}</td>
              <td className={TD}>{feld(z, i, 1, "hilfsmittel", "Werkzeug, Hilfsmittel oder Vorschrift")}</td>
              <td className={cn(TD, "whitespace-nowrap")}>
                <button type="button" aria-label={`Zeile ${i + 1} nach oben`} disabled={i === 0} onClick={() => schieben(i, -1)} className={cn(ICON_BUTTON, "text-ink")}>
                  <ArrowUp aria-hidden="true" />
                </button>
                <button type="button" aria-label={`Zeile ${i + 1} nach unten`} disabled={i === zeilen.length - 1} onClick={() => schieben(i, 1)} className={cn(ICON_BUTTON, "text-ink")}>
                  <ArrowDown aria-hidden="true" />
                </button>
                <button type="button" aria-label={`Zeile ${i + 1} löschen`} onClick={() => onChange(zeilen.filter((x) => x.id !== z.id))} className={cn(ICON_BUTTON, "text-ink")}>
                  <Trash2 aria-hidden="true" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Knopf art="neben" onClick={neu} className="self-start">
        <Plus aria-hidden="true" /> Schritt hinzufügen
      </Knopf>
    </div>
  );
}

const LESEN_TH = "border-b border-line px-3 py-2 text-left text-sm font-semibold text-ink";
const LESEN_TD = "border-b border-line px-3 py-2 align-top text-[15px] break-words text-ink";
const text = (v: number | string | undefined | null) => (v === undefined || v === null ? "" : String(v).replace(/^(\d+)\.(\d+)$/, "$1,$2"));

/** Der ganze Plan zum Lesen (Entscheiden nach Freigabe, Durchführen, Zusammenfassung): zwei Tabellen. */
export function PlanLesen({
  material,
  arbeit,
}: {
  material: { id: string; bezeichnung: string; stueck: number | string; masse?: string; preis?: number | string }[];
  arbeit: { id: string; schritt: string; hilfsmittel?: string }[];
}) {
  return (
    <div className="flex flex-col gap-4">
      <section aria-labelledby="plan-material" className="flex flex-col gap-2">
        <h3 id="plan-material" className="text-base font-bold text-ink">Materialplan ({material.length})</h3>
        {material.length === 0 ? (
          <p className="text-sm text-ink-subtle">Kein Material eingetragen.</p>
        ) : (
          <div className="overflow-x-auto rounded-zeile bg-subtle">
            <table className="w-full min-w-[480px] border-collapse">
              <thead>
                <tr>
                  <th scope="col" className={LESEN_TH}>Bezeichnung</th>
                  <th scope="col" className={LESEN_TH}>Menge</th>
                  <th scope="col" className={LESEN_TH}>Maße oder Daten</th>
                  <th scope="col" className={LESEN_TH}>Preis</th>
                </tr>
              </thead>
              <tbody>
                {material.map((m) => (
                  <tr key={m.id}>
                    <td className={LESEN_TD}>{m.bezeichnung}</td>
                    <td className={LESEN_TD}>{text(m.stueck)}</td>
                    <td className={LESEN_TD}>{m.masse ?? ""}</td>
                    <td className={LESEN_TD}>{text(m.preis)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section aria-labelledby="plan-arbeit" className="flex flex-col gap-2">
        <h3 id="plan-arbeit" className="text-base font-bold text-ink">Arbeitsplan ({arbeit.length})</h3>
        {arbeit.length === 0 ? (
          <p className="text-sm text-ink-subtle">Keine Arbeitsschritte eingetragen.</p>
        ) : (
          <div className="overflow-x-auto rounded-zeile bg-subtle">
            <table className="w-full min-w-[420px] border-collapse">
              <thead>
                <tr>
                  <th scope="col" className={cn(LESEN_TH, "w-12")}>Nr.</th>
                  <th scope="col" className={LESEN_TH}>Arbeitsschritt</th>
                  <th scope="col" className={LESEN_TH}>Werkzeug, Hilfsmittel, Vorschrift</th>
                </tr>
              </thead>
              <tbody>
                {arbeit.map((a, i) => (
                  <tr key={a.id}>
                    <td className={LESEN_TD}>{i + 1}</td>
                    <td className={LESEN_TD}>{a.schritt}</td>
                    <td className={LESEN_TD}>{a.hilfsmittel ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
