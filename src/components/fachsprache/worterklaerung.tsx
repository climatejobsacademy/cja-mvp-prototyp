"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Repeat2, X } from "lucide-react";

import { VorlesenKnopf } from "@/components/fachsprache/vorlesen";
import { lesepositionHalten, wortSchliessen } from "@/components/fachsprache/wort-offen";
import type { Vokabel } from "@/lib/vokabeln";

// Worterklärung (SR-24, geändert 22.12.2026): Wort, Erklärung in einfacher
// Sprache, Beispielsatz, Bild (falls vorhanden) und Vorlesen, direkt unter dem
// Satz oder Element statt in einem Fenster. Nur <span>, weil sie auch mitten in
// einem Absatz steht. Schließen per X, Esc oder erneutem Antippen des Worts.

export function Worterklaerung({ id, vokabel }: { id: string; vokabel: Vokabel }) {
  const pfad = usePathname();
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (ref.current) lesepositionHalten(ref.current);
  }, []);

  // Esc schließt zuerst die Erklärung und erst beim zweiten Mal das Fenster darum
  // (Chat, Kompetenz). Liegt ein anderes Fenster darüber, gehört Esc diesem.
  useEffect(() => {
    function esc(e: KeyboardEvent) {
      // Unsichtbar, wenn zum Beispiel die Frage in der Hilfe zugeklappt ist.
      if (e.key !== "Escape" || ref.current?.checkVisibility?.() === false) return;
      const fenster = document.activeElement?.closest('[role="dialog"]');
      if (fenster && !fenster.contains(ref.current)) return;
      e.preventDefault();
      e.stopPropagation();
      wortSchliessen(true);
    }
    window.addEventListener("keydown", esc, true);
    return () => window.removeEventListener("keydown", esc, true);
  }, []);

  return (
    <span
      ref={ref}
      id={id}
      role="group"
      aria-label={`Erklärung: ${vokabel.wort}`}
      data-worterklaerung=""
      className="my-2 flex w-full flex-col gap-3 rounded-2xl bg-brand-tint p-4 text-left font-sans text-[16px] leading-relaxed font-normal tracking-normal whitespace-normal text-ink normal-case"
    >
      <span className="flex items-start gap-2">
        <span lang="de" className="min-w-0 flex-1 self-center text-[20px] leading-tight font-bold break-words hyphens-auto">
          {vokabel.wort}
        </span>
        <VorlesenKnopf text={vokabel.wort} label={`${vokabel.wort} vorlesen`} />
        <button
          type="button"
          aria-label="Erklärung schließen"
          onClick={() => wortSchliessen(true)}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white outline-none hover:bg-subtle focus-visible:ring-2 focus-visible:ring-brand"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </span>
      {vokabel.bildUrl && (
        <span className="flex flex-col gap-1 self-start">
          {/* eslint-disable-next-line @next/next/no-img-element -- signierter Link, kein next/image */}
          <img src={vokabel.bildUrl} alt={vokabel.bildAlt ?? ""} className="max-h-48 w-auto max-w-full rounded-xl bg-white object-contain" />
          {/* Bildquelle (SR-24, ergänzt 03.12.2026) */}
          {vokabel.bildQuelle && <span className="text-[14px] leading-snug break-words">{vokabel.bildQuelle}</span>}
        </span>
      )}
      <span className="text-[17px]">{vokabel.erklaerung}</span>
      {vokabel.beispiel && (
        <span className="flex items-start gap-2">
          <span className="min-w-0 flex-1 self-center">
            <span className="font-semibold">Beispiel:</span> „{vokabel.beispiel}“
          </span>
          <VorlesenKnopf text={vokabel.beispiel} label="Beispielsatz vorlesen" />
        </span>
      )}
      {/* SR-24 Ergänzung E: Wort mit den Wörtern des Tages wiederholen; Ziel `vokabel` in der Messung. */}
      <Link
        href={`/fachsprache/sprachtrainer?vokabel=${encodeURIComponent(vokabel.id)}&zurueck=${encodeURIComponent(pfad)}`}
        className="inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-white px-4 py-2 font-semibold text-ink outline-none hover:bg-subtle focus-visible:ring-2 focus-visible:ring-brand"
      >
        <Repeat2 className="size-5 shrink-0" aria-hidden="true" /> Im Sprachtrainer wiederholen
      </Link>
    </span>
  );
}
