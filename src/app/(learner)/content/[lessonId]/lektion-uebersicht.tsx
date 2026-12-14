import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, ChevronDown, CircleCheck, CircleDashed, ClipboardCheck, ListChecks, RotateCcw } from "lucide-react";

import { MarkierterText } from "@/components/fachsprache/vokabel-bereich";
import { Ring } from "@/components/fortschritts-ring";
import { GEWERTETE_DURCHGAENGE } from "@/lib/pruefung";
import { testStand, type TestStand } from "@/lib/lektion-layout";
import { cn } from "@/lib/utils";

import { FOKUS, PRIMAER, SEKUNDAER } from "./knoepfe";
import type { LektionKompetenz, LektionLayout } from "./lektion-daten";
import { MarkCompleteButton } from "./mark-complete-button";
import { Kacheln } from "./taetigkeit-panel";
import { EmpfehlungLink } from "@/components/lern-ereignis/lern-ereignis";

import { TeilschrittAuswertung } from "./teilschritt-auswertung";

// Neue Selbstlern-Lektion (Lektionslayout, Entscheidungen 08.12.2026; nur
// Lektionen ohne SCORM-Paket): Kopf mit Rücklink, Modulzeile und Titel, dann
// zwei gleich gebaute Blöcke „Vorbereitung“ (Kacheln) und „Abschlusstest“
// (hell-lila Box mit Kompetenz-Ring). „geöffnet“ für Lesen/Ansehen: 0085;
// Empfehlungen nach nicht bestandenem Test über Teilschritte: 0086.

function Chip({ children, dunkel = false, lila = false }: { children: React.ReactNode; dunkel?: boolean; lila?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap",
        dunkel ? "bg-ink text-white" : lila ? "bg-brand-tint text-brand" : "border border-line bg-white text-ink"
      )}
    >
      {children}
    </span>
  );
}

function BlockKopf({ id, titel, chip }: { id: string; titel: string; chip: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <h2 id={id} className="text-[19px] font-bold text-ink md:text-[21px]">
        {titel}
      </h2>
      {chip}
    </div>
  );
}

function TestIcon() {
  return (
    <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-brand text-white" aria-hidden="true">
      <ClipboardCheck className="size-7" />
    </span>
  );
}

function ErgebnisZeile({ richtig, gesamt, titel, unter }: { richtig: number; gesamt: number; titel: string; unter?: string }) {
  return (
    <div className="flex items-center gap-4" role="status">
      <TestIcon />
      <p className="flex flex-col">
        <span className="font-heading text-[34px] leading-none text-ink tabular-nums">
          {richtig} / {gesamt}
        </span>
        <span className="mt-1 text-[15px] font-bold text-ink">{titel}</span>
        {unter && <span className="text-[13px] text-ink-muted">{unter}</span>}
      </p>
    </div>
  );
}

