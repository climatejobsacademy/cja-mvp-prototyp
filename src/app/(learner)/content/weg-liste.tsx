"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, ChevronUp, GraduationCap } from "lucide-react";

import type { ModulStatus } from "@/lib/programm";
import type { PanelWoche } from "@/lib/programm-inhalte";
import { cn } from "@/lib/utils";

import { HierChip } from "./hier-chip";
import { InhaltePanel } from "./inhalte-panel";

// Programmseite (SR-111, löst den waagrechten Modulpfad und die Tracking-Karte
// ab): oben "x von y Modulen erledigt" mit Balken, darunter "Dein Weg" als
// senkrechte Liste. Links je ein Marker, verbunden durch eine Linie; alle
// Module stehen einzeln da, auch die erledigten (Produkt-Lead 11.12.2026:
// Zusammenfassen schluckt das Gefühl, voranzukommen). Genau ein Modul ist
// aufgeklappt (beim Öffnen das aktuelle) und zeigt seine Kennzahlen mit
// Balken, "Inhalte ansehen" (Hauptknopf, Seitenpanel) und "Kompetenzen im Modul".
// Die Daten aller Module kommen beim Laden mit, darum klappt ein anderes
// Modul ohne Neuladen auf (Entscheidung Produkt-Lead 07.12.2026, Variante A).
// ?modul=… in der Adresse merkt sich das offene Modul, &inhalte=1 das Panel.

export type Kachel = {
  wert: string;
  label: string;
  /** mobil, wenn label zu lang ist */
  kurz?: string;
  /** 0–1 für den Balken unter der Zahl; ohne Anteil kein Balken */
  anteil?: number;
};

export type WegModul = {
  id: string;
  nummer: number;
  /** modul.ueberzeile, z. B. "Modul I", bei der Prüfungsvorbereitung "Abschluss" */
  ueberzeile: string;
  name: string;
  status: ModulStatus;
  /** "28.09. – 30.10.2026"; null = noch keine Termine im Stundenplan */
  zeitraum: string | null;
  /** Ende der Reise (Prüfungsvorbereitung): Abschluss-Icon statt Nummer, Farbe nach Status */
  ziel: boolean;
  kacheln: Kachel[];
  kompetenzenHref: string | null;
  wochen: PanelWoche[];
  /** Erledigte Lerntage / geplante Lerntage, für den Fortschrittsbalken oben */
  lerntageAnteil?: number;
};

const STATUS_TEXT: Record<ModulStatus, string> = {
  abgeschlossen: "erledigt",
  aktuell: "hier bist du",
  kommend: "kommt noch",
};

const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

/** ?modul=… und &inhalte=1 setzen bzw. entfernen, ohne neu zu laden; ?now bleibt. */
function adresseMerken(modulId: string | null, inhalte: boolean) {
  const url = new URL(window.location.href);
  if (modulId) url.searchParams.set("modul", modulId);
  else url.searchParams.delete("modul");
  if (modulId && inhalte) url.searchParams.set("inhalte", "1");
  else url.searchParams.delete("inhalte");
  window.history.replaceState(window.history.state, "", url);
}

function Marker({ m }: { m: Pick<WegModul, "status" | "nummer" | "ziel"> }) {
  const erledigt = m.status === "abgeschlossen";
  return (
    <span
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full text-[13px] font-bold tabular-nums md:size-10 md:text-[15px]",
        erledigt
          ? "bg-progress text-white"
          : m.status === "aktuell"
            ? "bg-brand text-white"
            : "border-2 border-progress-track bg-white text-ink-muted"
      )}
    >
      {erledigt ? (
        <Check className="size-4 md:size-5" strokeWidth={3} />
      ) : m.ziel ? (
        <GraduationCap className={cn("size-4 md:size-5", m.status !== "aktuell" && "text-ink")} strokeWidth={2.25} />
      ) : (
        m.nummer
      )}
    </span>
  );
}

/** Eine Zeile der Liste: Marker mit Linie zum nächsten Punkt, rechts der Inhalt. */
function Zeile({
  marker,
  linieDunkel,
  letzte,
  children,
}: {
  marker: React.ReactNode;
  linieDunkel: boolean;
  letzte: boolean;
  children: React.ReactNode;
}) {
  return (
    <li className="grid grid-cols-[32px_minmax(0,1fr)] gap-x-3 md:grid-cols-[40px_minmax(0,1fr)] md:gap-x-4">
      <div aria-hidden="true" className="flex flex-col items-center">
        <span className="mt-[14px] md:mt-3">{marker}</span>
        {!letzte && <span className={cn("min-h-3 w-[3px] flex-1", linieDunkel ? "bg-progress" : "bg-progress-track")} />}
      </div>
      <div className={cn("min-w-0", !letzte && "pb-3")}>{children}</div>
    </li>
  );
}

