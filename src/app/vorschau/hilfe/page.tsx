import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { HilfeListe } from "@/app/(learner)/hilfe/hilfe-liste";
import { VokabelBereich } from "@/components/fachsprache/vokabel-bereich";

// Die echte Hilfe-Seite ohne Fachwörter aus der Datenbank, siehe ../page.tsx.

export const metadata: Metadata = { title: "Vorschau Hilfe", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function VorschauHilfePage() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6">
      <VokabelBereich vokabeln={[]} ort="hilfe">
        <HilfeListe />
      </VokabelBereich>
    </main>
  );
}
