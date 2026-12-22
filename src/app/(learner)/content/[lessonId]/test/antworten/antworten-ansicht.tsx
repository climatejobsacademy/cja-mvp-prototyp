import { ArrowRight, CircleCheck, CircleX } from "lucide-react";

import { FormelText } from "@/components/formel-text";
import { KartenBild } from "@/components/fachsprache/karten-bild";
import { FokusRahmen } from "@/components/lernen/fokus-rahmen";
import { KnopfLink } from "@/components/lernen/knopf";
import { Text, Titel } from "@/components/lernen/text";
import type { Frage } from "@/lib/pruefung";

import { ChatImFokus } from "../../fokus-seite";

/** Alle Fragen des letzten gewerteten Versuchs mit richtiger Antwort und Erklärung. */
export function AntwortenAnsicht({ lessonId, richtig, anzahl, fragen }: { lessonId: string; richtig: number; anzahl: number; fragen: Frage[] }) {
  const zurueck = `/content/${lessonId}`;
  return (
    <FokusRahmen
      zurueck={zurueck}
      ort="Abschlusstest"
      chat={<ChatImFokus />}
      aktion={
        <KnopfLink art="haupt" breit href={zurueck}>
          Zurück zur Lektion <ArrowRight aria-hidden="true" />
        </KnopfLink>
      }
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
        <div className="flex flex-col gap-1">
          <Titel>Deine Antworten</Titel>
          <Text>
            Letzter Versuch: {richtig} von {anzahl} richtig
          </Text>
        </div>
        <ol role="list" className="flex flex-col gap-4">
          {fragen.map((f, i) => {
            const a = f.antwort;
            const text = (nr: number) => f.optionen.find((o) => o.nr === nr)?.text || f.optionen.find((o) => o.nr === nr)?.bild?.alt || "";
            return (
              <li key={f.id} className="flex flex-col gap-3 rounded-karte bg-card p-4 border border-line md:p-5">
                <p className="text-[16px] font-semibold text-ink">Frage {i + 1}</p>
                {f.bild && <KartenBild bild={f.bild} />}
                <h2 className="text-[17px] leading-snug font-semibold text-ink">
                  <FormelText text={f.text} />
                </h2>
                {a ? (
                  <>
                    <p className="flex items-start gap-2 text-[16px] text-ink">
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
                      <p className="flex items-start gap-2 text-[16px] text-ink">
                        <CircleCheck className="mt-0.5 size-5 shrink-0 text-progress" aria-hidden="true" />
                        <span>
                          <span className="font-semibold">Richtig ist: </span>
                          <FormelText text={text(a.richtigeOption)} />
                        </span>
                      </p>
                    )}
                    <div className="flex flex-col gap-2 rounded-xl bg-subtle p-3 text-[16px] text-ink">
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
                      {a.quelle && <p className="text-[16px] text-ink">Quelle: {a.quelle}</p>}
                    </div>
                  </>
                ) : (
                  <p className="text-[16px] text-ink">Nicht beantwortet.</p>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </FokusRahmen>
  );
}
