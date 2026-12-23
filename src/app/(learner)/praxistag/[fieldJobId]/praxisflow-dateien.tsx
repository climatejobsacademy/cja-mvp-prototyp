"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Download, ExternalLink, FileText, FileUp, Link2, Trash2 } from "lucide-react";

import { FOKUS } from "@/components/praxisflow/stile";
import type { PraxisDateiArt } from "@/lib/database.types";
import { MAX_DATEI_BYTES, UPLOAD_FORMATE, dateiTyp } from "@/lib/praxisflow-inhalte";
import type { PraxisDatei, PraxisflowDaten } from "@/lib/praxisflow-shared";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

import { dateienGeaendert } from "./praxisflow-actions";

// Dateien im Praxisflow (SR-88): Hochladen und Löschen direkt aus dem Browser
// mit der Session der lernenden Person. Storage- und Tabellen-Policies (0059)
// lassen nur den eigenen Ordner und den eigenen, nicht abgeschlossenen
// Praxistag zu. Pfad <learner_id>/<field_job_id>/<uuid>.<endung>.

const BUCKET = "praxis-dateien";

function endung(name: string) {
  const e = name.toLowerCase().split(".").pop() ?? "";
  return /^[a-z0-9]{1,5}$/.test(e) ? e : "bin";
}

/** Wohin die Dateien einer Art gehören, für useDateiAblage */
export const ablageVon = (daten: PraxisflowDaten, art: PraxisDateiArt) => ({
  art,
  fieldJobId: daten.fieldJobId,
  learnerId: daten.learnerId,
  organisationId: daten.organisationId,
});

/** Hochladen und Löschen einer Art, für alle Ansichten mit eigenen Dateien. */
export function useDateiAblage({ art, fieldJobId, learnerId, organisationId }: { art: PraxisDateiArt; fieldJobId: string; learnerId: string; organisationId: string }) {
  const router = useRouter();
  const [uebertraegt, setUebertraegt] = useState(false);
  // Bis die Seite die neue Liste zeigt, gilt der Vorgang als nicht fertig.
  const [aktualisiert, aktualisieren] = useTransition();
  const laeuft = uebertraegt || aktualisiert;
  const [fehler, setFehler] = useState<string[]>([]);
  const fehlerDazu = (f: string) => setFehler((l) => [...l, f]);

  /** Neue Liste holen. Klappt die Meldung an den Server nicht, trotzdem neu laden. */
  function neuLaden() {
    aktualisieren(async () => {
      try {
        await dateienGeaendert(fieldJobId);
      } catch {
        // Verbindung kurz weg: gespeichert ist die Datei trotzdem.
      }
      router.refresh();
    });
  }

  /** `ersetzt`: diese Datei erst löschen, wenn die neue sicher gespeichert ist. */
  async function hochladen(liste: File[], ersetzt?: PraxisDatei) {
    let gespeichert = 0;
    setFehler([]);
    setUebertraegt(true);
    const supabase = createClient();
    try {
      for (const datei of liste) {
        const typ = dateiTyp(datei.name, datei.type, art);
        if (!typ) {
          fehlerDazu(`${datei.name}: Dieses Format geht hier nicht.`);
          continue;
        }
        if (datei.size > MAX_DATEI_BYTES) {
          fehlerDazu(`${datei.name}: Die Datei ist größer als 50 MB.`);
          continue;
        }
        const pfad = `${learnerId}/${fieldJobId}/${crypto.randomUUID()}.${endung(datei.name)}`;
        const { error: upErr } = await supabase.storage.from(BUCKET).upload(pfad, datei, { contentType: typ, upsert: false });
        if (upErr) {
          fehlerDazu(`${datei.name}: Hochladen hat nicht geklappt.`);
          continue;
        }
        const { error: rowErr } = await supabase.from("field_job_datei").insert({
          organisation_id: organisationId,
          field_job_id: fieldJobId,
          learner_id: learnerId,
          art,
          storage_pfad: pfad,
          dateiname: datei.name.slice(0, 255),
          mime_type: typ,
          groesse: datei.size,
        });
        if (rowErr) {
          // Datei wieder entfernen, damit nichts ohne Eintrag liegen bleibt.
          // Scheitert auch das, bleibt sie im privaten Ordner der Person.
          await supabase.storage.from(BUCKET).remove([pfad]);
          fehlerDazu(`${datei.name}: Speichern hat nicht geklappt.`);
          continue;
        }
        gespeichert += 1;
      }
      if (ersetzt && gespeichert > 0) await entfernen(ersetzt);
    } finally {
      neuLaden();
      setUebertraegt(false);
    }
  }

  async function entfernen(datei: PraxisDatei) {
    const supabase = createClient();
    // Erst die Datei im Speicher, dann die Zeile: bleibt etwas übrig, dann
    // eine sichtbare Zeile, die sich erneut löschen lässt (SR-88).
    const { error: speicherFehler } = await supabase.storage.from(BUCKET).remove([datei.storagePfad]);
    const { error } = speicherFehler ? { error: speicherFehler } : await supabase.from("field_job_datei").delete().eq("id", datei.id);
    if (error) fehlerDazu("Löschen hat nicht geklappt. Bitte versuch es noch einmal.");
  }

  async function loeschen(datei: PraxisDatei) {
    setFehler([]);
    setUebertraegt(true);
    try {
      await entfernen(datei);
    } finally {
      neuLaden();
      setUebertraegt(false);
    }
  }

  return { laeuft, fehler, hochladen, loeschen };
}

