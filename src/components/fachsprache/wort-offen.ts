"use client";

import { useSyncExternalStore } from "react";

import type { VokabelOrt } from "@/lib/lern-ereignis";

// Welche Worterklärung gerade offen ist (SR-24, geändert 22.12.2026). Eine Seite
// kann mehrere Vokabelbereiche haben (Titel, Inhalt, Übungen, Chat); offen ist
// trotzdem immer nur eine Erklärung. Darum liegt der Stand hier und nicht im Bereich.

export type OffenesWort = {
  /** Kennung der Stelle im Text */
  stelle: string;
  /** Textstück, zu dem die Stelle gehört */
  textstueck: string;
  /** Platz unter dem Element; null = im Text nach dem Satz */
  platz: string | null;
  vokabelId: string;
  ort: VokabelOrt;
};

let offen: OffenesWort | null = null;
let wort: { knopf: HTMLElement; oben: number } | null = null;
let hoerer: (() => void)[] = [];

function setzen(neu: OffenesWort | null) {
  if (offen === neu) return;
  offen = neu;
  for (const h of hoerer) h();
}

function anmelden(h: () => void) {
  hoerer = [...hoerer, h];
  return () => {
    hoerer = hoerer.filter((x) => x !== h);
  };
}

export function useOffenesWort(): OffenesWort | null {
  return useSyncExternalStore(
    anmelden,
    () => offen,
    () => null
  );
}

export function wortOeffnen(neu: OffenesWort, knopf: HTMLElement) {
  wort = { knopf, oben: knopf.getBoundingClientRect().top };
  setzen(neu);
}

/** Schließt die Erklärung; mit `fokus` geht es am Wort weiter. */
export function wortSchliessen(fokus = false) {
  setzen(null);
  if (fokus) wort?.knopf.focus();
}

/** Das Textstück ist weg oder hat neuen Text (nächste Frage, andere Seite). */
export function wortSchliessenIn(textstueck: string) {
  if (offen?.textstueck === textstueck) setzen(null);
}

function scrollBereich(el: HTMLElement): HTMLElement | null {
  for (let e = el.parentElement; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
    const { overflowY } = getComputedStyle(e);
    if ((overflowY === "auto" || overflowY === "scroll") && e.scrollHeight > e.clientHeight) return e;
  }
  return null;
}

/** Platz für den festen Kopf oben und die Navigation oder den Hauptknopf unten. */
const RAND_OBEN = 88;
const RAND_UNTEN = 104;

/**
 * Nach dem Aufklappen: Das angetippte Wort bleibt, wo es war, auch wenn darüber
 * eine andere Erklärung zugeklappt ist. Steht die neue Erklärung unter dem
 * sichtbaren Bereich, rückt sie ins Bild, aber nie so weit, dass das Wort verschwindet.
 */
export function lesepositionHalten(erklaerung: HTMLElement) {
  if (!wort?.knopf.isConnected) return;
  const bereich = scrollBereich(wort.knopf);
  const ziel: HTMLElement | Window = bereich ?? window;
  // Erst im Bereich (Chat, Fenster); was dort nicht geht, auf der Seite.
  for (const z of bereich ? [bereich, window] : [window]) {
    const verrutscht = wort.knopf.getBoundingClientRect().top - wort.oben;
    if (Math.abs(verrutscht) >= 1) z.scrollBy({ top: verrutscht, behavior: "instant" });
  }

  const rand = bereich?.getBoundingClientRect();
  const oben = rand ? rand.top + 8 : RAND_OBEN;
  const unten = rand ? rand.bottom - 8 : window.innerHeight - RAND_UNTEN;
  const fehlt = erklaerung.getBoundingClientRect().bottom - unten;
  const frei = wort.knopf.getBoundingClientRect().top - oben;
  const um = Math.min(fehlt, frei);
  if (um > 0) {
    const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ziel.scrollBy({ top: um, behavior: ruhig ? "instant" : "smooth" });
  }
}
