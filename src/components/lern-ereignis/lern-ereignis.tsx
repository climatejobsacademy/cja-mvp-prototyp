"use client";

// Evaluation Modul IV (0090–0092): Klicks melden, ohne die Navigation aufzuhalten.

import { useEffect, useRef, type ComponentProps } from "react";
import Link from "next/link";

import { lernEreignisMelden } from "@/app/(learner)/lern-ereignis-actions";
import type { LernEreignis, PruefungstrainerEinstieg, VokabelOrt } from "@/lib/lern-ereignis";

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

/** Link zum Prüfungstrainer, der beim Klick den Einstieg meldet (SR-118, 0103). */
export function PruefungstrainerLink({
  einstieg,
  onClick,
  ...props
}: ComponentProps<typeof Link> & { einstieg: PruefungstrainerEinstieg }) {
  return (
    <Link
      {...props}
      onClick={(ev) => {
        melden({ art: "pruefungstrainer_geoeffnet", ziel: einstieg });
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

/** Meldet „Vokabel geöffnet“ (SR-24 Ergänzung A, 0092): Wort-Kennung und Ort, kein Text. */
export function vokabelGeoeffnetMelden(vokabelId: string, ort: VokabelOrt) {
  melden({ art: "vokabel_geoeffnet", vokabelId, ziel: ort });
}
