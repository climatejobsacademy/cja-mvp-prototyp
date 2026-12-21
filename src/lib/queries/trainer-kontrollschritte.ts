// Kontrollschritte einer Praxisaufgabe für den Trainer-Bereich (SR-123, 0111).
// Gelesen wird über die Policies aus 0111: Trainer:innen mit Praxistag im
// Programm der Aufgabe und AfCJ admin sehen die Schritte, alle anderen nichts.

import { createClient } from "@/lib/supabase/server";
import { type AufgabenStand, type SchrittAnsicht, type UnterlagenArt, standAufgabe } from "@/lib/kontrollschritte";
import { MATERIAL_BUCKET } from "@/lib/queries/materialien";

export type Vorlage = { id: string; kennung: string; titel: string; norm: string | null };

/** Datei einer Aufgabe (SR-124, 0112): Auftragsblatt, Hilfsmittel oder Datei eines Kontrollschritts. */
export type AufgabeDatei = {
  id: string;
  art: UnterlagenArt;
  kontrollschrittId: string | null;
  titel: string;
  /** Signierter Link zum Ansehen, kurz gültig; null bei Links oder Fehler */
  url: string | null;
  /** Link statt Datei (nur bei alten Hilfen von AfCJ) */
  link: string | null;
};

export type AufgabeKontrollschritte = {
  aufgabe: { id: string; titel: string; gefuehrt: boolean; vorlageId: string | null; ort: string | null };
  schritte: SchrittAnsicht[];
  vorlagen: Vorlage[];
  ohnePruefung: boolean;
  dateien: AufgabeDatei[];
};

const LINK_SEKUNDEN = 600;

async function ladeDateien(aufgabeId: string): Promise<AufgabeDatei[]> {
  const supabase = await createClient();
  const { data: zeilen } = await supabase
    .from("field_job_type_resource")
    .select("id, art, kontrollschritt_id, titel, typ, external_url, file_asset_id, reihenfolge")
    .eq("field_job_type_id", aufgabeId)
    .order("reihenfolge", { ascending: true });
  if (!zeilen?.length) return [];
  const assetIds = zeilen.map((z) => z.file_asset_id).filter((x): x is string => !!x);
  const { data: assets } = assetIds.length
    ? await supabase.from("file_asset").select("id, storage_pfad").in("id", assetIds)
    : { data: [] as { id: string; storage_pfad: string }[] };
  const pfadVon = new Map((assets ?? []).map((a) => [a.id, a.storage_pfad]));
  const pfade = [...pfadVon.values()];
  const signiert = new Map<string, string>();
  if (pfade.length) {
    const { data } = await supabase.storage.from(MATERIAL_BUCKET).createSignedUrls(pfade, LINK_SEKUNDEN);
    for (const e of data ?? []) if (e.path && e.signedUrl && !e.error) signiert.set(e.path, e.signedUrl);
  }
  return zeilen.map((z) => {
    const pfad = z.file_asset_id ? pfadVon.get(z.file_asset_id) : undefined;
    return {
      id: z.id,
      art: z.art,
      kontrollschrittId: z.kontrollschritt_id,
      titel: z.titel,
      url: pfad ? (signiert.get(pfad) ?? null) : null,
      link: z.typ === "link" ? z.external_url : null,
    };
  });
}

