import { KohortenChat } from "@/components/chat/kohorten-chat";
import { LernhilfenProvider } from "@/components/lernhilfen/chat-hinweis-kontext";
import { LernhilfenLeiste } from "@/components/lernhilfen/lernhilfen-leiste";
import { AppNav } from "@/components/nav/app-nav";
import { heuteInBerlin } from "@/lib/date";
import { chatSichtbar } from "@/lib/queries/kohorten-chat";
import { getUebungsModul } from "@/lib/queries/modul";
import { requireCurrentLearner } from "@/lib/queries/session";
import { fachspracheEinheitAn } from "@/lib/schalter";
import { sprachtrainerHref } from "@/lib/sprachtrainer";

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
  // Lernhilfen-Leiste (SR-107/108): „Wörter üben“ öffnet den Sprachtrainer des
  // aktuellen Moduls, nach Programmende des letzten; ohne geplantes Modul oder
  // bei ausgeschalteter Fachsprache entfällt der Knopf.
  const [chat, modul] = await Promise.all([
    chatSichtbar(learner.cohortId),
    fachspracheEinheitAn() ? getUebungsModul(learner.programmeId, learner.cohortId, heuteInBerlin()) : Promise.resolve(null),
  ]);

  return (
    <LernhilfenProvider>
      {/* Fokus-Seiten der Lektion (data-fokus, Lektionslayout 08.12.2026): ohne App-Kopf und Lernhilfen-Leiste. */}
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
        />
        </div>
        {/* Handoff 2a: Inhalt max-w-3xl, mobil px-4 pt-5 pb-8, Desktop py-10 pb-16.
            Seiten mit data-breit (Home, Kompetenzen, Stundenplan, Programm) bekommen
            1120 px und 40 px Seitenrand wie der Kopf -- Entscheidung Geschäftsführung 2026-10-13
            nach Vergleich 1080/1120/1200/1280. */}
        <div className="mx-auto w-full max-w-3xl flex-1 px-4 pt-5 pb-8 has-[[data-breit]]:max-w-[1120px] md:py-10 md:pb-16 md:has-[[data-breit]]:px-10">
          {children}
        </div>
        <div className="contents print:hidden group-has-[[data-fokus]]/lernen:hidden">
          <LernhilfenLeiste woerterHref={modul ? sprachtrainerHref(modul.id) : null} chat={chat} />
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
