import type { Vokabel } from "@/lib/vokabeln";

/** Erfundene Fachwörter für die Vorschauseiten (Worterklärung, SR-24). */
export const WOERTER: Vokabel[] = [
  {
    id: "schuetz",
    wort: "das Schütz",
    erklaerung: "Ein Schalter, der mit Strom bedient wird. Er schaltet große Geräte ein und aus.",
    beispiel: "Das Schütz schaltet den Motor ein.",
    bildUrl: "/og-image.png",
    bildAlt: "Beispielbild",
    bildQuelle: "Bild: Beispielquelle",
    formen: ["Schütze"],
  },
  {
    id: "spule",
    wort: "die Spule",
    erklaerung: "Ein aufgewickelter Draht. Fließt Strom durch die Spule, wird sie magnetisch.",
    beispiel: "Die Spule zieht den Kontakt an.",
    bildUrl: null,
    bildAlt: null,
    formen: ["Spulen"],
  },
  {
    id: "freischalten",
    wort: "das Freischalten",
    erklaerung: "Eine Anlage vom Strom trennen, damit niemand einen Stromschlag bekommt.",
    beispiel: "Vor der Arbeit kommt das Freischalten.",
    bildUrl: null,
    bildAlt: null,
    formen: ["freischalten"],
  },
  {
    // mehrere Wörter: muss mitten im Satz umbrechen
    id: "stromlaufplan",
    wort: "der Stromlaufplan in aufgelöster Darstellung",
    erklaerung: "Ein Plan, der zeigt, wie der Strom durch eine Schaltung fließt.",
    beispiel: "Im Stromlaufplan in aufgelöster Darstellung finde ich die Spule.",
    bildUrl: null,
    bildAlt: null,
    formen: [],
  },
];
