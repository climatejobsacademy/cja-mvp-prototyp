import { createClient } from "@/lib/supabase/server";
import {
  dateinameAusPfad,
  formatBezeichnung,
  groesseFormatieren,
  hatVorschau,
  istSichererLink,
} from "@/lib/materialien";

export const MATERIAL_BUCKET = "lesson-resources";

export type Material =
  | {
      id: string;
      art: "datei";
      titel: string;
      dateiname: string;
      format: string;
      groesse: string | null;
      vorschau: boolean;
    }
  | { id: string; art: "link"; titel: string; url: string };

/**
 * Materialien einer Lektion in der Reihenfolge von lesson_resource.reihenfolge.
 * Sichtbarkeit regelt RLS (fn_kann_lektion_lesen, 0023): ohne Einschreibung
 * oder bei unveröffentlichter Lektion kommt eine leere Liste zurück.
 * Signierte Links entstehen erst beim Klick im Route Handler
 * (content/[lessonId]/material/[resourceId]/route.ts), nicht hier.
 *
 * Die Größe kommt aus dem Speicher und kostet eine Anfrage je Datei. Wer sie
 * nicht anzeigt, lässt sie mit `mitGroesse: false` weg (Ladezeit, 22.12.2026).
 */
export async function getLessonMaterialien(lessonId: string, { mitGroesse = true }: { mitGroesse?: boolean } = {}): Promise<Material[]> {
  const supabase = await createClient();

  const { data: ressourcen } = await supabase
    .from("lesson_resource")
    .select("id, reihenfolge, typ, titel, file_asset_id, external_url")
    .eq("lesson_id", lessonId)
    .order("reihenfolge", { ascending: true });

  if (!ressourcen?.length) return [];

  const fileAssetIds = ressourcen
    .map((r) => r.file_asset_id)
    .filter((id): id is string => id !== null);

  const { data: fileAssets } = fileAssetIds.length
    ? await supabase.from("file_asset").select("id, dateityp, storage_pfad").in("id", fileAssetIds)
    : { data: [] as { id: string; dateityp: string; storage_pfad: string }[] };
  const fileAssetById = new Map((fileAssets ?? []).map((fa) => [fa.id, fa]));

  // Größe und MIME-Typ gezielt je Datei, nicht über list(): Dort prüft die
  // Datenbank die Leserechte für jede Datei im Bucket, das dauerte mehrere
  // Sekunden. Fehlt die Auskunft, bleibt nur die Größe leer.
  const metadatenByPfad = new Map<string, { size?: number; mimetype?: string }>();
  await Promise.all(
    (fileAssets ?? [])
      .filter((fa) => mitGroesse || !fa.dateityp)
      .map(async (fa) => {
        const { data } = await supabase.storage.from(MATERIAL_BUCKET).info(fa.storage_pfad);
        if (data) metadatenByPfad.set(fa.storage_pfad, { size: data.size, mimetype: data.contentType });
      })
  );

  const materialien: Material[] = [];
  for (const r of ressourcen) {
    if (r.typ === "link") {
      // Nur https-Links anzeigen; alles andere wird nicht als Link gerendert.
      if (istSichererLink(r.external_url)) {
        materialien.push({ id: r.id, art: "link", titel: r.titel, url: r.external_url });
      }
      continue;
    }

    const fa = r.file_asset_id ? fileAssetById.get(r.file_asset_id) : undefined;
    if (!fa) continue;
    const meta = metadatenByPfad.get(fa.storage_pfad);
    const mimetype = fa.dateityp || meta?.mimetype || null;
    const dateiname = dateinameAusPfad(fa.storage_pfad);
    materialien.push({
      id: r.id,
      art: "datei",
      titel: r.titel,
      dateiname,
      format: formatBezeichnung(mimetype, dateiname),
      groesse: groesseFormatieren(meta?.size),
      vorschau: hatVorschau(mimetype),
    });
  }

  return materialien;
}
