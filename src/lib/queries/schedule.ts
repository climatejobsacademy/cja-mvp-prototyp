import { plusTage } from "@/lib/date";
import { lektionTitel } from "@/lib/lektion-titel";
import { youtubeId } from "@/lib/youtube";
import { createClient } from "@/lib/supabase/server";
import type { MeinPraxistag } from "@/lib/praxistag-sicht";
import { getMeinePraxistage } from "./meine-praxistage";
import type { ContentType, SonderterminArt, UnitProgressStatus } from "@/lib/database.types";

export type FeldEintrag = {
  kind: "feld";
  scheduleEntryId: string;
  fieldJobId: string;
  titel: string;
  beschreibung: string | null;
  bildOderIcon: string | null;
  /** Freitext-Ort des Field Jobs (z. B. Betrieb); im Prototyp oft leer. */
  standort: string | null;
  /** Uhrzeit des Praxistags (0026, SR-13); beide null = ganztägig ohne Uhrzeit */
  start: string | null;
  ende: string | null;
  status: "geplant" | "durchgeführt";
  /** Begleitende Person (field_job.instructor_id, SR-78), sonst null */
  trainerId: string | null;
  /** Zweite begleitende Person (field_job.zweit_trainer_id, SR-78, 0071), sonst null */
  zweitTrainerId: string | null;
  /** Phase im Praxisflow (0058) und Ergebnis beim Abschluss (SR-93) */
  phase: string;
  ergebnis: string | null;
  /** Labortag (SR-94, field_job_type.ablauf = labor): kein Praxisflow, nur Unterlagen */
  labor: boolean;
};

export type TheorieEintrag = {
  kind: "theorie";
  scheduleEntryId: string;
  lessonId: string | null;
  art: "live" | "asynchron";
  /** Lektionstitel ohne Klammer, wenn thema gesetzt ist (SR-13, 0029) */
  titel: string;
  /** Thema der Lektion (lesson.thema), sonst null */
  thema: string | null;
  /** Selbstlern-Lektion: zugehörige Live-Lektion (lesson.live_lektion_id, 0029), sonst null */
  liveLektionId: string | null;
  contentType: ContentType | "kurs";
  unitProgressStatus: UnitProgressStatus | null;
  /** Lektion hat Unterlagen (lesson_resource, sichtbar laut RLS; SR-68, ergänzt 26.11.2026) */
  hatUnterlagen: boolean;
  liveSession: {
    /** live_session.id (Stundenplan: bestätigte Anwesenheit) */
    id: string;
    datum: string;
    start: string;
    ende: string;
    joinLink: string | null;
    /** Trainer:in des Termins (live_session.trainer_id, SR-78), sonst null */
    trainerId: string | null;
  } | null;
};

/** Prüfung, Feiertag, Puffertag oder Veranstaltung der Kohorte (0087) */
export type SonderEintrag = {
  id: string;
  art: SonderterminArt;
  titel: string;
  thema: string | null;
  /** beide null = ganztägig */
  start: string | null;
  ende: string | null;
  ort: string | null;
};

export type TagesAgenda = {
  datum: string;
  istPraxistag: boolean;
  feld: FeldEintrag[];
  theorie: TheorieEintrag[];
  /** Sondertermine der Kohorte (0087), nach Uhrzeit, ganztägige zuerst */
  sonder: SonderEintrag[];
  /** Praxistag der Kohorte an diesem Tag (0109), auch ohne Auftrag; sonst null */
  praxistag?: MeinPraxistag | null;
};

/**
 * Lädt die Tagesagenda für ein Datum: getrennt nach Praxistag-Einträgen (art
 * = feld, führen in den Praxistag-Flow) und Theorietag-Einträgen (art = live
 * / asynchron, chronologisch, mit Format-Icon + Status je docs/
 * design-specifications.md Abschnitt 2.2).
 */
export async function getTagesAgenda(
  organisationId: string,
  cohortId: string,
  enrolmentId: string,
  learnerId: string,
  datum: string
): Promise<TagesAgenda> {
  const [tag] = await getAgendaZeitraum(organisationId, cohortId, enrolmentId, learnerId, datum, datum);
  return tag;
}

/**
 * Wie getTagesAgenda, aber für jeden Tag von `von` bis `bis` (einschließlich)
 * in einem Durchgang -- gebündelte Abfragen statt einer Runde je Tag
 * (Stundenplan v2: Woche und Monat).
 *
 * Je Tag auch der Praxistag der Kohorte (0109), damit ein Praxistag mit
 * Zuweisung (SR-121) ohne Auftrag im Plan steht.
 */
