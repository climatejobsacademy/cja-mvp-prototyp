import type { ReactNode } from "react";

import { Angabe, Text, Titel } from "./text";

// Die eine lila Fläche einer Seite: was jetzt dran ist, mit der Hauptaktion.
// Höchstens eine je Seite. `aktion` ist ein KnopfLink oder Knopf der Art „haupt“.
export function Hauptkarte({
  titel,
  oben,
  angabe,
  text,
  aktion,
}: {
  titel: string;
  /** Kurze Zeile über dem Titel, zum Beispiel „Wissen festigen“ */
  oben?: string;
  /** Höchstens eine Angabe rechts, zum Beispiel „Pflicht“; ohne `oben` steht sie neben dem Titel */
  angabe?: string;
  text?: ReactNode;
  aktion?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-karte bg-brand p-5 text-white md:p-8">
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
      {text && <Text>{text}</Text>}
      {aktion}
    </div>
  );
}
