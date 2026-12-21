// Kontrollschritte einer Praxisaufgabe für den Trainer-Bereich (SR-123, 0111).
// Gelesen wird über die Policies aus 0111: Trainer:innen mit Praxistag im
// Programm der Aufgabe und AfCJ admin sehen die Schritte, alle anderen nichts.

import { createClient } from "@/lib/supabase/server";
import { type AufgabenStand, type SchrittAnsicht, standAufgabe } from "@/lib/kontrollschritte";

export type Vorlage = { id: string; kennung: string; titel: string; norm: string | null };

export type AufgabeKontrollschritte = {
  aufgabe: { id: string; titel: string; gefuehrt: boolean; vorlageId: string | null };
  schritte: SchrittAnsicht[];
  vorlagen: Vorlage[];
  ohnePruefung: boolean;
};

export const OHNE_PRUEFUNG = "ohne-pruefung";

const SCHRITT_SPALTEN = "id, field_job_type_id, teil, nr, titel, anweisung, unterpunkte, hinweis, herkunft, status, ausgeblendet_am";

type SchrittZeile = {
  id: string;
  field_job_type_id: string;
  teil: string;
  nr: number;
  titel: string;
  anweisung: string | null;
  unterpunkte: string[] | null;
  hinweis: string | null;
  herkunft: string;
  status: string;
  ausgeblendet_am: string | null;
};

function alsAnsicht(z: SchrittZeile): SchrittAnsicht {
  return {
    id: z.id,
    teil: z.teil === "unter_spannung" ? "unter_spannung" : "spannungsfrei",
    nr: z.nr,
    titel: z.titel,
    anweisung: z.anweisung,
    unterpunkte: z.unterpunkte ?? [],
    hinweis: z.hinweis,
    herkunft: z.herkunft === "hand" ? "hand" : "vorlage",
    status: z.status === "geprueft" ? "geprueft" : "entwurf",
    ausgeblendet: z.ausgeblendet_am !== null,
  };
}

async function ladeVorlagen(): Promise<Vorlage[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("pruefprotokoll").select("id, kennung, titel, norm").eq("status", "published");
  if (error) return null;
  return (data ?? []).sort((a, b) => a.titel.localeCompare(b.titel, "de"));
}

/** Eine Aufgabe mit allen Schritten (auch ausgeblendeten) und den wählbaren Vorlagen. Null bei Fehler oder fehlendem Zugriff. */
export async function getAufgabeKontrollschritte(aufgabeId: string): Promise<AufgabeKontrollschritte | null> {
  const supabase = await createClient();
  const [{ data: aufgabe }, { data: schritte, error }, vorlagen] = await Promise.all([
    supabase.from("field_job_type").select("id, titel, ablauf, pruefprotokoll_id").eq("id", aufgabeId).maybeSingle(),
    supabase.from("kontrollschritt").select(SCHRITT_SPALTEN).eq("field_job_type_id", aufgabeId),
    ladeVorlagen(),
  ]);
  if (!aufgabe || error || !vorlagen) return null;
  const ohne = vorlagen.find((v) => v.kennung === OHNE_PRUEFUNG);
  return {
    aufgabe: { id: aufgabe.id, titel: aufgabe.titel, gefuehrt: aufgabe.ablauf === "gefuehrt", vorlageId: aufgabe.pruefprotokoll_id },
    schritte: (schritte ?? []).map(alsAnsicht),
    vorlagen,
    ohnePruefung: !!ohne && aufgabe.pruefprotokoll_id === ohne.id,
  };
}

/** Stand je Aufgabe für die Liste. Fehlt ein Eintrag, ist die Aufgabe nicht lesbar oder die Abfrage schlug fehl. */
export async function getKontrollschrittStand(aufgabeIds: string[]): Promise<Map<string, AufgabenStand> | null> {
  if (!aufgabeIds.length) return new Map();
  const supabase = await createClient();
  const [{ data: aufgaben, error: e1 }, { data: schritte, error: e2 }, vorlagen] = await Promise.all([
    supabase.from("field_job_type").select("id, pruefprotokoll_id").in("id", aufgabeIds),
    supabase.from("kontrollschritt").select(SCHRITT_SPALTEN).in("field_job_type_id", aufgabeIds),
    ladeVorlagen(),
  ]);
  if (e1 || e2 || !vorlagen) return null;
  const ohneId = vorlagen.find((v) => v.kennung === OHNE_PRUEFUNG)?.id;
  const jeAufgabe = new Map<string, SchrittAnsicht[]>();
  for (const z of schritte ?? []) {
    const liste = jeAufgabe.get(z.field_job_type_id) ?? [];
    liste.push(alsAnsicht(z));
    jeAufgabe.set(z.field_job_type_id, liste);
  }
  return new Map(
    (aufgaben ?? []).map((a) => [a.id, standAufgabe(jeAufgabe.get(a.id) ?? [], !!ohneId && a.pruefprotokoll_id === ohneId)] as const),
  );
}
