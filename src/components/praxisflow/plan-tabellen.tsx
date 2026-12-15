"use client";

import { useRef } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";

import { EINGABE, ICON_BUTTON, SEKUNDAER } from "./stile";

// Planen und Entscheiden (SR-64, 14.12.2026): Materialplan und Arbeitsplan als
// echte Tabellen (Spalten, eine Zeile je Eintrag); auf dem Handy stapeln sich
// die Felder einer Zeile. Pflicht: Bezeichnung und Menge, bzw. der
// Arbeitsschritt; alles andere ist freiwillig. Menge und Preis sind Freitext
// („5 m“, „3 Stück“, „12,50 €“). Geprüft wird in der Datenbank, hier nur, was
// die Oberfläche zum Weiterklicken braucht. Enter springt in die nächste Zeile,
// in der letzten Zeile legt es eine neue an.

export type MaterialZeile = { id: string; bezeichnung: string; stueck: string; masse: string; preis: string };
export type ArbeitsZeile = { id: string; schritt: string; hilfsmittel: string };

export const leereMaterialZeile = (id: string): MaterialZeile => ({ id, bezeichnung: "", stueck: "", masse: "", preis: "" });
export const leereArbeitsZeile = (id: string): ArbeitsZeile => ({ id, schritt: "", hilfsmittel: "" });

const leer = (t: string) => t.trim() === "";
export const materialZeileLeer = (z: MaterialZeile) => leer(z.bezeichnung) && leer(z.stueck) && leer(z.masse) && leer(z.preis);
export const arbeitsZeileLeer = (z: ArbeitsZeile) => leer(z.schritt) && leer(z.hilfsmittel);

/** Fehlt in einer angefangenen Zeile ein Pflichtfeld? */
export function materialUnvollstaendig(zeilen: MaterialZeile[]): boolean {
  return zeilen.some((z) => !materialZeileLeer(z) && (leer(z.bezeichnung) || leer(z.stueck)));
}
export function arbeitsplanUnvollstaendig(zeilen: ArbeitsZeile[]): boolean {
  return zeilen.some((z) => !arbeitsZeileLeer(z) && leer(z.schritt));
}

const FELD = cn(EINGABE, "w-full min-w-0");
const TH = "px-1 pb-2 text-left text-sm font-semibold text-ink";
const TD = "px-1 py-1 align-top max-sm:flex max-sm:flex-col max-sm:gap-1 max-sm:px-0";
const ZEILE = "max-sm:mb-3 max-sm:flex max-sm:flex-col max-sm:gap-2 max-sm:rounded-zeile max-sm:bg-subtle max-sm:p-3";

function Etikett({ text, pflicht }: { text: string; pflicht?: boolean }) {
  return (
    <span className="text-sm font-semibold text-ink sm:hidden">
      {text}
      {pflicht && <span aria-hidden="true"> *</span>}
    </span>
  );
}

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

/** Hinweis im Spaltenkopf statt eines Satzes über der Tabelle: „*“ = Pflicht, „freiwillig“ steht an den übrigen Spalten. */
function Frei() {
  return <span className="font-normal text-ink-muted">(freiwillig)</span>;
}

