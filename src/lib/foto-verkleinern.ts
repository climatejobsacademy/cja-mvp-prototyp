// Fotos vor dem Hochladen im Browser verkleinern (SR-81, SR-124). Nur im
// Browser aufrufen; PDF und Office bleiben, wie sie sind.

import { istVerkleinerbar, zielGroesse } from "@/lib/trainer-unterlagen";

export async function verkleinern(datei: File, typ: string): Promise<Blob> {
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
