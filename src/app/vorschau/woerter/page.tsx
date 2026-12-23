import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { NativeLektion } from "@/app/(learner)/content/[lessonId]/native-lektion";
import { hilfeMarkiert } from "@/app/(learner)/hilfe/markiert";
import { KompetenzPanel } from "@/app/(learner)/kompetenzen/kompetenz-panel";
import { MarkierterText, VokabelBereich, VokabelPlatz } from "@/components/fachsprache/vokabel-bereich";
import { Abschnitt, Titel } from "@/components/lernen/text";
import type { Lernkurs } from "@/lib/lernkurs";

import { WOERTER } from "../beispiel-woerter";

// Worterklärung (SR-24) an allen Arten von Stellen mit erfundenen Beispieldaten,
// siehe ../page.tsx. ?art=panel öffnet das Kompetenz-Fenster.

export const metadata: Metadata = { title: "Vorschau Worterklärung", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const KURS: Lernkurs = {
  titel: "Schütz und Relais",
  beschreibung: "",
  kapitel: [
    {
      id: "k1",
      titel: "Grundlagen",
      schritte: [
        {
          id: "s1",
          bausteine: [
            {
              art: "text",
              inhalt: [
                { tag: "h2", kinder: ["So arbeitet ein Schütz"] },
                { tag: "p", kinder: ["Im Inneren sitzt eine Spule. Fließt Strom, zieht sie den Kontakt an."] },
                { tag: "ul", kinder: [{ tag: "li", kinder: ["Vor der Arbeit: ", { tag: "strong", kinder: ["Freischalten"] }, " und prüfen."] }, { tag: "li", kinder: ["Danach wieder einschalten."] }] },
              ],
            },
          ],
        },
      ],
    },
  ],
};

const NACHRICHTEN = [
  { eigene: false, text: "Weiß jemand, warum das Schütz nicht anzieht?" },
  { eigene: true, text: "Vielleicht ist die Spule defekt. Hast du sie gemessen?" },
  { eigene: false, text: "Noch nicht. Erst kommt das Freischalten." },
  { eigene: true, text: "Stimmt, das Schütz bleibt so lange aus." },
];

export default async function VorschauWoerterPage({ searchParams }: { searchParams: Promise<{ art?: string }> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const { art } = await searchParams;

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-10 px-4 py-6 text-ink">
      <VokabelBereich vokabeln={WOERTER} ort="hilfe">
        <VokabelPlatz>
          <Titel>
            <MarkierterText text="Schütz im Schaltplan" />
          </Titel>
        </VokabelPlatz>
        <Abschnitt id="fliesstext" titel="Fließtext">
          <div className="flex flex-col gap-3 text-[17px] leading-relaxed [&_ul]:list-disc [&_ul]:pl-5">
            {hilfeMarkiert(
              <>
                <p>Ein Schütz schaltet z. B. einen Motor. Die Spule braucht dafür nur wenig Strom. Danach läuft der Motor.</p>
                <p>
                  Erst das <strong>Freischalten</strong> macht die Arbeit sicher.
                </p>
                <ul>
                  <li>Das Schütz prüfen</li>
                  <li>Die Spule messen</li>
                  <li>Einen Stromlaufplan in aufgelöster Darstellung lesen und erklären</li>
                </ul>
              </>
            )}
          </div>
        </Abschnitt>
        <Abschnitt id="chat" titel="Nachrichten">
          <div className="h-[420px] overflow-y-auto rounded-2xl bg-white p-4">
            <ul className="flex flex-col gap-3.5">
              {NACHRICHTEN.map((n) => (
                <VokabelPlatz key={n.text} als="li">
                  <li className={n.eigene ? "flex justify-end" : "flex"}>
                    <span className={n.eigene ? "max-w-[78%] rounded-2xl bg-brand px-3.5 py-2.5 text-white" : "max-w-[78%] rounded-2xl bg-subtle px-3.5 py-2.5"}>
                      <MarkierterText text={n.text} ort="chat" hell={n.eigene} />
                    </span>
                  </li>
                </VokabelPlatz>
              ))}
            </ul>
          </div>
        </Abschnitt>
      </VokabelBereich>
      <Abschnitt id="lektion" titel="Lektion mit Kapiteln">
        <NativeLektion lessonId="00000000-0000-0000-0000-000000000000" kurs={KURS} done={false} gespeichert={null} vokabeln={WOERTER} />
      </Abschnitt>
      {art === "panel" && (
        <KompetenzPanel ueberzeile="Kompetenz" titel="Schütz anschließen" prozent={35} erreicht={1} gesamt={4} schliessenHref="/vorschau/woerter" vokabeln={WOERTER}>
          <VokabelPlatz>
            <p className="text-[17px]">
              <MarkierterText text="Die Spule messen" ort="teilschritt" />
            </p>
          </VokabelPlatz>
        </KompetenzPanel>
      )}
    </main>
  );
}
