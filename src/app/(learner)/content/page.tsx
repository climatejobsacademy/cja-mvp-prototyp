import { FlaskConical } from "lucide-react";
import { LeerHinweis } from "@/components/leer-hinweis";

import { Titel } from "@/components/lernen/text";
import { ProgrammZeile } from "@/components/programm-zeile";
import { datumKurz, heuteInBerlin, jetztInBerlin } from "@/lib/date";
import { datumPunkt, zeitraumPunkt } from "@/lib/programm";
import { panelWochen, themenDieserWoche } from "@/lib/programm-inhalte";
import { getKompetenzFortschritt } from "@/lib/queries/competencies";
import { getContentLibrary } from "@/lib/queries/content";
import { getKohortenZeitraum, getModulKompetenzen, getModuleDerKohorte } from "@/lib/queries/modul";
import { requireCurrentLearner } from "@/lib/queries/session";
import { getStundenplan } from "@/lib/queries/stundenplan";
import { getMeineKohorte } from "@/lib/queries/kohorte";
import { getMeineTrainer } from "@/lib/queries/trainer";
import { getChatKarte } from "@/lib/queries/kohorten-chat";
import { parseNowParameter } from "@/lib/stundenplan";

import { tagErledigt, tagZaehlt } from "../schedule/plan-bausteine";
import { planModell } from "../schedule/plan-modell";

import { DieseWoche } from "./inhalte-panel";
import { MitWemDuLernst } from "./mit-wem-du-lernst";
import { WegListe, type Kachel, type WegModul } from "./weg-liste";

// Programmseite (docs/design_handoff_programm_v8; SR-14, SR-59, SR-111 bis SR-113):
// Überblick über das ganze Programm -- Kopf, "Diese Woche", "Dein Weg" als senkrechte Liste
// mit dem aufgeklappten Modul (Kennzahlen, Kompetenzen, Inhalte im
// Seitenpanel), darunter "Mit wem du lernst" mit Gruppe, Trainer:innen und
// Einstiegen in den Kohorten-Chat (SR-112, SR-113), der sonst oben rechts im
// Kopf steht (SR-107/108). Seit
// Paket D auf der Modul-Ebene (0028): Module aus `modul`, Zeiträume aus dem
// Stundenplan der Kohorte (fn_modul_zeitraum), Wochen über module.modul_id,
// Kompetenzen je Modul ausdrücklich aus modul_competency (Entscheidung
// 2026-10-13). SR-111: Kennzahlen und Inhalte aller Module werden beim Laden
// berechnet, damit ein anderes Modul ohne Neuladen aufklappt. Adresse bleibt /content.

// Ladezeit (23.12.2026): eine Minute im Browser merken, damit Hin- und Herspringen
// sofort geht. Speichern (Server Actions mit revalidatePath) und router.refresh() leeren ihn.
export const unstable_dynamicStaleTime = 60;

