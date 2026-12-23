import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, FlaskConical, Wrench } from "lucide-react";

import { Text, Titel } from "@/components/lernen/text";
import { FOKUS } from "@/components/praxisflow/stile";
import { datumLang } from "@/lib/date";
import { PHASEN } from "@/lib/praxisflow-inhalte";
import { getMeinePraxistage } from "@/lib/queries/meine-praxistage";
import { getPraxistag, type PraxistagAuftrag } from "@/lib/queries/praxistag";
import { requireCurrentLearner } from "@/lib/queries/session";
import { cn } from "@/lib/utils";
import { zurueckZu } from "@/lib/zurueck";

function stand(a: PraxistagAuftrag): string {
  if (a.labor) return "Labortag";
  if (a.phase === "abgeschlossen") return a.ergebnis === "angerechnet" ? "Erledigt, angerechnet" : "Erledigt";
  const nr = PHASEN.findIndex((x) => x.id === a.phase);
  return nr >= 0 ? `${PHASEN[nr].name} · Phase ${nr + 1} von ${PHASEN.length}` : "Noch nicht begonnen";
}

function aktion(a: PraxistagAuftrag): string {
  if (a.labor) return "Unterlagen öffnen";
  if (a.phase === "abgeschlossen") return "Ansehen";
  return a.phase === "informieren" ? "Starten" : "Fortsetzen";
}

// Tagesübersicht eines Praxistags (SR-13): alle Praxisaufträge des Tages in
// fester Reihenfolge (SR-64) mit ihrer Phase. Der nächste offene ist
// hervorgehoben; nach dem Abschluss führt der Flow selbst zum nächsten.
// Praxistag mit Zuweisung (SR-121): Aufträge sind sichtbar, sobald sie
// zugewiesen sind; bis dahin ein Hinweis.
export default async function PraxistagPage({ params }: { params: Promise<{ datum: string }> }) {
  const { datum } = await params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datum)) notFound();
  const learner = await requireCurrentLearner();
  const [auftraege, [praxistag]] = await Promise.all([getPraxistag(learner.personId, datum), getMeinePraxistage(datum, datum)]);
  const zuweisung = !!praxistag?.zuweisung;
  if (auftraege.length === 0 && !zuweisung) notFound();
  const naechster = auftraege.find((a) => !a.labor && a.phase !== "abgeschlossen");
  const fertig = auftraege.filter((a) => !a.labor && a.phase === "abgeschlossen").length;
  const anzahl = auftraege.filter((a) => !a.labor).length;
  // Zurück zum Stundenplan auf diesem Tag (SR-64 Navigation).
  const zurueck = zurueckZu("stundenplan", datum);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <Link href={zurueck.href} className={cn("inline-flex min-h-11 w-fit items-center gap-1.5 rounded-sm text-[16px] font-semibold text-ink hover:underline", FOKUS)}>
          <ArrowLeft className="size-4" aria-hidden="true" /> {zurueck.label}
        </Link>
        <Titel>Praxistag · {datumLang(datum)}</Titel>
        {anzahl > 0 && (
          <Text>
            {fertig} von {anzahl} {anzahl === 1 ? "Praxisauftrag" : "Praxisaufträgen"} erledigt
          </Text>
        )}
      </div>
      {zuweisung && auftraege.length === 0 && (
        <p className="rounded-karte bg-praxis-tint p-4 text-[17px] leading-relaxed text-ink md:px-6">
          Deine Trainer:innen weisen dir die Aufträge für diesen Praxistag zu. Sobald es so weit ist, stehen sie hier.
        </p>
      )}
      {zuweisung && auftraege.length > 0 && (
        <Text>Deine Trainer:innen haben dir {auftraege.length === 1 ? "diesen Auftrag" : "diese Aufträge in dieser Reihenfolge"} zugewiesen.</Text>
      )}
      <ol className="flex flex-col gap-3">
        {auftraege.map((a, i) => {
          const istNaechster = a.fieldJobId === naechster?.fieldJobId;
          return (
            <li key={a.fieldJobId}>
              <Link
                href={`/praxistag/${a.fieldJobId}?von=tagesuebersicht`}
                className={cn(
                  "flex items-center gap-3 rounded-karte border border-line p-4 text-ink max-sm:flex-wrap md:px-6",
                  istNaechster ? "border-l-[3px] border-l-praxis bg-praxis-tint hover:brightness-[0.98]" : "bg-card hover:bg-subtle",
                  FOKUS
                )}
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-[16px] font-semibold tabular-nums" aria-hidden="true">
                  {a.phase === "abgeschlossen" ? <Check className="size-4 text-progress" strokeWidth={3} /> : i + 1}
                </span>
                <span className="flex min-w-0 flex-1 basis-3/4 flex-col gap-0.5">
                  <span className="inline-flex items-center gap-1.5 text-[16px] font-semibold text-praxis-text">
                    {a.labor ? <FlaskConical className="size-4 shrink-0" aria-hidden="true" /> : <Wrench className="size-4 shrink-0" aria-hidden="true" />}
                    {stand(a)}
                  </span>
                  <span className="text-[17px] leading-snug font-bold break-words">{a.titel}</span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-[16px] font-bold max-sm:ml-11">
                  {aktion(a)} <ArrowRight className="size-4" aria-hidden="true" />
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
