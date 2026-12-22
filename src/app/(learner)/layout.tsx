import { KohortenChat } from "@/components/chat/kohorten-chat";
import { LernhilfenProvider } from "@/components/lernhilfen/chat-hinweis-kontext";
import { PruefungstrainerKnopf } from "@/components/lernhilfen/pruefungstrainer-knopf";
import { AppNav } from "@/components/nav/app-nav";
import { heuteInBerlin } from "@/lib/date";
import { chatSichtbar } from "@/lib/queries/kohorten-chat";
import { getPruefungstrainerAb } from "@/lib/queries/pruefungstrainer";
import { requireCurrentLearner } from "@/lib/queries/session";
import { pruefungstrainerFreigeschaltet } from "@/lib/pruefungstrainer";

export default async function LearnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Stellt sicher, dass jede Route unter (learner) eine Person mit aktiver
  // Einschreibung voraussetzt, bevor irgendeine Seite rendert.
  const learner = await requireCurrentLearner();
  // Kohorten-Chat (SR-83): nur, wenn er für die Kohorte freigeschaltet ist
  // (cohort.chat_aktiv) und die Person ihn lesen darf -- gleiche Regel wie die Policy.
  // Der Chat steht im Kopf (SR-107, 22.12.2026). Der Prüfungstrainer-Knopf bleibt,
  // bis der Prüfungstrainer auf Home steht (SR-118); er erscheint ab dem
  // Prüfungstrainer-Datum der Kohorte, auch ohne Fragen (dann Hinweis auf der Seite).
  const [chat, pruefungstrainerAb] = await Promise.all([chatSichtbar(learner.cohortId), getPruefungstrainerAb(learner.cohortId)]);
  const pruefungstrainer = pruefungstrainerFreigeschaltet(pruefungstrainerAb, heuteInBerlin());

  return (
    <LernhilfenProvider>
      {/* Fokus-Seiten der Lektion (data-fokus, Lektionslayout 08.12.2026): ohne App-Kopf und Prüfungstrainer-Knopf. */}
      <div className="group/lernen flex min-h-full flex-1 flex-col">
        {/* Beim Drucken (Sprachtrainer-Liste SR-101, Auftragsakte SR-90) keine Navigation. */}
        <div className="contents print:hidden group-has-[[data-fokus]]/lernen:hidden">
        <AppNav
          name={learner.name}
          rufname={learner.rufname}
          fotoUrl={learner.fotoUrl}
          email={learner.email}
          programmeName={learner.programmeName}
          cohortName={learner.cohortName}
          organisationLogo={learner.organisationLogo}
          chat={chat}
        />
        </div>
        {/* Handoff 2a: Inhalt max-w-3xl, mobil px-4 pt-5 pb-8, Desktop py-10 pb-16.
            Seiten mit data-breit (Home, Kompetenzen, Stundenplan, Programm, Übersicht der Selbstlern-Lektion) bekommen
            1120 px und 40 px Seitenrand wie der Kopf -- Entscheidung Geschäftsführung 2026-10-13
            nach Vergleich 1080/1120/1200/1280. */}
        {/* Der Fokus-Rahmen (data-fokus-rahmen) geht bis zum Rand und setzt seine Abstände selbst. */}
        {/* Unten Platz für den Prüfungstrainer-Knopf (10.12.2026): mobil 96 px über der Navigation, Desktop 120 px. */}
        <div className="mx-auto w-full max-w-3xl flex-1 px-4 pt-5 pb-24 has-[[data-breit]]:max-w-[1120px] md:py-10 md:pb-[120px] md:has-[[data-breit]]:px-10 has-[[data-fokus-rahmen]]:max-w-none has-[[data-fokus-rahmen]]:p-0 md:has-[[data-fokus-rahmen]]:p-0">
          {children}
        </div>
        <div className="contents print:hidden group-has-[[data-fokus]]/lernen:hidden">
          {pruefungstrainer && <PruefungstrainerKnopf />}
        </div>
        {chat && (
          <div className="print:hidden">
            <KohortenChat vorname={learner.rufname} />
          </div>
        )}
      </div>
    </LernhilfenProvider>
  );
}