export function MaterialTabelle({
  zeilen,
  onChange,
  neueId,
}: {
  zeilen: MaterialZeile[];
  onChange: (zeilen: MaterialZeile[]) => void;
  neueId: () => string;
}) {
  const tabelle = useRef<HTMLTableElement>(null);
  const aendern = (id: string, teil: Partial<MaterialZeile>) => onChange(zeilen.map((z) => (z.id === id ? { ...z, ...teil } : z)));
  const neu = () => onChange([...zeilen, leereMaterialZeile(neueId())]);
  const enter = useEnter(tabelle, neu, zeilen.length);
  const feld = (z: MaterialZeile, i: number, spalte: number, key: keyof Omit<MaterialZeile, "id">, label: string, max: number) => (
    <input
      type="text"
      data-z={i}
      data-s={spalte}
      aria-label={`${label}, Zeile ${i + 1}`}
      maxLength={max}
      value={z[key]}
      onChange={(e) => aendern(z.id, { [key]: e.target.value })}
      onKeyDown={(e) => enter(e, i, spalte)}
      className={FELD}
    />
  );
  return (
    <div className="flex flex-col gap-3">
      <table ref={tabelle} className="w-full border-collapse">
        <caption className="sr-only">Materialplan</caption>
        <thead className="max-sm:sr-only">
          <tr>
            <th scope="col" className={cn(TH, "w-[34%]")}>Bezeichnung *</th>
            <th scope="col" className={cn(TH, "w-[18%]")}>Menge *</th>
            <th scope="col" className={cn(TH, "w-[26%]")}>Maße oder Daten <Frei /></th>
            <th scope="col" className={cn(TH, "w-[16%]")}>Preis <Frei /></th>
            <th scope="col" className="w-11"><span className="sr-only">Zeile entfernen</span></th>
          </tr>
        </thead>
        <tbody>
          {zeilen.map((z, i) => (
            <tr key={z.id} className={ZEILE}>
              <td className={TD}><Etikett text="Bezeichnung" pflicht />{feld(z, i, 0, "bezeichnung", "Bezeichnung", 200)}</td>
              <td className={TD}><Etikett text="Menge, z. B. 5 m oder 3 Stück" pflicht />{feld(z, i, 1, "stueck", "Menge", 30)}</td>
              <td className={TD}><Etikett text="Maße oder Daten (freiwillig)" />{feld(z, i, 2, "masse", "Maße oder Daten", 200)}</td>
              <td className={TD}><Etikett text="Preis (freiwillig)" />{feld(z, i, 3, "preis", "Preis", 30)}</td>
              <td className={cn(TD, "max-sm:items-end")}>
                <button type="button" aria-label={`Zeile ${i + 1} entfernen`} onClick={() => onChange(zeilen.filter((x) => x.id !== z.id))} className={ICON_BUTTON}>
                  <Trash2 className="size-[18px]" aria-hidden="true" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" onClick={neu} className={cn(SEKUNDAER, "sm:self-start")}>
        <Plus aria-hidden="true" /> Zeile hinzufügen
      </button>
    </div>
  );
}

export function ArbeitsTabelle({
  zeilen,
  onChange,
  neueId,
}: {
  zeilen: ArbeitsZeile[];
  onChange: (zeilen: ArbeitsZeile[]) => void;
  neueId: () => string;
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
  return (
    <div className="flex flex-col gap-3">
      <table ref={tabelle} className="w-full border-collapse">
        <caption className="sr-only">Arbeitsplan</caption>
        <thead className="max-sm:sr-only">
          <tr>
            <th scope="col" className={cn(TH, "w-10")}>Nr.</th>
            <th scope="col" className={cn(TH, "w-[48%]")}>Arbeitsschritt *</th>
            <th scope="col" className={cn(TH, "w-[34%]")}>Werkzeug, Hilfsmittel oder Vorschrift <Frei /></th>
            <th scope="col" className="w-[132px]"><span className="sr-only">Zeile verschieben oder entfernen</span></th>
          </tr>
        </thead>
        <tbody>
          {zeilen.map((z, i) => (
            <tr key={z.id} className={ZEILE}>
              <td className={cn(TD, "pt-3 sm:text-center")}>
                <span className="flex size-7 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">{i + 1}</span>
              </td>
              <td className={TD}>
                <Etikett text="Arbeitsschritt" pflicht />
                <input
                  type="text"
                  data-z={i}
                  data-s={0}
                  aria-label={`Arbeitsschritt, Zeile ${i + 1}`}
                  maxLength={300}
                  value={z.schritt}
                  onChange={(e) => aendern(z.id, { schritt: e.target.value })}
                  onKeyDown={(e) => enter(e, i, 0)}
                  className={FELD}
                />
              </td>
              <td className={TD}>
                <Etikett text="Werkzeug, Hilfsmittel oder Vorschrift (freiwillig)" />
                <input
                  type="text"
                  data-z={i}
                  data-s={1}
                  aria-label={`Werkzeug, Hilfsmittel oder Vorschrift, Zeile ${i + 1}`}
                  maxLength={300}
                  value={z.hilfsmittel}
                  onChange={(e) => aendern(z.id, { hilfsmittel: e.target.value })}
                  onKeyDown={(e) => enter(e, i, 1)}
                  className={FELD}
                />
              </td>
              <td className={cn(TD, "whitespace-nowrap max-sm:flex-row max-sm:justify-end")}>
                <button type="button" aria-label={`Zeile ${i + 1} nach oben`} disabled={i === 0} onClick={() => schieben(i, -1)} className={ICON_BUTTON}>
                  <ArrowUp className="size-[18px]" aria-hidden="true" />
                </button>
                <button type="button" aria-label={`Zeile ${i + 1} nach unten`} disabled={i === zeilen.length - 1} onClick={() => schieben(i, 1)} className={ICON_BUTTON}>
                  <ArrowDown className="size-[18px]" aria-hidden="true" />
                </button>
                <button type="button" aria-label={`Zeile ${i + 1} entfernen`} onClick={() => onChange(zeilen.filter((x) => x.id !== z.id))} className={ICON_BUTTON}>
                  <Trash2 className="size-[18px]" aria-hidden="true" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" onClick={neu} className={cn(SEKUNDAER, "sm:self-start")}>
        <Plus aria-hidden="true" /> Zeile hinzufügen
      </button>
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
