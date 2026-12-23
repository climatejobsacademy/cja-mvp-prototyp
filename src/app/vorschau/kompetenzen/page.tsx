import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KompetenzDetail } from "@/app/(learner)/kompetenzen/kompetenz-detail";
import { KompetenzListe } from "@/app/(learner)/kompetenzen/kompetenz-liste";
import { KompetenzPanel } from "@/app/(learner)/kompetenzen/kompetenz-panel";
import { KompetenzenKopf, ModulFortschrittZeile } from "@/app/(learner)/kompetenzen/kopf";
import type { CompetencyStepView, CompetencyView } from "@/lib/queries/competencies";
import type { Lernaktivitaet } from "@/lib/queries/kompetenzen-seite";

import { WOERTER } from "../beispiel-woerter";

// Kompetenzseite (SR-61, SR-62, SR-63) mit erfundenen Beispieldaten, siehe
// ../page.tsx. ?art=fenster öffnet eine Kompetenz; die Links führen ins Leere.

export const metadata: Metadata = { title: "Vorschau Kompetenzen", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const schritt = (nr: number, name: string, teil: Partial<CompetencyStepView>): CompetencyStepView => ({
  id: `s${nr}`,
  name,
  typ: "theoretisch",
  status: "offen",
  fortschritt: { abgeschlossen: 0, gesamt: 2, einheit: "Lektionen" },
  reihenfolge: nr,
  ...teil,
});

const STEPS = [
  schritt(1, "Aufbau von Schütz und Relais erklären", { status: "abgeschlossen", fortschritt: { abgeschlossen: 2, gesamt: 2, einheit: "Lektionen" } }),
  schritt(2, "Steuerstromkreise im Schaltplan lesen", { fortschritt: { abgeschlossen: 1, gesamt: 3, einheit: "Lektionen" } }),
  schritt(3, "Schütz nach Schaltplan anschließen", { typ: "praktisch", status: "in Prüfung", fortschritt: { abgeschlossen: 0, gesamt: 1, einheit: "Praxisaufgaben" } }),
  schritt(4, "Schutzeinrichtungen auswählen", { typ: "praktisch", status: "abgelehnt", fortschritt: { abgeschlossen: 0, gesamt: 1, einheit: "Praxisaufgaben" } }),
  schritt(5, "Fehler in der Steuerung finden", {}),
];

const KOMPETENZ: CompetencyView = {
  id: "k1",
  name: "Schütz- und Relaisschaltungen aufbauen",
  kompetenzbereich: "Steuerungstechnik",
  teilschritteErfuellt: 1,
  teilschritteGesamt: 5,
  erfuellt: false,
  fortschrittProzent: 27,
  curriculumReihenfolge: 1,
  steps: STEPS,
};

const aktivitaet = (teil: Partial<Lernaktivitaet>): Lernaktivitaet =>
  ({ art: "selbst", id: "l1", titel: "Lektion", thema: null, datum: null, start: null, erledigt: false, fieldJobId: null, stepIds: ["s2"], ...teil }) as Lernaktivitaet;

const AKTIVITAETEN = [
  aktivitaet({ art: "live", id: "l1", thema: "Steuerstromkreise", datum: "2027-01-05", start: "13:00:00" }),
  aktivitaet({ id: "l2", thema: "Steuerstromkreise üben", datum: "2027-01-06" }),
  aktivitaet({ art: "praxis", id: "p1", titel: "Schütz anschließen", stepIds: ["s3"] }),
];

const NAMEN = ["Schütz- und Relaisschaltungen aufbauen", "Elektrische Anlagen prüfen", "Schutzmaßnahmen auswählen", "Betriebsmittel anschließen"];

export default async function VorschauKompetenzenPage({ searchParams }: { searchParams: Promise<{ art?: string }> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const { art } = await searchParams;
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 md:px-6">
      <div className="flex flex-col gap-6">
        <KompetenzenKopf
          programmName="Elektrofachkraft Erneuerbare Energien"
          gewaehltId="m4"
          modulTabs={["Modul I", "Modul II", "Modul III", "Modul IV", "Modul V"].map((ueberzeile, i) => ({ id: `m${i + 1}`, ueberzeile, aktuell: i === 3, abgeschlossen: i < 2, zukuenftig: i > 3 }))}
        />
        <ModulFortschrittZeile ueberzeile="Modul IV" prozent={24} anzahl={4} />
        <KompetenzListe
          zusatz=""
          label="Kompetenzen in Modul IV"
          kompetenzen={NAMEN.map((name, i) => ({ id: `k${i + 1}`, name, prozent: [27, 100, 8, 0][i], erreicht: [1, 4, 0, 0][i], gesamt: [5, 4, 3, 6][i], heute: i === 0 }))}
        />
      </div>
      {art === "fenster" && (
        <KompetenzPanel ueberzeile="Kompetenz · Modul IV" titel={KOMPETENZ.name} prozent={27} erreicht={1} gesamt={5} schliessenHref="/vorschau/kompetenzen" vokabeln={WOERTER}>
          <KompetenzDetail
            kompetenz={KOMPETENZ}
            aktivitaeten={AKTIVITAETEN}
            heute="2027-01-05"
            heuteStepIds={new Set(["s2"])}
            module={[{ ueberzeile: "Modul IV", name: "Steuerungstechnik", von: "2027-01-04", bis: "2027-01-29" }]}
          />
        </KompetenzPanel>
      )}
    </main>
  );
}
