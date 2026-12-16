import Link from "next/link";
import { ArrowRight, BookOpen, CalendarOff, ClipboardCheck, FlaskConical, GraduationCap, Hourglass, PartyPopper, Play, Video, Wrench } from "lucide-react";

import { GeschafftZeichen } from "@/components/geschafft-zeichen";
import { PruefungstrainerLink } from "@/components/lern-ereignis/lern-ereignis";

import { spuren, stunden, type Tagestyp } from "@/lib/stundenplan";
import { TrainerZeile } from "@/components/trainer-zeile";
import { fortschrittKurz, fortschrittText } from "@/lib/praxistag-kachel";
import type { SonderEintrag } from "@/lib/queries/schedule";
import type { SonderterminArt } from "@/lib/database.types";
import { cn } from "@/lib/utils";

import { JetztLinie } from "./jetzt-linie";
import type { Chip, Ganztag, TagModell } from "./plan-modell";
import { FortschrittZeile, TerminBlock } from "./termin-block";

// Stundenplan v2 (SR-13, SR-73): gemeinsame
// Bausteine von Woche, Tag und Monat. Aktivitätsfarben wie Home und
// Kompetenzen: Live = Lila (--brand), Selbstlernen = Eco Green, Praxis = Coral --
// immer Icon + Text, nie nur Farbe. Änderungsliste Geschäftsführung 2026-10-10: ruhiger
// -- kein Rahmen, feine Stundenlinien, Vergangenes weiß und grau.

/**
 * Neben dem Zeitraum nur noch ein Symbol für die Art der Woche statt
 * "· Woche 2 · Theorie (online)" (Entscheidung Geschäftsführung 2026-10-12): Kamera =
 * Theorie, Werkzeug = Praxis, Buch = Selbstlernen, in den Aktivitätsfarben.
 * Der Name steht für Screenreader und als Tooltip dabei.
 */
const WOCHENTYP: Record<Tagestyp, { text: string; Icon: typeof Video; farbe: string }> = {
  theorie: { text: "Theoriewoche", Icon: Video, farbe: "text-brand" },
  praxis: { text: "Praxiswoche", Icon: Wrench, farbe: "text-praxis-text" },
  lernen: { text: "Selbstlernwoche", Icon: BookOpen, farbe: "text-self" },
};

export function WochenTypIcon({ typ }: { typ: Tagestyp }) {
  const { text, Icon, farbe } = WOCHENTYP[typ];
  return (
    <span title={text} className="inline-flex">
      <Icon className={cn("size-5", farbe)} aria-hidden="true" />
      <span className="sr-only">{text}</span>
    </span>
  );
}

const TAGESTYP: Record<Tagestyp, { text: string; farbe: string }> = {
  theorie: { text: "Theorietag", farbe: "text-ink" },
  praxis: { text: "Praxistag", farbe: "text-praxis-text" },
  lernen: { text: "Lerntag", farbe: "text-ink" },
};

/**
 * Änderungsliste Punkt 1: nur Tage, deren Typ vom Haupttyp des Zeitraums
 * abweicht, bekommen ein Label -- als Text, ohne Hintergrund.
 */
export function AbweichungsLabel({ typ, haupt }: { typ: Tagestyp | null; haupt: Tagestyp | null }) {
  if (!typ || typ === haupt) return null;
  return <span className={cn("text-xs font-semibold", TAGESTYP[typ].farbe)}>{TAGESTYP[typ].text}</span>;
}

/**
 * Was an einem Tag als erledigt zählen kann. Live-Termine ohne eigene Lektion
 * (Deutsch/Fachdeutsch, Softskills Coaching) zählen nicht mit: für sie wird
 * keine Anwesenheit bestätigt (Entscheidung Geschäftsführung 2026-10-20). Labortage
 * zählen auch nicht mit: sie haben keinen Abschluss (SR-94), sonst würde ein
 * Tag mit Labortag nie „geschafft“ (SR-13, Entscheidung Produkt-Lead 13.11.2026).
 */
function zaehlendeStatus(tag: TagModell): boolean[] {
  return [
    ...tag.bloecke.filter((b) => (b.art !== "live" || b.lessonId) && !b.labor).map((b) => b.status === "erledigt"),
    ...tag.ganztags.filter((g) => !g.labor).map((g) => g.status === "erledigt"),
    ...tag.chips.map((c) => c.erledigt),
  ];
}

