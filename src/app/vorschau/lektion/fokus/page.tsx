import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { FokusSeite } from "@/app/(learner)/content/[lessonId]/fokus-seite";
import { UebungKarte } from "@/app/(learner)/content/[lessonId]/uebungen-abschnitt";
import { VideoFokus } from "@/app/(learner)/content/[lessonId]/video-fokus";
import { WissensCheckKarte } from "@/app/(learner)/content/[lessonId]/wissens-check";
import { VokabelBereich } from "@/components/fachsprache/vokabel-bereich";
import { LernhilfenProvider } from "@/components/lernhilfen/chat-hinweis-kontext";
import { naechsterSchritt, zielHref } from "@/lib/lektion-layout";
import type { Frage } from "@/lib/pruefung";
import type { Station, Uebung } from "@/lib/uebung";

import { WOERTER as VOKABELN } from "../../beispiel-woerter";
import { BeispielStand } from "../../kopf/beispiel-stand";
import { kachel } from "../beispiel-kachel";

// Die echten Fokus-Seiten „Ansehen“ und „Üben“ mit erfundenen Beispieldaten,
// siehe ../../page.tsx. ?art=<Beispiel>. „Prüfen“ meldet hier einen Fehler, weil
// es die Aufgaben in der Datenbank nicht gibt; die Links führen ins Leere.

