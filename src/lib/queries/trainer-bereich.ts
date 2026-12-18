// Bereich für Trainer:innen (SR-81, Paket G2): wer darf hinein, und welche
// Termine der eigenen Kohorten liegen an einem Tag. Gelesen wird nur über die
// Policies aus 0032 (Kohorten mit mindestens einem eigenen Termin, E3);
// Namen der Lernenden über fn_trainer_teilnehmende(), person bleibt zu.

import { cache } from "react";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { heuteInBerlin, plusTage } from "@/lib/date";
import { lektionTitel } from "@/lib/lektion-titel";
import { chatKohortenFuerTrainer } from "@/lib/queries/kohorten-chat";
import type { SelbstlernStand } from "@/lib/trainer-lernende";
import { type AktuelleAnwesenheit, type AnwesenheitStatus, type NachtragStand, nachtragOffen, trainerZugang, zumTerminEingeschrieben } from "@/lib/trainer-tag";

export type CurrentTrainer = { personId: string; name: string; rufname: string; email: string; istAdmin: boolean };

export const requireCurrentTrainer = cache(async (): Promise<CurrentTrainer> => {
  const supabase = await createClient();
  // Wie requireCurrentLearner: Token lokal prüfen statt Rundreise (getClaims).
  const { data: anmeldung } = await supabase.auth.getClaims();
  const userId = anmeldung?.claims.sub;
  if (!userId) redirect("/login");

  const [{ data: person }, { data: rollen }, { data: einschreibung }] = await Promise.all([
    supabase.from("person").select("id, name, rufname").eq("id", userId).maybeSingle(),
    supabase.from("role_assignment").select("rolle").eq("person_id", userId).in("rolle", ["trainer", "afcj_admin"]),
    // nur eigene Einschreibungen: Trainer:innen lesen per Policy auch die der Kohorte
    supabase.from("enrolment").select("id").eq("learner_id", userId).eq("status", "aktiv").limit(1),
  ]);
  if (!person) redirect("/login?error=kein-profil");

  const zugang = trainerZugang({
    // AfCJ admin nutzt den Trainer-Bereich mit (SR-67, 0105): Freigaben als Rückfall.
    istTrainer: (rollen ?? []).length > 0,
    hatAktiveEinschreibung: (einschreibung ?? []).length > 0,
  });
  if (!zugang.erlaubt) redirect(zugang.ziel);

  const email = anmeldung?.claims.email;
  return {
    personId: person.id,
    name: person.name,
    rufname: person.rufname,
    email: typeof email === "string" ? email : "",
    istAdmin: (rollen ?? []).some((r) => r.rolle === "afcj_admin"),
  };
});

export type Teilnehmende = {
  personId: string;
  name: string;
  anwesenheit: AktuelleAnwesenheit;
  /** Notiz der Trainer:innen (0098); Lernende sehen sie nicht. */
  notiz: string | null;
};

export type LiveTermin = {
  id: string;
  titel: string;
  thema: string | null;
  start: string;
  ende: string;
  kohorten: string[];
  /** live_session.trainer_id ist die eingeloggte Person */
  eigener: boolean;
  teilnehmende: Teilnehmende[];
  /** Live-Lektion des Termins; ohne sie (Begleitkurs) gibt es keine Unterlagen. */
  lessonId: string | null;
  unterlagen: TrainerUnterlage[];
  /** Chat in mindestens einer Kohorte des Termins an: Ankündigung möglich. */
  chatAktiv: boolean;
};

export type TrainerUnterlage = {
  id: string;
  titel: string;
  /** Im Ordner dieses Termins hochgeladen: Trainer:in darf entfernen (0097). */
  eigene: boolean;
};

export type PraxisTermin = {
  /** field_job_type_id + Uhrzeit */
  id: string;
  titel: string;
  start: string | null;
  ende: string | null;
  kohorten: string[];
  eigener: boolean;
  lernende: { personId: string; name: string; durchgefuehrt: boolean }[];
};

