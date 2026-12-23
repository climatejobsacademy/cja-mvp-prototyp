"use client";

import type { RefObject } from "react";
import { LeerHinweis } from "@/components/leer-hinweis";
import Link from "next/link";
import { Dialog } from "@base-ui/react/dialog";
import { Check, ChevronDown, X } from "lucide-react";

import { UMBRUCH } from "@/components/lernen/text";
import { TypIcon, type Typ } from "@/components/typ-icon";
import type { LektionsStatus, LektionsTyp, PanelLektion, PanelThema, PanelWoche } from "@/lib/programm-inhalte";
import type { ModulStatus } from "@/lib/programm";
import { cn } from "@/lib/utils";

import { HierChip } from "./hier-chip";

// Programmseite (docs/design_handoff_programm_v8, Brief 2.5 + 3; SR-14, SR-59, SR-111):
// Seitenpanel mit den Inhalten eines Moduls -- fährt von rechts herein (mobil
// volle Breite), Hintergrund abgedunkelt; schließen per X, Klick daneben oder
// Esc (base-ui Dialog: Fokus ins Panel, beim Schließen zurück zu "Inhalte
// ansehen"). Geöffnet über "Inhalte ansehen" im aufgeklappten Modul (SR-111);
// die Adresse (&inhalte=1) pflegt weg-liste.tsx. Darin je Woche (aufklappbar) eine Zeile je Thema (= Kurs)
// mit den Lektionen als Knöpfe (Geschäftsführung 2026-10-27).

const LEKTION_STATUS: Record<LektionsStatus, string> = { offen: "Offen", erledigt: "Erledigt", heute: "Heute" };

const TYP: Record<LektionsTyp, Typ> = { live: "live", selbstlern: "selbstlern", dokument: "dokument", praxis: "praxis" };

// Gestaltung 2026-12-07 (Produkt-Lead, an die neue Programmseite angepasst):
// offene Lektionen in der hellen Fläche ihrer Art wie im Stundenplan (Live
// Lila, Selbstlernen Mint, Praxis Coral, Material neutral), heute mit dunklem Rand und Wort,
// erledigte weiß mit Rand und Haken.
const TYP_FLAECHE: Record<LektionsTyp, string> = {
  live: "bg-brand-tint",
  selbstlern: "bg-self-tint",
  praxis: "bg-praxis-tint",
  dokument: "bg-subtle",
};

const AUFKLAPP =
  "flex w-full cursor-pointer list-none items-center gap-3 text-left outline-none transition-[background-color] duration-150 hover:bg-subtle/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink motion-reduce:transition-none [&::-webkit-details-marker]:hidden";

const KURZ: Record<LektionsTyp, string> = { live: "Live", selbstlern: "Selbstlernen", dokument: "Material", praxis: "Praxis" };

/** Schmaler Fortschrittsbalken; rein optisch, die Zahl steht daneben als Text. */
function Balken({ wert, von }: { wert: number; von: number }) {
  const anteil = von > 0 ? Math.round((wert / von) * 100) : 0;
  return (
    <span aria-hidden="true" className="block h-2 w-full overflow-hidden rounded-full bg-progress-track">
      <span className="block h-full rounded-full bg-progress" style={{ width: `${anteil}%` }} />
    </span>
  );
}

/**
 * Entscheidung Geschäftsführung 2026-10-27 (zu viel Aufklappen): Woche aufklappbar, je
 * Thema eine Zeile mit Datum, die Lektionen als kleine Knöpfe rechts --
 * keine dritte Ebene mehr.
 */
