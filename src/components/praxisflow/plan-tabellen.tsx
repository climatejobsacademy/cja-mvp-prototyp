"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";

import { EINGABE, FOKUS, ICON_BUTTON, SEKUNDAER } from "./stile";

// Planen und Entscheiden (SR-64, 14.12.2026): Materialplan und Arbeitsplan als
// Tabellen. Jede Zeile ist auf dem Handy eine Karte mit gestapelten Feldern,
// ab sm eine Tabellenzeile. Pflicht: Bezeichnung und Stückzahl, bzw. der
// Arbeitsschritt; alles andere ist freiwillig. Geprüft wird in der Datenbank,
// hier nur, was die Oberfläche zum Weiterklicken braucht.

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

function Feld({
  label,
  pflicht,
  children,
}: {
  label: string;
  pflicht?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="text-sm font-semibold text-ink">
        {label}
        {pflicht ? <span aria-hidden="true"> *</span> : <span className="font-normal text-ink-muted"> (freiwillig)</span>}
        {pflicht && <span className="sr-only"> (Pflicht)</span>}
      </span>
      {children}
    </label>
  );
}

const FELD = cn(EINGABE, "w-full");

export function MaterialTabelle({
  zeilen,
  onChange,
  neueId,
}: {
  zeilen: MaterialZeile[];
  onChange: (zeilen: MaterialZeile[]) => void;
  neueId: () => string;
}) {
  const aendern = (id: string, teil: Partial<MaterialZeile>) => onChange(zeilen.map((z) => (z.id === id ? { ...z, ...teil } : z)));
  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col gap-3">
        {zeilen.map((z, i) => (
          <li key={z.id} className="flex flex-col gap-3 rounded-zeile bg-subtle p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-ink">Material {i + 1}</span>
              <button
                type="button"
                aria-label={`Material ${i + 1} entfernen`}
                onClick={() => onChange(zeilen.filter((x) => x.id !== z.id))}
                className={ICON_BUTTON}
              >
                <Trash2 className="size-[18px]" aria-hidden="true" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
              <Feld label="Bezeichnung" pflicht>
                <input type="text" maxLength={200} value={z.bezeichnung} onChange={(e) => aendern(z.id, { bezeichnung: e.target.value })} className={FELD} />
              </Feld>
              <Feld label="Stückzahl" pflicht>
                <input type="text" inputMode="decimal" maxLength={12} value={z.stueck} onChange={(e) => aendern(z.id, { stueck: e.target.value })} className={FELD} />
              </Feld>
            </div>
            <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
              <Feld label="Maße oder Daten">
                <input type="text" maxLength={200} value={z.masse} onChange={(e) => aendern(z.id, { masse: e.target.value })} className={FELD} />
              </Feld>
              <Feld label="Preis in Euro">
                <input type="text" inputMode="decimal" maxLength={12} value={z.preis} onChange={(e) => aendern(z.id, { preis: e.target.value })} className={FELD} />
              </Feld>
            </div>
          </li>
        ))}
      </ol>
      <button type="button" onClick={() => onChange([...zeilen, leereMaterialZeile(neueId())])} className={cn(SEKUNDAER, "sm:self-start")}>
        <Plus aria-hidden="true" /> Material hinzufügen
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
  const aendern = (id: string, teil: Partial<ArbeitsZeile>) => onChange(zeilen.map((z) => (z.id === id ? { ...z, ...teil } : z)));
  const schieben = (i: number, richtung: -1 | 1) => {
    const j = i + richtung;
    if (j < 0 || j >= zeilen.length) return;
    const neu = [...zeilen];
    [neu[i], neu[j]] = [neu[j], neu[i]];
    onChange(neu);
  };
  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col gap-3">
        {zeilen.map((z, i) => (
          <li key={z.id} className="flex flex-col gap-3 rounded-zeile bg-subtle p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-bold text-ink">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">{i + 1}</span>
                Arbeitsschritt
              </span>
              <span className="flex">
                <button type="button" aria-label={`Schritt ${i + 1} nach oben`} disabled={i === 0} onClick={() => schieben(i, -1)} className={ICON_BUTTON}>
                  <ArrowUp className="size-[18px]" aria-hidden="true" />
                </button>
                <button type="button" aria-label={`Schritt ${i + 1} nach unten`} disabled={i === zeilen.length - 1} onClick={() => schieben(i, 1)} className={ICON_BUTTON}>
                  <ArrowDown className="size-[18px]" aria-hidden="true" />
                </button>
                <button type="button" aria-label={`Schritt ${i + 1} entfernen`} onClick={() => onChange(zeilen.filter((x) => x.id !== z.id))} className={ICON_BUTTON}>
                  <Trash2 className="size-[18px]" aria-hidden="true" />
                </button>
              </span>
            </div>
            <Feld label="Was machst du?" pflicht>
              <textarea rows={2} maxLength={300} value={z.schritt} onChange={(e) => aendern(z.id, { schritt: e.target.value })} className={cn(FELD, "rounded-zeile py-3", FOKUS)} />
            </Feld>
            <Feld label="Werkzeug, Hilfsmittel oder Vorschrift">
              <input type="text" maxLength={300} value={z.hilfsmittel} onChange={(e) => aendern(z.id, { hilfsmittel: e.target.value })} className={FELD} />
            </Feld>
          </li>
        ))}
      </ol>
      <button type="button" onClick={() => onChange([...zeilen, leereArbeitsZeile(neueId())])} className={cn(SEKUNDAER, "sm:self-start")}>
        <Plus aria-hidden="true" /> Arbeitsschritt hinzufügen
      </button>
    </div>
  );
}