function TestInhalt({
  stand,
  lessonId,
  anzahl,
  naechsteHref,
  uebenHref,
  empfehlung,
}: {
  stand: TestStand;
  lessonId: string;
  anzahl: number;
  naechsteHref: string;
  uebenHref: string | null;
  /** Hauptknopf zum empfohlenen Inhalt nach nicht bestandenem Test (0086) */
  empfehlung: { label: string; href: string; ziel: string } | null;
}) {
  const testHref = `/content/${lessonId}/test`;
  if (stand.art === "bestanden") {
    return (
      <>
        <ErgebnisZeile richtig={stand.richtig} gesamt={stand.gesamt} titel="Bestanden · Stark gemacht!" />
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Link href={naechsteHref} className={PRIMAER}>
            {naechsteHref === "/content" ? "Zum Programm" : "Nächste Lektion"}
            <ArrowRight aria-hidden="true" />
          </Link>
          {uebenHref && (
            <Link href={uebenHref} className={SEKUNDAER}>
              Weiter üben
            </Link>
          )}
        </div>
      </>
    );
  }
  if (stand.art === "nicht_bestanden" || stand.art === "verbraucht") {
    const verbraucht = stand.art === "verbraucht";
    return (
      <>
        <ErgebnisZeile
          richtig={stand.richtig}
          gesamt={stand.gesamt}
          titel="Nicht bestanden"
          unter={verbraucht ? `Alle ${GEWERTETE_DURCHGAENGE} Versuche genutzt` : `Versuch ${stand.versuch} von ${GEWERTETE_DURCHGAENGE}`}
        />
        {/* Nach drei Versuchen kein Test mehr, auch nicht zur Übung (Produkt-Lead 11.12.2026). */}
        {verbraucht && (
          <p className="text-[15px] text-ink">
            Diese Lektion zählt jetzt nicht für deine Kompetenz. Weiterüben kannst du trotzdem jederzeit, das hilft dir im Unterricht und
            in der Praxis.
          </p>
        )}
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {empfehlung && (
            <EmpfehlungLink lessonId={lessonId} ziel={empfehlung.ziel} href={empfehlung.href} className={PRIMAER}>
              {empfehlung.label}
              <ArrowRight aria-hidden="true" />
            </EmpfehlungLink>
          )}
          {!verbraucht && (
            <Link href={testHref} className={empfehlung ? SEKUNDAER : PRIMAER}>
              Test nochmal starten
              <RotateCcw aria-hidden="true" />
            </Link>
          )}
          {/* Erklärungen erst nach drei gewerteten Versuchen (Entscheidung 08.12.2026). */}
          {verbraucht && (
            <Link href={`${testHref}/antworten`} className={SEKUNDAER}>
              Antworten ansehen
            </Link>
          )}
        </div>
      </>
    );
  }
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <TestIcon />
        <ul className="flex flex-wrap gap-2" aria-label="Zum Test">
          <li>
            <Chip>
              <ListChecks className="size-3.5" aria-hidden="true" />
              {anzahl} Fragen
            </Chip>
          </li>
          <li>
            <Chip>
              <Check className="size-3.5" aria-hidden="true" />
              bestanden ab 70 %
            </Chip>
          </li>
          <li>
            <Chip>
              <RotateCcw className="size-3.5" aria-hidden="true" />
              {GEWERTETE_DURCHGAENGE} Versuche
            </Chip>
          </li>
        </ul>
      </div>
      <Link href={testHref} className={cn(PRIMAER, "self-stretch sm:self-start")}>
        {stand.art === "laeuft" ? "Test weitermachen" : "Test starten"}
        <ArrowRight aria-hidden="true" />
      </Link>
    </>
  );
}

