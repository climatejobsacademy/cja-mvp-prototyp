import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, GraduationCap } from "lucide-react";

import { Abschluss } from "@/components/lernen/abschluss";
import { FokusRahmen } from "@/components/lernen/fokus-rahmen";
import { KnopfLink } from "@/components/lernen/knopf";
import { Abschnitt, Angabe, Text, Titel } from "@/components/lernen/text";
import { Weg, WegBalken } from "@/components/lernen/weg";
import { Liste, Zeile } from "@/components/lernen/zeile";

// Vorschau des Fokus-Rahmens mit erfundenen Beispieldaten, siehe ../page.tsx.
// ?art=video (Standard), abschluss oder phasen

export const metadata: Metadata = { title: "Vorschau Fokus-Rahmen", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const ZURUECK = "/vorschau";

export default async function VorschauFokusPage({ searchParams }: { searchParams: Promise<{ art?: string }> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const { art } = await searchParams;

  if (art === "abschluss") {
    return (
      <FokusRahmen
        zurueck={ZURUECK}
        ort="Test"
        aktion={
          <KnopfLink art="haupt" breit href={ZURUECK}>
            Weiter zum Sprachtrainer <ArrowRight aria-hidden="true" />
          </KnopfLink>
        }
      >
        <Abschluss ergebnis="8 von 10" kannJetzt="erklären, wie ein Schütz schaltet." />
        <Abschnitt id="jeden-tag" titel="Jeden Tag ein bisschen">
          <Liste>
            <Zeile icon={GraduationCap} titel="Prüfungstrainer" angabe="10 Min" href={ZURUECK} />
          </Liste>
        </Abschnitt>
      </FokusRahmen>
    );
  }

  if (art === "phasen") {
    return (
      <FokusRahmen
        zurueck={ZURUECK}
        ort={<WegBalken was="Phase" aktuell={3} gesamt={6} />}
        aktion={
          <KnopfLink art="haupt" breit href={ZURUECK}>
            Zurück zur Aufgabe <ArrowRight aria-hidden="true" />
          </KnopfLink>
        }
      >
        <Titel>Alle Phasen</Titel>
        <Text>Mach zuerst Entscheiden fertig. Dann öffnet sich Durchführen.</Text>
        <Weg
          name="Phasen im Praxisauftrag"
          schritte={[
            { titel: "Informieren", stand: "erledigt", href: ZURUECK },
            { titel: "Planen", stand: "erledigt", href: ZURUECK },
            { titel: "Entscheiden", stand: "aktuell" },
            { titel: "Durchführen", stand: "gesperrt" },
            { titel: "Kontrollieren", stand: "gesperrt" },
            { titel: "Bewerten", stand: "gesperrt" },
          ]}
        />
      </FokusRahmen>
    );
  }

  return (
    <FokusRahmen
      zurueck={ZURUECK}
      ort="Ansehen"
      aktion={
        <KnopfLink art="haupt" breit href={ZURUECK}>
          Video ansehen <ArrowRight aria-hidden="true" />
        </KnopfLink>
      }
      nebenwege={
        <>
          <KnopfLink art="text" href={ZURUECK}>
            Überspringen
          </KnopfLink>
          <KnopfLink art="text" href={ZURUECK}>
            Direkt zum Test
          </KnopfLink>
        </>
      }
    >
      <div className="flex items-baseline justify-between gap-3">
        <Angabe>Video 2 von 4</Angabe>
        <Angabe>Freiwillig</Angabe>
      </div>
      <Titel>So schaltet ein Schütz</Titel>
      <div className="aspect-video w-full max-w-3xl rounded-karte bg-subtle" />
      <Text>Strom fließt durch die Spule. Dann zieht das Schütz an und schließt seine Kontakte.</Text>
    </FokusRahmen>
  );
}
