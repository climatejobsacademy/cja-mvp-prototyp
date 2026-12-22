import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { Angabe, Text, Titel } from "./text";

// Die eine lila Fläche einer Seite: was jetzt dran ist, mit der Hauptaktion.
// Höchstens eine je Seite. `aktion` ist ein KnopfLink oder Knopf der Art „haupt“,
// dazu höchstens ein Nebenknopf. `ton="nochmal"` (Coral hell) steht für „noch nicht
// geschafft“: freundlich, nicht rot, und ersetzt dann die lila Fläche.
export function Hauptkarte({
  titel,
  oben,
  angabe,
  ergebnis,
  text,
  children,
  aktion,
  ton = "jetzt",
}: {
  titel: string;
  /** Kurze Zeile über dem Titel, zum Beispiel „Wissen festigen“ */
  oben?: string;
  /** Höchstens eine Angabe rechts, zum Beispiel „Pflicht“; ohne `oben` steht sie neben dem Titel */
  angabe?: string;
  /** Groß unter dem Titel, zum Beispiel „8 von 10“ */
  ergebnis?: string;
  text?: ReactNode;
  /** Weiterer Inhalt zwischen Text und Hauptaktion, sparsam nutzen */
  children?: ReactNode;
  aktion?: ReactNode;
  ton?: "jetzt" | "nochmal";
}) {
  return (
    <div className={cn("flex flex-col gap-3 rounded-karte p-5 md:p-8", ton === "jetzt" ? "bg-brand text-white" : "bg-praxis-tint text-ink")}>
      {oben && (
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-[17px]">{oben}</span>
          {angabe && <Angabe>{angabe}</Angabe>}
        </div>
      )}
      <div className="flex items-baseline justify-between gap-3">
        <Titel ebene={2} klein>
          {titel}
        </Titel>
        {!oben && angabe && <Angabe>{angabe}</Angabe>}
      </div>
      {ergebnis && <p className="font-heading text-[40px] leading-tight md:text-[48px]">{ergebnis}</p>}
      {text && <Text>{text}</Text>}
      {children}
      {aktion}
    </div>
  );
}