/** Liste der eigenen Dateien einer Art mit Hochladen und Löschen. */
export function DateiUpload({
  id,
  art,
  fieldJobId,
  learnerId,
  dateien,
  offen,
  organisationId,
}: {
  id: string;
  art: PraxisDateiArt;
  fieldJobId: string;
  learnerId: string;
  organisationId: string;
  dateien: PraxisDatei[];
  /** false nach dem Abschluss: nur ansehen */
  offen: boolean;
}) {
  const { laeuft, fehler, hochladen, loeschen } = useDateiAblage({ art, fieldJobId, learnerId, organisationId });
  // Hilfsunterlagen von AfCJ (SR-68) stehen nicht in der eigenen Liste und sind nicht löschbar.
  const eigene = dateien.filter((d) => d.art === art && !d.vonAfcj);

  return (
    <div className="flex flex-col gap-2">
      {eigene.length > 0 && (
        <ul className="flex flex-col gap-2">
          {eigene.map((d) => (
            <li key={d.id} className="flex items-center gap-3 rounded-zeile bg-subtle px-4 py-2.5 text-[15px] text-ink">
              <Check className="size-4 shrink-0 text-brand" strokeWidth={3} aria-hidden="true" />
              {d.url ? (
                <a href={d.url} target="_blank" rel="noopener noreferrer" className={cn("relative min-w-0 flex-1 truncate underline-offset-2 hover:underline", FOKUS)}>
                  {d.dateiname}
                  <span className="sr-only"> (öffnet in neuem Tab)</span>
                </a>
              ) : (
                <span className="min-w-0 flex-1 truncate">{d.dateiname}</span>
              )}
              {offen && (
                <button
                  type="button"
                  disabled={laeuft}
                  onClick={() => loeschen(d)}
                  aria-label={`${d.dateiname} löschen`}
                  className={cn("rounded-sm text-ink-muted hover:text-ink disabled:opacity-50", FOKUS)}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {offen && (
        <label
          htmlFor={id}
          className={cn(
            "inline-flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-full bg-subtle px-5 text-[15px] font-semibold text-ink hover:bg-brand-tint has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand has-[:focus-visible]:ring-offset-2",
            laeuft && "pointer-events-none opacity-60"
          )}
        >
          <FileUp className="size-[18px]" aria-hidden="true" />
          {laeuft ? "Wird hochgeladen …" : eigene.length > 0 ? "Weitere Datei hochladen" : "Foto oder Datei hochladen"}
          <input
            id={id}
            type="file"
            multiple
            accept={UPLOAD_FORMATE[art]}
            disabled={laeuft}
            className="sr-only"
            onChange={(e) => {
              const liste = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (liste.length > 0) void hochladen(liste);
            }}
          />
        </label>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {laeuft ? "Datei wird hochgeladen" : ""}
      </p>
      {fehler.length > 0 && (
        <ul role="alert" className="flex flex-col gap-1 text-sm text-ink">
          {fehler.map((f, i) => (
            <li key={i}>{f}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Hilfsunterlagen von AfCJ zur Praxisaufgabe (SR-68): Dateien und Links,
 * nur ansehen. Gleiche Zeilen wie die eigenen Dateien, öffnen im neuen Tab.
 */
export function AfcjHilfen({
  dateien,
  links,
  titel = "Unterlagen zu deinem Auftrag",
}: {
  dateien: PraxisDatei[];
  links: { id: string; titel: string; url: string }[];
  titel?: string;
}) {
  const afcj = dateien.filter((d) => d.vonAfcj);
  if (afcj.length === 0 && links.length === 0) return null;
  const zeile = "flex items-center gap-3 rounded-zeile bg-subtle px-4 py-2.5 text-[15px] text-ink";
  const link = cn("relative min-w-0 flex-1 truncate underline-offset-2 hover:underline", FOKUS);
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[15px] font-semibold text-ink">{titel}</span>
      <ul className="flex flex-col gap-2">
        {afcj.map((d) => (
          <li key={d.id} className={zeile}>
            <FileText className="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
            {d.url ? (
              <a href={d.url} target="_blank" rel="noopener noreferrer" className={link}>
                {d.dateiname}
                <span className="sr-only"> (öffnet in neuem Tab)</span>
              </a>
            ) : (
              <span className="min-w-0 flex-1 truncate">{d.dateiname}</span>
            )}
          </li>
        ))}
        {links.map((l) => (
          <li key={l.id} className={zeile}>
            <Link2 className="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
            <a href={l.url} target="_blank" rel="noopener noreferrer" className={link}>
              {l.titel}
              <span className="sr-only"> (externer Link, öffnet in neuem Tab)</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function istBild(mime: string) {
  return mime.startsWith("image/") && !mime.includes("dwg") && !mime.includes("dxf");
}

/** Signierter Supabase-Link, der die Datei herunterlädt statt sie zu öffnen. */
function downloadUrl(url: string, name: string) {
  return `${url}${url.includes("?") ? "&" : "?"}download=${encodeURIComponent(name)}`;
}

const AKTION = cn("inline-flex min-h-11 items-center gap-2 rounded-full bg-subtle px-4 text-[14px] font-semibold text-ink hover:bg-line", FOKUS);

/**
 * Unter jeder Datei: in neuem Tab öffnen (am Handy zeigt das den PDF-Viewer
 * des Geräts, eingebettet klappt das nicht überall) und herunterladen. Für
 * Formate ohne Vorschau (Word, Excel, CAD) ein kurzer Hinweis.
 */
export function DateiAktionen({ datei, ohneVorschau }: { datei: PraxisDatei; ohneVorschau: boolean }) {
  if (!datei.url) return null;
  return (
    <div className="flex flex-col items-center gap-2">
      {ohneVorschau && (
        <p className="max-w-sm text-center text-sm text-ink-muted">Nicht darstellbar. Herunterladen und öffnen.</p>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        {!ohneVorschau && (
          <a href={datei.url} target="_blank" rel="noopener noreferrer" className={AKTION}>
            <ExternalLink className="size-4" aria-hidden="true" />
            In neuem Tab öffnen
            <span className="sr-only">: {datei.dateiname}</span>
          </a>
        )}
        <a href={downloadUrl(datei.url, datei.dateiname)} className={AKTION}>
          <Download className="size-4" aria-hidden="true" />
          Herunterladen
          <span className="sr-only">: {datei.dateiname}</span>
        </a>
      </div>
    </div>
  );
}

export const hatVorschau = (mime: string) => istBild(mime) || mime === "application/pdf";

/**
 * Vorschau direkt auf der Seite, ohne Fenster: für die Plan-Freigabe, damit
 * die Trainer:in alles auf einen Blick sieht (SR-65). Bilder und PDF werden
 * angezeigt, andere Formate (Word, Excel, CAD) mit Hinweis; unter jeder
 * Datei „In neuem Tab öffnen“ und „Herunterladen“.
 */
export function DateiVorschau({ dateien }: { dateien: PraxisDatei[] }) {
  return (
    <div className="flex flex-col gap-3">
      {dateien.map((d) => (
        <figure key={d.id} className="flex flex-col gap-1.5 rounded-zeile bg-white p-2">
          {!d.url ? (
            <p className="p-4 text-center text-sm text-ink-muted">Die Datei lässt sich gerade nicht öffnen. Lade die Seite neu.</p>
          ) : istBild(d.mimeType) ? (
            // eslint-disable-next-line @next/next/no-img-element -- signierter Link aus Supabase Storage, kein Bildoptimierer
            <img src={d.url} alt={d.dateiname} className="mx-auto max-h-[70vh] w-auto max-w-full rounded-sm object-contain" />
          ) : d.mimeType === "application/pdf" ? (
            <iframe src={d.url} title={`Vorschau: ${d.dateiname}`} className="h-[70vh] w-full rounded-sm bg-white" />
          ) : null}
          <figcaption className="truncate px-1 text-xs text-ink-muted">{d.dateiname}</figcaption>
          <DateiAktionen datei={d} ohneVorschau={!hatVorschau(d.mimeType)} />
        </figure>
      ))}
    </div>
  );
}
