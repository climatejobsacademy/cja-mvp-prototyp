import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LernhilfenProvider, type ChatStand } from "@/components/lernhilfen/chat-hinweis-kontext";
import { Text, Titel } from "@/components/lernen/text";
import { Liste, Zeile } from "@/components/lernen/zeile";
import { AppNav } from "@/components/nav/app-nav";

import { BeispielStand } from "./beispiel-stand";

// Der echte Kopf der Lernenden mit erfundenen Beispieldaten, siehe ../page.tsx.
// ?chat=ruhig|nachrichten|ankuendigung|viele. Der Chat öffnet sich hier nicht.

export const metadata: Metadata = { title: "Vorschau Kopf", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const STAENDE: Record<string, { name: string; stand: ChatStand }> = {
  ruhig: { name: "Nichts Neues", stand: { hinweis: { art: "ruhig" }, gesamt: 0 } },
  nachrichten: { name: "Neue Nachrichten", stand: { hinweis: { art: "nachrichten", anzahl: 2 }, gesamt: 2 } },
  ankuendigung: { name: "Neue Ankündigung", stand: { hinweis: { art: "ankuendigung", anzahl: 1, vorname: "Mia" }, gesamt: 1 } },
  viele: { name: "Sehr viele Nachrichten", stand: { hinweis: { art: "nachrichten", anzahl: 120 }, gesamt: 120 } },
};

export default async function VorschauKopfPage({ searchParams }: { searchParams: Promise<{ chat?: string }> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const { chat } = await searchParams;
  const { name, stand } = (chat && Object.hasOwn(STAENDE, chat) && STAENDE[chat]) || STAENDE.nachrichten;
  return (
    <LernhilfenProvider>
      <BeispielStand stand={stand} />
      {/* Konto-Menü stillgelegt: es würde das echte Konto der angemeldeten Person ändern. */}
      <div className="contents [&_[aria-label=Account-Menü]]:pointer-events-none">
      <AppNav
        name="Amal Beispiel"
        rufname="Amal"
        fotoUrl={null}
        email="amal@example.org"
        programmeName="Beispielprogramm"
        cohortName="Beispielgruppe"
        organisationLogo={{ src: "/og-image.png", alt: "Beispiel-Logo" }}
        chat
      />
      </div>
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6 pb-24">
        <Titel>{name}</Titel>
        <Text>So sieht der Chat oben rechts in diesem Zustand aus.</Text>
        <Liste>
          {Object.entries(STAENDE).map(([k, s]) => (
            <Zeile key={k} titel={s.name} href={`/vorschau/kopf?chat=${k}`} />
          ))}
        </Liste>
      </main>
    </LernhilfenProvider>
  );
}
