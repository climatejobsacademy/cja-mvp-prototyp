import { notFound } from "next/navigation";

import { naechsterSchritt, nummerAusPfad, zielHref } from "@/lib/lektion-layout";
import { gemischteFragen } from "@/lib/wissens-check";

import { FokusKopf } from "../../fokus-kopf";
import { ladeLektionLayout } from "../../lektion-daten";
import { UebungKarte } from "../../uebungen-abschnitt";
import { WissensCheckKarte } from "../../wissens-check";

// Fokus-Seite „Üben“ (Lektionslayout 08.12.2026): eine Übung, Stationen
// nacheinander; am Ende Ergebnis und Übergang. Nur für Lektionen mit neuem Layout.
// Der letzte Eintrag ist der Wissens-Check (0088), wenn die Lektion einen Fragenpool hat.
export default async function UebenSeite({ params }: { params: Promise<{ lessonId: string; nr: string }> }) {
  const { lessonId, nr: roh } = await params;
  const daten = await ladeLektionLayout(lessonId);
  if (!daten) notFound();
  const nr = nummerAusPfad(roh, daten.uebenAnzahl);
  if (!nr) notFound();
  const panel = daten.kacheln.find((k) => k.taetigkeit === "ueben")?.panel;
  const weiter = naechsterSchritt("ueben", nr, { ansehen: daten.videos.length, ueben: daten.uebenAnzahl }, !!daten.pruefung);

  const ziel = { label: weiter.label, href: zielHref(lessonId, weiter.ziel) };

  return (
    <div data-fokus className="flex flex-col gap-5">
      <FokusKopf lessonId={lessonId} mitte={`Üben · ${nr} von ${daten.uebenAnzahl}`} panel={panel} />
      {nr > daten.uebungen.length && daten.wissensCheck ? (
        // jeder Seitenaufruf mischt Fragen und Optionen neu
        <WissensCheckKarte lessonId={lessonId} fragen={gemischteFragen(daten.wissensCheck.fragen)} weiter={ziel} />
      ) : (
        <UebungKarte key={daten.uebungen[nr - 1].id} uebung={daten.uebungen[nr - 1]} fokus={{ weiter: ziel }} />
      )}
    </div>
  );
}
