import { notFound, redirect } from "next/navigation";

import { testStand } from "@/lib/lektion-layout";
import { getDurchgangFragen } from "@/lib/queries/pruefung";

import { ladeLektionLayout } from "../../lektion-daten";
import { AntwortenAnsicht } from "./antworten-ansicht";

// „Antworten ansehen“ (Entscheidung 08.12.2026): Im Test gibt es keine
// Rückmeldung je Frage. Erst wenn alle drei gewerteten Versuche genutzt sind,
// zeigt diese Seite den letzten gewerteten Versuch mit richtiger Antwort und
// Erklärungen. Vorher führt die Adresse zurück in die Lektion.
export default async function AntwortenSeite({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params;
  const daten = await ladeLektionLayout(lessonId);
  if (!daten?.pruefung) notFound();
  if (testStand(daten.pruefung.durchgaenge).art !== "verbraucht") redirect(`/content/${lessonId}`);

  const letzter = daten.pruefung.durchgaenge.filter((d) => d.gewertet && d.richtig !== null).at(-1);
  if (!letzter) redirect(`/content/${lessonId}`);
  const fragen = await getDurchgangFragen(letzter.id);

  return <AntwortenAnsicht lessonId={lessonId} richtig={letzter.richtig ?? 0} anzahl={letzter.anzahlFragen} fragen={fragen} />;
}