/** Tag mit etwas, das erledigt werden kann (zählt als Lerntag). */
export function tagZaehlt(tag: TagModell): boolean {
  return zaehlendeStatus(tag).length > 0;
}

/** Tag, an dem alles Zählende erledigt ist (Häkchen in der Tagesliste, Punkt 8). */
export function tagErledigt(tag: TagModell): boolean {
  const alle = zaehlendeStatus(tag);
  return alle.length > 0 && alle.every(Boolean);
}

/**
 * Selbstlern-Eintrag in "Flexibel" der Wochenansicht -- nie mit Uhrzeit
 * (Brief 5.5). Alle Einträge gleich hoch und gleich gerahmt wie
 * "Fachsprache", auch erledigte (Geschäftsführung 2026-10-20: sonst "uneben"). Rechts
 * ein Zeichen: erledigt Häkchen, begonnen ein Weiter-Symbol (Geschäftsführung 2026-10-20,
 * statt Text); offen nichts.
 */
export function FlexChip({ chip }: { chip: Chip }) {
  const status = chip.erledigt ? "erledigt" : chip.begonnen ? "weiterlernen" : "offen";
  return (
    <Link
      href={chip.href}
      title={chip.volltitel}
      aria-label={`Selbstlernen, flexibel, ${chip.festigen ? "Wissen festigen: " : ""}${chip.volltitel}, ${status}`}
      className={cn(
        "flex min-h-11 min-w-0 items-center gap-2 rounded-xl border border-line bg-card px-3 py-2 text-[13px] leading-snug font-semibold outline-none transition-[box-shadow] duration-150 hover:shadow-card focus-visible:ring-2 focus-visible:ring-brand motion-reduce:transition-none",
        chip.erledigt ? "text-ink-muted" : "text-ink"
      )}
    >
      <BookOpen className="size-4 shrink-0 text-self" aria-hidden="true" />
      {/* Thema als Titel bzw. "Wissen festigen" (Geschäftsführung 2026-10-16, wie demo). */}
      <span className="min-w-0 flex-1 truncate">{chip.titel}</span>
      {chip.erledigt ? (
        <GeschafftZeichen klein />
      ) : chip.begonnen ? (
        <span aria-hidden="true" title="Weiterlernen" className="flex size-5 shrink-0 items-center justify-center rounded-full bg-self-tint text-self">
          <Play className="size-2.5 fill-current" />
        </span>
      ) : null}
    </Link>
  );
}

/**
 * Prüfungstrainer unter „Flexibel“ (SR-118, Canvas 16.12.2026): mintgrün ohne
 * Rahmen wie der Sprachtrainer, Doktorhut in Eco Green; an Tagen mit Runde der Haken.
 */
export function PruefungstrainerChip({ eintrag, leiste = false }: { eintrag: { erledigt: boolean; href: string }; leiste?: boolean }) {
  return (
    <PruefungstrainerLink
      einstieg="stundenplan"
      href={eintrag.href}
      aria-label={`Prüfungstrainer, flexibel${eintrag.erledigt ? ", geübt" : ""}`}
      className={cn(
        "flex min-h-11 min-w-0 items-center gap-2 rounded-xl bg-self-tint px-3 py-2 text-[13px] leading-snug font-semibold text-ink outline-none transition-[box-shadow] duration-150 hover:shadow-card focus-visible:ring-2 focus-visible:ring-brand motion-reduce:transition-none",
        leiste && "flex-1"
      )}
    >
      <GraduationCap className="size-4 shrink-0 text-self" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">Prüfungstrainer</span>
      {eintrag.erledigt ? (
        <GeschafftZeichen klein />
      ) : leiste ? (
        <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
      ) : null}
    </PruefungstrainerLink>
  );
}

/** Ränder der Blöcke in der Tagesspalte -- die Flexibel-Leiste der Tagesansicht nutzt dieselben (Punkt 9). */
export const BLOCK_RAND = { gross: { links: 8, rechts: 16 }, klein: { links: 6, rechts: 8 } } as const;

/**
 * Punkt 9: Flexibel in der Tagesansicht als schmale weiße Leiste (Geschäftsführung 2026-10-13), genau
 * so breit wie der Live-Block -- Buch-Icon, Titel, Aktion.
 */
