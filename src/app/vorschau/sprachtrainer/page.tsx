import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SprachtrainerAnsicht } from "@/app/(learner)/fachsprache/sprachtrainer/sprachtrainer-ansicht";
import type { FlashcardInhalt } from "@/components/fachsprache/flashcard";
import { LernhilfenProvider } from "@/components/lernhilfen/chat-hinweis-kontext";

import { BeispielStand } from "../kopf/beispiel-stand";

// Der echte Sprachtrainer mit erfundenen Beispieldaten, siehe ../page.tsx.
// ?art=leer: heute keine Wörter. ?wort=a|b|c: Einstieg über ein Fachwort. Ein Tipp auf einen Reiter ändert die Adresse
// auf den echten Sprachtrainer; zurück geht es mit „Zurück“ im Browser.

export const metadata: Metadata = { title: "Vorschau Sprachtrainer", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const KARTEN: Record<string, FlashcardInhalt> = {
  a: { wort: "das Schütz, die Schütze", erklaerung: "Ein Schalter, der mit Strom geschaltet wird.", beispiel: "Das Schütz schaltet den Motor ein.", bild: null },
  b: { wort: "die Spule, die Spulen", erklaerung: "Ein aufgewickelter Draht. Fließt Strom, wird er magnetisch.", beispiel: "Die Spule zieht die Kontakte an.", bild: null },
  c: { wort: "der Leitungsschutzschalter, die Leitungsschutzschalter", erklaerung: "Er schaltet den Strom ab, wenn zu viel Strom fließt.", beispiel: "Der Leitungsschutzschalter hat ausgelöst.", bild: null },
};

export default async function VorschauSprachtrainerPage({ searchParams }: { searchParams: Promise<{ art?: string; wort?: string }> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const { art, wort } = await searchParams;
  const leer = art === "leer";
  return (
    <LernhilfenProvider chat>
      <BeispielStand stand={{ hinweis: { art: "nachrichten", anzahl: 2 }, gesamt: 2 }} />
      <SprachtrainerAnsicht
        key={String(leer)}
        modulId="m4"
        modulName="Modul IV · Steuerungstechnik"
        einstieg={wort ?? ""}
        nowZusatz=""
        zurueck={{ href: "/vorschau", label: "Zurück zu Home" }}
        start={wort ? null : "heute"}
        karten={KARTEN}
        inhalt={{
          heute: { ids: leer ? [] : ["a", "b", "c"], text: "Mi, 06.01." },
          woche: { ids: ["b", "c"], text: "Woche 1 · 4. – 10. Jan." },
          modul: { ids: ["c", "a", "b"], text: null },
        }}
        ohneReiter={{ ids: wort && wort in KARTEN ? [wort] : [], text: "Di, 05.01.", listeHref: `/vorschau?wort=${wort ?? ""}` }}
        heuteWarmups={[]}
        leer={{ heute: "Für heute gibt es keine Wörter.", woche: "Diese Woche gibt es keine Wörter.", modul: "In diesem Modul gibt es noch keine Wörter zum Üben." }}
        alleLeer={null}
      />
    </LernhilfenProvider>
  );
}
