"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, Undo2 } from "lucide-react";

import { PRIMAER, SEKUNDAER } from "@/components/praxisflow/stile";
import type { ZuweisungAufgabe, ZuweisungPerson } from "@/lib/queries/trainer-zuweisung";
import { cn } from "@/lib/utils";

import { zuruecknehmen, zuweisen } from "../actions";

// SR-121: Aufgaben aus dem Pool und Personen wählen. Die Reihenfolge der
// Aufträge ist die der Auswahl (Nummern an den Aufgaben). Personen sind mit
// allen vorbelegt; sind alle gewählt, gilt die Zuweisung für alle, die gerade
// eingeschrieben sind. Während des Speicherns ist der Knopf gesperrt; ein
// zweiter Klick würde ohnehin nichts ändern (0108).

const KASTEN = "flex flex-col gap-3 rounded-[20px] border border-ink/[0.13] bg-white p-4 md:p-[22px]";
const ZEILE =
  "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 text-[15px] text-ink hover:bg-brand-tint has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand";

function Fehler({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <p role="alert" className="flex items-center gap-1.5 text-sm font-semibold text-destructive">
      <CircleAlert className="size-4 shrink-0" aria-hidden="true" /> {text}
    </p>
  );
}

export function ZuweisenFormular({
  tagId,
  pool,
  personen,
}: {
  tagId: string;
  pool: ZuweisungAufgabe[];
  personen: ZuweisungPerson[];
}) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [aufgaben, setAufgaben] = useState<string[]>([]);
  const [gewaehlt, setGewaehlt] = useState<Set<string>>(() => new Set(personen.map((p) => p.id)));
  const [fehler, setFehler] = useState<string | null>(null);
  const [erfolg, setErfolg] = useState<string | null>(null);

  const alle = gewaehlt.size === personen.length;

  function aufgabeUmschalten(id: string) {
    setErfolg(null);
    setAufgaben((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));
  }
  function personUmschalten(id: string) {
    setErfolg(null);
    setGewaehlt((g) => {
      const neu = new Set(g);
      if (neu.has(id)) neu.delete(id);
      else neu.add(id);
      return neu;
    });
  }

  function absenden() {
    starten(async () => {
      setFehler(null);
      setErfolg(null);
      const r = await zuweisen(tagId, aufgaben, alle ? null : [...gewaehlt]);
      if (!r.ok) return setFehler(r.fehler);
      setAufgaben([]);
      setErfolg(
        r.wert === 0
          ? "Das war schon zugewiesen, es hat sich nichts geändert."
          : `${r.wert} ${r.wert === 1 ? "Praxisauftrag" : "Praxisaufträge"} zugewiesen.`
      );
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <fieldset className={KASTEN}>
        <legend className="sr-only">Aufgaben aus dem Pool</legend>
        <div>
          <h2 className="text-base font-bold text-ink">Aufgaben aus dem Pool</h2>
          <p className="text-sm text-ink-muted">Die Lernenden bearbeiten sie in der Reihenfolge, in der du sie wählst.</p>
        </div>
        {pool.length === 0 ? (
          <p className="text-[15px] text-ink-muted">Für dieses Modul sind noch keine Praxisaufgaben veröffentlicht.</p>
        ) : (
          <ul className="flex flex-col">
            {pool.map((a) => {
              const nr = aufgaben.indexOf(a.id) + 1;
              return (
                <li key={a.id}>
                  <label className={ZEILE}>
                    <input type="checkbox" className="sr-only" checked={nr > 0} onChange={() => aufgabeUmschalten(a.id)} />
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold",
                        nr > 0 ? "border-brand bg-brand text-white" : "border-ink/30 text-transparent"
                      )}
                    >
                      {nr > 0 ? nr : "·"}
                    </span>
                    <span className="min-w-0">{a.titel}</span>
                    {nr > 0 && <span className="sr-only">, gewählt als Nummer {nr}</span>}
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </fieldset>

      <fieldset className={KASTEN}>
        <legend className="sr-only">Personen</legend>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-ink">
            Für {alle ? "alle" : `${gewaehlt.size} von ${personen.length}`}
          </h2>
          <button
            type="button"
            className={cn(SEKUNDAER, "min-h-10 w-auto")}
            onClick={() => setGewaehlt(alle ? new Set() : new Set(personen.map((p) => p.id)))}
          >
            {alle ? "Keine" : "Alle"} auswählen
          </button>
        </div>
        <ul className="grid sm:grid-cols-2 sm:gap-x-6">
          {personen.map((p) => (
            <li key={p.id}>
              <label className={ZEILE}>
                <input type="checkbox" className="size-5 shrink-0 accent-brand" checked={gewaehlt.has(p.id)} onChange={() => personUmschalten(p.id)} />
                <span className="min-w-0 truncate">{p.name}</span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>

      <div className="flex flex-col gap-2">
        <button type="button" className={cn(PRIMAER, "min-h-14 text-[17px]")} disabled={laeuft || !aufgaben.length || !gewaehlt.size} onClick={absenden}>
          {laeuft ? "Wird zugewiesen …" : "Zuweisen"}
        </button>
        <Fehler text={fehler} />
        {erfolg && (
          <p role="status" className="text-[15px] font-semibold text-brand">
            {erfolg}
          </p>
        )}
      </div>
    </div>
  );
}

export function ZuruecknehmenKnopf({ tagId, zuweisungId, aufgabe }: { tagId: string; zuweisungId: string; aufgabe: string }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [fehler, setFehler] = useState<string | null>(null);
  return (
    <span className="flex flex-col items-end gap-1">
      <button
        type="button"
        className={cn(SEKUNDAER, "min-h-10 w-auto text-sm")}
        disabled={laeuft}
        aria-label={`${aufgabe} zurücknehmen`}
        onClick={() =>
          starten(async () => {
            setFehler(null);
            const r = await zuruecknehmen(tagId, zuweisungId);
            if (!r.ok) return setFehler(r.fehler);
            router.refresh();
          })
        }
      >
        <Undo2 aria-hidden="true" /> {laeuft ? "…" : "Zurücknehmen"}
      </button>
      <Fehler text={fehler} />
    </span>
  );
}
