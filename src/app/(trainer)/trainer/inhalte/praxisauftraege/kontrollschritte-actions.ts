"use server";

import { revalidatePath } from "next/cache";

import { type KontrollTeil, fehlerText } from "@/lib/kontrollschritte";
import { requireCurrentTrainer } from "@/lib/queries/trainer-bereich";
import { createClient } from "@/lib/supabase/server";

// Kontrollschritte pflegen (SR-123, 0111). Alle Regeln (Berechtigung, Status
// „geprüft“, Reihenfolge) prüft die Datenbank in fn_kontrollschritt_*; hier
// werden die Aufrufe nur durchgereicht und Fehler in Klartext übersetzt.
// Es wird nichts geloggt (Regel 9).

export type Ergebnis = { ok: true } | { ok: false; fehler: string };

const SEITE = "/trainer/inhalte/praxisauftraege";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function neuLaden(aufgabeId: string) {
  revalidatePath(SEITE);
  revalidatePath(`${SEITE}/${aufgabeId}`);
}

export type SchrittEingabe = {
  teil: KontrollTeil;
  titel: string;
  anweisung: string;
  unterpunkte: string[];
  hinweis: string;
};

function eingabeOk(e: SchrittEingabe): boolean {
  return (
    (e.teil === "spannungsfrei" || e.teil === "unter_spannung") &&
    e.titel.trim().length > 0 &&
    e.titel.length <= 200 &&
    e.anweisung.length <= 2000 &&
    e.hinweis.length <= 2000 &&
    e.unterpunkte.length <= 30 &&
    e.unterpunkte.every((u) => u.length <= 500)
  );
}

async function aufrufen(aufgabeId: string, aufruf: (s: Awaited<ReturnType<typeof createClient>>) => PromiseLike<{ error: { code?: string } | null }>): Promise<Ergebnis> {
  if (!UUID.test(aufgabeId)) return { ok: false, fehler: fehlerText("P0002") };
  await requireCurrentTrainer();
  const supabase = await createClient();
  const { error } = await aufruf(supabase);
  if (error) return { ok: false, fehler: fehlerText(error.code) };
  neuLaden(aufgabeId);
  return { ok: true };
}

export async function vorlageWaehlen(aufgabeId: string, vorlageId: string): Promise<Ergebnis> {
  if (!UUID.test(vorlageId)) return { ok: false, fehler: fehlerText("P0002") };
  return aufrufen(aufgabeId, (s) => s.rpc("fn_kontrollschritt_vorlage_waehlen", { p_aufgabe: aufgabeId, p_vorlage: vorlageId }));
}

/** Die Id kommt vom Browser, ein wiederholter Aufruf legt nichts doppelt an. */
export async function schrittAnlegen(aufgabeId: string, id: string, e: SchrittEingabe): Promise<Ergebnis> {
  if (!UUID.test(id) || !eingabeOk(e)) return { ok: false, fehler: "Bitte gib einen Titel an." };
  return aufrufen(aufgabeId, (s) =>
    s.rpc("fn_kontrollschritt_anlegen", {
      p_id: id,
      p_aufgabe: aufgabeId,
      p_teil: e.teil,
      p_titel: e.titel.trim(),
      p_anweisung: e.anweisung.trim() || null,
      p_unterpunkte: e.unterpunkte,
      p_hinweis: e.hinweis.trim() || null,
    }),
  );
}

export async function schrittSpeichern(aufgabeId: string, id: string, e: SchrittEingabe): Promise<Ergebnis> {
  if (!UUID.test(id) || !eingabeOk(e)) return { ok: false, fehler: "Bitte gib einen Titel an." };
  return aufrufen(aufgabeId, (s) =>
    s.rpc("fn_kontrollschritt_speichern", {
      p_id: id,
      p_teil: e.teil,
      p_titel: e.titel.trim(),
      p_anweisung: e.anweisung.trim() || null,
      p_unterpunkte: e.unterpunkte,
      p_hinweis: e.hinweis.trim() || null,
    }),
  );
}

export async function schrittPruefen(aufgabeId: string, id: string): Promise<Ergebnis> {
  if (!UUID.test(id)) return { ok: false, fehler: fehlerText("P0002") };
  return aufrufen(aufgabeId, (s) => s.rpc("fn_kontrollschritt_pruefen", { p_id: id }));
}

export async function schrittAusblenden(aufgabeId: string, id: string, ausblenden: boolean): Promise<Ergebnis> {
  if (!UUID.test(id)) return { ok: false, fehler: fehlerText("P0002") };
  return aufrufen(aufgabeId, (s) => s.rpc("fn_kontrollschritt_ausblenden", { p_id: id, p_ausblenden: ausblenden }));
}

export async function schritteSortieren(aufgabeId: string, teil: KontrollTeil, ids: string[]): Promise<Ergebnis> {
  if ((teil !== "spannungsfrei" && teil !== "unter_spannung") || !ids.every((i) => UUID.test(i))) return { ok: false, fehler: fehlerText("22023") };
  return aufrufen(aufgabeId, (s) => s.rpc("fn_kontrollschritt_sortieren", { p_aufgabe: aufgabeId, p_teil: teil, p_ids: ids }));
}
