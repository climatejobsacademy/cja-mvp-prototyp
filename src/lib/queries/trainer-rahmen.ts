import { cache } from "react";

import { heuteInBerlin, plusTage } from "@/lib/date";
import { chatKohortenFuerTrainer } from "@/lib/queries/kohorten-chat";
import { getChatUngelesen, requireCurrentTrainer } from "@/lib/queries/trainer-bereich";
import { getOffeneFreigaben } from "@/lib/queries/trainer-freigaben";
import { createClient } from "@/lib/supabase/server";
import { siehtPraxis, type RahmenStand } from "@/lib/trainer-navigation";

// Rahmen des Trainer-Bereichs (SR-122): was Kopf und Leiste brauchen, und die
// Listen für „Praxis › Praxistage“ und „Inhalte › Praxisaufträge“. Gelesen
// wird nur über die bestehenden Policies: Trainer:innen sehen ausschließlich
// Praxistage, denen sie zugeordnet sind (0107), AfCJ admin alle.

/** Mindestens ein zugeordneter Praxistag, egal wann. */
const getHatPraxistag = cache(async (): Promise<boolean> => {
  const supabase = await createClient();
  const { data } = await supabase.from("praxistag").select("id").limit(1);
  return (data ?? []).length > 0;
});

export const getRahmenStand = cache(async (): Promise<RahmenStand> => {
  const trainer = await requireCurrentTrainer();
  const [hatPraxistag, chat, chatKohorten] = await Promise.all([getHatPraxistag(), getChatUngelesen(), chatKohortenFuerTrainer()]);
  const praxis = siehtPraxis({ istAdmin: trainer.istAdmin, hatPraxistag });
  // Freigaben nur laden, wenn die Gruppe „Praxis“ sichtbar ist; ein Fehler soll die Navigation nicht kippen.
  const freigaben = praxis ? await getOffeneFreigaben().then((l) => l.length, () => 0) : 0;
  return { istAdmin: trainer.istAdmin, hatPraxistag, freigaben, ungelesen: chat.ungelesen, chatKohorten: chatKohorten.length };
});

/** So weit reicht die Liste „Praxistage“ nach vorn. */
export const PRAXISTAGE_TAGE = 28;

export type PraxistagZeile = {
  id: string;
  datum: string;
  start: string | null;
  ende: string | null;
  standort: string | null;
  kohorte: string;
  modul: string | null;
  labor: boolean;
  /** Modul mit Zuweisung aus dem Pool (SR-121) und kein Labortag */
  zuweisung: boolean;
  /** aktive Zuweisungen: Aufträge und Personen */
  auftraege: number;
  personen: number;
};

/** Eigene Praxistage ab heute (AfCJ admin: alle), nach Datum und Uhrzeit. */
export async function getPraxistageAb(heute: string = heuteInBerlin()): Promise<PraxistagZeile[] | null> {
  const supabase = await createClient();
  const { data: tage, error } = await supabase
    .from("praxistag")
    .select("id, cohort_id, datum, start, ende, standort, labor, modul_id")
    .gte("datum", heute)
    .lte("datum", plusTage(heute, PRAXISTAGE_TAGE))
    .order("datum")
    .order("start");
  if (error) return null;
  if (!tage?.length) return [];

  const ids = tage.map((t) => t.id);
  const kohortenIds = [...new Set(tage.map((t) => t.cohort_id))];
  const modulIds = [...new Set(tage.map((t) => t.modul_id).filter((x): x is string => !!x))];
  const [{ data: kohorten }, { data: module }, { data: zuweisungen }] = await Promise.all([
    supabase.from("cohort").select("id, name").in("id", kohortenIds),
    modulIds.length
      ? supabase.from("modul").select("id, name, ueberzeile, praxis_zuweisung").in("id", modulIds)
      : Promise.resolve({ data: [] as { id: string; name: string; ueberzeile: string; praxis_zuweisung: boolean }[] }),
    supabase.from("praxis_zuweisung").select("praxistag_id, learner_id").in("praxistag_id", ids).is("zurueckgenommen_am", null),
  ]);
  const kohorteName = new Map((kohorten ?? []).map((k) => [k.id, k.name]));
  const modulInfo = new Map((module ?? []).map((m) => [m.id, m]));
  const jeTag = new Map<string, { auftraege: number; personen: Set<string> }>();
  for (const z of zuweisungen ?? []) {
    const s = jeTag.get(z.praxistag_id) ?? { auftraege: 0, personen: new Set<string>() };
    s.auftraege += 1;
    s.personen.add(z.learner_id);
    jeTag.set(z.praxistag_id, s);
  }

  return tage.map((t) => {
    const m = t.modul_id ? modulInfo.get(t.modul_id) : undefined;
    const s = jeTag.get(t.id);
    return {
      id: t.id,
      datum: t.datum,
      start: t.start,
      ende: t.ende,
      standort: t.standort,
      kohorte: kohorteName.get(t.cohort_id) ?? "",
      modul: m ? [m.ueberzeile, m.name].filter(Boolean).join(" · ") : null,
      labor: t.labor,
      zuweisung: !t.labor && !!m?.praxis_zuweisung,
      auftraege: s?.auftraege ?? 0,
      personen: s?.personen.size ?? 0,
    };
  });
}

