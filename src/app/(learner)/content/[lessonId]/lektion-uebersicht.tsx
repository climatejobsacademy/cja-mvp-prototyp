import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronDown, CircleCheck, CircleDashed, GraduationCap, RotateCcw } from "lucide-react";
import type { ReactNode } from "react";

import { MarkierterText, VokabelPlatz } from "@/components/fachsprache/vokabel-bereich";
import { Ring } from "@/components/fortschritts-ring";
import { EmpfehlungLink, PruefungstrainerLink } from "@/components/lern-ereignis/lern-ereignis";
import { Hauptkarte } from "@/components/lernen/hauptkarte";
import { KnopfLink, knopfStil } from "@/components/lernen/knopf";
import { Abschnitt, Text, Titel, UMBRUCH } from "@/components/lernen/text";
import { Liste, ZEILE_ANTIPPBAR, ZEILE_STIL, ZeileInhalt } from "@/components/lernen/zeile";
import { testStand, type TestStand } from "@/lib/lektion-layout";
import { GEWERTETE_DURCHGAENGE, mindestRichtig } from "@/lib/pruefung";
import { cn } from "@/lib/utils";

import { FOKUS } from "./knoepfe";
import type { LektionKompetenz, LektionLayout } from "./lektion-daten";
import { MarkCompleteButton } from "./mark-complete-button";
import { TaetigkeitListe } from "./taetigkeit-panel";
import { TeilschrittAuswertung } from "./teilschritt-auswertung";

// Selbstlern-Lektion ohne SCORM-Paket (Lektionslayout 08.12.2026, neue
// Oberfläche 22.12.2026): „Zum Vorbereiten“ ist freiwillig, Pflicht ist nur
// der Test, und er ist immer sofort startbar. Keine Nummern und kein
// gemeinsamer Balken, beides sah nach „alles muss gemacht werden“ aus.
// „geöffnet“ für Lesen/Ansehen: 0085; Empfehlungen nach nicht bestandenem
// Test über Teilschritte: 0086.

type Empfehlung = { label: string; href: string; ziel: string };

function TestKarte({
  stand,
  lessonId,
  anzahl,
  weiter,
  empfehlung,
}: {
  stand: TestStand;
  lessonId: string;
  anzahl: number;
  weiter: ReactNode;
  /** Hauptknopf zum empfohlenen Inhalt nach nicht bestandenem Test (0086) */
  empfehlung: Empfehlung | null;
}) {
  const testHref = `/content/${lessonId}/test`;
  if (stand.art === "bestanden") {
    return <Hauptkarte oben="Abschlusstest" titel="Geschafft!" ergebnis={`${stand.richtig} von ${stand.gesamt}`} aktion={weiter} />;
  }
  if (stand.art === "nicht_bestanden" || stand.art === "verbraucht") {
    const verbraucht = stand.art === "verbraucht";
    const uebrig = stand.art === "nicht_bestanden" ? GEWERTETE_DURCHGAENGE - stand.versuch : 0;
    return (
      <Hauptkarte
        ton="nochmal"
        oben="Abschlusstest"
        titel={verbraucht ? "Hier geht es weiter" : "Noch nicht geschafft"}
        ergebnis={`${stand.richtig} von ${stand.gesamt}`}
        text={
          verbraucht
            ? `Der Test hat nicht geklappt, und alle ${GEWERTETE_DURCHGAENGE} Versuche sind genutzt. Diese Lektion zählt jetzt nicht für deine Kompetenz. Üben hilft dir trotzdem.`
            : `Du brauchst ${mindestRichtig(stand.gesamt)} richtige Antworten. Du hast noch ${uebrig} ${uebrig === 1 ? "Versuch" : "Versuche"}.`
        }
        aktion={
          <>
            {empfehlung && (
              <EmpfehlungLink lessonId={lessonId} ziel={empfehlung.ziel} href={empfehlung.href} className={knopfStil("haupt", true)}>
                {empfehlung.label} <ArrowRight aria-hidden="true" />
              </EmpfehlungLink>
            )}
            {/* Nach drei Versuchen kein Test mehr, auch nicht zur Übung (11.12.2026); die Erklärungen
                gibt es erst dann (08.12.2026). */}
            {verbraucht ? (
              <KnopfLink art="neben" breit href={`${testHref}/antworten`}>
                Antworten ansehen
              </KnopfLink>
            ) : (
              <KnopfLink art={empfehlung ? "neben" : "haupt"} breit href={testHref}>
                Test nochmal starten <RotateCcw aria-hidden="true" />
              </KnopfLink>
            )}
          </>
        }
      />
    );
  }
  const laeuft = stand.art === "laeuft";
  return (
    <Hauptkarte
      titel="Abschlusstest"
      angabe="Pflicht"
      text={
        laeuft
          ? `Du hast schon angefangen, deine Antworten sind gespeichert. Mit ${mindestRichtig(anzahl)} von ${anzahl} ist die Lektion geschafft.`
          : `Mit ${mindestRichtig(anzahl)} von ${anzahl} ist die Lektion geschafft. Du hast ${GEWERTETE_DURCHGAENGE} Versuche.`
      }
      aktion={
        <KnopfLink art="haupt" breit href={testHref}>
          {laeuft ? "Test weitermachen" : "Test starten"} <ArrowRight aria-hidden="true" />
        </KnopfLink>
      }
    />
  );
}

