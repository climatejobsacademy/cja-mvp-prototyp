import Link from "next/link";
import { LeerHinweis } from "@/components/leer-hinweis";
import { notFound } from "next/navigation";
import { preload } from "react-dom";
import { ArrowLeft, Video } from "lucide-react";

import { Titel } from "@/components/lernen/text";
import { ModulZeichen } from "@/components/modul-zeichen";
import { UnitProgressBadge } from "@/components/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { heuteInBerlin, jetztInBerlin } from "@/lib/date";
import { cn } from "@/lib/utils";
import { zurueckZu, type ZurueckZiel } from "@/lib/zurueck";
import { requireCurrentLearner } from "@/lib/queries/session";
import { getKompetenzFortschritt } from "@/lib/queries/competencies";
import { getLessonDetail } from "@/lib/queries/content";
import { getFestigenUeberblick } from "@/lib/queries/festigen";
import { getHeutigeKompetenzen } from "@/lib/queries/home";
import { getLektionThread } from "@/lib/queries/lektion-thread";
import { MarkierterText, VokabelBereich, VokabelPlatz } from "@/components/fachsprache/vokabel-bereich";
import { getVokabelnFuerLektion } from "@/lib/queries/fachsprache";
import { youtubeId } from "@/lib/youtube";
import { getLessonMaterialien } from "@/lib/queries/materialien";
import { getPruefungStand } from "@/lib/queries/pruefung";
import { getLektionAb, getPruefungstrainerAb } from "@/lib/queries/pruefungstrainer";
import { trainerVerweisHref } from "@/lib/pruefungstrainer";
import { getUebungen } from "@/lib/queries/uebung";
import { getMeineTrainer } from "@/lib/queries/trainer";
import { begonnenSetzen } from "@/lib/lektion-begonnen";
import { lernkursLaden } from "@/lib/elephant-paket";
import { schrittBilder } from "@/lib/lernkurs";
import { NATIVE_SELBSTLERNEN } from "@/lib/schalter";

import { BegonnenMarker } from "./begonnen-marker";
import { LektionThread } from "./lektion-thread";
import { MarkCompleteButton } from "./mark-complete-button";
import { MaterialienListe } from "./materialien-liste";
import { VideoAbschnitt } from "./video-abschnitt";
import { NativeLektion } from "./native-lektion";
import { PruefungAbschnitt } from "./pruefung-abschnitt";
import { UebungenAbschnitt } from "./uebungen-abschnitt";
import { ScormPlayer } from "./scorm-player";
import { TerminKarte } from "./termin-karte";
import { FestigenKarte } from "./festigen-karte";
import { baueLektionLayout, mitNeuemLayout } from "./lektion-daten";
import { LektionUebersicht } from "./lektion-uebersicht";

// Lektionsseite wie demo (Entscheidungen Geschäftsführung 2026-10-11/12): Typ als Pill
// (Live ohne Pill -- das Kamera-Symbol steht in der Termin-Karte), groß das
// Thema, klein das Modul (aus der Modul-Ebene), bei Live der Termin der
// eigenen Kohorte als Anker-Karte mit "Beitreten", "Wissen festigen" und
// Trainer:in (SR-15, SR-78), darunter Materialien (SR-68) und Fragen-Thread
// (SR-74). Selbstlernen nativ statt im SCORM-Player (SR-85).
const TYP_LABEL: Record<string, string> = { live: "Live-Unterricht", scorm: "Selbstlern-Lektion" };
const TYP_PILL: Record<string, string> = { live: "bg-brand-tint text-brand", scorm: "bg-self-tint text-self" };

/**
 * Zurück-Link je nach Herkunft: aus dem Stundenplan zurück zum selben Tag,
 * von Home zurück nach Home, sonst (Reiter Programm, Direktaufruf) zum Programm.
 * Gemeinsamer Helfer wie Praxisauftrag und Fachsprache (src/lib/zurueck.ts).
 */
