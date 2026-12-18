"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, FileText, FileUp } from "lucide-react";

import type { TrainerUnterlage } from "@/lib/queries/trainer-bereich";
import { createClient } from "@/lib/supabase/client";
import {
  UNTERLAGEN_ACCEPT,
  UNTERLAGEN_MAX_BYTES,
  istVerkleinerbar,
  unterlagePfad,
  unterlageTyp,
  zielGroesse,
} from "@/lib/trainer-unterlagen";
import { cn } from "@/lib/utils";

import { unterlageEntfernen, unterlagenAnkuendigen, unterlageSpeichern } from "./unterlagen-actions";

// Unterlagen am Live-Termin (SR-81, ergänzt 16.12.2026): Dateien oder Fotos
// hochladen, eigene entfernen, optional im Chat ankündigen. Die Datei geht
// direkt aus dem Browser in den Ordner des Termins (Policy 0097), Fotos
// vorher verkleinert. Unterlagen von AfCJ stehen in der Liste, ohne Entfernen.

const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";
const KNOPF =
  "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-semibold text-brand hover:bg-brand-soft has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand has-[:focus-visible]:ring-offset-2";

async function verkleinern(datei: File, typ: string): Promise<Blob> {
  if (!istVerkleinerbar(typ)) return datei;
  try {
    const bild = await createImageBitmap(datei);
    const ziel = zielGroesse(bild.width, bild.height);
    if (!ziel) return datei;
    const leinwand = document.createElement("canvas");
    leinwand.width = ziel.breite;
    leinwand.height = ziel.hoehe;
    leinwand.getContext("2d")?.drawImage(bild, 0, 0, ziel.breite, ziel.hoehe);
    const blob = await new Promise<Blob | null>((ok) => leinwand.toBlob(ok, typ, 0.85));
    return blob && blob.size < datei.size ? blob : datei;
  } catch {
    return datei;
  }
}

