"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, FileText, FileUp, Link2 } from "lucide-react";

import { verkleinern } from "@/lib/foto-verkleinern";
import { type UnterlagenArt, aufgabeDateiPfad } from "@/lib/kontrollschritte";
import type { AufgabeDatei } from "@/lib/queries/trainer-kontrollschritte";
import { createClient } from "@/lib/supabase/client";
import { UNTERLAGEN_ACCEPT, UNTERLAGEN_MAX_BYTES, unterlageTyp } from "@/lib/trainer-unterlagen";
import { cn } from "@/lib/utils";

import { dateiEntfernen, dateiSpeichern } from "../kontrollschritte-actions";

// Dateien einer Praxisaufgabe (SR-124): Auftragsblatt (eines, Hochladen
// ersetzt), Hilfsmittel und Dateien je Kontrollschritt. Der Browser lädt
// direkt in den Ordner der Aufgabe (Policy 0112), Fotos vorher verkleinert.
// Lernende sehen Dateien eines Kontrollschritts erst, wenn er geprüft ist.

const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";
const KNOPF =
  "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-semibold text-brand hover:bg-brand-soft has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand";

export function AufgabeDateien({
  aufgabeId,
  art,
  schrittId = null,
  dateien,
  einzeln = false,
  waehlenText,
}: {
  aufgabeId: string;
  art: UnterlagenArt;
  schrittId?: string | null;
  dateien: AufgabeDatei[];
  /** Nur eine Datei (Auftragsblatt): Hochladen ersetzt die bisherige */
  einzeln?: boolean;
  waehlenText: string;
}) {
  const router = useRouter();
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState<string[]>([]);

  async function hochladen(liste: File[]) {
    setFehler([]);
    setLaeuft(true);
    const supabase = createClient();
    const neu: string[] = [];
    try {
      for (const datei of einzeln ? liste.slice(0, 1) : liste) {
        const typ = unterlageTyp(datei.name, datei.type);
        if (!typ) {
          neu.push(`${datei.name}: Dieses Format geht hier nicht.`);
          continue;
        }
        const inhalt = await verkleinern(datei, typ);
        if (inhalt.size > UNTERLAGEN_MAX_BYTES) {
          neu.push(`${datei.name}: Die Datei ist größer als 50 MB.`);
          continue;
        }
        const pfad = aufgabeDateiPfad(aufgabeId, datei.name, crypto.randomUUID());
        const { error } = await supabase.storage.from("lesson-resources").upload(pfad, inhalt, { contentType: typ, upsert: false });
        if (error) {
          neu.push(`${datei.name}: Hochladen hat nicht geklappt.`);
          continue;
        }
        const r = await dateiSpeichern(aufgabeId, art, schrittId, pfad, datei.name, typ).catch(async () => {
          await supabase.storage.from("lesson-resources").remove([pfad]);
          return { ok: false as const, fehler: "Speichern hat nicht geklappt." };
        });
        if (!r.ok) neu.push(`${datei.name}: ${r.fehler}`);
      }
    } finally {
      setFehler(neu);
      setLaeuft(false);
      router.refresh();
    }
  }

  async function entfernen(d: AufgabeDatei) {
    setFehler([]);
    setLaeuft(true);
    const r = await dateiEntfernen(aufgabeId, d.id);
    if (!r.ok) setFehler([r.fehler]);
    setLaeuft(false);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-2">
      {dateien.length > 0 && (
        <ul className="divide-y divide-line rounded-xl bg-white">
          {dateien.map((d) => (
            <li key={d.id} className="flex min-h-11 items-center gap-3 px-3 py-2 text-sm text-ink">
              {d.link ? <Link2 className="size-4 shrink-0 text-ink-muted" aria-hidden="true" /> : <FileText className="size-4 shrink-0 text-ink-muted" aria-hidden="true" />}
              {d.url || d.link ? (
                <a href={d.url ?? d.link ?? "#"} target="_blank" rel="noopener noreferrer" className={cn("min-w-0 flex-1 truncate rounded underline-offset-2 hover:underline", FOKUS)}>
                  {d.titel}
                  <span className="sr-only"> (öffnet in neuem Tab)</span>
                </a>
              ) : (
                <span className="min-w-0 flex-1 truncate">{d.titel}</span>
              )}
              <button
                type="button"
                disabled={laeuft}
                onClick={() => entfernen(d)}
                className={cn("shrink-0 rounded px-1 text-xs text-ink-muted hover:text-ink disabled:opacity-50", FOKUS)}
              >
                Entfernen<span className="sr-only">: {d.titel}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className={cn("flex flex-wrap items-center gap-2", laeuft && "pointer-events-none opacity-60")}>
        <label className={KNOPF}>
          <FileUp className="size-4" aria-hidden="true" />
          {laeuft ? "Wird hochgeladen …" : einzeln && dateien.length > 0 ? "Ersetzen" : waehlenText}
          <input
            type="file"
            multiple={!einzeln}
            accept={UNTERLAGEN_ACCEPT}
            disabled={laeuft}
            className="sr-only"
            onChange={(e) => {
              const liste = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (liste.length > 0) void hochladen(liste);
            }}
          />
        </label>
        <span className="text-xs text-ink-muted">PDF, Bilder, Word, PowerPoint, Excel · bis 50 MB · keine personenbezogenen Daten</span>
      </div>
      {fehler.map((f) => (
        <p key={f} role="alert" className="flex items-center gap-1.5 text-sm font-semibold text-destructive">
          <CircleAlert className="size-4 shrink-0" aria-hidden="true" /> {f}
        </p>
      ))}
    </div>
  );
}