export function FlexLeiste({ chip, gross }: { chip: Chip; gross: boolean }) {
  const rand = gross ? BLOCK_RAND.gross : BLOCK_RAND.klein;
  const leiste = (
    <Link
      href={chip.href}
      title={chip.festigen ? chip.volltitel : undefined}
      aria-label={`Selbstlernen, flexibel, ${chip.festigen ? "Wissen festigen: " : ""}${chip.volltitel}${chip.erledigt ? ", erledigt" : chip.begonnen ? ", weiterlernen" : ""}`}
      className={cn(
        "flex min-w-0 flex-1 items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-semibold outline-none transition-[box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-brand motion-reduce:transition-none",
        chip.erledigt
          ? "border border-line bg-card text-ink-muted hover:shadow-card"
          : "border border-line bg-card text-ink hover:shadow-card"
      )}
    >
      <BookOpen className="size-4 shrink-0 text-self" aria-hidden="true" />
      <span className="min-w-0 flex-1">{chip.titel}</span>
      {/* "Weiterlernen" nur, wenn schon begonnen; sonst nur der Pfeil (Geschäftsführung 2026-10-20, Handy und Laptop gleich). */}
      {chip.erledigt ? (
        <GeschafftZeichen klein />
      ) : (
        <span aria-hidden="true" className="inline-flex shrink-0 items-center gap-1 text-xs font-bold">
          {chip.begonnen && "Weiterlernen"}
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </span>
      )}
    </Link>
  );
  // Kein Unterlagen-Knopf mehr: Unterlagen-Hinweise im Stundenplan entfallen (Produkt-Lead 09.12.2026).
  return (
    <div style={{ marginLeft: rand.links, marginRight: rand.rechts }} className="flex min-w-0 items-stretch gap-2">
      {leiste}
    </div>
  );
}

/**
 * Praxistag ohne Uhrzeit (field_job.start/ende leer, SR-13): ganztägig über
 * dem Raster statt einer Platzhalterzeit. Coral wie Praxis-Blöcke, Icon +
 * Text; Ort, wenn eingetragen. Klick öffnet den Praxistag-Ablauf.
 */
