"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, CircleAlert, Undo2 } from "lucide-react";

import { EINGABE, PRIMAER, SEKUNDAER } from "@/components/praxisflow/stile";
import { BEWERTUNGSBOGEN_STANDARD, JA_NEIN_BESCHREIBUNGEN, NOTEN_BESCHREIBUNGEN } from "@/lib/praxisflow-inhalte";
import { cn } from "@/lib/utils";

import { einschaetzen, freigeben, nichtFreigeben } from "../actions";

const GROSS = cn(PRIMAER, "min-h-14 w-full text-[17px] sm:w-full");

function Fehler({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <p role="alert" className="flex items-center gap-1.5 text-sm font-semibold text-destructive">
      <CircleAlert className="size-4 shrink-0" aria-hidden="true" /> {text}
    </p>
  );
}

/**
 * Plan oder Zuschalten freigeben oder „Nicht freigeben“ mit optionalem
 * Kommentar (SR-119); danach zurück zur Übersicht.
 */
export function FreigebenKnopf({ freigabeId, fieldJobId, text }: { freigabeId: string; fieldJobId: string; text: string }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [fehler, setFehler] = useState<string | null>(null);
  const [ablehnen, setAblehnen] = useState(false);
  const [kommentar, setKommentar] = useState("");

  function ausfuehren(aktion: () => ReturnType<typeof freigeben>) {
    starten(async () => {
      setFehler(null);
      const r = await aktion();
      if (!r.ok) return setFehler(r.fehler);
      router.push("/trainer/lernende/auftraege");
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {!ablehnen && (
        <>
          <button type="button" disabled={laeuft} onClick={() => ausfuehren(() => freigeben(freigabeId, fieldJobId))} className={GROSS}>
            <Check aria-hidden="true" /> {text}
          </button>
          <button type="button" disabled={laeuft} onClick={() => setAblehnen(true)} className={cn(SEKUNDAER, "min-h-12 w-full sm:w-full")}>
            <Undo2 aria-hidden="true" /> Nicht freigeben
          </button>
        </>
      )}
      {ablehnen && (
        <div className="flex flex-col gap-2">
          <label htmlFor="kommentar" className="text-[15px] font-semibold text-ink">
            Kommentar für die lernende Person (optional)
          </label>
          <textarea
            id="kommentar"
            rows={3}
            maxLength={1000}
            value={kommentar}
            onChange={(e) => setKommentar(e.target.value)}
            className={cn(EINGABE, "min-h-24")}
          />
          <p className="text-sm text-ink-muted">Was fehlt, klärt ihr vor Ort. Danach schickt die lernende Person neu.</p>
          <button
            type="button"
            disabled={laeuft}
            onClick={() => ausfuehren(() => nichtFreigeben(freigabeId, fieldJobId, kommentar))}
            className={GROSS}
          >
            <Undo2 aria-hidden="true" /> Nicht freigeben
          </button>
          <button type="button" disabled={laeuft} onClick={() => setAblehnen(false)} className={cn(SEKUNDAER, "min-h-12 w-full sm:w-full")}>
            Abbrechen
          </button>
        </div>
      )}
      <Fehler text={fehler} />
    </div>
  );
}

/**
 * Trainer-Einschätzung (SR-89): je Kriterium ein Wert der Skala, daneben die
 * Selbst- und Peer-Werte (Canvas K4-Einschätzung); speichern erst, wenn alles
 * ausgefüllt ist. K.-o. mit „Nein“ führt zurück zu Informieren.
 */
export function EinschaetzungFormular({
  fieldJobId,
  selbst = {},
  peer = {},
}: {
  fieldJobId: string;
  selbst?: Record<string, number>;
  peer?: Record<string, number>;
}) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [fehler, setFehler] = useState<string | null>(null);
  const [werte, setWerte] = useState<Record<string, string>>({});
  const offen = BEWERTUNGSBOGEN_STANDARD.filter((k) => werte[k.id] === undefined).length;
  const vollstaendig = offen === 0;
  const ko = BEWERTUNGSBOGEN_STANDARD.some((k) => k.ko && werte[k.id] === "0");
  const wert = (w: number | undefined, ja: boolean) => (w === undefined ? "–" : ja ? (w === 10 ? "Ja" : "Nein") : String(w));

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        starten(async () => {
          setFehler(null);
          const r = await einschaetzen(fieldJobId, werte);
          if (!r.ok) return setFehler(r.fehler);
          router.push("/trainer/lernende/auftraege");
        });
      }}
    >
      {BEWERTUNGSBOGEN_STANDARD.map((k) => {
        const texte = k.skala.length === 2 ? JA_NEIN_BESCHREIBUNGEN : NOTEN_BESCHREIBUNGEN;
        return (
          <fieldset key={k.id} className="flex flex-col gap-2">
            <legend className="mb-1 text-[15px] font-semibold text-ink">
              {k.titel}
              {k.ko && <span className="ml-2 rounded-full bg-subtle px-2 py-0.5 text-xs font-bold text-ink">K.-o.</span>}
            </legend>
            <p className="text-sm text-ink-muted">
              Selbst {wert(selbst[k.id], k.skala.length === 2)} · Peer {wert(peer[k.id], k.skala.length === 2)}
            </p>
            <div className="flex flex-wrap gap-2">
              {k.skala.map((p) => {
                const aktiv = werte[k.id] === String(p);
                return (
                  <label
                    key={p}
                    title={texte[p]}
                    className={cn(
                      "flex min-h-11 min-w-12 cursor-pointer items-center justify-center rounded-full px-4 text-[15px] font-bold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand",
                      aktiv ? "bg-brand text-white" : "bg-subtle text-ink hover:bg-brand-tint"
                    )}
                  >
                    <input
                      type="radio"
                      name={k.id}
                      value={p}
                      checked={aktiv}
                      onChange={() => setWerte((w) => ({ ...w, [k.id]: String(p) }))}
                      className="sr-only"
                    />
                    {k.skala.length === 2 ? (p === 10 ? "Ja" : "Nein") : p}
                  </label>
                );
              })}
            </div>
            {werte[k.id] !== undefined && <p className="text-sm text-ink-muted">{texte[Number(werte[k.id])]}</p>}
          </fieldset>
        );
      })}
      {ko && (
        <p role="status" className="flex items-start gap-2 rounded-zeile bg-praxis-tint p-3 text-sm font-semibold text-ink">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          K.-o.-Kriterium nicht erfüllt: Der Auftrag beginnt noch einmal bei Informieren.
        </p>
      )}
      {!vollstaendig && <p className="text-sm text-ink-muted">Noch {offen} offen</p>}
      <button type="submit" disabled={!vollstaendig || laeuft} className={GROSS}>
        <Check aria-hidden="true" /> Einschätzung speichern
      </button>
      <Fehler text={fehler} />
    </form>
  );
}
