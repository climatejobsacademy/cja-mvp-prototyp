import Image from "next/image";
import { ChevronDown } from "lucide-react";

import { Text, Titel } from "@/components/lernen/text";

import { HILFE } from "./inhalte";
import { hilfeMarkiert } from "./markiert";

// Fortlaufende Nummer über alle Gruppen, wie in der Kurzanleitung.
const START = HILFE.map((_, i) => HILFE.slice(0, i).reduce((n, g) => n + g.fragen.length, 0));

/** Die Fragen und Antworten der Hilfe-Seite; auch in /vorschau/hilfe. */
export function HilfeListe() {
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <Titel>So findest du dich zurecht</Titel>
        <Text>Tippe auf eine Frage, um die Antwort zu öffnen.</Text>
      </section>

      {HILFE.map((gruppe, gi) => (
        <section key={gruppe.titel} aria-label={gruppe.titel} className="flex flex-col gap-3">
          <h2 className="text-[19px] font-bold text-ink">{gruppe.titel}</h2>
          <div className="flex flex-col divide-y divide-line overflow-hidden rounded-zeile border border-line bg-card">
            {gruppe.fragen.map((f, fi) => {
              const nummer = START[gi] + fi + 1;
              return (
                <details key={f.id} id={f.id} className="group/frage">
                  <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 text-ink outline-none transition-[background-color] duration-150 hover:bg-subtle focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-inset motion-reduce:transition-none [&::-webkit-details-marker]:hidden">
                    <span className="w-6 shrink-0 text-[17px] font-bold">{nummer}</span>
                    <span className="flex-1 text-[17px] leading-snug font-bold">{f.titel}</span>
                    <ChevronDown
                      className="size-5 shrink-0 text-ink transition-transform group-open/frage:rotate-180 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="flex flex-col gap-4 px-5 pt-3 pb-6 text-[17px] leading-relaxed text-ink md:pl-14 [&_li]:mb-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-2 [&_ul]:list-disc [&_ul]:pl-5">
                    <div>{hilfeMarkiert(f.antwort)}</div>
                    {f.bild && (
                      <Image
                        src={`/hilfe/${f.bild.datei}`}
                        alt={f.bild.alt}
                        width={f.bild.breite}
                        height={f.bild.hoehe}
                        className="h-auto max-w-full rounded-xl border border-line"
                        style={{ width: f.bild.breite }}
                      />
                    )}
                  </div>
                </details>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
