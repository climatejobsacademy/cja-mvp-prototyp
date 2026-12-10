"use client";

// Evaluation Modul IV (0090): Klicks melden, ohne die Navigation aufzuhalten.

import { useEffect, useRef, type ComponentProps } from "react";
import Link from "next/link";

import { lernEreignisMelden } from "@/app/(learner)/lern-ereignis-actions";
import type { LernEreignis } from "@/lib/lern-ereignis";

function melden(e: LernEreignis) {
  lernEreignisMelden(e).catch(() => {});
}

/** Link, der beim Klick „Empfehlung geklickt“ meldet. */
export function EmpfehlungLink({
  lessonId,
  ziel,
  onClick,
  ...props
}: ComponentProps<typeof Link> & { lessonId: string; ziel: string }) {
  return (
    <Link
      {...props}
      onClick={(ev) => {
        melden({ art: "empfehlung_geklickt", lessonId, ziel });
        onClick?.(ev);
      }}
    />
  );
}

/** Meldet einmal je Ziel, dass der Sprachtrainer geöffnet wurde. */
export function SprachtrainerGeoeffnet({ modulId, ziel }: { modulId: string; ziel: string }) {
  const gemeldet = useRef<string | null>(null);
  useEffect(() => {
    const schluessel = `${modulId}:${ziel}`;
    if (gemeldet.current === schluessel) return;
    gemeldet.current = schluessel;
    melden({ art: "sprachtrainer_geoeffnet", modulId, ziel });
  }, [modulId, ziel]);
  return null;
}

/** Meldet einen Klick auf eine Kachel mit Empfehlung (Klick-Erfassung am Container). */
export function empfehlungKachelMelden(lessonId: string, taetigkeit: string) {
  melden({ art: "empfehlung_geklickt", lessonId, ziel: `kachel:${taetigkeit}` });
}
