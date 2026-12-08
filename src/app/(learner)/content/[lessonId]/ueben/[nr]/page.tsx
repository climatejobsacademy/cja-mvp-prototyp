import { notFound } from "next/navigation";

import { naechsterSchritt, nummerAusPfad, zielHref } from "@/lib/lektion-layout";

import { FokusKopf } from "../../fokus-kopf";
import { ladeLektionLayout } from "../../lektion-daten";
import { UebungKarte } from "../../uebungen-abschnitt";

// Fokus-Seite „Üben“ (Lektionslayout 08.12.2026): eine Übung, Stationen
// nacheinander; am Ende Ergebnis und Übergang. Nur für Lektionen mit neuem Layout.
export default async function UebenSeite({ params }: { params: Promise<{ lessonId: string; nr: string }> }) {
  const { lessonId, nr: roh } = await params;
  const daten = await ladeLektionLayout(lessonId);
  if (!daten) notFound();
  const nr = nummerAusPfad(roh, daten.uebungen.length);
  if (!nr) notFound();
  const uebung = daten.uebungen[nr - 1];
  const panel = daten.kacheln.find((k) => k.taetigkeit === "ueben")?.panel;
  const weiter = naechsterSchritt("ueben", nr, { ansehen: daten.videos.length, ueben: daten.uebungen.length }, !!daten.pruefung);

  return (
    <div data-fokus className="flex flex-col gap-5">
      <FokusKopf lessonId={lessonId} mitte={`Üben · ${nr} von ${daten.uebungen.length}`} panel={panel} />
      <UebungKarte key={uebung.id} uebung={uebung} fokus={{ weiter: { label: weiter.label, href: zielHref(lessonId, weiter.ziel) } }} />
    </div>
  );
}
