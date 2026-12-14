import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { VokabelBereich } from "@/components/fachsprache/vokabel-bereich";
import { naechsterSchritt, nummerAusPfad, zielHref } from "@/lib/lektion-layout";
import { getVokabelnFuerLektion } from "@/lib/queries/fachsprache";

import { FokusKopf } from "../../fokus-kopf";
import { PRIMAER } from "../../knoepfe";
import { ladeLektionLayout } from "../../lektion-daten";
import { VideoKarte } from "../../video-abschnitt";

// Fokus-Seite „Ansehen“ (Lektionslayout 08.12.2026): ein Video, darunter der
// Übergang zum nächsten Inhalt. Nur für Lektionen mit neuem Layout.
export default async function AnsehenSeite({ params }: { params: Promise<{ lessonId: string; nr: string }> }) {
  const { lessonId, nr: roh } = await params;
  const daten = await ladeLektionLayout(lessonId);
  if (!daten) notFound();
  const nr = nummerAusPfad(roh, daten.videos.length);
  if (!nr) notFound();
  const video = daten.videos[nr - 1];
  const panel = daten.kacheln.find((k) => k.taetigkeit === "ansehen")?.panel;
  // Vokabelklick (SR-24 Ergänzung F): Fachwörter im Videotitel.
  const vokabeln = await getVokabelnFuerLektion(lessonId);
  const weiter = naechsterSchritt("ansehen", nr, { ansehen: daten.videos.length, ueben: daten.uebenAnzahl }, !!daten.pruefung);

  return (
    <div data-fokus className="flex flex-col gap-5">
      <FokusKopf lessonId={lessonId} mitte={`Ansehen · ${nr} von ${daten.videos.length}`} panel={panel} />
      <VokabelBereich vokabeln={vokabeln} ort="video">
        <VideoKarte key={video.id} video={video} alsSeite merkeIn={lessonId} />
      </VokabelBereich>
      <Link href={zielHref(lessonId, weiter.ziel)} className={PRIMAER}>
        {weiter.label}
        <ArrowRight aria-hidden="true" />
      </Link>
    </div>
  );
}