export async function getAgendaZeitraum(
  organisationId: string,
  cohortId: string,
  enrolmentId: string,
  learnerId: string,
  von: string,
  bis: string
): Promise<TagesAgenda[]> {
  const supabase = await createClient();
  const praxistageLaden = getMeinePraxistage(von, bis);

  // Kein Filter auf den Betrieb (Geschäftsführung 2026-10-20): Kohorten-Termine hängen
  // am Betrieb der Kohorte, Team-Testkonten sind in einem eigenen Betrieb
  // eingeschrieben. Sichtbar ist ohnehin nur der eigene Plan (RLS
  // schedule_entry_learner_select: eigene Kohorte oder Einschreibung).
  const { data: entries } = await supabase
    .from("schedule_entry")
    .select("id, datum, art, reihenfolge, cohort_id, enrolment_id, course_id, lesson_id, live_session_id, field_job_id")
    .gte("datum", von)
    .lte("datum", bis)
    .or(`cohort_id.eq.${cohortId},enrolment_id.eq.${enrolmentId}`)
    .order("datum", { ascending: true })
    .order("reihenfolge", { ascending: true });

  const rows = entries ?? [];

  const feldEntries = rows.filter((r) => r.art === "feld" && r.field_job_id);
  const theorieEntries = rows.filter((r) => r.art !== "feld");

  // Ladezeit (Geschäftsführung 2026-10-21): Praxis- und Theorie-Zweig hängen nicht
  // voneinander ab und laufen gleichzeitig.
  const ladeFeld = async () => {
    const feld: (FeldEintrag & { datum: string })[] = [];
    if (feldEntries.length > 0) {
      const fieldJobIds = feldEntries.map((r) => r.field_job_id!) as string[];
      const { data: fieldJobs } = await supabase
        .from("field_job")
        .select("id, status, standort, start, ende, field_job_type_id, instructor_id, zweit_trainer_id, phase, praxisflow")
        .in("id", fieldJobIds);

      const typeIds = [...new Set((fieldJobs ?? []).map((j) => j.field_job_type_id))];
      const { data: fieldJobTypes } = await supabase
        .from("field_job_type")
        .select("id, titel, beschreibung, bild_oder_icon, ablauf")
        .in("id", typeIds.length > 0 ? typeIds : ["00000000-0000-0000-0000-000000000000"]);

      for (const entry of feldEntries) {
        const job = fieldJobs?.find((j) => j.id === entry.field_job_id);
        const type = fieldJobTypes?.find((t) => t.id === job?.field_job_type_id);
        if (job && type) {
          feld.push({
            datum: entry.datum,
            kind: "feld",
            scheduleEntryId: entry.id,
            fieldJobId: job.id,
            titel: type.titel,
            beschreibung: type.beschreibung,
            bildOderIcon: type.bild_oder_icon,
            standort: job.standort,
            start: job.start,
            ende: job.ende,
            status: job.status,
            trainerId: job.instructor_id,
            zweitTrainerId: job.zweit_trainer_id,
            phase: job.phase,
            ergebnis: job.praxisflow?.ergebnis ?? null,
            labor: type.ablauf === "labor",
          });
        }
      }
    }
    return feld;
  };
  const ladeTheorie = async () => {
    const theorie: (TheorieEintrag & { datum: string })[] = [];
    if (theorieEntries.length > 0) {
      const lessonIds = [...new Set(theorieEntries.map((r) => r.lesson_id).filter(Boolean))] as string[];
      const courseIds = [...new Set(theorieEntries.map((r) => r.course_id).filter(Boolean))] as string[];
      const liveSessionIds = [...new Set(theorieEntries.map((r) => r.live_session_id).filter(Boolean))] as string[];

      const [{ data: lessons }, { data: courses }, { data: liveSessions }] = await Promise.all([
        lessonIds.length
          ? supabase.from("lesson").select("id, name, thema, content_type, live_lektion_id").in("id", lessonIds)
          : Promise.resolve({
              data: [] as {
                id: string;
                name: string;
                thema: string | null;
                content_type: ContentType;
                live_lektion_id: string | null;
              }[],
            }),
        courseIds.length
          ? supabase.from("course").select("id, name").in("id", courseIds)
          : Promise.resolve({ data: [] as { id: string; name: string }[] }),
        liveSessionIds.length
          ? supabase
              .from("live_session")
              .select("id, lesson_id, course_id, datum, start, ende, join_link, trainer_id")
              .in("id", liveSessionIds)
          : Promise.resolve({
              data: [] as {
                id: string;
                lesson_id: string | null;
                course_id: string | null;
                datum: string;
                start: string;
                ende: string;
                join_link: string | null;
                trainer_id: string | null;
              }[],
            }),
      ]);

      // Live-Sessions können eigene lesson_id haben, die nicht auf dem
      // schedule_entry steht. Diese Lessons nachladen, falls noch nicht dabei.
      const liveSessionLessonIds = (liveSessions ?? [])
        .map((s) => s.lesson_id)
        .filter((id): id is string => !!id && !lessonIds.includes(id));
      // Live-Termine, die an einem Kurs statt an einer Lektion hängen: Kursnamen
      // nachladen, sonst stünde dort nur "Live-Termin" (Geschäftsführung 2026-10-17).
      const sessionCourseIds = [
        ...new Set(
          (liveSessions ?? [])
            .map((s) => s.course_id)
            .filter((id): id is string => !!id && !(courses ?? []).some((c) => c.id === id))
        ),
      ];
      const allLessonIdsForProgress = [...lessonIds, ...liveSessionLessonIds];
      // Ladezeit (Geschäftsführung 2026-10-21): die drei Nachlade-Abfragen gleichzeitig.
      const [{ data: extraLessons }, { data: extraCourses }, { data: progress }, { data: ressourcen }] = await Promise.all([
        liveSessionLessonIds.length > 0
          ? supabase.from("lesson").select("id, name, thema, content_type, live_lektion_id").in("id", liveSessionLessonIds)
          : Promise.resolve({ data: [] as NonNullable<typeof lessons> }),
        sessionCourseIds.length > 0
          ? supabase.from("course").select("id, name").in("id", sessionCourseIds)
          : Promise.resolve({ data: [] as { id: string; name: string }[] }),
        allLessonIdsForProgress.length > 0
          ? supabase
              .from("unit_progress")
              .select("lesson_id, status")
              .eq("learner_id", learnerId)
              .in("lesson_id", allLessonIdsForProgress)
          : Promise.resolve({ data: [] as { lesson_id: string; status: UnitProgressStatus }[] }),
        // Unterlagen je Lektion (SR-68): nur die Lektions-IDs, RLS wie auf der
        // Lektionsseite (fn_kann_lektion_lesen). Links zählen mit.
        allLessonIdsForProgress.length > 0
          ? supabase.from("lesson_resource").select("lesson_id, external_url").in("lesson_id", allLessonIdsForProgress)
          : Promise.resolve({ data: [] as { lesson_id: string; external_url: string | null }[] }),
      ]);
      // YouTube-Links zählen nicht als Unterlagen: sie erscheinen als Video
      // unter dem Inhalt, nicht im Abschnitt #unterlagen (SR-102).
      const mitUnterlagen = new Set((ressourcen ?? []).filter((r) => !youtubeId(r.external_url)).map((r) => r.lesson_id));
      const allLessons = [...(lessons ?? []), ...(extraLessons ?? [])];
      const allCourses = [...(courses ?? []), ...(extraCourses ?? [])];
      const progressByLesson = new Map<string, UnitProgressStatus>((progress ?? []).map((p) => [p.lesson_id, p.status]));

      for (const entry of theorieEntries) {
        if (entry.live_session_id) {
          const session = liveSessions?.find((s) => s.id === entry.live_session_id);
          if (!session) continue;
          const lesson = session.lesson_id ? allLessons.find((l) => l.id === session.lesson_id) : null;
          const course = session.course_id ? allCourses.find((c) => c.id === session.course_id) : null;
          const titel = lesson ? lektionTitel(lesson.name, lesson.thema) : null;
          theorie.push({
            datum: entry.datum,
            kind: "theorie",
            scheduleEntryId: entry.id,
            lessonId: lesson?.id ?? null,
            art: "live",
            titel: titel?.titel ?? course?.name ?? "Live-Termin",
            thema: titel?.thema ?? null,
            liveLektionId: null,
            contentType: "live",
            unitProgressStatus: lesson ? progressByLesson.get(lesson.id) ?? "offen" : null,
            hatUnterlagen: lesson ? mitUnterlagen.has(lesson.id) : false,
            liveSession: {
              id: session.id,
              datum: session.datum,
              start: session.start,
              ende: session.ende,
              joinLink: session.join_link,
              trainerId: session.trainer_id,
            },
          });
        } else if (entry.lesson_id) {
          const lesson = allLessons.find((l) => l.id === entry.lesson_id);
          if (!lesson) continue;
          const titel = lektionTitel(lesson.name, lesson.thema);
          theorie.push({
            datum: entry.datum,
            kind: "theorie",
            scheduleEntryId: entry.id,
            lessonId: lesson.id,
            art: "asynchron",
            titel: titel.titel,
            thema: titel.thema,
            liveLektionId: lesson.live_lektion_id,
            contentType: lesson.content_type,
            unitProgressStatus: progressByLesson.get(lesson.id) ?? "offen",
            hatUnterlagen: mitUnterlagen.has(lesson.id),
            liveSession: null,
          });
        } else if (entry.course_id) {
          const course = courses?.find((c) => c.id === entry.course_id);
          if (!course) continue;
          theorie.push({
            datum: entry.datum,
            kind: "theorie",
            scheduleEntryId: entry.id,
            lessonId: null,
            art: "asynchron",
            titel: course.name,
            thema: null,
            liveLektionId: null,
            contentType: "kurs",
            unitProgressStatus: null,
            hatUnterlagen: false,
            liveSession: null,
          });
        }
      }
    }
    return theorie;
  };
  // Sondertermine der Kohorte (0087, RLS sondertermin_learner_select)
  const ladeSonder = async () => {
    const { data } = await supabase
      .from("sondertermin")
      .select("id, datum, art, titel, thema, start, ende, ort")
      .eq("cohort_id", cohortId)
      .gte("datum", von)
      .lte("datum", bis)
      .order("datum", { ascending: true })
      .order("start", { ascending: true, nullsFirst: true });
    return data ?? [];
  };
  const [feld, theorie, sonder, praxistage] = await Promise.all([ladeFeld(), ladeTheorie(), ladeSonder(), praxistageLaden]);

  const ohneDatum = <T extends { datum: string }>(eintrag: T): Omit<T, "datum"> => {
    const kopie: Partial<T> = { ...eintrag };
    delete kopie.datum;
    return kopie as Omit<T, "datum">;
  };
  const tage: TagesAgenda[] = [];
  for (let d = von; d <= bis; d = plusTage(d, 1)) {
    const tagFeld = feld.filter((e) => e.datum === d).map(ohneDatum);
    const praxistag = praxistage.find((p) => p.datum === d) ?? null;
    tage.push({
      datum: d,
      // Ein Praxistag mit Zuweisung zählt auch ohne Auftrag (SR-120).
      istPraxistag: tagFeld.length > 0 || !!praxistag?.zuweisung,
      feld: tagFeld,
      theorie: theorie.filter((e) => e.datum === d).map(ohneDatum),
      sonder: sonder.filter((e) => e.datum === d).map(ohneDatum),
      praxistag,
    });
  }
  return tage;
}