/** Kompetenz der Lektion: Ring (Kreis = Kompetenz) und eingeklappt die Teilschritte. */
function KompetenzKarte({ k }: { k: LektionKompetenz }) {
  const offen = k.teilschritte.filter((s) => !s.erreicht).length;
  const alleErreicht = offen === 0;
  const gesamt = k.teilschritte.length;
  const wort = gesamt === 1 ? "Teilschritt" : "Teilschritte";
  const angabe = alleErreicht
    ? `${gesamt} ${wort} erreicht`
    : offen === gesamt
      ? `${gesamt} ${wort} in dieser Lektion`
      : `${gesamt - offen} von ${gesamt} Teilschritten erreicht`;
  return (
    <div className="flex items-start gap-4 rounded-zeile border border-line bg-card p-4 text-ink">
      <Ring prozent={k.prozent} dazu={alleErreicht ? 0 : k.dazu} groesse={84} />
      <div className={cn(UMBRUCH, "flex flex-1 flex-col")}>
        <p className="sr-only">
          {k.prozent} % erreicht{k.dazu > 0 && !alleErreicht ? `, mit dieser Lektion ${k.prozent + k.dazu} %` : ""}.
        </p>
        <p className="text-[17px] font-semibold">{k.name}</p>
        {k.weitere.length > 0 && <p className="text-[16px]">Auch: {k.weitere.join(", ")}</p>}
        {/* Kann-Sätze sind lang, deshalb eingeklappt (09.12.2026); offen, sobald alle erreicht sind. */}
        <details className="group" open={alleErreicht}>
          <summary
            className={cn(
              "flex min-h-11 w-fit cursor-pointer list-none items-center gap-1 rounded-md text-[16px] font-bold underline underline-offset-4 [&::-webkit-details-marker]:hidden",
              FOKUS
            )}
          >
            {angabe}
            <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
          </summary>
          <ul role="list" className="flex flex-col gap-2 pb-1">
            {k.teilschritte.map((s) => (
              <li key={s.id} className="flex items-start gap-2 text-[16px]">
                {s.erreicht ? (
                  <CircleCheck className="mt-0.5 size-5 shrink-0 text-progress" role="img" aria-label="erreicht" />
                ) : (
                  <CircleDashed className="mt-0.5 size-5 shrink-0" role="img" aria-label="offen" />
                )}
                {/* Nicht markiert: in schmalen Spalten bricht das Layout (14.12.2026); markiert bleibt es im Kompetenz-Panel. */}
                <span className={UMBRUCH}>{s.name}</span>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </div>
  );
}

export function LektionUebersicht({
  daten,
  zurueck,
  pruefungstrainerHref = null,
}: {
  daten: LektionLayout;
  zurueck: { href: string; label: string };
  /** SR-118: gesetzt, sobald der Prüfungstrainer freigeschaltet ist und die Lektion im Stundenplan dran war */
  pruefungstrainerHref?: string | null;
}) {
  const { lesson, kacheln, pruefung, kompetenz, teilschritte } = daten;
  const done = lesson.status === "abgeschlossen";
  const stand = pruefung ? testStand(pruefung.durchgaenge) : null;
  const wiederholen = stand?.art === "nicht_bestanden" || stand?.art === "verbraucht";
  // Mit Ergebnis steht es oben, vorher die Vorbereitung.
  const ergebnisZuerst = wiederholen || stand?.art === "bestanden" || (!stand && done);
  // Gibt es die Teilschritt-Box, springt der Hauptknopf dorthin statt auf ein
  // einzelnes Video (Feedback 10.12.2026: wirkte doppelt).
  const empfehlung: Empfehlung | null =
    wiederholen && teilschritte && teilschritte.ueben.length > 0
      ? { label: "Jetzt gezielt üben", href: "#teilschritte", ziel: "gezielt_ueben" }
      : daten.empfehlung;
  const weiter = (
    <KnopfLink art="haupt" breit href={daten.naechsteLektionId ? `/content/${daten.naechsteLektionId}` : "/content"}>
      {daten.naechsteLektionId ? "Nächste Lektion" : "Zum Programm"} <ArrowRight aria-hidden="true" />
    </KnopfLink>
  );

  const vorbereiten = kacheln.length > 0 && (
    <Abschnitt id="vorbereiten" titel={ergebnisZuerst ? "Zum Wiederholen" : "Zum Vorbereiten"} angabe="Freiwillig">
      {pruefung && !ergebnisZuerst && <Text>Wir empfehlen es dir vor dem Test.</Text>}
      <TaetigkeitListe kacheln={kacheln} lessonId={lesson.id} />
    </Abschnitt>
  );
  // SR-118: nach jedem Abschlusstest, unabhängig von Ergebnis und Versuch. Nicht, solange ein Versuch
  // läuft: Der Prüfungstrainer zeigt sofort Lösungen aus demselben Fragenpool.
  const testGemacht = !!pruefung?.durchgaenge.length && pruefung.durchgaenge.every((d) => d.richtig !== null);
  const wiederholenLink = testGemacht && pruefungstrainerHref && (
    <Abschnitt id="jeden-tag" titel="Jeden Tag ein bisschen">
      <Liste>
        <PruefungstrainerLink einstieg="abschlusstest" href={pruefungstrainerHref} className={cn(ZEILE_STIL, ZEILE_ANTIPPBAR)}>
          <ZeileInhalt icon={GraduationCap} titel="Diese Fragen im Prüfungstrainer wiederholen" pfeil />
        </PruefungstrainerLink>
      </Liste>
    </Abschnitt>
  );
  const abschluss = (
    <div className="flex flex-col gap-5">
      {pruefung && stand ? (
        <TestKarte stand={stand} lessonId={lesson.id} anzahl={pruefung.ziehgroesse} weiter={weiter} empfehlung={empfehlung} />
      ) : done ? (
        <Hauptkarte titel="Geschafft!" text={<span role="status">Diese Lektion ist erledigt.</span>} aktion={weiter} />
      ) : (
        <Hauptkarte
          titel="Lektion abschließen"
          angabe="Pflicht"
          text="Bist du fertig? Dann markiere die Lektion als erledigt."
          aktion={<MarkCompleteButton lessonId={lesson.id} done={done} haupt />}
        />
      )}
      {/* Empfehlungen je Teilschritt nach jedem nicht bestandenen Versuch (Story 09.12.2026, 0089; auch nach dem dritten seit 11.12.2026). */}
      {wiederholen && teilschritte && (
        <TeilschrittAuswertung
          lessonId={lesson.id}
          testVorbei={stand?.art === "verbraucht"}
          ueben={teilschritte.ueben}
          sitzt={teilschritte.sitzt}
          wissensCheckHref={daten.wissensCheck ? `/content/${lesson.id}/ueben/${daten.uebenAnzahl}` : null}
        />
      )}
      {wiederholenLink}
    </div>
  );
  const staerkt = kompetenz && (
    <Abschnitt id="staerkt" titel={kompetenz.teilschritte.length > 0 && kompetenz.teilschritte.every((t) => t.erreicht) ? "Das kannst du jetzt" : "Das stärkst du hier"}>
      <KompetenzKarte k={kompetenz} />
    </Abschnitt>
  );

  return (
    <div data-breit className="flex flex-col gap-5">
      <div className="flex flex-col">
        <Link href={zurueck.href} className={cn("flex min-h-11 w-fit items-center gap-2 rounded-md text-[16px] text-ink hover:underline", FOKUS)}>
          <ArrowLeft className="size-5" aria-hidden="true" /> {zurueck.label}
        </Link>
        {lesson.modul && (
          <p className="text-[16px] text-ink">
            {lesson.modul.ueberzeile} · {lesson.modul.name}
          </p>
        )}
        <VokabelPlatz>
          <Titel>
            <MarkierterText text={lesson.thema ?? lesson.name} ort="lektion" />
          </Titel>
        </VokabelPlatz>
      </div>

      {/* Am Handy untereinander, am Laptop zwei Spalten. Die Reihenfolge im Code ist überall die sichtbare. */}
      <div className={cn("grid grid-cols-1 items-start gap-6 md:gap-8", (vorbereiten || staerkt) && "min-[960px]:grid-cols-2")}>
        {ergebnisZuerst ? (
          <>
            {abschluss}
            {(vorbereiten || staerkt) && (
              <div className="flex flex-col gap-6">
                {vorbereiten}
                {staerkt}
              </div>
            )}
          </>
        ) : (
          <>
            {vorbereiten}
            <div className="flex flex-col gap-6">
              {abschluss}
              {staerkt}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