function Kennzahlen({ kacheln }: { kacheln: Kachel[] }) {
  if (kacheln.length === 0) return null;
  return (
    <dl className="grid grid-cols-[repeat(auto-fit,minmax(104px,1fr))] gap-2">
      {kacheln.map((k) => (
        <div key={k.label} className="flex min-w-0 flex-col gap-2 rounded-xl bg-background p-3 sm:px-4">
          <dt className="text-[13px] leading-snug text-ink-muted hyphens-auto break-words">
            {k.kurz ? (
              <>
                <span className="sm:hidden">{k.kurz}</span>
                <span className="hidden sm:inline">{k.label}</span>
              </>
            ) : (
              k.label
            )}
          </dt>
          <dd className="order-first font-heading text-[26px] leading-none whitespace-nowrap tabular-nums sm:text-[30px]">{k.wert}</dd>
          {k.anteil !== undefined && (
            // Fortschritt immer in Eco Deep Green, nie Lila (Regel „Fortschritt neutral“); Zahl steht als Text daneben.
            <span aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-progress-track">
              <span className="block h-full rounded-full bg-progress" style={{ width: `${Math.round(k.anteil * 100)}%` }} />
            </span>
          )}
        </div>
      ))}
    </dl>
  );
}

/** SR-111: "x von y Modulen erledigt", ein Abschnitt je Modul (ohne Abschluss), das aktuelle anteilig. */
function Fortschritt({ module }: { module: WegModul[] }) {
  const nurModule = module.filter((m) => !m.ziel);
  if (nurModule.length === 0) return null;
  const erledigt = nurModule.filter((m) => m.status === "abgeschlossen").length;
  return (
    <div className="flex flex-col gap-3 rounded-karte bg-card px-5 py-4 shadow-card md:px-7 md:py-5">
      <p className="text-[17px] font-bold">
        {erledigt} von {nurModule.length} {nurModule.length === 1 ? "Modul" : "Modulen"} erledigt
      </p>
      <div aria-hidden="true" className="flex gap-1.5">
        {nurModule.map((m) => (
          <span key={m.id} className="h-2.5 flex-1 overflow-hidden rounded-full bg-progress-track">
            <span
              className="block h-full rounded-full bg-progress"
              style={{
                width:
                  m.status === "abgeschlossen" ? "100%" : m.status === "aktuell" ? `${Math.round((m.lerntageAnteil ?? 0) * 100)}%` : "0%",
              }}
            />
          </span>
        ))}
      </div>
    </div>
  );
}