export function GanztagsLeiste({ tag: g, gross }: { tag: Ganztag; gross: boolean }) {
  const zurueck = g.status === "vorbei";
  const geschafft = g.status === "erledigt";
  const label = `${g.labor ? "Labortag" : g.sammel ? "Praxistag" : "Praxisauftrag"}, ganztägig, ${g.titel}${g.sammel ? `, ${fortschrittText(g.sammel)}` : ""}${g.ort ? `, ${g.ort}` : ""}${g.trainer ? `, Praxis mit ${g.trainer.rufname}${g.trainer2 ? ` und ${g.trainer2.rufname}` : ""}` : ""}, ${g.status === "erledigt" ? "erledigt" : g.status === "vorbei" ? "vorbei" : "offen"}`;
  const klasse = cn(
    "flex min-w-0 items-start gap-2 rounded-xl px-3 py-2 font-semibold outline-none",
    g.href && "transition-[box-shadow] duration-150 hover:shadow-card focus-visible:ring-2 focus-visible:ring-brand motion-reduce:transition-none",
    gross ? "text-sm" : "text-[13px] leading-snug",
    zurueck
      ? "border border-line bg-card text-ink-muted"
      : geschafft
        ? "border border-l-[3px] border-line border-l-progress bg-card text-ink"
        : "border-l-[3px] border-l-praxis bg-praxis-tint text-ink"
  );
  const inhalt = (
    <>
      {g.labor ? (
        <FlaskConical className="mt-px size-4 shrink-0 text-praxis-text" aria-hidden="true" />
      ) : (
        <Wrench className="mt-px size-4 shrink-0 text-praxis-text" aria-hidden="true" />
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="hyphens-auto break-words">{g.titel}</span>
        {g.sammel && <FortschrittZeile f={g.sammel} klein={!gross} className="my-0.5" />}
        <span className="text-xs font-normal text-ink-muted">{g.labor ? "Labortag · ganztägig" : "Ganztägig"}{g.ort ? ` · ${g.ort}` : ""}</span>
        {/* Begleitende Person des Praxistags (SR-78). */}
        {g.trainer && <TrainerZeile art="praxis" trainer={g.trainer} zweite={g.trainer2} klein className="mt-1 font-normal text-ink-muted" />}
      </span>
      {geschafft && <GeschafftZeichen wort={gross} klein={!gross} className="mt-0.5" />}
    </>
  );
  // Ohne Link (PRAXISAUFGABE_LINK aus) dieselbe Leiste als reiner Text.
  return g.href ? (
    <Link href={g.href} aria-label={label} className={klasse}>
      {inhalt}
    </Link>
  ) : (
    <div role="group" aria-label={label} className={klasse}>
      {inhalt}
    </div>
  );
}

/**
 * Sondertermine (SR-116, 0087): Prüfung, Feiertag, Puffertag, Veranstaltung. Kein
 * Link, nichts zu erledigen. Prüfung und Veranstaltung hervorgehoben (Lila),
 * Feier- und Puffertag ruhig (grau). Immer Icon und Text, nie nur Farbe.
 */
export const SONDER: Record<SonderterminArt, { text: string; Icon: typeof Video; ruhig: boolean }> = {
  pruefung: { text: "Prüfung", Icon: ClipboardCheck, ruhig: false },
  veranstaltung: { text: "Veranstaltung", Icon: PartyPopper, ruhig: false },
  feiertag: { text: "Feiertag", Icon: CalendarOff, ruhig: true },
  puffertag: { text: "Puffertag", Icon: Hourglass, ruhig: true },
};

/**
 * Feier- und Puffertag liegen als ruhige Fläche im Raster statt in der Zeile
 * „Ganztägig“ (Produkt-Lead 09.12.2026): Sie passen so zu den anderen Tagen.
 */
export const imRaster = (e: SonderEintrag) => SONDER[e.art].ruhig;

/**
 * Ruhige Fläche für Feier- und Puffertag in der Tagesspalte: feine graue
 * Streifen, mittig Symbol, Art und Name. Mit Uhrzeit nur über diese Zeit,
 * sonst über das ganze Raster.
 */
function FreiFlaeche({ eintrag: e, von, bis, gross }: { eintrag: SonderEintrag; von: number; bis: number; gross: boolean }) {
  const { text, Icon } = SONDER[e.art];
  const titelIstArt = e.titel.trim().toLowerCase() === text.toLowerCase();
  const start = e.start && e.ende ? Math.max(stunden(e.start), von) : von;
  const ende = e.start && e.ende ? Math.min(stunden(e.ende), bis) : bis;
  const { links, rechts } = gross ? BLOCK_RAND.gross : BLOCK_RAND.klein;
  return (
    <div
      role="group"
      aria-label={`${text}${titelIstArt ? "" : `: ${e.titel}`}${e.thema ? `, ${e.thema}` : ""}${e.start && e.ende ? `, ${sonderZeit(e)}` : ""}`}
      className="absolute flex flex-col items-center justify-center gap-1.5 rounded-xl border border-line bg-card px-2 text-center text-ink-muted"
      style={{
        top: `calc(${prozent(start, von, bis)} + 2px)`,
        height: `calc(${((ende - start) / (bis - von)) * 100}% - 4px)`,
        left: links,
        right: rechts,
        backgroundImage: "repeating-linear-gradient(135deg, transparent 0 9px, var(--line) 9px 10px)",
      }}
    >
      <span className="flex size-9 items-center justify-center rounded-full bg-card shadow-card">
        <Icon className="size-[18px]" aria-hidden="true" />
      </span>
      <span className={cn("rounded-md bg-card/90 px-1.5 leading-snug font-semibold", gross ? "text-sm" : "text-xs")}>
        <span className="block text-ink">{text}</span>
        {!titelIstArt && <span className="block font-normal hyphens-auto break-words">{e.titel}</span>}
      </span>
    </div>
  );
}

/** "Ganztägig" bzw. "08:00 – 17:00", mit Ort */
export function sonderZeit(e: SonderEintrag): string {
  const zeit = e.start && e.ende ? `${e.start.slice(0, 5)} – ${e.ende.slice(0, 5)}` : "Ganztägig";
  return e.ort ? `${zeit} · ${e.ort}` : zeit;
}

/** "Feiertag: Heilige Drei Könige …" bzw. nur "Puffertag", wenn der Titel nur die Art nennt */
export function sonderTitel(e: SonderEintrag): string {
  const art = SONDER[e.art].text;
  return e.titel.trim().toLowerCase() === art.toLowerCase() ? art : `${art}: ${e.titel}`;
}

/** Kurztext für Monat und mobile Liste: "Prüfung" bzw. "08:00 Prüfung" */
export function sonderKurz(e: SonderEintrag): string {
  return e.start ? `${e.start.slice(0, 5)} ${SONDER[e.art].text}` : SONDER[e.art].text;
}

export function SonderLeiste({ eintrag: e, gross, vorbei }: { eintrag: SonderEintrag; gross: boolean; vorbei: boolean }) {
  const { text, Icon, ruhig } = SONDER[e.art];
  // Titel wie „Feiertag“ oder „Puffertag“ nicht doppelt nennen
  const titelIstArt = e.titel.trim().toLowerCase() === text.toLowerCase();
  return (
    <div
      role="group"
      aria-label={`${text}${titelIstArt ? "" : `: ${e.titel}`}${e.thema ? `, ${e.thema}` : ""}, ${sonderZeit(e)}`}
      className={cn(
        "flex min-w-0 items-start gap-2 rounded-xl px-3 py-2 font-semibold",
        gross ? "text-sm" : "text-[13px] leading-snug",
        vorbei || ruhig ? "border border-line bg-card text-ink-muted" : "border-l-[3px] border-l-brand bg-brand-tint text-ink"
      )}
    >
      <Icon className={cn("mt-px size-4 shrink-0", vorbei || ruhig ? "text-ink-muted" : "text-brand")} aria-hidden="true" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="hyphens-auto break-words">{titelIstArt ? text : e.titel}</span>
        {e.thema && <span className="text-xs font-normal">{e.thema}</span>}
        <span className="text-xs font-normal text-ink-muted">
          {titelIstArt ? "" : `${text} · `}
          {sonderZeit(e)}
        </span>
      </span>
    </div>
  );
}

/**
 * Positionen im Raster in Prozent der Rasterhöhe -- so passt das Raster sich
 * der verfügbaren Höhe an (Entscheidung Geschäftsführung 2026-10-10: die ganze Woche auf
 * einen Blick, ohne Scrollen). Die Höhe gibt die Ansicht vor.
 */
const prozent = (h: number, von: number, bis: number) => `${((h - von) / (bis - von)) * 100}%`;

/** Stundenbeschriftung links, jede Linie des Rasters (auch erste und letzte). */
export function StundenSpalte({ von, bis, hoehe }: { von: number; bis: number; hoehe: string }) {
  const stundenListe = Array.from({ length: bis - von + 1 }, (_, i) => von + i);
  return (
    <div aria-hidden="true" className="relative" style={{ height: hoehe }}>
      {stundenListe.map((h) => (
        <span
          key={h}
          className="absolute right-2.5 -translate-y-1/2 text-[11px] text-ink-subtle tabular-nums"
          style={{ top: prozent(h, von, bis) }}
        >
          {String(h).padStart(2, "0")}:00
        </span>
      ))}
    </div>
  );
}

/**
 * Eine Tagesspalte im Zeitraster: feine Stundenlinien, Blöcke nach Uhrzeit
 * (Höhe = Dauer, Überlappungen nebeneinander), Jetzt-Linie nur heute.
 * Punkt 2: keine Linien zwischen den Tagen; heute nur leicht getönt.
 */
export function TagSpalte({
  tag,
  von,
  bis,
  hoehe,
  gross,
  jetzt,
  simuliert,
  heuteToenen = false,
}: {
  tag: TagModell;
  von: number;
  bis: number;
  /** CSS-Höhe des Rasters, z. B. "max(360px, calc(100dvh - 500px))" */
  hoehe: string;
  gross: boolean;
  jetzt: string;
  simuliert: boolean;
  /** Wochenansicht: heutige Spalte leicht tönen */
  heuteToenen?: boolean;
}) {
  const lanes = spuren(tag.bloecke);
  const { links, rechts } = gross ? BLOCK_RAND.gross : BLOCK_RAND.klein;
  return (
    <div
      className={cn("relative", tag.heute && heuteToenen && "bg-heute-flaeche")}
      style={{
        height: hoehe,
        // Stundenlinien oben in jeder Stunde plus eine abschließende Linie unten (15.12.2026).
        backgroundImage: "linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(var(--line), var(--line))",
        backgroundSize: `100% calc(100% / ${bis - von}), 100% 1px`,
        backgroundPosition: "0 0, 0 100%",
        backgroundRepeat: "repeat, no-repeat",
      }}
    >
      {tag.sonder.filter(imRaster).map((e) => (
        <FreiFlaeche key={e.id} eintrag={e} von={von} bis={bis} gross={gross} />
      ))}
      {tag.bloecke.map((b) => {
        const { spalte, spalten } = lanes.get(b.id) ?? { spalte: 0, spalten: 1 };
        const anteil = (stunden(b.ende) - stunden(b.start)) / (bis - von);
        return (
          <TerminBlock
            key={b.id}
            block={b}
            gross={gross}
            style={{
              top: `calc(${prozent(stunden(b.start), von, bis)} + 2px)`,
              height: `max(calc(${anteil * 100}% - 4px), 28px)`,
              left: `calc(${links}px + (100% - ${links + rechts}px) * ${spalte / spalten})`,
              width: `calc((100% - ${links + rechts}px) / ${spalten} - ${spalten > 1 ? 4 : 0}px)`,
            }}
          />
        );
      })}
      {tag.heute && <JetztLinie von={von} bis={bis} startJetzt={jetzt} simuliert={simuliert} />}
    </div>
  );
}

/**
 * Monatsansicht (Punkt 11): kurze Tags je Tag -- "Sprachtrainer", "13:00 Live", "Praxis",
 * "Selbstlernen"; erledigt grau mit Häkchen. Der volle Titel steht im
 * Tooltip und im Screenreader-Text.
 */
export function MonatsTags({ tag }: { tag: TagModell }) {
  const tags = [
    // Start des Tages: Sprachtrainer (Warm-up) bzw. Fachsprache-Einheit, wie im Stundenplan (15.12.2026).
    ...tag.fachsprache.map((e) => ({
      id: `fs-${e.einheitId}`,
      text: e.art === "warmup" ? "Sprachtrainer" : "Fachsprache",
      lang: e.art === "warmup" ? "Sprachtrainer: Wörter von heute" : `Fachsprache: ${e.titel}`,
      erledigt: e.erledigt,
      vorbei: e.erledigt,
      punkt: "bg-self",
    })),
    ...tag.sonder.map((e) => ({
      id: e.id,
      text: sonderKurz(e),
      lang: `${sonderTitel(e)}, ${sonderZeit(e)}`,
      erledigt: false,
      vorbei: SONDER[e.art].ruhig,
      punkt: SONDER[e.art].ruhig ? "bg-ink-subtle" : "bg-brand",
    })),
    ...tag.bloecke.map((b) => ({
      id: b.id,
      text: b.art === "live" ? `${b.start.slice(0, 5)} Live` : b.labor ? "Labor" : b.sammel ? `Praxis ${fortschrittKurz(b.sammel)}` : "Praxis",
      lang: `${b.art === "live" ? "Live-Unterricht" : b.labor ? "Labortag" : b.sammel ? "Praxistag" : "Praxisauftrag"}: ${b.titel}${b.sammel ? `, ${fortschrittText(b.sammel)}` : ""}`,
      erledigt: b.status === "erledigt",
      vorbei: b.status !== "offen",
      punkt: b.art === "live" ? "bg-brand" : "bg-praxis",
    })),
    ...tag.ganztags.map((g) => ({
      id: g.id,
      text: g.labor ? "Labor" : g.sammel ? `Praxis ${fortschrittKurz(g.sammel)}` : "Praxis",
      lang: `${g.labor ? "Labortag" : g.sammel ? "Praxistag" : "Praxisauftrag"}, ganztägig: ${g.titel}${g.sammel ? `, ${fortschrittText(g.sammel)}` : ""}`,
      erledigt: g.status === "erledigt",
      vorbei: g.status !== "offen",
      punkt: "bg-praxis",
    })),
    ...tag.chips.map((c) => ({
      id: c.id,
      // Wie im Stundenplan: „Wissen festigen“ beim Festigen, sonst „Selbstlernen“ (15.12.2026).
      text: c.festigen ? "Wissen festigen" : "Selbstlernen",
      lang: `${c.festigen ? "Wissen festigen" : "Selbstlernen"}: ${c.titel}`,
      erledigt: c.erledigt,
      vorbei: c.erledigt,
      punkt: "bg-self",
    })),
  ];
  if (tags.length === 0) return null;
  return (
    <ul className="flex flex-col gap-0.5">
      {tags.map((t) => (
        <li
          key={t.id}
          title={t.lang}
          className={cn(
            "flex min-w-0 items-center gap-1.5 text-xs",
            t.erledigt ? "font-medium text-ink" : t.vorbei ? "text-ink-muted" : "font-medium text-ink"
          )}
        >
          <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", t.punkt)} />
          <span aria-hidden="true" className="truncate">
            {t.text}
          </span>
          <span className="sr-only">
            {t.lang}
            {t.erledigt ? ", erledigt" : ""}
          </span>
          {t.erledigt && <GeschafftZeichen klein />}
        </li>
      ))}
    </ul>
  );
}