export default async function ProgrammPage({
  searchParams,
}: {
  searchParams: Promise<{ modul?: string; inhalte?: string; now?: string }>;
}) {
  const learner = await requireCurrentLearner();
  const { modul: modulParam, inhalte, now } = await searchParams;

  // Wie Home, Kompetenzen und Stundenplan: simuliertes "jetzt" zum Testen,
  // nur lokal und in Previews, nie auf Production.
  const simuliert = process.env.VERCEL_ENV !== "production" ? parseNowParameter(now) : null;
  const heute = simuliert ? simuliert.slice(0, 10) : heuteInBerlin();
  const jetzt = simuliert ?? jetztInBerlin();
  const nowZusatz = simuliert && now ? `&now=${encodeURIComponent(now)}` : "";

  // Plan und Kompetenzen brauchen nur die Modulliste, nicht die übrigen Abfragen (Ladezeit, 23.12.2026).
  const modulListeLaden = getModuleDerKohorte(learner.programmeId, learner.cohortId, heute);
  const ladePlan = async () => {
    // Ein Stundenplan über alle geplanten Module statt einer Abfrage je Modul.
    const geplant = (await modulListeLaden).filter((m) => m.von && m.bis);
    const von = geplant.map((m) => m.von!).sort()[0];
    const bis = geplant.map((m) => m.bis!).sort().at(-1);
    if (!von || !bis) return [];
    return getStundenplan(
      {
        organisationId: learner.organisationId,
        cohortId: learner.cohortId,
        enrolmentId: learner.enrolmentId,
        learnerId: learner.personId,
      },
      von,
      bis
    );
  };
  const [modulListe, kohorte, groups, kompetenzen, trainer, mitglieder, chatKarte, modulKompetenzen, plan] = await Promise.all([
    modulListeLaden,
    getKohortenZeitraum(learner.cohortId),
    getContentLibrary(learner.programmeId, learner.personId),
    getKompetenzFortschritt(learner.personId, learner.programmeId),
    getMeineTrainer(),
    getMeineKohorte(),
    getChatKarte(learner),
    modulListeLaden.then((liste) => getModulKompetenzen(liste.map((m) => m.id))),
    ladePlan(),
  ]);

  const wegModule: WegModul[] = modulListe.map((m, i) => {
    const imZeitraum = m.von && m.bis ? plan.filter((t) => t.datum >= m.von! && t.datum <= m.bis!) : [];

    // Kennzahlen (Brief 2.4): Kompetenzen des Moduls ausdrücklich aus
    // modul_competency; Kompetenzschritte = deren Teilschritte, erreicht wie
    // auf der Kompetenzseite (competency_fulfilment). Bis zum Import leer --
    // dann fallen beide Kennzahlen weg.
    const kompetenzIds = new Set((modulKompetenzen.get(m.id) ?? []).map((k) => k.competencyId));
    const imModul = kompetenzen.filter((k) => kompetenzIds.has(k.id));
    const steps = new Map(imModul.flatMap((k) => k.steps.map((st) => [st.id, st.status] as const)));
    const stepsErreicht = [...steps.values()].filter((st) => st === "abgeschlossen").length;

    // Lerntage (Entscheidung Geschäftsführung 2026-10-11): geplante Tage im
    // Zeitraum des Moduls; absolviert = alles an dem Tag erledigt -- derselbe
    // Haken wie im Stundenplan (Live nur mit bestätigter Anwesenheit; Live
    // ohne eigene Lektion wie Deutsch oder Coaching zählt nicht, Geschäftsführung 2026-10-20).
    const lernTage = planModell(imZeitraum, heute, jetzt).filter(tagZaehlt);

    const tageErledigt = lernTage.filter(tagErledigt).length;
    // Balken an den Kennzahlen (SR-111, 11.12.2026), nur wo es einen Anteil gibt.
    const kacheln = (
      [
        imModul.length > 0
          ? {
              wert: String(imModul.length),
              label: imModul.length === 1 ? "Kompetenz" : "Kompetenzen",
            }
          : null,
        steps.size > 0
          ? {
              wert: `${stepsErreicht} / ${steps.size}`,
              label: "Kompetenzschritte erreicht",
              kurz: "Schritte erreicht",
              anteil: stepsErreicht / steps.size,
            }
          : null,
        lernTage.length > 0
          ? {
              wert: `${tageErledigt} / ${lernTage.length}`,
              label: "Lerntage erledigt",
              anteil: tageErledigt / lernTage.length,
            }
          : null,
      ] as (Kachel | null)[]
    ).filter((k): k is Kachel => !!k);

    return {
      id: m.id,
      nummer: i + 1,
      ueberzeile: m.ueberzeile,
      name: m.name,
      status: m.status,
      zeitraum: m.von && m.bis ? zeitraumPunkt(m.von, m.bis) : null,
      ziel: m.ueberzeile === "Abschluss",
      kacheln,
      lerntageAnteil: lernTage.length > 0 ? tageErledigt / lernTage.length : undefined,
      kompetenzenHref: imModul.length > 0 ? `/kompetenzen?modul=${m.id}${nowZusatz}` : null,
      wochen: panelWochen(
        groups.filter((g) => g.modulId === m.id),
        imZeitraum,
        heute,
        jetzt,
        m.status === "aktuell"
      ),
    };
  });

  // Beim Öffnen ist das Modul aus der Adresse aufgeklappt, sonst das aktuelle;
  // nach Programmende das letzte, vor dem Start das erste (Brief 2.3, SR-111;
  // SR-108).
  const startId =
    wegModule.find((m) => m.id === modulParam)?.id ??
    wegModule.find((m) => m.status === "aktuell")?.id ??
    (wegModule.length > 0 && wegModule.every((m) => m.status === "abgeschlossen") ? wegModule.at(-1)?.id : wegModule[0]?.id) ??
    null;
  // &inhalte=1 nur für ein Modul aus der Adresse, nicht für ein ersatzweise gewähltes.
  const inhalteOffen = inhalte === "1" && wegModule.some((m) => m.id === modulParam);

  // Brief 2.2, angepasst (Geschäftsführung 2026-10-11): "Start {Datum} · Ende {Datum} · {n} Module".
  // Ende: Kohorte, sonst Ende des letzten geplanten Moduls; Fehlendes weglassen.
  // Gezählt werden Module mit Überzeile "Modul …", nicht der Abschluss.
  const anzahl = modulListe.filter((m) => m.ueberzeile.startsWith("Modul")).length;
  const ende = kohorte?.ende ?? modulListe.findLast((m) => m.bis)?.bis ?? null;
  const kopfZeile = [
    kohorte ? `Start ${datumPunkt(kohorte.start)}` : null,
    ende ? `Ende ${datumPunkt(ende)}` : null,
    anzahl ? `${anzahl} ${anzahl === 1 ? "Modul" : "Module"}` : null,
  ].filter(Boolean);

  return (
    <div data-breit className="flex flex-col gap-10 text-ink">
      {simuliert && (
        <p className="inline-flex items-center gap-2 self-start rounded-full bg-brand-tint px-3 py-1 text-[16px]">
          <FlaskConical className="size-4 shrink-0 text-brand" aria-hidden="true" />
          Testansicht: simulierte Zeit {datumKurz(heute)}, {jetzt.slice(11, 16)} Uhr
        </p>
      )}

      <section className="flex flex-col gap-1">
        <ProgrammZeile name="Dein Programm" />
        <Titel>{learner.programmeName}</Titel>
        {kopfZeile.length > 0 && <span className="text-[16px]">{kopfZeile.join(" · ")}</span>}
      </section>

      <DieseWoche themen={themenDieserWoche(wegModule.flatMap((m) => m.wochen), heute)} />

      {wegModule.length > 0 ? (
        <WegListe module={wegModule} startId={startId} inhalteOffen={inhalteOffen} />
      ) : (
        <LeerHinweis>Noch keine Module</LeerHinweis>
      )}

      <MitWemDuLernst kohortenName={learner.cohortName} mitglieder={mitglieder} trainer={[...trainer.values()]} chat={chatKarte} />
    </div>
  );
}
