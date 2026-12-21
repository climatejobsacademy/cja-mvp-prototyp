import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "lucide-react";

import { PlanLesen } from "@/components/praxisflow/plan-tabellen";
import { DateiVorschau } from "@/app/(learner)/praxistag/[fieldJobId]/praxisflow-dateien";
import { datumKurz } from "@/lib/date";
import { BEWERTUNGSBOGEN_STANDARD } from "@/lib/praxisflow-inhalte";
import { requireCurrentTrainer } from "@/lib/queries/trainer-bereich";
import { getFreigabeFall, type FreigabeFall } from "@/lib/queries/trainer-freigaben";
import { GATE_TEXT, phaseText, wartetSeit } from "@/lib/trainer-freigaben";

import { EinschaetzungFormular, FreigebenKnopf } from "./fall-aktionen";

// Ein Fall im Trainer-Bereich (SR-67, SR-65, SR-89; 0105): alles, was für
// die Entscheidung nötig ist, und die Aktion. Plan: Plan-Dateien, Material,
// Arbeitsschritte. Zuschalten: Prüfungen ohne Spannung. Einschätzung:
// Messungen, Deutungen, Prüfprotokoll, Selbst- und Peer-Einschätzung.

const ABSCHNITT = "flex flex-col gap-3 rounded-[20px] border border-ink/[0.13] bg-white p-4 md:p-[22px]";
const H2 = "text-base font-bold text-ink";

function Kontrollergebnisse({ fall, nurOhneSpannung }: { fall: FreigabeFall; nurOhneSpannung?: boolean }) {
  const erledigt = new Map((fall.fortschritt.kontrolle ?? []).map((k) => [k.id, k.am]));
  const punkte = nurOhneSpannung ? fall.pruefliste.spannungsfrei : [...fall.pruefliste.spannungsfrei, ...fall.pruefliste.unterSpannung];
  const deutungen = new Map((fall.fortschritt.deutungen ?? []).map((d) => [d.id, d.text]));
  return (
    <section aria-labelledby="kontrolle" className={ABSCHNITT}>
      <h2 id="kontrolle" className={H2}>{nurOhneSpannung ? "Prüfungen ohne Spannung" : "Kontrollergebnisse"}</h2>
      <ul className="flex flex-col gap-2">
        {punkte.map((p) => (
          <li key={p.id} className="flex flex-col gap-0.5 rounded-zeile bg-subtle px-3 py-2">
            <span className="flex items-center gap-2 text-[15px] font-semibold text-ink">
              <CheckCircle2 className={erledigt.has(p.id) ? "size-4 shrink-0 text-progress" : "size-4 shrink-0 text-ink-subtle"} aria-hidden="true" />
              {p.titel}
              <span className="sr-only">{erledigt.has(p.id) ? "erledigt" : "offen"}</span>
            </span>
            {!nurOhneSpannung && deutungen.get(p.id) && <span className="text-sm break-words text-ink-muted">Deutung: {deutungen.get(p.id)}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Einschaetzungen({ fall }: { fall: FreigabeFall }) {
  const e = fall.fortschritt.einschaetzung ?? {};
  const rollen = [
    { id: "selbst" as const, name: "Selbst" },
    { id: "peer" as const, name: "Peer" },
  ];
  return (
    <section aria-labelledby="einschaetzungen" className={ABSCHNITT}>
      <h2 id="einschaetzungen" className={H2}>Selbst- und Peer-Einschätzung</h2>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th scope="col" className="py-1.5 pr-2 text-left font-semibold text-ink-muted">Kriterium</th>
              {rollen.map((r) => (
                <th key={r.id} scope="col" className="px-2 py-1.5 text-right font-semibold text-ink-muted">{r.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {BEWERTUNGSBOGEN_STANDARD.map((k) => (
              <tr key={k.id} className="border-t border-line">
                <th scope="row" className="py-1.5 pr-2 text-left font-normal text-ink">{k.titel.split(":")[0]}</th>
                {rollen.map((r) => (
                  <td key={r.id} className="px-2 py-1.5 text-right tabular-nums text-ink">{e[r.id]?.[k.id] ?? "–"}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default async function FreigabeFallSeite({ params }: { params: Promise<{ id: string }> }) {
  await requireCurrentTrainer();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const fall = await getFreigabeFall(id);
  if (!fall) notFound();

  const { anfrage, fortschritt: f } = fall;
  const planDateien = fall.dateien.filter((d) => d.art === "plan");
  const protokoll = fall.dateien.filter((d) => d.art === "protokoll");
  const erledigt = anfrage.entschieden_am !== null;

  return (
    <div className="flex flex-col gap-5">
      <Link href="/trainer/lernende/auftraege" className="flex min-h-11 w-fit items-center gap-1.5 text-sm font-semibold text-ink-muted outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-brand">
        <ArrowLeft className="size-4" aria-hidden="true" /> Alle Freigaben
      </Link>
      <header className="flex flex-col gap-1">
        <span className="w-fit rounded-full bg-praxis-tint px-2.5 py-0.5 text-xs font-bold text-ink">{GATE_TEXT[anfrage.gate]}</span>
        <h1 className="font-heading text-[32px] leading-[1.1] break-words text-brand md:text-[40px]">{fall.person}</h1>
        <p className="text-sm text-ink-muted">
          {fall.titel} · {phaseText(fall.phase)} · {datumKurz(fall.datum)} · angefragt {wartetSeit(anfrage.angefragt_am)}
        </p>
      </header>

      {erledigt && (
        <p role="status" className="rounded-2xl bg-brand-soft p-4 text-[15px] font-semibold text-brand">
          Dieser Fall ist erledigt.
        </p>
      )}

      {anfrage.gate === "plan" && (
        <>
          {planDateien.length > 0 && (
            <section aria-labelledby="plan-dateien" className={ABSCHNITT}>
              <h2 id="plan-dateien" className={H2}>Plan-Dateien</h2>
              <DateiVorschau dateien={planDateien} />
            </section>
          )}
          <section aria-label="Material und Arbeitsschritte" className={ABSCHNITT}>
            <PlanLesen material={f.materialplan ?? []} arbeit={f.arbeitsplan ?? []} />
          </section>
          {!erledigt && <FreigebenKnopf freigabeId={anfrage.id} fieldJobId={fall.fieldJobId} text="Plan freigeben" />}
        </>
      )}

      {anfrage.gate === "zuschalten" && (
        <>
          <Kontrollergebnisse fall={fall} nurOhneSpannung />
          {!erledigt && <FreigebenKnopf freigabeId={anfrage.id} fieldJobId={fall.fieldJobId} text="Zuschalten freigeben" />}
        </>
      )}

      {anfrage.gate === "bewertung" && (
        <>
          <Kontrollergebnisse fall={fall} />
          {protokoll.length > 0 && (
            <section aria-labelledby="protokoll" className={ABSCHNITT}>
              <h2 id="protokoll" className={H2}>Prüfprotokoll</h2>
              <DateiVorschau dateien={protokoll} />
            </section>
          )}
          {/* Offen stehen Selbst und Peer direkt im Formular; erledigt als Tabelle. */}
          {erledigt && <Einschaetzungen fall={fall} />}
          {!erledigt && (
            <section aria-labelledby="deine-einschaetzung" className={ABSCHNITT}>
              <h2 id="deine-einschaetzung" className={H2}>Deine Einschätzung</h2>
              <EinschaetzungFormular
                fieldJobId={fall.fieldJobId}
                selbst={f.einschaetzung?.selbst}
                peer={f.einschaetzung?.peer}
              />
            </section>
          )}
        </>
      )}
    </div>
  );
}