function LektionKnopf({ l, thema }: { l: PanelLektion; thema: string }) {
  const klasse = cn(
    "inline-flex min-h-11 items-center gap-1.5 rounded-full border-[1.5px] py-1 pr-4 pl-1.5 text-[16px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-1",
    l.status === "heute"
      ? cn("border-ink text-ink", TYP_FLAECHE[l.typ])
      : l.status === "erledigt"
        ? "border-line bg-white text-ink"
        : cn("border-transparent text-ink", TYP_FLAECHE[l.typ]),
    l.href && "transition-[filter] duration-150 hover:brightness-95 motion-reduce:transition-none"
  );
  const inhalt = (
    <>
      <TypIcon typ={TYP[l.typ]} groesse="klein" />
      {KURZ[l.typ]}
      {l.status === "heute" && " · heute"}
      {l.status === "erledigt" && <Check className="size-5 text-progress" strokeWidth={3} aria-hidden="true" />}
    </>
  );
  // Beginnt mit dem sichtbaren Text und nennt das Thema, sonst hießen alle Links gleich.
  const name = `${KURZ[l.typ]}${l.status === "heute" ? " · heute" : ""}, ${thema}${l.status === "heute" ? "" : `, ${LEKTION_STATUS[l.status]}`}`;
  if (!l.href) return <span className={klasse} aria-label={name}>{inhalt}</span>;
  return l.extern ? (
    <a href={l.href} target="_blank" rel="noopener noreferrer" className={klasse} aria-label={`${name}, Live-Raum (öffnet in neuem Tab)`}>
      {inhalt}
    </a>
  ) : (
    <Link href={l.href} className={klasse} aria-label={name}>
      {inhalt}
    </Link>
  );
}

function ThemaZeile({ t }: { t: PanelThema }) {
  const meta = t.lektionen.find((l) => l.meta)?.meta ?? null;
  const fertig = t.lektionen.length > 0 && t.erledigt === t.lektionen.length;
  return (
    <li className="flex flex-col gap-2.5 px-5 py-3.5 sm:flex-row sm:items-center sm:gap-4">
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={"flex items-center gap-2 text-[17px] leading-snug font-semibold"}>
          <span className={UMBRUCH}>{t.titel}</span>
          {fertig && <Check className="size-5 shrink-0 text-progress" strokeWidth={3} aria-label="erledigt" />}
        </span>
        {meta && <span className="text-[16px]">{meta}</span>}
      </span>
      <span className="flex flex-wrap gap-2 sm:justify-end">
        {t.lektionen.map((l) => (
          <LektionKnopf key={l.id} l={l} thema={t.titel} />
        ))}
      </span>
    </li>
  );
}

/**
 * Zeilen: das Sammel-Thema „Praxistag“ wird in eine Zeile je
 * Auftrag aufgeteilt -- sonst stünden dort nur Knöpfe „Praxis“ ohne Namen
 * (Geschäftsführung 2026-10-27).
 */
function zeilenThemen(themen: PanelThema[]): PanelThema[] {
  return themen.flatMap((t) =>
    t.lektionen.length > 0 && t.lektionen.every((l) => l.typ === "praxis")
      ? t.lektionen.map((l) => ({
          id: `${t.id}-${l.id}`,
          titel: l.label,
          lektionen: [l],
          erledigt: l.status === "erledigt" ? 1 : 0,
          offen: false,
        }))
      : [t]
  );
}

function WochenKopf({ w }: { w: PanelWoche }) {
  const fertig = w.lektionen > 0 && w.erledigt === w.lektionen;
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-2">
      <span className="flex flex-wrap items-center gap-2">
        <span className={"text-[17px] font-bold"}>{w.titel}</span>
        {w.aktuell && <span className="rounded-full bg-lime px-3 py-0.5 text-[16px] font-bold text-on-lime">Diese Woche</span>}
        {fertig && <Check className="size-[18px] shrink-0 text-progress" strokeWidth={3} aria-label="Woche erledigt" />}
      </span>
      {w.lektionen > 0 && (
        <span className="flex items-center gap-3">
          <span className="w-full max-w-[160px]">
            <Balken wert={w.erledigt} von={w.lektionen} />
          </span>
          <span className="shrink-0 text-[16px] tabular-nums">
            {w.erledigt}/{w.lektionen} Lektionen
          </span>
        </span>
      )}
    </span>
  );
}