/** Der ganze Plan zum Lesen (Durchführen, Zusammenfassung): Material und Arbeitsschritte mit Hilfsmitteln. */
export function PlanLesen({
  material,
  arbeit,
}: {
  material: { id: string; bezeichnung: string; stueck: number | string; masse?: string; preis?: number | string }[];
  arbeit: { id: string; schritt: string; hilfsmittel?: string }[];
}) {
  const zahl = (n: number | string) => String(n).replace(".", ",");
  return (
    <div className="flex flex-col gap-3">
      <section aria-labelledby="plan-material" className="flex flex-col gap-3 rounded-zeile bg-subtle p-4">
        <h3 id="plan-material" className="text-base font-bold text-ink">
          Materialplan ({material.length})
        </h3>
        {material.length === 0 ? (
          <p className="text-sm text-ink-subtle">Kein Material eingetragen.</p>
        ) : (
          <ul className="flex flex-col">
            {material.map((m) => (
              <li key={m.id} className="flex flex-col gap-0.5 border-b border-line py-2 last:border-b-0">
                <span className="text-[15px] break-words text-ink">
                  <strong>{zahl(m.stueck)} ×</strong> {m.bezeichnung}
                </span>
                {(m.masse || m.preis !== undefined) && (
                  <span className="text-sm text-ink-muted">
                    {[m.masse, m.preis !== undefined && m.preis !== null ? `${zahl(m.preis)} €` : ""].filter(Boolean).join(" · ")}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="plan-arbeit" className="flex flex-col gap-3 rounded-zeile bg-subtle p-4">
        <h3 id="plan-arbeit" className="text-base font-bold text-ink">
          Arbeitsplan ({arbeit.length})
        </h3>
        {arbeit.length === 0 ? (
          <p className="text-sm text-ink-subtle">Keine Arbeitsschritte eingetragen.</p>
        ) : (
          <ol className="flex flex-col">
            {arbeit.map((a, i) => (
              <li key={a.id} className="flex gap-3 border-b border-line py-2.5 last:border-b-0">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">{i + 1}</span>
                <span className="flex min-w-0 flex-col gap-0.5 pt-0.5">
                  <span className="text-[15px] break-words text-ink">{a.schritt}</span>
                  {a.hilfsmittel && <span className="text-sm break-words text-ink-muted">{a.hilfsmittel}</span>}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
