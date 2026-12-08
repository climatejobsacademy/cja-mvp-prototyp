import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CircleCheck, CircleX, X } from "lucide-react";

import { FormelText } from "@/components/formel-text";
import { KartenBild } from "@/components/fachsprache/karten-bild";
import { testStand } from "@/lib/lektion-layout";
import { getDurchgangFragen } from "@/lib/queries/pruefung";
import { cn } from "@/lib/utils";

import { FOKUS } from "../../knoepfe";
import { ladeLektionLayout } from "../../lektion-daten";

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

  return (
    <div data-fokus className="flex flex-col gap-5">
      <header className="flex items-center justify-between gap-2">
        <Link
          href={`/content/${lessonId}`}
          aria-label="Zurück zur Lektion"
          className={cn("flex size-11 shrink-0 items-center justify-center rounded-full text-ink hover:bg-subtle", FOKUS)}
        >
          <X className="size-6" aria-hidden="true" />
        </Link>
        <p className="min-w-0 truncate text-center text-[14px] font-semibold text-ink-muted">Abschlusstest · Antworten</p>
        <span className="size-11 shrink-0" aria-hidden="true" />
      </header>

      <div className="flex flex-col gap-1">
        <h1 className="text-[22px] leading-snug font-semibold text-ink md:text-[26px]">Deine Antworten</h1>
        <p className="text-[15px] text-ink-muted">
          Letzter Versuch: {letzter.richtig} von {letzter.anzahlFragen} richtig
        </p>
      </div>

      <ol className="flex flex-col gap-4">
        {fragen.map((f, i) => {
          const a = f.antwort;
          const text = (nr: number) => f.optionen.find((o) => o.nr === nr)?.text || f.optionen.find((o) => o.nr === nr)?.bild?.alt || "";
          return (
            <li key={f.id} className="flex flex-col gap-3 rounded-karte bg-card p-4 shadow-card md:p-5">
              <p className="text-[13px] font-semibold text-ink-muted">Frage {i + 1}</p>
              {f.bild && <KartenBild bild={f.bild} />}
              <h2 className="text-[17px] leading-snug font-semibold text-ink">
                <FormelText text={f.text} />
              </h2>
              {a ? (
                <>
                  <p className="flex items-start gap-2 text-[15px] text-ink">
                    {a.richtig ? (
                      <CircleCheck className="mt-0.5 size-5 shrink-0 text-progress" aria-hidden="true" />
                    ) : (
                      <CircleX className="mt-0.5 size-5 shrink-0 text-praxis-text" aria-hidden="true" />
                    )}
                    <span>
                      <span className="font-semibold">{a.richtig ? "Richtig: " : "Deine Antwort: "}</span>
                      <FormelText text={text(a.gewaehlt)} />
                    </span>
                  </p>
                  {!a.richtig && (
                    <p className="flex items-start gap-2 text-[15px] text-ink">
                      <CircleCheck className="mt-0.5 size-5 shrink-0 text-progress" aria-hidden="true" />
                      <span>
                        <span className="font-semibold">Richtig ist: </span>
                        <FormelText text={text(a.richtigeOption)} />
                      </span>
                    </p>
                  )}
                  <div className="flex flex-col gap-2 rounded-xl bg-subtle p-3 text-[15px] text-ink">
                    <p>{a.erklaerungRichtig}</p>
                    {a.erklaerungGewaehlt && (
                      <p>
                        <span className="font-semibold">Zu deiner Antwort:</span> {a.erklaerungGewaehlt}
                      </p>
                    )}
                    {a.loesungsweg && (
                      <p className="whitespace-pre-line">
                        <span className="font-semibold">Lösungsweg:</span> <FormelText text={a.loesungsweg} />
                      </p>
                    )}
                    {a.quelle && <p className="text-sm text-ink-muted">Quelle: {a.quelle}</p>}
                  </div>
                </>
              ) : (
                <p className="text-[15px] text-ink-muted">Nicht beantwortet.</p>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