export type PoolModul = {
  id: string;
  titel: string;
  /** true = Aufträge per Zuweisung, false = feste Aufträge aus dem Plan */
  zuweisung: boolean;
  wochen: { id: string; name: string; aufgaben: { id: string; titel: string; labor: boolean }[] }[];
};

/**
 * Praxisaufgaben der Module, zu denen die Trainer:in Praxistage hat (AfCJ
 * admin: alle Module mit Praxistagen). Trainer:innen liefert die Policy auf
 * field_job_type nur veröffentlichte Aufgaben; AfCJ admin sieht auch Entwürfe.
 */
export async function getPraxisaufgabenJeModul(): Promise<PoolModul[] | null> {
  const supabase = await createClient();
  const { data: tage, error } = await supabase.from("praxistag").select("modul_id").not("modul_id", "is", null);
  if (error) return null;
  const modulIds = [...new Set((tage ?? []).map((t) => t.modul_id).filter((x): x is string => !!x))];
  if (!modulIds.length) return [];

  const [{ data: module }, { data: wochen }] = await Promise.all([
    supabase.from("modul").select("id, name, ueberzeile, reihenfolge, praxis_zuweisung").in("id", modulIds),
    supabase.from("module").select("id, name, reihenfolge, modul_id").in("modul_id", modulIds),
  ]);
  const wochenIds = (wochen ?? []).map((w) => w.id);
  const { data: aufgaben } = wochenIds.length
    ? await supabase
        .from("field_job_type")
        .select("id, titel, reihenfolge, module_id, ablauf")
        .in("module_id", wochenIds)
    : { data: [] as { id: string; titel: string; reihenfolge: number | null; module_id: string | null; ablauf: string }[] };

  return (module ?? [])
    .sort((a, b) => a.reihenfolge - b.reihenfolge)
    .map((m) => ({
      id: m.id,
      titel: [m.ueberzeile, m.name].filter(Boolean).join(" · "),
      zuweisung: m.praxis_zuweisung,
      wochen: (wochen ?? [])
        .filter((w) => w.modul_id === m.id)
        .sort((a, b) => a.reihenfolge - b.reihenfolge)
        .map((w) => ({
          id: w.id,
          name: w.name,
          aufgaben: (aufgaben ?? [])
            .filter((a) => a.module_id === w.id)
            .sort((a, b) => (a.reihenfolge ?? 0) - (b.reihenfolge ?? 0) || a.titel.localeCompare(b.titel, "de"))
            .map((a) => ({ id: a.id, titel: a.titel, labor: a.ablauf === "labor" })),
        }))
        .filter((w) => w.aufgaben.length > 0),
    }));
}