/** Eigener Praxistag (SR-120, 0107), auch ohne Auftrag; RLS liefert nur zugeordnete. */
export type EigenerPraxistag = {
  id: string;
  kohorte: string;
  start: string | null;
  ende: string | null;
  standort: string | null;
  labor: boolean;
  /** Modul mit Zuweisung aus dem Pool (SR-121) und kein Labortag */
  zuweisung: boolean;
};

export type TrainerTag = { live: LiveTermin[]; praxis: PraxisTermin[]; praxistage: EigenerPraxistag[] };

const nachZeit = <T extends { start: string | null; titel: string }>(a: T, b: T) =>
  (a.start ?? "").localeCompare(b.start ?? "") || a.titel.localeCompare(b.titel, "de");

type Client = Awaited<ReturnType<typeof createClient>>;

/** Unterlagen (Dateien) je Live-Lektion, sichtbar per RLS (0023, 0097). */
async function unterlagenLaden(supabase: Client, lessonIds: string[]): Promise<Map<string, { id: string; titel: string; pfad: string }[]>> {
  const jeLektion = new Map<string, { id: string; titel: string; pfad: string }[]>();
  if (!lessonIds.length) return jeLektion;
  const { data: ressourcen } = await supabase
    .from("lesson_resource")
    .select("id, lesson_id, titel, file_asset_id")
    .in("lesson_id", lessonIds)
    .eq("typ", "datei")
    .order("reihenfolge");
  const assetIds = (ressourcen ?? []).map((r) => r.file_asset_id).filter((x): x is string => !!x);
  const { data: assets } = assetIds.length
    ? await supabase.from("file_asset").select("id, storage_pfad").in("id", assetIds)
    : { data: [] as { id: string; storage_pfad: string }[] };
  const pfadVon = new Map((assets ?? []).map((a) => [a.id, a.storage_pfad]));
  for (const r of ressourcen ?? []) {
    const liste = jeLektion.get(r.lesson_id) ?? [];
    liste.push({ id: r.id, titel: r.titel, pfad: pfadVon.get(r.file_asset_id ?? "") ?? "" });
    jeLektion.set(r.lesson_id, liste);
  }
  return jeLektion;
}

