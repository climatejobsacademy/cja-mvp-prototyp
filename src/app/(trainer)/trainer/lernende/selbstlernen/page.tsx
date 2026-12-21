import { heuteInBerlin, jetztInBerlin } from "@/lib/date";
import { getSelbstlernen, requireCurrentTrainer, type SelbstlernKohorte } from "@/lib/queries/trainer-bereich";
import { parseNowParameter } from "@/lib/stundenplan";
import { inaktivText, kohortenKennzahlen, selbstlernZeile } from "@/lib/trainer-lernende";
import { cn } from "@/lib/utils";

import { KohortenEtikett, SeitenKopf } from "../../seiten-kopf";

// Trainer:innen „Lernende“ (SR-117): Selbstlernen & Prüfungen je Kohorte
// (drei Kennzahlen, je Person eine Zeile). Der Chat hat seit 18.12.2026 eine
// eigene Seite (SR-122). Nur lesen;
// Zahlen aus fn_trainer_selbstlernen (0099), Namen aus fn_trainer_teilnehmende.

/** Kennzahl (Canvas): große Zahl in Anton, Einheit klein dahinter, ein Satz darunter. */
function Kennzahl({ zahl, einheit, text, achtung }: { zahl: string; einheit: string; text: string; achtung?: boolean }) {
  return (
    <div className={cn("rounded-2xl px-5 py-[18px]", achtung ? "bg-achtung-tint" : "bg-brand-tint")}>
      <p className={cn("font-heading text-[34px] leading-tight", achtung ? "text-achtung" : "text-brand")}>
        {zahl}
        <span className="font-sans text-base font-semibold"> {einheit}</span>
      </p>
      <p className={cn("text-sm", achtung ? "text-achtung" : "text-ink-muted")}>{text}</p>
    </div>
  );
}

/** Fortschrittsbalken „Lektionen fertig“ (Canvas). */
function LektionenBalken({ fertig, geplant, text }: { fertig: number; geplant: number; text: string }) {
  const anteil = geplant > 0 ? Math.min(100, Math.round((fertig / geplant) * 100)) : 0;
  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden="true" className="h-2 w-[140px] shrink-0 overflow-hidden rounded-full bg-progress-track">
        <span className="block h-full bg-brand" style={{ width: `${anteil}%` }} />
      </span>
      <span>{text}</span>
    </span>
  );
}

function KohorteSelbstlernen({ kohorte, heute }: { kohorte: SelbstlernKohorte; heute: string }) {
  const k = kohortenKennzahlen(kohorte.staende, heute);
  const zeilen = kohorte.staende.map((s) => ({ ...selbstlernZeile(s, heute), fertig: s.lektionenFertig, geplant: s.lektionenGeplant }));
  return (
    <section aria-labelledby={`kohorte-${kohorte.id}`} className="flex flex-col gap-4">
      <h2 id={`kohorte-${kohorte.id}`}>
        <KohortenEtikett name={kohorte.name} />
      </h2>
      <div className="grid gap-3.5 sm:grid-cols-3">
        <Kennzahl
          zahl={`Ø ${k.lektionenSchnitt} von ${k.lektionenGeplant}`}
          einheit="Lektionen"
          text="fertig pro Lernende:r (bis heute dran)"
        />
        <Kennzahl zahl={`${k.woerterGeuebt} von ${k.gesamt}`} einheit="Lernenden" text="haben in den letzten 7 Tagen Wörter geübt" />
        <Kennzahl
          zahl={String(k.inaktiv)}
          einheit={k.inaktiv === 1 ? "Lernende:r" : "Lernende"}
          text={inaktivText(k.inaktiv).replace(/^Lernende(:r)? /, "")}
          achtung={k.inaktiv > 0}
        />
      </div>
      <div
        role="region"
        aria-label={`Tabelle ${kohorte.name}`}
        tabIndex={0}
        className="overflow-x-auto rounded-2xl border border-ink/[0.13] bg-white outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <table className="w-full min-w-[640px] text-left text-sm">
          <caption className="px-3 pt-3.5 pb-1.5 text-left text-[15px] font-bold text-ink">
            {k.gesamt} Lernende<span className="sr-only"> in {kohorte.name}, Selbstlernen und Prüfungen</span>
          </caption>
          <thead className="bg-brand-tint text-[13px] text-ink-muted">
            <tr>
              <th scope="col" className="px-3 py-2.5 font-semibold">Name</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">Lektionen fertig</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">Prüfungsfragen</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">Wörter geübt (7 Tage)</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">Zuletzt aktiv</th>
              <th scope="col" className="px-3 py-2.5 font-semibold">Hinweis</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/[0.08]">
            {zeilen.map((z) => (
              <tr key={z.personId}>
                <th scope="row" className="px-3 py-2.5 font-semibold text-ink">{z.name}</th>
                <td className="px-3 py-2.5 text-ink">
                  <LektionenBalken fertig={z.fertig} geplant={z.geplant} text={z.lektionen} />
                </td>
                <td className="px-3 py-2.5 text-ink">{z.pruefungen}</td>
                <td className="px-3 py-2.5 text-ink">{z.woerter}</td>
                <td className="px-3 py-2.5 text-ink">{z.zuletzt}</td>
                <td className="px-3 py-2.5">
                  {z.hinweis === "inaktiv" ? (
                    <span className="inline-flex rounded-full bg-achtung-tint px-2.5 py-0.5 text-[13px] font-bold whitespace-nowrap text-achtung">! Länger nicht aktiv</span>
                  ) : z.hinweis === "alle-lektionen" ? (
                    <span className="inline-flex rounded-full bg-progress-track px-2.5 py-0.5 text-[13px] font-bold whitespace-nowrap text-ink">✓ Alle Lektionen</span>
                  ) : (
                    <span className="text-ink-muted" aria-label="kein Hinweis">–</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default async function TrainerLernende({ searchParams }: { searchParams: Promise<{ now?: string }> }) {
  await requireCurrentTrainer();
  const { now } = await searchParams;
  // ?now nur außerhalb von Production (wie „Heute“).
  const simuliert = process.env.VERCEL_ENV !== "production" ? parseNowParameter(now) : null;
  const heute = (simuliert ?? jetztInBerlin()).slice(0, 10) || heuteInBerlin();

  const kohorten = await getSelbstlernen(heute);

  return (
    <div className="flex flex-col gap-8">
      <SeitenKopf titel="Selbstlernen & Prüfungen" hinweis="Lernende" />

      <section aria-label="Selbstlernen und Prüfungen je Kohorte" className="flex flex-col gap-8">
        <p className="-mt-5 text-[15px] text-ink-muted">Wie die Lernenden deiner Kohorten das Selbstlernen nutzen. Du siehst nur Zahlen, keine Antworten.</p>
        {kohorten === null ? (
          <p role="alert" className="rounded-2xl bg-brand-tint p-5 text-[15px] text-ink-muted">
            Die Zahlen zum Selbstlernen konnten gerade nicht geladen werden. Bitte lade die Seite gleich noch einmal.
          </p>
        ) : kohorten.length === 0 ? (
          <p className="rounded-2xl bg-brand-tint p-5 text-[15px] text-ink-muted">
            Sobald du einen Termin in einer Kohorte hast, siehst du hier ihre Lernenden.
          </p>
        ) : (
          kohorten.map((k) => <KohorteSelbstlernen key={k.id} kohorte={k} heute={heute} />)
        )}
      </section>

    </div>
  );
}