export const metadata: Metadata = { title: "Vorschau Videos und Übungen", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const LEKTION = "00000000-0000-0000-0000-000000000000";

const ARTEN = {
  video: "Video",
  "video-letztes": "Letztes Video, Lektion ohne Test",
  reihenfolge: "Reihenfolge",
  lueckentext: "Lückentext",
  zuordnen: "Zuordnen",
  bild: "Beschriften im Bild",
  fehler: "Fehler im Bild",
  ende: "Übung geschafft",
  "wissens-check": "Wissens-Check",
} as const;
type Art = keyof typeof ARTEN;

const BILD = { url: "/og-image.png", alt: "Beispielbild", quelle: "Beispielquelle" };

function station(nr: number, teil: Partial<Station> = {}): Station {
  return {
    id: `00000000-0000-0000-0000-00000000000${nr}`,
    kennung: `S${nr}`,
    bild: null,
    text: null,
    schritte: [],
    stelle: null,
    geloestMit: null,
    versuche: 0,
    fehlversuche: 0,
    zuletztRichtig: null,
    loesungGesehen: false,
    ...teil,
  };
}

function uebung(format: Uebung["format"], titel: string, anleitung: string, stationen: Station[], teil: Partial<Uebung> = {}): Uebung {
  return { id: format, format, titel, anleitung, bild: null, optionen: [], lueckentext: null, stationen, ...teil };
}

const WOERTER = ["Kontakt", "Schütz", "Spule", "Steuerstrom"].map((wert) => ({ wert, bild: null }));
const SCHRITTE = ["Spannungsfreiheit feststellen", "Freischalten", "Gegen Wiedereinschalten sichern", "Benachbarte, unter Spannung stehende Teile abdecken"];
const REIHENFOLGE = uebung("reihenfolge", "Sicher freischalten", "Bring die Schritte in die richtige Reihenfolge.", [
  station(1, { text: "Was machst du zuerst?", schritte: SCHRITTE }),
  station(2, { schritte: SCHRITTE }),
]);

const UEBUNGEN: Partial<Record<Art, Uebung>> = {
  reihenfolge: REIHENFOLGE,
  lueckentext: uebung("lueckentext", "So schaltet ein Schütz", "Wähle das passende Wort für jede Lücke.", [station(1), station(2)], {
    optionen: WOERTER,
    lueckentext: "Strom fließt durch die {S1}. Dann zieht das {S2} an und schließt seine Kontakte.",
  }),
  zuordnen: uebung("zuordnen", "Was gehört zusammen?", "Wähle das passende Bauteil.", [station(1, { text: "Zieht an, wenn Strom fließt" }), station(2, { text: "Schließt den Stromkreis" })], { optionen: WOERTER }),
  bild: uebung("beschriften", "Bauteile benennen", "Wähle den richtigen Namen für jede Stelle.", [station(1, { stelle: { x: 30, y: 40 } }), station(2, { stelle: { x: 70, y: 60 } })], { bild: BILD, optionen: WOERTER }),
  fehler: uebung("fehler", "Finde den Fehler", "Tippe auf die Stelle, die nicht stimmt.", [station(1, { text: "Wo ist der Fehler?" })], { bild: BILD }),
  ende: uebung("lueckentext", "So schaltet ein Schütz", "", [1, 2, 3].map((n) => station(n, { versuche: 1, zuletztRichtig: true, geloestMit: "Spule" })), { optionen: WOERTER, lueckentext: "{S1} {S2} {S3}" }),
};

const FRAGEN: Frage[] = [1, 2, 3].map((nr) => ({
  id: `f${nr}`,
  position: nr,
  rechnen: false,
  text: "Was passiert, wenn Strom durch die Spule fließt?",
  bild: null,
  optionen: ["Das Schütz zieht an.", "Das Schütz fällt ab.", "Es passiert nichts."].map((text, i) => ({ nr: i + 1, text, bild: null })),
  antwort: null,
}));

export default async function VorschauLektionFokusPage({ searchParams }: { searchParams: Promise<{ art?: string }> }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  const { art: roh } = await searchParams;
  const art: Art = roh && Object.hasOwn(ARTEN, roh) ? (roh as Art) : "video";
  const video = art === "video" || art === "video-letztes";
  const mitTest = art !== "video-letztes";
  const t = video ? "ansehen" : "ueben";
  const nr = art === "video-letztes" ? 4 : art === "wissens-check" ? 5 : 2;
  const weiter = naechsterSchritt(t, nr, { ansehen: 4, ueben: mitTest ? 5 : 0 }, mitTest);
  const ziel = { label: weiter.label, href: zielHref(LEKTION, weiter.ziel) };
  const kacheln = [
    kachel("lesen", "1 PDF", ["Skript"], 1, null),
    kachel("ansehen", "4 Videos", ["So schaltet ein Schütz", "Das Relais", "Selbsthaltung", "Schütz im Schaltplan"], 1, null),
    kachel("ueben", "5 Übungen", ["Bauteile benennen", "Reihenfolge", "Lückentext", "Fehler im Bild", "Wissens-Check"], 0, null),
  ];
  const beispiel = UEBUNGEN[art];

  return (
    <LernhilfenProvider chat>
      <BeispielStand stand={{ hinweis: { art: "nachrichten", anzahl: 2 }, gesamt: 2 }} />
      <FokusSeite key={art} lessonId={LEKTION} taetigkeit={t} nr={nr} anzahl={video ? 4 : 5} kacheln={kacheln} weiter={weiter.ziel} mitTest={mitTest}>
        <VokabelBereich vokabeln={VOKABELN} ort={video ? "video" : "uebung"}>
        {video ? (
          <VideoFokus video={{ id: "v", titel: "So schaltet ein Schütz", url: "https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=30&end=90" }} lessonId={LEKTION} weiter={ziel} />
        ) : beispiel ? (
          <UebungKarte uebung={beispiel} fokus={{ weiter: ziel }} />
        ) : (
          <WissensCheckKarte lessonId={LEKTION} fragen={FRAGEN} weiter={ziel} />
        )}
        </VokabelBereich>
        <nav aria-label="Zustände der Vorschau" className="mt-16 flex flex-wrap gap-x-5 border-t border-line pt-4">
          {Object.entries(ARTEN).map(([k, name]) => (
            <Link key={k} href={`/vorschau/lektion/fokus?art=${k}`} aria-current={k === art ? "page" : undefined} className="flex min-h-11 items-center text-[16px] underline aria-[current=page]:font-bold">
              {name}
            </Link>
          ))}
        </nav>
      </FokusSeite>
    </LernhilfenProvider>
  );
}
