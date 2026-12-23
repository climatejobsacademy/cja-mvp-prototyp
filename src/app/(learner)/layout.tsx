import { KohortenChat } from "@/components/chat/kohorten-chat";
import { LernhilfenProvider } from "@/components/lernhilfen/chat-hinweis-kontext";
import { AppNav } from "@/components/nav/app-nav";
import { chatSichtbar } from "@/lib/queries/kohorten-chat";
import { getEigenesFoto, requireCurrentLearner } from "@/lib/queries/session";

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
  // Der Chat steht im Kopf (SR-107), Prüfungstrainer und Sprachtrainer auf Home (SR-109).
  const [chat, fotoUrl] = await Promise.all([chatSichtbar(learner.cohortId), getEigenesFoto(learner.fotoPfad)]);

  return (
    <LernhilfenProvider chat={chat}>
      {/* Fokus-Seiten der Lektion (data-fokus, Lektionslayout 08.12.2026): ohne App-Kopf, der Chat steht dort im Kopf des Fokus-Rahmens. */}
      <div className="group/lernen flex min-h-full flex-1 flex-col">
        {/* Beim Drucken (Sprachtrainer-Liste SR-101, Auftragsakte SR-90) keine Navigation. */}
        <div className="contents print:hidden group-has-[[data-fokus]]/lernen:hidden">
        <AppNav
          name={learner.name}
          rufname={learner.rufname}
          fotoUrl={fotoUrl}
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
        <div className="mx-auto w-full max-w-3xl flex-1 px-4 pt-5 pb-8 has-[[data-breit]]:max-w-[1120px] md:py-10 md:pb-16 md:has-[[data-breit]]:px-10 has-[[data-fokus-rahmen]]:max-w-none has-[[data-fokus-rahmen]]:p-0 md:has-[[data-fokus-rahmen]]:p-0">
          {children}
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
