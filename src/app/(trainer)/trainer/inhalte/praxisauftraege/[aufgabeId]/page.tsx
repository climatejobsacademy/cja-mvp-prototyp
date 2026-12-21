import Link from "next/link";
import { notFound } from "next/navigation";

import { getAufgabeKontrollschritte } from "@/lib/queries/trainer-kontrollschritte";

import { SeitenKopf } from "../../../seiten-kopf";
import { KontrollschritteEditor } from "./kontrollschritte-editor";

// Inhalte › Praxisaufträge › Aufgabe (SR-123, SR-124): Kontrollschritte und
// Unterlagen pflegen (Canvas „Praxisaufträge pflegen“, Variante A).
// Trainer:innen ohne Praxistag im Programm der Aufgabe lesen nichts (Policy
// 0111) und bekommen „nicht gefunden“.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function KontrollschrittePflegen({ params }: { params: Promise<{ aufgabeId: string }> }) {
  const { aufgabeId } = await params;
  if (!UUID.test(aufgabeId)) notFound();
  const daten = await getAufgabeKontrollschritte(aufgabeId);
  if (!daten) notFound();

  return (
    <div className="flex flex-col gap-5">
      <Link href="/trainer/inhalte/praxisauftraege" className="text-sm font-semibold text-brand underline-offset-2 hover:underline">
        ‹ Praxisaufträge
      </Link>
      <SeitenKopf titel={daten.aufgabe.titel} hinweis={daten.aufgabe.ort ? `${daten.aufgabe.ort} · Pool` : "Pool"} />
      {daten.aufgabe.gefuehrt ? (
        <KontrollschritteEditor
          aufgabeId={daten.aufgabe.id}
          schritte={daten.schritte}
          vorlagen={daten.vorlagen}
          vorlageId={daten.aufgabe.vorlageId}
          ohnePruefung={daten.ohnePruefung}
          dateien={daten.dateien}
        />
      ) : (
        <p className="rounded-2xl bg-brand-tint p-5 text-[15px] text-ink-muted">Diese Aufgabe hat keinen geführten Ablauf und damit keine Kontrollschritte.</p>
      )}
    </div>
  );
}