export function UnterlagenBereich({
  liveSessionId,
  lessonId,
  unterlagen,
  chatAktiv,
  ankuendigung,
}: {
  liveSessionId: string;
  lessonId: string;
  unterlagen: TrainerUnterlage[];
  chatAktiv: boolean;
  /** Standardtext der Ankündigung für diesen Termin */
  ankuendigung: string;
}) {
  const router = useRouter();
  const [laeuft, setLaeuft] = useState(false);
  const [ankuendigen, setAnkuendigen] = useState(true);
  const [fehler, setFehler] = useState<string[]>([]);
  const [hinweis, setHinweis] = useState<string | null>(null);

  async function hochladen(liste: File[]) {
    setFehler([]);
    setHinweis(null);
    setLaeuft(true);
    const supabase = createClient();
    const neueFehler: string[] = [];
    let geschafft = 0;
    try {
      for (const datei of liste) {
        const typ = unterlageTyp(datei.name, datei.type);
        if (!typ) {
          neueFehler.push(`${datei.name}: Dieses Format geht hier nicht.`);
          continue;
        }
        const inhalt = await verkleinern(datei, typ);
        if (inhalt.size > UNTERLAGEN_MAX_BYTES) {
          neueFehler.push(`${datei.name}: Die Datei ist größer als 50 MB.`);
          continue;
        }
        const pfad = unterlagePfad(liveSessionId, datei.name, crypto.randomUUID());
        const { error } = await supabase.storage.from("lesson-resources").upload(pfad, inhalt, { contentType: typ, upsert: false });
        if (error) {
          neueFehler.push(`${datei.name}: Hochladen hat nicht geklappt.`);
          continue;
        }
        const ergebnis = await unterlageSpeichern(liveSessionId, pfad, datei.name, typ).catch(async () => {
          // Ohne Antwort vom Server: Datei wieder entfernen, damit nichts ohne Eintrag liegen bleibt.
          await supabase.storage.from("lesson-resources").remove([pfad]);
          return { ok: false as const, fehler: "Speichern hat nicht geklappt." };
        });
        if (ergebnis.ok) geschafft += 1;
        else neueFehler.push(`${datei.name}: ${ergebnis.fehler}`);
      }
      if (geschafft > 0 && chatAktiv && ankuendigen) {
        const ergebnis = await unterlagenAnkuendigen(liveSessionId);
        if (ergebnis.ok) setHinweis("Hochgeladen und im Chat angekündigt.");
        else neueFehler.push(ergebnis.fehler);
      } else if (geschafft > 0) {
        setHinweis("Hochgeladen.");
      }
    } finally {
      setFehler(neueFehler);
      setLaeuft(false);
      router.refresh();
    }
  }

  async function entfernen(u: TrainerUnterlage) {
    setFehler([]);
    setHinweis(null);
    setLaeuft(true);
    const ergebnis = await unterlageEntfernen(u.id);
    if (!ergebnis.ok) setFehler([ergebnis.fehler]);
    setLaeuft(false);
    router.refresh();
  }

  const auswahl = (e: React.ChangeEvent<HTMLInputElement>) => {
    const liste = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (liste.length > 0) void hochladen(liste);
  };

  return (
    <div className="mt-4 flex flex-col gap-3">
      <h3 className="text-sm font-semibold text-ink">Unterlagen</h3>

      {unterlagen.length > 0 && (
        <ul className="divide-y divide-line rounded-zeile bg-white">
          {unterlagen.map((u) => (
            <li key={u.id} className="flex min-h-11 items-center gap-3 px-3 py-2 text-sm text-ink">
              <FileText className="size-4 shrink-0 text-ink-muted" aria-hidden="true" />
              <a
                href={`/content/${lessonId}/material/${u.id}?aktion=vorschau`}
                target="_blank"
                rel="noopener noreferrer"
                className={cn("min-w-0 flex-1 truncate rounded underline-offset-2 hover:underline", FOKUS)}
              >
                {u.titel}
                <span className="sr-only"> (öffnet in neuem Tab)</span>
              </a>
              {u.eigene ? (
                <button
                  type="button"
                  disabled={laeuft}
                  onClick={() => entfernen(u)}
                  className={cn("shrink-0 rounded px-1 text-xs text-ink-muted hover:text-ink disabled:opacity-50", FOKUS)}
                >
                  Entfernen<span className="sr-only">: {u.titel}</span>
                </button>
              ) : (
                <span className="shrink-0 text-xs text-ink-muted">von AfCJ</span>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className={cn("flex flex-wrap gap-2", laeuft && "pointer-events-none opacity-60")}>
        <label className={KNOPF}>
          <FileUp className="size-4" aria-hidden="true" />
          {laeuft ? "Wird hochgeladen …" : "Datei oder Bild wählen"}
          <input type="file" multiple accept={UNTERLAGEN_ACCEPT} disabled={laeuft} className="sr-only" onChange={auswahl} />
        </label>
        <label className={cn(KNOPF, "md:hidden")}>
          <Camera className="size-4" aria-hidden="true" />
          Foto aufnehmen
          <input type="file" accept="image/*" capture="environment" disabled={laeuft} className="sr-only" onChange={auswahl} />
        </label>
      </div>
      <p className="text-xs text-ink-muted">PDF, Fotos (JPG, PNG, WebP), Word, PowerPoint, Excel · bis 50 MB</p>

      {chatAktiv && (
        <div className="flex flex-col gap-2 rounded-zeile bg-white p-3">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={ankuendigen}
              onChange={(e) => setAnkuendigen(e.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-brand"
            />
            <span className="flex flex-col">
              <span className="text-sm font-semibold text-ink">Im Chat ankündigen</span>
              <span className="text-xs text-ink-muted">Deine Gruppe bekommt eine Nachricht unter Ankündigungen.</span>
            </span>
          </label>
          {ankuendigen && (
            <p className="ml-8 rounded-zeile bg-subtle px-3 py-2 text-xs text-ink">
              <span className="block text-ink-muted">So sieht die Nachricht aus:</span>
              {ankuendigung}
            </p>
          )}
        </div>
      )}

      <p role="status" aria-live="polite" className={cn("text-sm text-ink", !hinweis && "sr-only")}>
        {laeuft ? "Wird hochgeladen" : hinweis ?? ""}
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