export async function getTrainerTag(personId: string, datum: string): Promise<TrainerTag> {
  const supabase = await createClient();

  const [{ data: eintraege }, { data: teilnehmendeRoh }] = await Promise.all([
    supabase
      .from("schedule_entry")
      .select("art, cohort_id, enrolment_id, live_session_id, field_job_id")
      .eq("datum", datum)
      .in("art", ["live", "feld"]),
    supabase.rpc("fn_trainer_teilnehmende"),
  ]);
  const teilnehmende = teilnehmendeRoh ?? [];
  const zeilen = eintraege ?? [];
  const eingeschrieben = await einschreibeDaten(supabase, teilnehmende);

  const kohortenIds = [...new Set(teilnehmende.map((t) => t.cohort_id))];
  const { data: kohorten } = kohortenIds.length
    ? await supabase.from("cohort").select("id, name, chat_aktiv").in("id", kohortenIds)
    : { data: [] as { id: string; name: string; chat_aktiv: boolean }[] };
  const kohortenName = new Map((kohorten ?? []).map((k) => [k.id, k.name]));
  const kohorteVonEnrolment = new Map(teilnehmende.map((t) => [t.enrolment_id, t.cohort_id]));

  // ---------- Live ----------
  const liveZeilen = zeilen.filter((z) => z.live_session_id);
  const sessionIds = [...new Set(liveZeilen.map((z) => z.live_session_id as string))];
  const [{ data: sessions }, { data: anwesenheit }, { data: notizen }] = sessionIds.length
    ? await Promise.all([
        supabase.from("live_session").select("id, lesson_id, course_id, start, ende, trainer_id").in("id", sessionIds),
        supabase.from("attendance_aktuell").select("id, learner_id, live_session_id, status").in("live_session_id", sessionIds),
        supabase.from("anwesenheit_notiz").select("learner_id, live_session_id, text").in("live_session_id", sessionIds),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];

  const lessonIds = [...new Set((sessions ?? []).map((s) => s.lesson_id).filter((x): x is string => !!x))];
  const courseIds = [...new Set((sessions ?? []).map((s) => s.course_id).filter((x): x is string => !!x))];
  const [{ data: lessons }, { data: courses }, unterlagenJeLektion] = await Promise.all([
    lessonIds.length
      ? supabase.from("lesson").select("id, name, thema").in("id", lessonIds)
      : Promise.resolve({ data: [] as { id: string; name: string; thema: string | null }[] }),
    courseIds.length
      ? supabase.from("course").select("id, name").in("id", courseIds)
      : Promise.resolve({ data: [] as { id: string; name: string }[] }),
    unterlagenLaden(supabase, lessonIds),
  ]);
  const chatAn = new Set((kohorten ?? []).filter((k) => k.chat_aktiv).map((k) => k.id));

  const live: LiveTermin[] = (sessions ?? []).map((s) => {
    const zuSession = liveZeilen.filter((z) => z.live_session_id === s.id);
    const kohortenDesTermins = new Set(zuSession.map((z) => z.cohort_id).filter((x): x is string => !!x));
    const enrolmentsDesTermins = new Set(zuSession.map((z) => z.enrolment_id).filter((x): x is string => !!x));
    for (const e of enrolmentsDesTermins) {
      const k = kohorteVonEnrolment.get(e);
      if (k) kohortenDesTermins.add(k);
    }
    // Kohortenweiter Eintrag: alle der Kohorte; Eintrag je Einschreibung: nur diese Person.
    const personen = teilnehmende.filter(
      (t) =>
        (zuSession.some((z) => z.cohort_id === t.cohort_id) || enrolmentsDesTermins.has(t.enrolment_id)) &&
        zumTerminEingeschrieben(eingeschrieben.get(t.enrolment_id), datum)
    );
    const lesson = s.lesson_id ? (lessons ?? []).find((l) => l.id === s.lesson_id) : null;
    const titel = lesson ? lektionTitel(lesson.name, lesson.thema) : null;
    return {
      id: s.id,
      titel: titel?.titel ?? (courses ?? []).find((c) => c.id === s.course_id)?.name ?? "Live-Termin",
      thema: titel?.thema ?? null,
      start: s.start,
      ende: s.ende,
      kohorten: [...kohortenDesTermins].map((k) => kohortenName.get(k) ?? "").filter(Boolean),
      eigener: s.trainer_id === personId,
      lessonId: s.lesson_id,
      unterlagen: (unterlagenJeLektion.get(s.lesson_id ?? "") ?? []).map((u) => ({
        id: u.id,
        titel: u.titel,
        eigene: u.pfad.startsWith(`termin/${s.id}/`),
      })),
      chatAktiv: [...kohortenDesTermins].some((k) => chatAn.has(k)),
      teilnehmende: [...new Map(personen.map((p) => [p.person_id, p])).values()]
        .map((p) => {
          const a = (anwesenheit ?? []).find((x) => x.live_session_id === s.id && x.learner_id === p.person_id);
          return {
            personId: p.person_id,
            name: p.name,
            anwesenheit: a ? { id: a.id, status: a.status as AnwesenheitStatus } : null,
            notiz: (notizen ?? []).find((n) => n.live_session_id === s.id && n.learner_id === p.person_id)?.text ?? null,
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name, "de")),
    };
  });

  // ---------- Praxis ----------
  const feldZeilen = zeilen.filter((z) => z.field_job_id);
  const jobIds = feldZeilen.map((z) => z.field_job_id as string);
  const { data: jobs } = jobIds.length
    ? await supabase.from("field_job").select("id, learner_id, field_job_type_id, start, ende, status").in("id", jobIds)
    : { data: [] as { id: string; learner_id: string; field_job_type_id: string; start: string | null; ende: string | null; status: string }[] };
  // Eigene Praxistage: alle zugeordneten Trainer:innen sind gleichrangig (SR-78, 0104).
  const { data: eigeneZuordnung } = jobIds.length
    ? await supabase.from("field_job_trainer").select("field_job_id").eq("person_id", personId).in("field_job_id", jobIds)
    : { data: [] as { field_job_id: string }[] };
  const eigeneJobs = new Set((eigeneZuordnung ?? []).map((z) => z.field_job_id));
  const typIds = [...new Set((jobs ?? []).map((j) => j.field_job_type_id))];
  const { data: typen } = typIds.length
    ? await supabase.from("field_job_type").select("id, titel").in("id", typIds)
    : { data: [] as { id: string; titel: string }[] };

  const praxisMap = new Map<string, PraxisTermin>();
  for (const j of jobs ?? []) {
    const schluessel = `${j.field_job_type_id}|${j.start ?? ""}|${j.ende ?? ""}`;
    const enrolment = feldZeilen.find((z) => z.field_job_id === j.id)?.enrolment_id;
    const kohorte = enrolment ? kohorteVonEnrolment.get(enrolment) : undefined;
    const person = teilnehmende.find((t) => t.person_id === j.learner_id);
    const termin = praxisMap.get(schluessel) ?? {
      id: schluessel,
      titel: (typen ?? []).find((t) => t.id === j.field_job_type_id)?.titel ?? "Praxisauftrag",
      start: j.start,
      ende: j.ende,
      kohorten: [],
      eigener: false,
      lernende: [],
    };
    if (kohorte && !termin.kohorten.includes(kohortenName.get(kohorte) ?? "")) termin.kohorten.push(kohortenName.get(kohorte) ?? "");
    termin.eigener ||= eigeneJobs.has(j.id);
    termin.lernende.push({ personId: j.learner_id, name: person?.name ?? "Lernende:r", durchgefuehrt: j.status === "durchgeführt" });
    praxisMap.set(schluessel, termin);
  }
  const praxis = [...praxisMap.values()].map((p) => ({
    ...p,
    kohorten: p.kohorten.filter(Boolean),
    lernende: p.lernende.sort((a, b) => a.name.localeCompare(b.name, "de")),
  }));

  // ---------- Praxistage (SR-120, 0107) ----------
  const { data: tage } = await supabase
    .from("praxistag")
    .select("id, cohort_id, start, ende, standort, labor, modul_id")
    .eq("datum", datum);
  const modulIds = [...new Set((tage ?? []).map((t) => t.modul_id).filter((x): x is string => !!x))];
  const fehlendeKohorten = [...new Set((tage ?? []).map((t) => t.cohort_id).filter((k) => !kohortenName.has(k)))];
  const [{ data: module }, { data: weitereKohorten }] = await Promise.all([
    modulIds.length
      ? supabase.from("modul").select("id, praxis_zuweisung").in("id", modulIds)
      : Promise.resolve({ data: [] as { id: string; praxis_zuweisung: boolean }[] }),
    fehlendeKohorten.length
      ? supabase.from("cohort").select("id, name").in("id", fehlendeKohorten)
      : Promise.resolve({ data: [] as { id: string; name: string }[] }),
  ]);
  for (const k of weitereKohorten ?? []) kohortenName.set(k.id, k.name);
  const mitZuweisung = new Set((module ?? []).filter((m) => m.praxis_zuweisung).map((m) => m.id));
  const praxistage: EigenerPraxistag[] = (tage ?? [])
    .map((t) => ({
      id: t.id,
      kohorte: kohortenName.get(t.cohort_id) ?? "",
      start: t.start,
      ende: t.ende,
      standort: t.standort,
      labor: t.labor,
      zuweisung: !t.labor && !!t.modul_id && mitZuweisung.has(t.modul_id),
    }))
    .sort((a, b) => (a.start ?? "").localeCompare(b.start ?? "") || a.kohorte.localeCompare(b.kohorte, "de"));

  return { live: live.sort(nachZeit), praxis: praxis.sort(nachZeit), praxistage };
}

/**
 * Fehlt bei vergangenen eigenen Live-Terminen (trainer_id = eingeloggte
 * Person) noch Anwesenheit? Nachtragen ist ohne Frist möglich (SR-81,
 * 16.12.2026). Teilnehmende wie in getTrainerTag: Kohorte oder Einschreibung
 * aus dem Plan.
 */
/**
 * Einschreibedatum (Berlin, "JJJJ-MM-TT") je Einschreibung. Wer erst nach
 * einem Termin dazukam, zählt dort nicht (zumTerminEingeschrieben); gilt für
 * Tagesansicht, Anwesenheitsliste und Nachtrag-Hinweis gleich.
 * RLS: enrolment_trainer_select (0032).
 */
async function einschreibeDaten(
  supabase: Awaited<ReturnType<typeof createClient>>,
  teilnehmende: { enrolment_id: string }[]
): Promise<Map<string, string>> {
  const ids = [...new Set(teilnehmende.map((t) => t.enrolment_id))];
  if (!ids.length) return new Map();
  const { data } = await supabase.from("enrolment").select("id, created_at").in("id", ids);
  return new Map((data ?? []).map((e) => [e.id, heuteInBerlin(new Date(e.created_at))]));
}

export async function getNachtragOffen(personId: string, heute: string): Promise<NachtragStand | null> {
  const supabase = await createClient();
  const { data: sessions } = await supabase
    .from("live_session")
    .select("id, datum, start, lesson_id, course_id")
    .eq("trainer_id", personId)
    .lt("datum", heute);
  if (!sessions?.length) return null;
  const ids = sessions.map((s) => s.id);

  const [{ data: eintraege }, { data: teilnehmendeRoh }, { data: anwesenheit }] = await Promise.all([
    supabase.from("schedule_entry").select("live_session_id, cohort_id, enrolment_id").in("live_session_id", ids),
    supabase.rpc("fn_trainer_teilnehmende"),
    supabase.from("attendance_aktuell").select("live_session_id, learner_id").in("live_session_id", ids),
  ]);
  const teilnehmende = teilnehmendeRoh ?? [];

  const eingeschrieben = await einschreibeDaten(supabase, teilnehmende);

  const termine = sessions.map((s) => {
    const zuSession = (eintraege ?? []).filter((z) => z.live_session_id === s.id);
    const personen = new Set(
      teilnehmende
        .filter((t) => zuSession.some((z) => z.cohort_id === t.cohort_id || z.enrolment_id === t.enrolment_id))
        .filter((t) => zumTerminEingeschrieben(eingeschrieben.get(t.enrolment_id), s.datum))
        .map((t) => t.person_id)
    );
    const erfasst = new Set(
      (anwesenheit ?? []).filter((a) => a.live_session_id === s.id && personen.has(a.learner_id)).map((a) => a.learner_id)
    );
    return { id: s.id, datum: s.datum, start: s.start, titel: "", erfasst: erfasst.size, gesamt: personen.size, lesson_id: s.lesson_id, course_id: s.course_id };
  });

  const stand = nachtragOffen(termine, heute);
  if (!stand) return null;

  const t = termine.find((x) => x.id === stand.aeltester.id);
  let titel = "Live-Termin";
  if (t?.lesson_id) {
    const { data: l } = await supabase.from("lesson").select("name, thema").eq("id", t.lesson_id).maybeSingle();
    if (l) titel = lektionTitel(l.name, l.thema).titel;
  } else if (t?.course_id) {
    const { data: c } = await supabase.from("course").select("name").eq("id", t.course_id).maybeSingle();
    if (c) titel = c.name;
  }
  return { anzahl: stand.anzahl, aeltester: { ...stand.aeltester, titel } };
}

/**
 * Nächster Live-Termin nach `datum`, frühestens nach heute, in den eigenen
 * Kohorten (RLS, 0032); für den Zustand „kein Termin“. Vergangene Tage zeigen
 * so nie einen Termin in der Vergangenheit als „nächsten“.
 */
export async function getNaechsterLiveTermin(datum: string, heute: string): Promise<{ datum: string; start: string | null } | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("live_session")
    .select("datum, start")
    .gte("datum", datum >= heute ? plusTage(datum, 1) : heute)
    .order("datum")
    .order("start")
    .limit(1)
    .maybeSingle();
  return data ?? null;
}

export type SelbstlernKohorte = { id: string; name: string; staende: SelbstlernStand[] };

/**
 * SR-117: Kennzahlen zum Selbstlernen je Kohorte, Namen über
 * fn_trainer_teilnehmende (person bleibt zu). Nur Kohorten mit eigenem
 * Termin; die Datenbank liefert nur Zahlen (fn_trainer_selbstlernen, 0099).
 */
export async function getSelbstlernen(heute: string): Promise<SelbstlernKohorte[] | null> {
  const supabase = await createClient();
  const [{ data: zahlen, error }, { data: namen }] = await Promise.all([
    supabase.rpc("fn_trainer_selbstlernen", { p_heute: heute }),
    supabase.rpc("fn_trainer_teilnehmende"),
  ]);
  // null statt Fehler: „Heute“ bleibt benutzbar, „Lernende“ sagt, dass es nicht geklappt hat.
  if (error) return null;
  const name = new Map((namen ?? []).map((n) => [n.person_id, n.name]));
  const kohortenIds = [...new Set((zahlen ?? []).map((z) => z.cohort_id))];
  const { data: kohorten } = kohortenIds.length
    ? await supabase.from("cohort").select("id, name").in("id", kohortenIds).order("name")
    : { data: [] as { id: string; name: string }[] };
  return (kohorten ?? []).map((k) => ({
    id: k.id,
    name: k.name,
    staende: (zahlen ?? [])
      .filter((z) => z.cohort_id === k.id)
      .map((z) => ({
        personId: z.learner_id,
        name: name.get(z.learner_id) ?? "Unbekannt",
        kohorteId: z.cohort_id,
        lektionenFertig: z.lektionen_fertig,
        lektionenGeplant: z.lektionen_geplant,
        pruefungenBestanden: z.pruefungen_bestanden,
        pruefungenVersucht: z.pruefungen_versucht,
        fehlversuche: z.fehlversuche,
        wortTage: z.wort_tage,
        zuletztAktiv: z.zuletzt_aktiv,
      }))
      .sort((a, b) => a.name.localeCompare(b.name, "de")),
  }));
}

/** SR-117: Kohorten mit freigeschaltetem Chat und Summe der ungelesenen Nachrichten (fn_chat_ungelesen). */
// cache: Layout und Seite fragen im selben Aufruf nur einmal.
export const getChatUngelesen = cache(async (): Promise<{ kohorten: number; ungelesen: number }> => {
  const supabase = await createClient();
  const kohorten = await chatKohortenFuerTrainer();
  const zahlen = await Promise.all(
    kohorten.map(async (k) => {
      const { data } = await supabase.rpc("fn_chat_ungelesen", { p_cohort_id: k.id });
      return (data ?? []).reduce((s, x) => s + x.anzahl, 0);
    })
  );
  return { kohorten: kohorten.length, ungelesen: zahlen.reduce((s, x) => s + x, 0) };
});