function RingBox({ k }: { k: LektionKompetenz }) {
  const offen = k.teilschritte.filter((s) => !s.erreicht).length;
  const alleErreicht = offen === 0;
  const titel = alleErreicht
    ? `${k.teilschritte.length} ${k.teilschritte.length === 1 ? "Teilschritt" : "Teilschritte"} erreicht`
    : `+${offen} ${offen === 1 ? "Teilschritt" : "Teilschritte"}`;
  return (
    <div className="flex items-start gap-4 rounded-karte bg-white p-4 md:p-5">
      <Ring prozent={k.prozent} dazu={alleErreicht ? 0 : k.dazu} groesse={84} />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="sr-only">
          {k.name}: {k.prozent} % erreicht{k.dazu > 0 && !alleErreicht ? `, mit dieser Lektion ${k.prozent + k.dazu} %` : ""}.
        </p>
        <p className="text-[16px] font-bold text-ink">{titel}</p>
        <p className="text-[13px] text-ink-muted">{k.name}</p>
        {k.weitere.length > 0 && <p className="text-[12px] text-ink-muted">Auch: {k.weitere.join(", ")}</p>}
        {/* Kann-Sätze sind lang: eingeklappt, damit die Box so hoch bleibt wie die Testseite (09.12.2026). */}
        <details className="group mt-1">
          <summary
            className={cn(
              "flex min-h-11 w-fit cursor-pointer list-none items-center gap-1 rounded-md text-[13px] font-bold text-brand hover:underline [&::-webkit-details-marker]:hidden",
              FOKUS
            )}
          >
            Teilschritte ansehen
            <ChevronDown className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
          </summary>
          <ul className="flex flex-col gap-1.5 pb-1">
            {k.teilschritte.map((s) => (
              <li key={s.id} className="flex items-start gap-2 text-[14px] text-ink">
                {s.erreicht ? (
                  <CircleCheck className="mt-0.5 size-4 shrink-0 text-progress" aria-label="erreicht" />
                ) : (
                  <CircleDashed className="mt-0.5 size-4 shrink-0 text-ink-muted" aria-label="offen" />
                )}
                {/* Nicht markiert: in schmalen Spalten bricht das Layout (14.12.2026); markiert bleibt es im Kompetenz-Panel. */}
                <span>{s.name}</span>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </div>
  );
}

export function LektionUebersicht({ daten, zurueck }: { daten: LektionLayout; zurueck: { href: string; label: string } }) {
  const { lesson, kacheln, pruefung, kompetenz } = daten;
  const done = lesson.status === "abgeschlossen";
  const stand = pruefung ? testStand(pruefung.durchgaenge) : null;
  const wiederholen = stand?.art === "nicht_bestanden" || stand?.art === "verbraucht";
  const naechsteHref = daten.naechsteLektionId ? `/content/${daten.naechsteLektionId}` : "/content";
  const uebenHref = daten.uebenAnzahl > 0 ? `/content/${lesson.id}/ueben/1` : null;

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-2">
        <Link href={zurueck.href} className="flex min-h-11 w-fit items-center gap-1 text-sm text-ink-muted hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden="true" /> {zurueck.label}
        </Link>
        {lesson.modul && (
          <p className="text-[13px] text-ink-muted">
            {lesson.modul.ueberzeile} · {lesson.modul.name}
          </p>
        )}
        <h1 className="font-heading text-[30px] leading-tight text-ink md:text-[40px]">
          <MarkierterText text={lesson.thema ?? lesson.name} ort="lektion" />
        </h1>
      </div>

      {kacheln.length > 0 && (
        <section aria-labelledby="vorbereitung" className="flex flex-col gap-3">
          <BlockKopf id="vorbereitung" titel={wiederholen ? "Wiederholen" : "Vorbereitung"} chip={<Chip>freiwillig</Chip>} />
          <Kacheln kacheln={kacheln} lessonId={lesson.id} />
        </section>
      )}

      <section aria-labelledby="abschluss" className="flex flex-col gap-3">
        <BlockKopf
          id="abschluss"
          titel={pruefung ? "Abschlusstest" : "Abschluss"}
          chip={
            (pruefung ? stand?.art === "bestanden" : done) ? (
              <Chip dunkel>
                <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                {pruefung ? "bestanden" : "erledigt"}
              </Chip>
            ) : (
              <Chip lila>Pflicht</Chip>
            )
          }
        />
        {/* Zweispaltig nur mit Kompetenz-Kreis rechts; ohne Kreis volle Breite, sonst brechen die Chips um (09.12.2026). */}
        <div className={cn("grid gap-4 rounded-karte bg-brand-tint p-4 md:items-start md:p-6", kompetenz && "md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]")}>
          <div className="flex flex-col gap-4">
            {pruefung && stand ? (
              <TestInhalt stand={stand} lessonId={lesson.id} anzahl={pruefung.ziehgroesse}
                naechsteHref={naechsteHref}
                uebenHref={uebenHref}
                // Gibt es die Teilschritt-Box darunter, springt der Hauptknopf dorthin statt
                // auf ein einzelnes Video (Feedback 10.12.2026: wirkte doppelt).
                empfehlung={
                  (stand?.art === "nicht_bestanden" || stand?.art === "verbraucht") && daten.teilschritte && daten.teilschritte.ueben.length > 0
                    ? { label: "Jetzt gezielt üben", href: "#teilschritte", ziel: "gezielt_ueben" }
                    : daten.empfehlung
                }
              />
            ) : done ? (
              <>
                <div className="flex items-center gap-4" role="status">
                  <TestIcon />
                  <p className="text-[15px] font-bold text-ink">Erledigt · Stark gemacht!</p>
                </div>
                <Link href={naechsteHref} className={cn(PRIMAER, "self-stretch sm:self-start")}>
                  {daten.naechsteLektionId ? "Nächste Lektion" : "Zum Programm"}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </>
            ) : (
              <div className="flex items-center gap-4">
                <TestIcon />
                <MarkCompleteButton lessonId={lesson.id} done={done} />
              </div>
            )}
          </div>
          {kompetenz && <RingBox k={kompetenz} />}
        </div>
        {/* Empfehlungen je Teilschritt nach jedem nicht bestandenen Versuch (Story 09.12.2026, 0089; auch nach dem dritten seit 11.12.2026). */}
        {(stand?.art === "nicht_bestanden" || stand?.art === "verbraucht") && daten.teilschritte && (
          <TeilschrittAuswertung
            lessonId={lesson.id}
            testVorbei={stand.art === "verbraucht"}
            ueben={daten.teilschritte.ueben}
            sitzt={daten.teilschritte.sitzt}
            wissensCheckHref={daten.wissensCheck ? `/content/${lesson.id}/ueben/${daten.uebenAnzahl}` : null}
          />
        )}
      </section>
    </div>
  );
}
