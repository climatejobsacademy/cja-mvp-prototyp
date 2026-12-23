import type { Metadata } from "next";
import type { ComponentProps } from "react";
import { notFound } from "next/navigation";

import { FestigenKarte } from "@/app/(learner)/content/[lessonId]/festigen-karte";
import { MarkCompleteButton } from "@/app/(learner)/content/[lessonId]/mark-complete-button";
import { MaterialienListe } from "@/app/(learner)/content/[lessonId]/materialien-liste";
import { PruefungAbschnitt } from "@/app/(learner)/content/[lessonId]/pruefung-abschnitt";
import { TerminKarte } from "@/app/(learner)/content/[lessonId]/termin-karte";
import { UebungenAbschnitt } from "@/app/(learner)/content/[lessonId]/uebungen-abschnitt";
import { VideoAbschnitt } from "@/app/(learner)/content/[lessonId]/video-abschnitt";
import { UnitProgressBadge } from "@/components/status-badge";
import { Titel } from "@/components/lernen/text";
import type { Durchgang } from "@/lib/pruefung";

// Bausteine der Live-, Material- und älteren Selbstlern-Lektionen mit
// erfundenen Beispieldaten, siehe ../../page.tsx. Die Lektion mit Kapiteln
// steht unter /vorschau/woerter. Knöpfe, die speichern, melden einen Fehler.

export const metadata: Metadata = { title: "Vorschau Lektion Bausteine", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const LEKTION = "00000000-0000-0000-0000-000000000000";
const TRAINER = { personId: "t1", name: "Beispiel Person", rufname: "Alex", fotoUrl: null };

const durchgang = (nummer: number, richtig: number): Durchgang => ({ id: `d${nummer}`, nummer, anzahlFragen: 10, richtig, gewertet: true, bestanden: richtig >= 7 });

const MATERIAL = [
  { id: "m1", art: "datei", titel: "Schütz- und Relaisschaltungen: Skript zur Vorbereitung", dateiname: "beispiel.pdf", format: "pdf", groesse: 2400000, vorschau: true },
  { id: "m2", art: "link", titel: "Schaltzeichen im Überblick", url: "/vorschau" },
] as unknown as ComponentProps<typeof MaterialienListe>["materialien"];

export default function VorschauBausteinePage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-6">
      <div className="flex flex-wrap items-center gap-3">
        <Titel>Schütz- und Relaisschaltungen</Titel>
        <UnitProgressBadge status="in Bearbeitung" />
      </div>
      <MaterialienListe lessonId={LEKTION} materialien={MATERIAL} />
      <TerminKarte
        termin={{ datum: "2027-01-05", start: "09:00:00", ende: "12:00:00", joinLink: "/vorschau" }}
        heute="2027-01-05"
        jetzt="2027-01-05T08:50:00"
        trainer={TRAINER}
        staerkt={[{ id: "k1", name: "Grundschaltungen mit Schützen" }]}
      />
      <FestigenKarte href="/vorschau/lektion" titel="Schütz- und Relaisschaltungen üben" ueberblick={{ status: "offen", inhalt: "1 PDF · 4 Videos · Abschlusstest" }} />
      <MarkCompleteButton lessonId={LEKTION} done={false} />
      <VideoAbschnitt videos={[{ id: "v1", titel: "So schaltet ein Schütz", url: "https://www.youtube.com/watch?v=aaaaaaaaaaa" }]} />
      <UebungenAbschnitt
        uebungen={[
          {
            id: "u1",
            format: "zuordnen",
            titel: "Was gehört zusammen?",
            anleitung: "Wähle das passende Bauteil.",
            bild: null,
            lueckentext: null,
            optionen: ["Schütz", "Spule"].map((wert) => ({ wert, bild: null })),
            stationen: [1, 2].map((nr) => ({
              id: `s${nr}`,
              kennung: `S${nr}`,
              bild: null,
              text: "Zieht an, wenn Strom fließt",
              schritte: [],
              stelle: null,
              geloestMit: null,
              versuche: 0,
              fehlversuche: 0,
              zuletztRichtig: null,
              loesungGesehen: false,
            })),
          },
        ]}
      />
      <PruefungAbschnitt lessonId={LEKTION} stand={{ id: "p1", ziehgroesse: 10, durchgaenge: [durchgang(1, 5), durchgang(2, 6)], offeneFragen: null }} pruefungstrainerHref="/vorschau/pruefungstrainer" />
    </main>
  );
}
