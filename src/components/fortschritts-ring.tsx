import { cn } from "@/lib/utils";

// Fortschrittsring: erreichte Teilschritte / alle Teilschritte einer
// Kompetenz (competency_fulfilment, SR-63) -- nie "Lektion angesehen".
//
// Regel Fortschrittsanzeigen (Produkt-Lead 09.12.2026):
// - Kreis = Kompetenz: was du kannst (erreichte Teilschritte einer Kompetenz).
// - Balken = Inhalt und Ablauf: wie weit du in etwas bist (Lektionen, Wochen,
//   Fragen, Karten, Schritte). Auch die Summe über mehrere Kompetenzen
//   (Kopf der Kompetenzen-Seite) ist ein Balken, damit sie nicht mit den
//   Kreisen der Liste darunter konkurriert.
// Stationen (Praxisflow-Phasen) zeigen den Ablauf selbst, ohne Kreis.
// Farben (visuelles Update 2026-10-11): Fortschritt neutral in --progress auf
// --progress-track; auf Anker-Flächen weiß.

export type RingGroesse = 112 | 84 | 80 | 64 | 56 | 48 | 44;
const RING: Record<RingGroesse, { klasse: string; strich: number; text: string }> = {
  112: { klasse: "size-28", strich: 9, text: "text-[24px]" },
  84: { klasse: "size-[84px]", strich: 8, text: "text-[15px]" },
  80: { klasse: "size-20", strich: 8, text: "text-[15px]" },
  64: { klasse: "size-16", strich: 6, text: "text-[13px]" },
  56: { klasse: "size-14", strich: 5, text: "text-xs" },
  48: { klasse: "size-12", strich: 5, text: "text-[11px]" },
  44: { klasse: "size-11", strich: 4, text: "text-[11px]" },
};

/**
 * Fortschrittsring mit Prozentzahl, gemeinsam für Home v13 und die
 * Kompetenzseite v1: 112 px (Kompetenz-Detail), 84/64 px
 * ("Heute stärkst du"), 80 px (Zustand D, dunkle Karte), 56 px
 * (Kompetenzliste), 48 px (Modul-Übersicht), 44 px (Home, freier Tag).
 * `glow` = heute gestärkt. `dazu` (Lektionsseite): Prozentpunkte, die mit
 * der Lektion dazukommen, hell-lila hinter dem erreichten Teil.
 */
export function Ring({
  prozent,
  glow,
  dunkel,
  dazu = 0,
  groesse = 80,
}: {
  prozent: number;
  glow?: boolean;
  dunkel?: boolean;
  dazu?: number;
  groesse?: RingGroesse;
}) {
  const { klasse, strich, text } = RING[groesse];
  const r = (groesse - strich) / 2;
  const mitte = groesse / 2;
  const umfang = 2 * Math.PI * r;
  return (
    <span
      className={cn(
        "relative flex flex-none items-center justify-center rounded-full",
        klasse,
        glow && "shadow-glow-today"
      )}
    >
      <svg viewBox={`0 0 ${groesse} ${groesse}`} className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
        <circle
          cx={mitte}
          cy={mitte}
          r={r}
          fill="none"
          strokeWidth={strich}
          className={dunkel ? "stroke-white/25" : "stroke-progress-track"}
        />
        {dazu > 0 && (
          <circle
            cx={mitte}
            cy={mitte}
            r={r}
            fill="none"
            strokeWidth={strich}
            strokeLinecap="round"
            strokeDasharray={umfang}
            strokeDashoffset={umfang * (1 - Math.min(100, prozent + dazu) / 100)}
            className="stroke-brand/35"
          />
        )}
        {prozent > 0 && (
          <circle
            cx={mitte}
            cy={mitte}
            r={r}
            fill="none"
            strokeWidth={strich}
            strokeLinecap="round"
            strokeDasharray={umfang}
            strokeDashoffset={umfang * (1 - prozent / 100)}
            className={dunkel ? "stroke-white" : "stroke-progress"}
          />
        )}
      </svg>
      <span className={cn("relative font-semibold tabular-nums", text)} aria-hidden="true">
        {prozent} %
      </span>
    </span>
  );
}
