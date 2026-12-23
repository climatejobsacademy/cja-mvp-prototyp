import { notFound } from "next/navigation";

import { VokabelBereich } from "@/components/fachsprache/vokabel-bereich";
import { naechsterSchritt, nummerAusPfad, testMachbar, testStand, zielHref } from "@/lib/lektion-layout";
import { getVokabelnFuerLektion } from "@/lib/queries/fachsprache";
import { gemischteFragen } from "@/lib/wissens-check";

import { FokusSeite } from "../../fokus-seite";
import { ladeLektionLayout } from "../../lektion-daten";
import { UebungKarte } from "../../uebungen-abschnitt";
import { WissensCheckKarte } from "../../wissens-check";

// Fokus-Seite „Üben“ (Lektionslayout 08.12.2026, Fokus-Rahmen 22.12.2026): eine Übung, Stationen
// nacheinander; am Ende Ergebnis und Übergang. Nur für Lektionen mit neuem Layout.
// Der letzte Eintrag ist der Wissens-Check (0088), wenn die Lektion einen Fragenpool hat.
export default async function UebenSeite({ params }: { params: Promise<{ lessonId: string; nr: string }> }) {
  const { lessonId, nr: roh } = await params;
  // Wartet auf nichts anderes, startet deshalb zuerst (Ladezeit, 23.12.2026).
  const vokabelnLaden = getVokabelnFuerLektion(lessonId);
  // Den Fehler meldet das await weiter unten; hier kein zweites Mal, falls die Seite vorher endet.
  vokabelnLaden.catch(() => {});
  const daten = await ladeLektionLayout(lessonId);
  if (!daten) notFound();
  const nr = nummerAusPfad(roh, daten.uebenAnzahl);
  if (!nr) notFound();
  const mitTest = testMachbar(daten.pruefung && testStand(daten.pruefung.durchgaenge));
  const weiter = naechsterSchritt("ueben", nr, { ansehen: daten.videos.length, ueben: daten.uebenAnzahl }, mitTest);

  const ziel = { label: weiter.label, href: zielHref(lessonId, weiter.ziel) };
  // Vokabelklick (SR-24 Ergänzung B): Fachwörter in Aufgaben, Fragen und Erklärungen.
  const vokabeln = await vokabelnLaden;
  const istWissensCheck = nr > daten.uebungen.length && !!daten.wissensCheck;

  return (
    <VokabelBereich vokabeln={vokabeln} ort={istWissensCheck ? "wissens_check" : "uebung"}>
      <FokusSeite lessonId={lessonId} taetigkeit="ueben" nr={nr} anzahl={daten.uebenAnzahl} kacheln={daten.kacheln} weiter={weiter.ziel} mitTest={mitTest}>
        {nr > daten.uebungen.length && daten.wissensCheck ? (
          // jeder Seitenaufruf mischt Fragen und Optionen neu
          <WissensCheckKarte lessonId={lessonId} fragen={gemischteFragen(daten.wissensCheck.fragen)} weiter={ziel} />
        ) : (
          <UebungKarte key={daten.uebungen[nr - 1].id} uebung={daten.uebungen[nr - 1]} fokus={{ weiter: ziel }} />
        )}
      </FokusSeite>
    </VokabelBereich>
  );
}
