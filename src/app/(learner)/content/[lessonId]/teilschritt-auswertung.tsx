import { ArrowRight, CircleCheck, CircleDashed, Play, Target } from "lucide-react";

import { MarkierterText, VokabelPlatz } from "@/components/fachsprache/vokabel-bereich";
import { EmpfehlungLink } from "@/components/lern-ereignis/lern-ereignis";
import { empfehlungZiel } from "@/lib/lern-ereignis";
import { zielHref, type TeilschrittStand } from "@/lib/lektion-layout";

// Story „Empfehlungen nach Prüfungsfragen“ (Produkt-Lead 09.12.2026): nach
// nicht bestandenem Test je Teilschritt „sitzt“ oder „noch üben“, mit
// gezielten Verweisen auf Videos und Übungen der Lektion (0089). Ein Angebot,
// keine Hausaufgabe. Ab 11.12.2026 nach jedem nicht bestandenen Versuch (auch
// dem dritten), Verweise untereinander, Aufruf zum Weiterüben deutlicher.

const VERWEIS_ICON = { ansehen: Play, ueben: Target } as const;

export function TeilschrittAuswertung({
  lessonId,
  ueben,
  sitzt,
  wissensCheckHref,
  testVorbei = false,
}: {
  lessonId: string;
  /** Alle Versuche genutzt: kein Hinweis auf den nächsten Testversuch */
  testVorbei?: boolean;
  ueben: TeilschrittStand[];
  sitzt: TeilschrittStand[];
  wissensCheckHref: string | null;
}) {
  return (
    <div id="teilschritte" aria-labelledby="teilschritte-titel" role="region" className="scroll-mt-24 flex flex-col gap-4 rounded-karte border border-line bg-card p-4 md:p-6">
      <div className="flex flex-col gap-1">
        <h2 id="teilschritte-titel" className="text-[19px] font-bold text-ink">
          {ueben.length > 0 ? "Hier gezielt weiterüben" : "Was sitzt"}
        </h2>
        {ueben.length > 0 && (
          <p className="text-[17px] text-ink">
            Schau dir die Videos an und mach die Übungen zu den Teilschritten, die noch nicht sitzen.
            {testVorbei ? "" : " Danach klappt der nächste Versuch leichter."}
          </p>
        )}
      </div>

      {ueben.length > 0 && (
        <ul className="flex flex-col gap-3">
          {ueben.map((t) => (
            <li key={t.titel} className="flex flex-col gap-2 rounded-xl bg-brand-tint/60 p-3 md:p-4">
              <VokabelPlatz>
              <div className="flex items-start gap-2.5">
                <CircleDashed className="mt-0.5 size-[18px] shrink-0 text-brand" aria-hidden="true" />
                <div className="flex min-w-0 flex-col">
                  <span className="text-[17px] leading-snug font-semibold text-ink">
                    <MarkierterText text={t.titel} ort="teilschritt" />
                  </span>
                  <span className="text-[16px] text-ink">
                    Noch üben · {t.richtig} von {t.gefragt} richtig
                  </span>
                </div>
              </div>
              </VokabelPlatz>
              {t.verweise.length > 0 && (
                <ul className="flex flex-col gap-2 pl-7" aria-label="Passt dazu">
                  {t.verweise.map((v) => {
                    const Icon = VERWEIS_ICON[v.art];
                    return (
                      <li key={`${v.art}-${v.nr}`} className="min-w-0">
                        <EmpfehlungLink
                          lessonId={lessonId}
                          ziel={empfehlungZiel("teilschritt", v.art, v.nr)}
                          href={zielHref(lessonId, { art: v.art, nr: v.nr })}
                          className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 text-left text-[16px] leading-snug font-semibold text-ink outline-none hover:border-brand hover:text-brand focus-visible:ring-2 focus-visible:ring-brand"
                        >
                          <Icon className="size-4 shrink-0 text-brand" aria-hidden="true" />
                          <span className="min-w-0 flex-1 break-words">
                            {v.art === "ansehen" ? "Video" : "Übung"} {v.nr} · {v.titel}
                          </span>
                          <ArrowRight className="size-4 shrink-0 text-brand" aria-hidden="true" />
                        </EmpfehlungLink>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}

      {sitzt.length > 0 && (
        <ul className="flex flex-col gap-1.5" aria-label="Sitzt schon">
          {sitzt.map((t) => (
            <li key={t.titel}>
              <VokabelPlatz>
              <div className="flex items-start gap-2.5 text-[16px] text-ink">
              <CircleCheck className="mt-0.5 size-[18px] shrink-0 text-progress" aria-hidden="true" />
              <span className="min-w-0">
                <MarkierterText text={t.titel} ort="teilschritt" /> <span>· sitzt</span>
              </span>
              </div>
              </VokabelPlatz>
            </li>
          ))}
        </ul>
      )}

      {ueben.length > 0 && wissensCheckHref && (
        <EmpfehlungLink lessonId={lessonId} ziel="teilschritt:wissens_check" href={wissensCheckHref} className="inline-flex min-h-11 w-fit items-center gap-1.5 text-[16px] font-semibold text-brand outline-none hover:underline focus-visible:ring-2 focus-visible:ring-brand">
          Oder alles mit 5 Übungsfragen durchgehen
          <ArrowRight className="size-4" aria-hidden="true" />
        </EmpfehlungLink>
      )}
    </div>
  );
}
