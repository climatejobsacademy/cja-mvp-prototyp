import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { naechsterSchritt, nummerAusPfad, zielHref } from "@/lib/lektion-layout";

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
  const weiter = naechsterSchritt("ansehen", nr, { ansehen: daten.videos.length, ueben: daten.uebungen.length }, !!daten.pruefung);

  return (
    <div data-fokus className="flex flex-col gap-5">
      <FokusKopf lessonId={lessonId} mitte={`Ansehen · ${nr} von ${daten.videos.length}`} panel={panel} />
      <VideoKarte key={video.id} video={video} alsSeite merkeIn={lessonId} />
      <Link href={zielHref(lessonId, weiter.ziel)} className={PRIMAER}>
        {weiter.label}
        <ArrowRight aria-hidden="true" />
      </Link>
    </div>
  );
}
