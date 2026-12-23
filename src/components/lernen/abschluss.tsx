import type { ReactNode } from "react";

import { Text, Titel } from "./text";

// Der Moment, in dem etwas geschafft ist: was erreicht wurde und was die
// Person jetzt kann. Die eine lila Fläche der Seite, also nicht zusammen mit
// der Hauptkarte. Der nächste Schritt steht im Fuß des Fokus-Rahmens.
export function Abschluss({
  titel = "Geschafft!",
  ebene = 1,
  fokusId,
  ergebnis,
  kannJetzt,
  children,
}: {
  titel?: string;
  /** 2, wenn die Seite schon eine Hauptüberschrift hat */
  ebene?: 1 | 2;
  /** siehe Titel */
  fokusId?: string;
  ergebnis?: string;
  kannJetzt?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-karte bg-brand p-5 text-white md:p-8">
      <Titel ebene={ebene} fokusId={fokusId}>{titel}</Titel>
      {ergebnis && <p className="font-heading text-[40px] leading-tight md:text-[48px]">{ergebnis}</p>}
      {kannJetzt && (
        <Text>
          <strong>Du kannst jetzt:</strong> {kannJetzt}
        </Text>
      )}
      {children}
    </div>
  );
}
