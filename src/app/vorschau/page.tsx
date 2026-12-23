import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, ClipboardCheck, FileText, GraduationCap, Languages, Pencil, Play } from "lucide-react";

import { Hauptkarte } from "@/components/lernen/hauptkarte";
import { Knopf, KnopfLink } from "@/components/lernen/knopf";
import { Abschnitt, Text, Titel } from "@/components/lernen/text";
import { Liste, Zeile } from "@/components/lernen/zeile";

// Vorschau der gemeinsamen Bausteine mit erfundenen Beispieldaten: ohne
// eigene Datenbankabfragen, auf Production nicht erreichbar. Wie jede andere
// Seite nur nach Anmeldung (middleware.ts).

export const metadata: Metadata = { title: "Vorschau der Bausteine", robots: { index: false, follow: false } };

// VERCEL_ENV wird bei jeder Anfrage gelesen, nicht nur beim Bauen.
export const dynamic = "force-dynamic";

export default function VorschauPage() {
  if (process.env.VERCEL_ENV === "production") notFound();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-4 py-6 text-ink">
      <Titel>Bausteine</Titel>
      <Liste>
        <Zeile titel="Home, alle Lagen" href="/vorschau/home" />
        <Zeile titel="Selbstlern-Lektion, alle Zustände" href="/vorschau/lektion" />
        <Zeile titel="Videos und Übungen" href="/vorschau/lektion/fokus" />
        <Zeile titel="Abschlusstest" href="/vorschau/lektion/test" />
        <Zeile titel="Abschlusstest: Antworten ansehen" href="/vorschau/lektion/test?art=antworten" />
        <Zeile titel="Prüfungstrainer" href="/vorschau/pruefungstrainer" />
        <Zeile titel="Prüfungstrainer: Frage" href="/vorschau/pruefungstrainer?art=frage" />
        <Zeile titel="Prüfungstrainer: Ergebnis" href="/vorschau/pruefungstrainer?art=ergebnis" />
        <Zeile titel="Sprachtrainer" href="/vorschau/sprachtrainer" />
        <Zeile titel="Kompetenzen" href="/vorschau/kompetenzen" />
        <Zeile titel="Programm" href="/vorschau/programm" />
        <Zeile titel="Lektion: ältere Bausteine" href="/vorschau/lektion/bausteine" />
        <Zeile titel="Stundenplan" href="/vorschau/stundenplan" />
        <Zeile titel="Praxisauftrag, alle Schritte" href="/vorschau/praxisflow" />
        <Zeile titel="Kompetenz-Fenster" href="/vorschau/kompetenzen?art=fenster" />
        <Zeile titel="Worterklärung" href="/vorschau/woerter" />
        <Zeile titel="Worterklärung im Kompetenz-Fenster" href="/vorschau/woerter?art=panel" />
        <Zeile titel="Fachsprache-Einheit" href="/vorschau/fachsprache" />
        <Zeile titel="Warm-up" href="/vorschau/fachsprache?art=warmup" />
        <Zeile titel="Hilfe" href="/vorschau/hilfe" />
        <Zeile titel="Kopf mit Chat" href="/vorschau/kopf" />
        <Zeile titel="Fokus-Rahmen: Video" href="/vorschau/fokus" />
        <Zeile titel="Fokus-Rahmen: Abschluss" href="/vorschau/fokus?art=abschluss" />
        <Zeile titel="Fokus-Rahmen: Alle Phasen" href="/vorschau/fokus?art=phasen" />
      </Liste>

      <section data-bild="home" className="flex flex-col gap-6">
        <Titel ebene={2}>Hallo Amal</Titel>
        <Hauptkarte
          oben="Wissen festigen"
          angabe="Test offen"
          titel="Schütz und Relais"
          aktion={
            <KnopfLink art="haupt" breit href="/vorschau">
              Weiterlernen <ArrowRight aria-hidden="true" />
            </KnopfLink>
          }
        />
        <Abschnitt id="jeden-tag" titel="Jeden Tag ein bisschen">
          <Liste>
            <Zeile icon={GraduationCap} titel="Prüfungstrainer" angabe="10 Min" href="/vorschau" />
            <Zeile erledigt titel="Sprachtrainer" />
          </Liste>
        </Abschnitt>
      </section>

      <section data-bild="lektion" className="flex flex-col gap-6">
        <Titel ebene={2}>Schütz und Relais</Titel>
        <Abschnitt id="vorbereiten" titel="Zum Vorbereiten" angabe="Freiwillig">
          <Text>Wir empfehlen es dir vor dem Test.</Text>
          <Liste>
            <Zeile icon={FileText} titel="Lesen" angabe="Skript" href="/vorschau" />
            <Zeile icon={Play} titel="Ansehen" angabe="4 Videos" href="/vorschau" />
            <Zeile icon={Pencil} titel="Üben" angabe="5 Übungen" href="/vorschau" />
          </Liste>
        </Abschnitt>
        <Hauptkarte
          titel="Test"
          angabe="Pflicht"
          text="Mit 7 von 10 ist die Lektion geschafft."
          aktion={
            <KnopfLink art="haupt" breit href="/vorschau">
              Test starten <ArrowRight aria-hidden="true" />
            </KnopfLink>
          }
        />
      </section>

      <section data-bild="knoepfe" className="flex flex-col items-start gap-4">
        <Titel ebene={2}>Knöpfe und Zeilen</Titel>
        <Knopf art="haupt">Hauptaktion</Knopf>
        <Knopf art="haupt" disabled>
          Gesperrt
        </Knopf>
        <Knopf art="neben">Nebenaktion</Knopf>
        <Knopf art="text">Überspringen</Knopf>
        <div className="w-full">
          <Liste>
            <Zeile icon={Languages} titel="Ein sehr langer Titel für eine Zeile, der am Handy umbrechen muss" angabe="5 Min" href="/vorschau" />
            <Zeile icon={FileText} titel="Leitungsschutzschalter und Fehlerstromschutzschalter" angabe="4 Videos" href="/vorschau" />
            <Zeile icon={ClipboardCheck} titel="Ohne Ziel, ohne Pfeil" />
          </Liste>
        </div>
        <div className="w-full">
          <Hauptkarte titel="Leitungsschutzschalter und Fehlerstromschutzschalter" angabe="Pflicht" />
        </div>
      </section>
    </main>
  );
}