export type NaechsterTermin = {
  datum: string;
  art: "live" | "asynchron" | "feld";
  /** Startzeit HH:MM:SS, nur bei Live-Terminen vorhanden. */
  start: string | null;
};

/**
 * Nächster Stundenplan-Eintrag nach `nachDatum` (Home, Leer-Variante
 * "Heute"). Uhrzeit nur, wenn der Eintrag eine Live-Session ist -- andere
 * Einträge haben kein Zeitfeld. Ein Praxistag mit Zuweisung zählt auch ohne
 * Eintrag, mit seiner Uhrzeit.
 */
export async function getNaechsterTermin(
  organisationId: string,
  cohortId: string,
  enrolmentId: string,
  nachDatum: string
): Promise<NaechsterTermin | null> {
  const supabase = await createClient();

  // Beide hängen nur am Datum und laufen gleichzeitig (Ladezeit, 23.12.2026).
  const praxistageLaden = getMeinePraxistage(plusTage(nachDatum, 1), plusTage(nachDatum, 42));
  const { data: entry } = await supabase
    .from("schedule_entry")
    .select("datum, art, live_session_id")
    .gt("datum", nachDatum)
    .or(`cohort_id.eq.${cohortId},enrolment_id.eq.${enrolmentId}`)
    .order("datum", { ascending: true })
    .order("reihenfolge", { ascending: true })
    .limit(1)
    .maybeSingle();

  // Praxistag mit Zuweisung (SR-120/121) ist ein fester Termin, auch bevor
  // ein Auftrag zugewiesen ist; der nächste innerhalb von 6 Wochen.
  const praxistag = (await praxistageLaden).find((p) => p.zuweisung);
  if (praxistag && (!entry || praxistag.datum <= entry.datum)) {
    return { datum: praxistag.datum, art: "feld", start: praxistag.start };
  }
  if (!entry) return null;

  let start: string | null = null;
  if (entry.live_session_id) {
    const { data: session } = await supabase
      .from("live_session")
      .select("start")
      .eq("id", entry.live_session_id)
      .maybeSingle();
    start = session?.start ?? null;
  }

  return { datum: entry.datum, art: entry.art, start };
}