/** „Diese Woche“ (SR-14): was gerade dran ist, direkt antippbar, ohne erst ein Modul zu öffnen. */
export function DieseWoche({ themen }: { themen: PanelThema[] }) {
  const lektionen = themen.flatMap((t) => t.lektionen);
  if (lektionen.length === 0) return null;
  const erledigt = lektionen.filter((l) => l.status === "erledigt").length;
  return (
    <section aria-labelledby="diese-woche" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 id="diese-woche" className="text-[19px] font-bold">
          Diese Woche
        </h2>
        <span className="text-[16px] tabular-nums">
          {erledigt} von {lektionen.length} erledigt
        </span>
      </div>
      <ul className="divide-y divide-line overflow-hidden rounded-karte bg-card shadow-card">
        {zeilenThemen(themen).map((t) => (
          <ThemaZeile key={t.id} t={t} />
        ))}
      </ul>
    </section>
  );
}

export function InhaltePanel({
  ueberzeile,
  zeitraum,
  name,
  status,
  wochen,
  offen,
  onOffenChange,
  fokusZurueck,
}: {
  ueberzeile: string;
  zeitraum: string | null;
  name: string;
  status: ModulStatus;
  wochen: PanelWoche[];
  /** SR-111: geöffnet über "Inhalte ansehen" im aufgeklappten Modul */
  offen: boolean;
  onOffenChange: (offen: boolean) => void;
  /** Knopf, der das Panel geöffnet hat: bekommt beim Schließen den Fokus zurück */
  fokusZurueck: RefObject<HTMLElement | null>;
}) {
  const gesamt = wochen.reduce((n, w) => n + w.lektionen, 0);
  const erledigt = wochen.reduce((n, w) => n + w.erledigt, 0);
  return (
    <Dialog.Root open={offen} onOpenChange={onOffenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-ink/30 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 motion-reduce:animate-none" />
        <Dialog.Popup
          finalFocus={fokusZurueck}
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[680px] flex-col overflow-y-auto bg-page text-ink shadow-card outline-none data-open:animate-in data-open:slide-in-from-right data-closed:animate-out data-closed:slide-out-to-right motion-reduce:animate-none"
        >
          {/* Weißer Kopf wie im Kompetenz-Fenster: keine zweite große lila Fläche. */}
          <div className="flex flex-col gap-3 border-b border-line bg-card px-4 pt-4 pb-5 md:px-8 md:pt-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 flex-col gap-1 pt-2">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[16px]">
                  <span className="tabular-nums">
                    {[ueberzeile, zeitraum, status === "kommend" && "Kommt noch", status === "abgeschlossen" && "Erledigt"].filter(Boolean).join(" · ")}
                  </span>
                  {status === "aktuell" && <HierChip />}
                </span>
                <Dialog.Title className={cn(UMBRUCH, "font-heading text-[26px] leading-tight text-balance")}>{name}</Dialog.Title>
              </div>
              <Dialog.Close
                aria-label="Schließen"
                className="flex size-11 shrink-0 items-center justify-center rounded-full outline-none hover:bg-subtle focus-visible:ring-2 focus-visible:ring-brand"
              >
                <X className="size-6" aria-hidden="true" />
              </Dialog.Close>
            </div>
            {gesamt > 0 && (
              <div className="flex flex-col gap-2">
                <Balken wert={erledigt} von={gesamt} />
                <span className="text-[17px] tabular-nums">
                  {erledigt} von {gesamt} Lektionen erledigt
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 px-4 pt-6 pb-12 md:px-8">
            {wochen.length === 0 ? (
              <LeerHinweis>Noch keine Inhalte</LeerHinweis>
            ) : (
              wochen.map((w) => (
                <details
                  key={w.id}
                  open={w.offen}
                  className={cn("group/woche overflow-hidden rounded-zeile bg-card shadow-card", w.aktuell && "ring-2 ring-brand")}
                >
                  <summary className={cn(AUFKLAPP, "px-5 py-4")}>
                    <WochenKopf w={w} />
                    <ChevronDown
                      className="size-5 shrink-0 transition-transform group-open/woche:rotate-180 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  </summary>
                  <ul className="divide-y divide-line border-t border-line">
                    {zeilenThemen(w.themen).map((t) => (
                      <ThemaZeile key={t.id} t={t} />
                    ))}
                  </ul>
                </details>
              ))
            )}
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