export function WegListe({
  module,
  startId,
  inhalteOffen,
}: {
  module: WegModul[];
  /** Beim Laden aufgeklapptes Modul (?modul=…, sonst das aktuelle) */
  startId: string | null;
  /** &inhalte=1: Seitenpanel des Startmoduls gleich offen */
  inhalteOffen: boolean;
}) {
  const [offenId, setOffenId] = useState(startId);
  const [panelOffen, setPanelOffen] = useState(inhalteOffen && startId !== null);

  // Nach einem Klick: Fokus auf den Knopf desselben Moduls (er wird beim
  // Auf- bzw. Zuklappen neu gezeichnet) und zum geöffneten Modul scrollen.
  const knoepfe = useRef(new Map<string, HTMLButtonElement>());
  const fokusNach = useRef<string | null>(null);
  const inhalteKnopf = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const id = fokusNach.current;
    if (!id) return;
    fokusNach.current = null;
    knoepfe.current.get(id)?.focus({ preventScroll: true });
    if (offenId === id) {
      const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById(`weg-${id}`)?.scrollIntoView({
        block: "start",
        behavior: ruhig ? "auto" : "smooth",
      });
    }
  }, [offenId]);

  function umschalten(id: string) {
    const neu = offenId === id ? null : id;
    fokusNach.current = id;
    setOffenId(neu);
    setPanelOffen(false);
    adresseMerken(neu, false);
  }

  function panelSetzen(offen: boolean) {
    setPanelOffen(offen);
    adresseMerken(offenId, offen);
  }

  const knopfRef = (id: string) => (el: HTMLButtonElement | null) => {
    if (el) knoepfe.current.set(id, el);
    else knoepfe.current.delete(id);
  };

  const offenesModul = module.find((m) => m.id === offenId) ?? null;

  function modulZeile(m: WegModul, letzte: boolean) {
    const offen = m.id === offenId;
    const aktuell = m.status === "aktuell";
    const zeitraum = m.zeitraum ?? (m.status === "abgeschlossen" ? "Ohne Plattform-Termine" : "Termine folgen");
    const inhaltId = `weg-inhalt-${m.id}`;
    const statusText = <span className="sr-only">, {STATUS_TEXT[m.status]}</span>;
    return (
      <Zeile key={m.id} marker={<Marker m={m} />} linieDunkel={m.status === "abgeschlossen"} letzte={letzte}>
        <div id={`weg-${m.id}`} className="scroll-mt-24">
          {offen ? (
            <div className="overflow-hidden rounded-karte border-2 border-brand bg-card shadow-card">
              <h3>
                <button
                  ref={knopfRef(m.id)}
                  type="button"
                  aria-expanded="true"
                  aria-controls={inhaltId}
                  onClick={() => umschalten(m.id)}
                  className="flex w-full items-center gap-3 px-5 pt-4 pb-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-inset md:px-7 md:pt-5"
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold tracking-[0.08em] text-ink-subtle uppercase">
                      <span>
                        {m.ueberzeile} · <span className="tracking-normal normal-case tabular-nums">{zeitraum}</span>
                        {m.status === "abgeschlossen" && <span className="tracking-normal normal-case"> · Erledigt</span>}
                      </span>
                      {aktuell && <HierChip />}
                    </span>
                    <span className="text-[20px] leading-tight font-bold hyphens-auto break-words md:text-[22px]">
                      {m.name}
                      {m.status === "kommend" && statusText}
                    </span>
                  </span>
                  <ChevronUp className="size-5 shrink-0 text-ink-muted" aria-hidden="true" />
                </button>
              </h3>
              <div
                id={inhaltId}
                className="flex flex-col gap-5 px-5 pt-3 pb-5 duration-300 animate-in fade-in-0 slide-in-from-top-2 motion-reduce:animate-none md:px-7 md:pb-7"
              >
                <Kennzahlen kacheln={m.kacheln} />
                {/* Leeres Modul: beide Knöpfe fallen weg, wie die Kennzahlen (Produkt-Lead 10.12.2026). */}
                {m.kacheln.length === 0 && !m.kompetenzenHref && m.wochen.length === 0 && (
                  <p className="text-[15px] text-ink-muted">Inhalte und Kompetenzen folgen.</p>
                )}
                {(m.kompetenzenHref || m.wochen.length > 0) && (
                  // Reihenfolge nach Gewicht (SR-111, 11.12.2026): Inhalte ist der Hauptknopf.
                  <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                    {m.wochen.length > 0 && (
                      <button
                        ref={inhalteKnopf}
                        type="button"
                        onClick={() => panelSetzen(true)}
                        className={cn(
                          "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand px-6 text-base font-bold text-white hover:bg-brand/90",
                          FOKUS
                        )}
                      >
                        Inhalte ansehen
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </button>
                    )}
                    {m.kompetenzenHref && (
                      <Link
                        href={m.kompetenzenHref}
                        className={cn(
                          "inline-flex min-h-12 items-center justify-center rounded-full border border-border bg-white px-5 text-[15px] font-semibold text-ink hover:bg-subtle",
                          FOKUS
                        )}
                      >
                        Kompetenzen im Modul
                      </Link>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <h3>
              <button
                ref={knopfRef(m.id)}
                type="button"
                aria-expanded="false"
                onClick={() => umschalten(m.id)}
                className={cn(
                  "flex min-h-[60px] w-full items-center gap-3 rounded-zeile bg-card px-4 py-2.5 text-left shadow-card hover:bg-subtle md:min-h-16 md:px-5",
                  FOKUS
                )}
              >
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold tracking-[0.08em] text-ink-subtle uppercase">
                    <span>
                      {m.ueberzeile}
                      <span className="tracking-normal normal-case tabular-nums md:hidden"> · {zeitraum}</span>
                      {m.status === "abgeschlossen" && <span className="tracking-normal normal-case"> · Erledigt</span>}
                    </span>
                    {aktuell && <HierChip />}
                  </span>
                  <span className={cn("truncate text-[15px] font-bold", m.status === "kommend" && "text-ink-muted")}>
                    {m.name}
                    {m.status === "kommend" && statusText}
                  </span>
                </span>
                {m.status === "abgeschlossen" ? (
                  <span className="hidden items-center gap-1 text-[13px] font-bold whitespace-nowrap md:flex">
                    <Check className="size-4" strokeWidth={3} aria-hidden="true" />
                    Erledigt
                  </span>
                ) : (
                  <span className="hidden text-[13px] whitespace-nowrap text-ink-subtle tabular-nums md:block">{zeitraum}</span>
                )}
                <ChevronDown className="size-5 shrink-0 text-ink-muted" aria-hidden="true" />
              </button>
            </h3>
          )}
        </div>
      </Zeile>
    );
  }

  return (
    <section aria-labelledby="dein-weg" className="flex flex-col gap-4 text-ink">
      <Fortschritt module={module} />
      <h2 id="dein-weg" className="text-xl font-bold">
        Dein Weg
      </h2>
      <ol className="flex flex-col">{module.map((m, i) => modulZeile(m, i === module.length - 1))}</ol>

      {offenesModul && (
        <InhaltePanel
          key={offenesModul.id}
          ueberzeile={offenesModul.ueberzeile}
          zeitraum={offenesModul.zeitraum}
          name={offenesModul.name}
          status={offenesModul.status}
          wochen={offenesModul.wochen}
          offen={panelOffen}
          onOffenChange={panelSetzen}
          fokusZurueck={inhalteKnopf}
        />
      )}
    </section>
  );
}