/** „Modul IV · Woche 2“ für die Zeile über dem Titel; null, wenn nicht lesbar. */
async function ladeOrt(wocheId: string | null): Promise<string | null> {
  if (!wocheId) return null;
  const supabase = await createClient();
  const { data: woche } = await supabase.from("module").select("name, modul_id").eq("id", wocheId).maybeSingle();
  if (!woche) return null;
  const { data: modul } = woche.modul_id
    ? await supabase.from("modul").select("ueberzeile, name").eq("id", woche.modul_id).maybeSingle()
    : { data: null };
  return [modul?.ueberzeile ?? modul?.name, woche.name].filter(Boolean).join(" · ") || null;
}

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
  const [{ data: aufgabe }, { data: schritte, error }, vorlagen, dateien] = await Promise.all([
    supabase.from("field_job_type").select("id, titel, ablauf, pruefprotokoll_id, module_id").eq("id", aufgabeId).maybeSingle(),
    supabase.from("kontrollschritt").select(SCHRITT_SPALTEN).eq("field_job_type_id", aufgabeId),
    ladeVorlagen(),
    ladeDateien(aufgabeId),
  ]);
  if (!aufgabe || error || !vorlagen) return null;
  const ohne = vorlagen.find((v) => v.kennung === OHNE_PRUEFUNG);
  return {
    aufgabe: {
      id: aufgabe.id,
      titel: aufgabe.titel,
      gefuehrt: aufgabe.ablauf === "gefuehrt",
      vorlageId: aufgabe.pruefprotokoll_id,
      ort: await ladeOrt(aufgabe.module_id),
    },
    schritte: (schritte ?? []).map(alsAnsicht),
    vorlagen,
    ohnePruefung: !!ohne && aufgabe.pruefprotokoll_id === ohne.id,
    dateien,
  };
}

/** Eine Zeile der Übersicht (Inhalte › Praxisaufträge): was Lernende bekommen und was noch fehlt. */
export type AufgabeUeberblick = {
  stand: AufgabenStand;
  sichtbar: number;
  geprueft: number;
  entwuerfe: number;
  auftragsblatt: boolean;
  /** Letzte Änderung an Schritten oder Dateien (ISO), null wenn nichts da ist */
  zuletzt: string | null;
};

/** Überblick je geführter Aufgabe. Null bei Fehler; fehlt ein Eintrag, ist die Aufgabe nicht lesbar. */
export async function getAufgabenUeberblick(aufgabeIds: string[]): Promise<Map<string, AufgabeUeberblick> | null> {
  if (!aufgabeIds.length) return new Map();
  const supabase = await createClient();
  const [{ data: aufgaben, error: e1 }, { data: schritte, error: e2 }, { data: dateien, error: e3 }, vorlagen] = await Promise.all([
    supabase.from("field_job_type").select("id, pruefprotokoll_id").in("id", aufgabeIds),
    supabase.from("kontrollschritt").select(`${SCHRITT_SPALTEN}, updated_at`).in("field_job_type_id", aufgabeIds),
    supabase.from("field_job_type_resource").select("field_job_type_id, art, updated_at").in("field_job_type_id", aufgabeIds),
    ladeVorlagen(),
  ]);
  if (e1 || e2 || e3 || !vorlagen) return null;
  const ohneId = vorlagen.find((v) => v.kennung === OHNE_PRUEFUNG)?.id;
  const spaeter = (a: string | null, b: string) => (a && a > b ? a : b);
  const ergebnis = new Map<string, AufgabeUeberblick>();
  for (const a of aufgaben ?? []) {
    const eigene = (schritte ?? []).filter((z) => z.field_job_type_id === a.id);
    const ansicht = eigene.map(alsAnsicht);
    const sichtbar = ansicht.filter((s) => !s.ausgeblendet);
    const geprueft = sichtbar.filter((s) => s.status === "geprueft").length;
    const eigeneDateien = (dateien ?? []).filter((d) => d.field_job_type_id === a.id);
    let zuletzt: string | null = null;
    for (const z of eigene) zuletzt = spaeter(zuletzt, z.updated_at);
    for (const d of eigeneDateien) zuletzt = spaeter(zuletzt, d.updated_at);
    ergebnis.set(a.id, {
      stand: standAufgabe(ansicht, !!ohneId && a.pruefprotokoll_id === ohneId),
      sichtbar: sichtbar.length,
      geprueft,
      entwuerfe: sichtbar.length - geprueft,
      auftragsblatt: eigeneDateien.some((d) => d.art === "auftragsblatt"),
      zuletzt,
    });
  }
  return ergebnis;
}
