"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { FileText, Link2, Search, Trash2 } from "lucide-react";

import { KnopfLink, knopfStil, type KnopfArt } from "@/components/lernen/knopf";
import { Text, Titel, UMBRUCH } from "@/components/lernen/text";
import { ZEILE_ANTIPPBAR, ZEILE_STIL, ZeileInhalt } from "@/components/lernen/zeile";
import { FOKUS } from "@/components/praxisflow/stile";
import type { PraxisDatei } from "@/lib/praxisflow-shared";
import { cn } from "@/lib/utils";

import { istBild } from "./praxisflow-dateien";
import type { Flow } from "./praxisflow-flow";

// Ein Schritt im neuen Aussehen: oben die Frage, unten im Rahmen die Knöpfe.
// So bleibt der Hauptknopf am Handy ohne Scrollen sichtbar (SR-64).

/** Platz für die Knöpfe des Schritts in der Fußleiste des Rahmens */
export const FussKontext = createContext<HTMLElement | null>(null);

export function Schritt({
  k,
  frage,
  text,
  aktionen,
  children,
}: {
  k: Flow["k"];
  frage: string;
  text?: string;
  /** Zuerst die eine Hauptaktion, dann höchstens eine Nebenaktion */
  aktionen: ReactNode;
  children?: ReactNode;
}) {
  const fuss = useContext(FussKontext);
  // Neue Frage im selben Schritt, zum Beispiel nach dem Hochladen: Fokus dorthin,
  // denn der benutzte Knopf ist dann weg.
  const letzteFrage = useRef(frage);
  useEffect(() => {
    if (letzteFrage.current === frage) return;
    letzteFrage.current = frage;
    document.getElementById("frage")?.focus();
  }, [frage]);
  return (
    <section aria-labelledby="frage" className="flex max-w-2xl flex-col gap-4">
      <div className="flex flex-col gap-2">
        <p className="text-[16px] font-semibold">{k.von > 1 ? `${k.phase}: Schritt ${k.nr} von ${k.von}` : k.phase}</p>
        <Titel ebene={2} fokusId="frage">
          {frage}
        </Titel>
        {text && <Text>{text}</Text>}
      </div>
      {children}
      {fuss && createPortal(aktionen, fuss)}
    </section>
  );
}

/** Nach dem Hochladen oder Löschen: Ist der benutzte Knopf weg, geht der Fokus zur Frage. */
export function useFokusNach(laeuft: boolean) {
  const vorher = useRef(laeuft);
  useEffect(() => {
    if (vorher.current && !laeuft && (!document.activeElement || document.activeElement === document.body)) {
      document.getElementById("frage")?.focus();
    }
    vorher.current = laeuft;
  }, [laeuft]);
}

/** Dateiauswahl als Knopf. `kamera` öffnet am Handy direkt die Kamera. */
export function DateiKnopf({
  art,
  breit = true,
  accept,
  kamera = false,
  mehrere = false,
  gesperrt,
  onDateien,
  className,
  children,
}: {
  art: KnopfArt;
  breit?: boolean;
  accept: string;
  kamera?: boolean;
  mehrere?: boolean;
  gesperrt: boolean;
  onDateien: (dateien: File[]) => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label
      className={knopfStil(
        art,
        breit,
        cn(
          "relative cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand has-[:focus-visible]:ring-offset-2",
          gesperrt && "pointer-events-none opacity-60",
          className
        )
      )}
    >
      {children}
      <input
        type="file"
        accept={accept}
        capture={kamera ? "environment" : undefined}
        multiple={mehrere}
        disabled={gesperrt}
        className="sr-only"
        onChange={(e) => {
          const liste = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (liste.length > 0) onDateien(liste);
        }}
      />
    </label>
  );
}

export function UploadFehler({ fehler }: { fehler: string[] }) {
  if (fehler.length === 0) return null;
  return (
    <ul role="alert" className="flex flex-col gap-1 rounded-zeile border border-destructive/40 bg-destructive/10 px-4 py-3 text-[16px]">
      {fehler.map((f, i) => (
        <li key={i} className={UMBRUCH}>
          {f}
        </li>
      ))}
    </ul>
  );
}

/** Zeile für eine Datei: öffnet im neuen Tab, eigene Dateien lassen sich löschen. */
export function DateiZeile({ datei, titel = datei.dateiname, gesperrt = false, onLoeschen }: { datei: PraxisDatei; titel?: string; gesperrt?: boolean; onLoeschen?: () => void }) {
  return (
    <div className="flex items-center">
      {datei.url ? (
        <a href={datei.url} target="_blank" rel="noopener noreferrer" aria-label={`${titel}, öffnet in neuem Tab`} className={cn(ZEILE_STIL, ZEILE_ANTIPPBAR, "min-w-0 flex-1")}>
          <ZeileInhalt icon={FileText} titel={titel} pfeil={!onLoeschen} />
        </a>
      ) : (
        <div className={cn(ZEILE_STIL, "min-w-0 flex-1")}>
          <ZeileInhalt icon={FileText} titel={titel} pfeil={false} />
        </div>
      )}
      {onLoeschen && (
        <button
          type="button"
          disabled={gesperrt}
          onClick={onLoeschen}
          aria-label={`${titel} löschen`}
          className={cn("mr-2 flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-subtle disabled:opacity-50", FOKUS)}
        >
          <Trash2 className="size-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function LinkZeile({ titel, url }: { titel: string; url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`${titel}, externer Link, öffnet in neuem Tab`} className={cn(ZEILE_STIL, ZEILE_ANTIPPBAR)}>
      <ZeileInhalt icon={Link2} titel={titel} pfeil />
    </a>
  );
}

const FLAECHE = "flex justify-center rounded-karte bg-subtle p-4";

/** Ein Foto direkt auf der Seite, groß genug zum Prüfen; andere Formate als Zeile. */
export function DateiBild({ datei }: { datei: PraxisDatei }) {
  // HEIC und Ähnliches zeigt nicht jeder Browser an: dann wie jede andere Datei.
  const [kaputt, setKaputt] = useState(false);
  const bild = !!datei.url && istBild(datei.mimeType) && !kaputt;
  return (
    <div className="flex flex-col gap-3">
      {bild ? (
        <div className={FLAECHE}>
          {/* eslint-disable-next-line @next/next/no-img-element -- signierter Link aus Supabase Storage, kein Bildoptimierer */}
          <img src={datei.url!} alt={datei.dateiname} onError={() => setKaputt(true)} className="h-52 w-auto max-w-full rounded-lg object-contain md:h-80" />
        </div>
      ) : (
        <div className="rounded-zeile border border-line bg-card">
          <DateiZeile datei={datei} />
        </div>
      )}
      {bild && (
        <KnopfLink art="neben" href={datei.url!} target="_blank" rel="noopener noreferrer" className="self-center">
          <Search aria-hidden="true" /> Größer ansehen
          <span className="sr-only">, öffnet in neuem Tab</span>
        </KnopfLink>
      )}
    </div>
  );
}

/** So soll das Foto aussehen: ein ganzes Blatt mit Unterschrift. */
export function BlattZeichnung() {
  return (
    <div className={FLAECHE} aria-hidden="true">
      <svg viewBox="0 0 90 120" className="h-44 w-auto rounded-lg border border-line bg-white md:h-60">
        <path d="M10 14h40M10 28h70M10 38h70M10 48h55M10 64h70M10 74h70M10 84h40" className="stroke-control" strokeWidth="3" />
        <path d="M50 106c6-10 8 6 13-3s6 4 15-2" className="stroke-ink" strokeWidth="2.5" fill="none" />
      </svg>
    </div>
  );
}
