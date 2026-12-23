import { notFound } from "next/navigation";

import { VokabelBereich } from "@/components/fachsprache/vokabel-bereich";
import { naechsterSchritt, nummerAusPfad, testMachbar, testStand, zielHref } from "@/lib/lektion-layout";
import { getVokabelnFuerLektion } from "@/lib/queries/fachsprache";

import { FokusSeite } from "../../fokus-seite";
import { ladeLektionLayout } from "../../lektion-daten";
import { VideoFokus } from "../../video-fokus";

// Fokus-Seite „Ansehen“ (Lektionslayout 08.12.2026, Fokus-Rahmen 22.12.2026):
// ein Video und der Übergang zum nächsten Inhalt. Nur für Lektionen mit neuem Layout.
export default async function AnsehenSeite({ params }: { params: Promise<{ lessonId: string; nr: string }> }) {
  const { lessonId, nr: roh } = await params;
  // Wartet auf nichts anderes, startet deshalb zuerst (Ladezeit, 23.12.2026).
  const vokabelnLaden = getVokabelnFuerLektion(lessonId);
  // Den Fehler meldet das await weiter unten; hier kein zweites Mal, falls die Seite vorher endet.
  vokabelnLaden.catch(() => {});
  const daten = await ladeLektionLayout(lessonId);
  if (!daten) notFound();
  const nr = nummerAusPfad(roh, daten.videos.length);
  if (!nr) notFound();
  const video = daten.videos[nr - 1];
  // Vokabelklick (SR-24 Ergänzung F): Fachwörter im Videotitel.
  const vokabeln = await vokabelnLaden;
  const mitTest = testMachbar(daten.pruefung && testStand(daten.pruefung.durchgaenge));
  const weiter = naechsterSchritt("ansehen", nr, { ansehen: daten.videos.length, ueben: daten.uebenAnzahl }, mitTest);

  return (
    <VokabelBereich vokabeln={vokabeln} ort="video">
      <FokusSeite lessonId={lessonId} taetigkeit="ansehen" nr={nr} anzahl={daten.videos.length} kacheln={daten.kacheln} weiter={weiter.ziel} mitTest={mitTest}>
        <VideoFokus key={video.id} video={video} lessonId={lessonId} weiter={{ label: weiter.label, href: zielHref(lessonId, weiter.ziel) }} />
      </FokusSeite>
    </VokabelBereich>
  );
}