function zurueckZiel(von?: string, datum?: string): ZurueckZiel {
  if (von === "stundenplan") return zurueckZu("stundenplan", datum);
  return zurueckZu(von === "home" ? "home" : "programm");
}

export default async function LessonPage({
  params,
  searchParams,
}: {
  params: Promise<{ lessonId: string }>;
  searchParams: Promise<{ von?: string; datum?: string; ansicht?: string }>;
}) {
  const { lessonId } = await params;
  const { von, datum, ansicht } = await searchParams;
  const zurueck = zurueckZiel(von, datum);
  const learner = await requireCurrentLearner();
  // Wartet auf nichts anderes, startet deshalb zuerst (Ladezeit, 23.12.2026).
  const vokabelnLaden = getVokabelnFuerLektion(lessonId);
  // Den Fehler meldet das await weiter unten; hier kein zweites Mal, falls die Seite vorher endet.
  vokabelnLaden.catch(() => {});
  const [lesson, materialien] = await Promise.all([
    getLessonDetail(lessonId, learner.personId, { cohortId: learner.cohortId, enrolmentId: learner.enrolmentId }),
    getLessonMaterialien(lessonId),
  ]);
  // YouTube-Links (SR-102) erscheinen als Video unter dem Inhalt, nicht in „Unterlagen“.
  const videos = materialien.flatMap((m) => (m.art === "link" && youtubeId(m.url) ? [{ id: m.id, titel: m.titel, url: m.url }] : []));
  const unterlagen = materialien.filter((m) => !(m.art === "link" && youtubeId(m.url)));

  if (!lesson) notFound();

  // Neues Lektionslayout (Entscheidungen 08.12.2026): Selbstlern-Lektionen ohne
  // SCORM-Paket (ab Modul IV). Ohne Fragen-Thread; den gibt es nur noch bei
  // den alten Lektionen.
  if (mitNeuemLayout(lesson)) {
    const daten = await baueLektionLayout(lesson, materialien);
    // Vokabelklick (SR-24 Ergänzung F): Fachwörter in Lektionstitel und Teilschritten.
    const [uebersichtVokabeln, trainerAb, lektionAb] = await Promise.all([
      vokabelnLaden,
      getPruefungstrainerAb(learner.cohortId),
      getLektionAb(lesson.id, learner),
    ]);
    const trainerHref = trainerVerweisHref(trainerAb, lektionAb, heuteInBerlin());
    return (
      <>
        {begonnenSetzen(lesson.contentType, lesson.status) && <BegonnenMarker lessonId={lesson.id} />}
        <VokabelBereich vokabeln={uebersichtVokabeln} ort="lektion">
          <LektionUebersicht daten={daten} zurueck={zurueck} pruefungstrainerHref={trainerHref} />
        </VokabelBereich>
      </>
    );
  }

  // Fragen-Thread (SR-74): null bei chat_aktiv aus oder
  // ohne Leserecht, dann wird nichts angezeigt.
  const thread = await getLektionThread(lesson.id, lesson.chatAktiv, learner);

  // "Live mit …" (SR-78): Trainer:in des eigenen Termins, Name und Foto aus fn_meine_trainer().
  const trainerId = lesson.liveSession?.trainerId ?? null;
  const trainer = trainerId ? ((await getMeineTrainer()).get(trainerId) ?? null) : null;
  // Karte „Wissen festigen“ (Produkt-Lead 09.12.2026): Inhalt und eigener Stand der Selbstlern-Lektion.
  const festigen = lesson.contentType === "live" && lesson.festigen ? await getFestigenUeberblick(lesson.festigen.id, learner.personId) : null;

  // "Stärkt"-Pills wie auf Home (Geschäftsführung 2026-10-20): Kompetenzen über
  // content_competency_mapping, in Lehrplan-Reihenfolge. Ohne Zuordnung leer.
  const staerkt =
    lesson.contentType === "live"
      ? await (async () => {
          const [{ proLektion }, alle] = await Promise.all([
            getHeutigeKompetenzen([lesson.id], []),
            getKompetenzFortschritt(learner.personId, learner.programmeId),
          ]);
          const ids = new Set(proLektion.get(lesson.id) ?? []);
          return alle.filter((k) => ids.has(k.id)).map((k) => ({ id: k.id, name: k.name }));
        })()
      : [];

  const done = lesson.status === "abgeschlossen";
  // Prüfungsfragen (SR-105): Selbstlern-Lektionen mit Fragenpool schließen nur
  // über die Prüfung ab, ohne Knopf „Als abgeschlossen markieren“.
  const pruefung = lesson.contentType === "live" ? null : await getPruefungStand(lesson.id, learner.personId);
  // SR-118: Verweis nach jedem Abschlusstest, sobald der Prüfungstrainer für die Kohorte
  // freigeschaltet ist und die Lektion im Stundenplan dran war.
  const pruefungstrainerHref = pruefung
    ? trainerVerweisHref(...(await Promise.all([getPruefungstrainerAb(learner.cohortId), getLektionAb(lesson.id, learner)])), heuteInBerlin())
    : null;
  // Übungen (SR-114/115): nur in Selbstlern-Lektionen; zählen nicht für den Abschluss.
  const uebungen = lesson.contentType === "live" ? [] : await getUebungen(lesson.id);
  // Herkunft (Stundenplan/Home) an die verknüpfte Lektion weitergeben.
  const herkunft = new URLSearchParams({ ...(von ? { von } : {}), ...(datum ? { datum } : {}) }).toString();
  const lektionHref = (id: string) => `/content/${id}${herkunft ? `?${herkunft}` : ""}`;

  // Native Selbstlern-Ansicht (SR-85): nur das eigene Paket der Lektion,
  // gelesen über die mit der Session signierte URL (RLS). Kein
  // Elephant-Paket, Lesefehler, Schalter aus oder ?ansicht=scorm -> wie
  // bisher der SCORM-Player.
  const nativKurs =
    NATIVE_SELBSTLERNEN && lesson.contentType === "scorm" && lesson.scorm && ansicht !== "scorm"
      ? await lernkursLaden(lesson.scorm.speicherPfad, lesson.scorm.zipSignedUrl)
      : null;
  // Vokabelklick (SR-24): Fachwörter des Moduls, nur für die native Ansicht.
  // Auch für Live- und Material-Lektionen: der Lektionstitel zeigt Fachwörter (SR-24 Ergänzung F).
  const vokabeln = await vokabelnLaden;
  if (nativKurs) {
    // Der Browser fragt die ersten Bilder schon aus dem Seitenkopf an.
    const ersteBilder = nativKurs.kapitel.flatMap((k) => k.schritte).slice(0, 2).flatMap(schrittBilder).slice(0, 4);
    for (const pfad of ersteBilder) preload(`/content/${lesson.id}/medium?pfad=${encodeURIComponent(pfad)}`, { as: "image" });
  }

  return (
    <div className="flex flex-col gap-4">
      <Link
        href={zurueck.href}
        className="flex min-h-11 w-fit items-center gap-1 text-[16px] font-semibold underline-offset-4 hover:underline"
      >
        <ArrowLeft className="size-4" /> {zurueck.label}
      </Link>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          {/* Typ als Pill in der Typfarbe; Live ohne Pill (Symbol in der Termin-Karte). */}
          {TYP_LABEL[lesson.contentType] && lesson.contentType !== "live" && (
            <p className={cn("self-start rounded-full px-2.5 py-0.5 text-[16px] font-semibold", TYP_PILL[lesson.contentType])}>
              {TYP_LABEL[lesson.contentType]}
            </p>
          )}
          {lesson.modul && <ModulZeichen ueberzeile={lesson.modul.ueberzeile} name={lesson.modul.name} />}
        </div>
        <VokabelBereich vokabeln={vokabeln} ort="lektion">
          <VokabelPlatz>
            <div className="flex flex-wrap items-center gap-3">
              {/* Groß das Thema (lesson.thema, 0029), sonst der Titel. */}
              <Titel>
                <MarkierterText text={lesson.thema ?? lesson.name} />
              </Titel>
              <UnitProgressBadge status={lesson.status} />
            </div>
          </VokabelPlatz>
        </VokabelBereich>
        {/* Selbstlern-Lektion: zugehöriger Live-Unterricht (SR-15, 0029). */}
        {lesson.liveLektion && (
          <Link
            href={lektionHref(lesson.liveLektion.id)}
            className="flex min-h-11 w-fit items-center gap-1.5 text-[16px] underline-offset-4 hover:underline"
          >
            <Video className="size-4" aria-hidden="true" />
            Gehört zum Live-Unterricht: {lesson.liveLektion.titel}
          </Link>
        )}
      </div>

      {/* Unterlagen (SR-68, ergänzt 26.11.2026): bei allen Lektionsarten direkt
          unter dem Titel, damit "Herunterladen" ohne Scrollen sichtbar ist.
          Ohne Unterlagen kein Abschnitt (Material-Lektion: Hinweistext unten). */}
      {unterlagen.length > 0 && <MaterialienListe lessonId={lesson.id} materialien={unterlagen} />}

      {/* "begonnen" beim ersten Öffnen (SR-73, Datenlücke Nr. 9). */}
      {begonnenSetzen(lesson.contentType, lesson.status) && <BegonnenMarker lessonId={lesson.id} />}

      {lesson.contentType === "scorm" && nativKurs && (
        // Kein Umschalt-Link für Lernende (Geschäftsführung 2026-10-17); das Team erreicht
        // den SCORM-Player zum Vergleich über ?ansicht=scorm.
        <NativeLektion lessonId={lesson.id} kurs={nativKurs} done={done} gespeichert={lesson.lernStand} vokabeln={vokabeln} mitPruefung={!!pruefung} />
      )}

      {lesson.contentType === "scorm" && !nativKurs && (lesson.scorm || !pruefung) && (
        <Card>
          <CardContent className="flex flex-col gap-3">
            {lesson.scorm ? (
              <ScormPlayer
                lessonId={lesson.id}
                entryPointPfad={lesson.scorm.entryPointPfad}
                zipSignedUrl={lesson.scorm.zipSignedUrl}
                done={done}
              />
            ) : (
              <LeerHinweis>Noch kein Inhalt</LeerHinweis>
            )}
          </CardContent>
        </Card>
      )}

      {lesson.contentType === "live" && (
        // Anker der Seite wie die Fokus-Karte auf Home (Geschäftsführung 2026-10-12) mit
        // „Beitreten“; darunter die Selbstlern-Lektion als eigene Karte (Produkt-Lead 09.12.2026).
        <>
          <TerminKarte termin={lesson.liveSession} heute={heuteInBerlin()} jetzt={jetztInBerlin()} trainer={trainer} staerkt={staerkt} />
          {lesson.festigen && festigen && (
            <FestigenKarte href={lektionHref(lesson.festigen.id)} titel={lesson.festigen.titel} ueberblick={festigen} />
          )}
        </>
      )}

      {lesson.contentType === "repository" && (
        <div className="flex flex-col gap-4">
          {unterlagen.length === 0 && videos.length === 0 && !pruefung && (
            <LeerHinweis>Noch keine Unterlagen</LeerHinweis>
          )}
          {!pruefung && <MarkCompleteButton lessonId={lesson.id} done={done} />}
        </div>
      )}

      {/* YouTube-Videos der Lektion (SR-102): unter dem Inhalt, Zwei-Klick. */}
      <VideoAbschnitt videos={videos} />

      {/* Übungen (SR-114/115): nach Inhalt und Videos, vor den Prüfungsfragen. */}
      <UebungenAbschnitt uebungen={uebungen} />

      {/* Prüfungsfragen (SR-105): nach Inhalt und Videos, als Abschluss der Lektion. */}
      {pruefung && <PruefungAbschnitt lessonId={lesson.id} stand={pruefung} pruefungstrainerHref={pruefungstrainerHref} />}

      {thread && <LektionThread lessonId={lesson.id} thread={thread} />}
    </div>
  );
}
