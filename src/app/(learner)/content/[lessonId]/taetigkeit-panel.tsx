"use client";

// Panels und Zeilen des neuen Lektionslayouts (Entscheidungen 08.12.2026).
// Panel = Liste zum Auswählen, gleiches Muster wie „Programm-Inhalte“: lila
// Kopf mit Tätigkeit, Titel und Fortschritt, darunter die Einträge, unten
// genau ein Knopf. Gearbeitet wird auf den Fokus-Seiten. Desktop rechts
// (ca. 520 px, Seite abgedunkelt), mobil ganzer Bildschirm; die Zurück-Geste
// schließt nur das Panel (eigener Verlaufseintrag).

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Dialog } from "@base-ui/react/dialog";

import { empfehlungKachelMelden } from "@/components/lern-ereignis/lern-ereignis";
import { Liste, ZEILE_ANTIPPBAR, ZEILE_STIL, ZeileInhalt } from "@/components/lernen/zeile";
import { ArrowRight, ChevronRight, CircleCheck, Download, FileText, Link2, Play, Target, X } from "lucide-react";

import { TAETIGKEIT_WORT, type Taetigkeit } from "@/lib/lektion-layout";
import { cn } from "@/lib/utils";

import { FOKUS, PRIMAER } from "./knoepfe";
import { materialGeoeffnet } from "./geoeffnet-actions";
import type { EintragStatus, KachelDaten, Merken, PanelDaten, PanelEintrag } from "./lektion-daten";

const ICON: Record<Taetigkeit, typeof FileText> = { lesen: FileText, ansehen: Play, ueben: Target };

/**
 * Status mit Text, nie nur Farbe. Regel Fortschrittsanzeigen (09.12.2026):
 * Kreise gehören den Kompetenzen -- hier also kein Kreis für „offen“ oder
 * „begonnen“; „erledigt“ behält das Häkchen.
 */
export function StatusZeile({
  status,
  className,
}: {
  status: EintragStatus;
  className?: string;
}) {
  const erledigt = status.art === "erledigt";
  return (
    <span className={cn("flex items-center gap-1.5 text-[13px] text-ink", className)}>
      {erledigt && <CircleCheck className="size-4 shrink-0 text-progress" aria-hidden="true" />}
      <span className={cn(!erledigt && status.art === "offen" && "text-ink-muted")}>{status.text}</span>
    </span>
  );
}

/** Ein Panel mit eigenem Verlaufseintrag: Zurück schließt nur das Panel. */
export function usePanel() {
  const [offen, setOffen] = useState(false);
  const eigenerEintrag = useRef(false);

  useEffect(() => {
    function zurueck() {
      if (eigenerEintrag.current) {
        eigenerEintrag.current = false;
        setOffen(false);
      }
    }
    window.addEventListener("popstate", zurueck);
    return () => window.removeEventListener("popstate", zurueck);
  }, []);

  const oeffnen = useCallback(() => {
    window.history.pushState(window.history.state, "");
    eigenerEintrag.current = true;
    setOffen(true);
  }, []);

  const setzen = useCallback(
    (wert: boolean) => {
      if (wert) return oeffnen();
      if (eigenerEintrag.current) window.history.back();
      else setOffen(false);
    },
    [oeffnen]
  );

  // Navigation aus dem Panel heraus: Eintrag nicht zurücknehmen, nur schließen.
  const verlassen = useCallback(() => {
    eigenerEintrag.current = false;
    setOffen(false);
  }, []);

  return { offen, oeffnen, setzen, verlassen };
}

function Balken({ wert, von }: { wert: number; von: number }) {
  const anteil = von > 0 ? Math.round((wert / von) * 100) : 0;
  return (
    <span aria-hidden="true" className="block h-1.5 w-full overflow-hidden rounded-full bg-white/25">
      <span className="block h-full rounded-full bg-white" style={{ width: `${anteil}%` }} />
    </span>
  );
}

function ZielLink({
  href,
  extern,
  className,
  onClick,
  children,
  label,
  merken = null,
}: {
  href: string;
  extern: boolean;
  className: string;
  onClick?: () => void;
  children: ReactNode;
  label?: string;
  /** Link ohne Route Handler: „geöffnet“ beim Klick merken (0085) */
  merken?: Merken | null;
}) {
  const klick =
    merken || onClick
      ? () => {
          onClick?.();
          if (merken) void materialGeoeffnet(merken.lessonId, merken.resourceId);
        }
      : undefined;
  return extern ? (
    // Dateien über den Route Handler (signierter Link erst beim Aufruf): kein next/link, nichts vorab laden.
    <a href={href} target="_blank" rel="noopener noreferrer" className={className} onClick={klick} aria-label={label}>
      {children}
    </a>
  ) : (
    <Link href={href} className={className} onClick={klick} aria-label={label}>
      {children}
    </Link>
  );
}

function EintragZeile({ e, t, onWeg }: { e: PanelEintrag; t: Taetigkeit; onWeg: () => void }) {
  const Icon = t === "lesen" && e.info === "Link" ? Link2 : ICON[t];
  return (
    <li className="flex items-center gap-2 py-1">
      <ZielLink
        href={e.href}
        extern={e.extern}
        onClick={e.extern ? undefined : onWeg}
        merken={e.merken}
        label={e.extern ? `${e.titel} (öffnet in neuem Tab)` : undefined}
        className={cn("flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-2 hover:bg-subtle", FOKUS)}
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-self-tint text-self">
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-[15px] leading-snug font-semibold break-words text-ink">{e.titel}</span>
          {e.info && <span className="text-[13px] text-ink-muted">{e.info}</span>}
          {e.status && <StatusZeile status={e.status} />}
        </span>
        {!e.extern && <ChevronRight className="size-5 shrink-0 text-ink-muted" aria-hidden="true" />}
      </ZielLink>
      {e.download && (
        <a
          href={e.download.href}
          download={e.download.name}
          aria-label={`Herunterladen: ${e.titel}`}
          className={cn("flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-white text-ink hover:bg-subtle", FOKUS)}
        >
          <Download className="size-[18px]" aria-hidden="true" />
        </a>
      )}
    </li>
  );
}

export function TaetigkeitPanel({
  panel,
  offen,
  onOffenChange,
  onWeg,
}: {
  panel: PanelDaten;
  offen: boolean;
  onOffenChange: (offen: boolean) => void;
  /** Navigation zu einer Fokus-Seite: Panel schließen, ohne zurückzugehen */
  onWeg: () => void;
}) {
  return (
    <Dialog.Root open={offen} onOpenChange={onOffenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-ink/30 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 motion-reduce:animate-none" />
        <Dialog.Popup className="fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-page text-ink shadow-card outline-none data-open:animate-in data-open:slide-in-from-right data-closed:animate-out data-closed:slide-out-to-right md:max-w-[520px] motion-reduce:animate-none">
          <div className="flex flex-col gap-4 bg-anchor-brand px-5 pt-5 pb-6 text-white md:px-7">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 flex-col gap-1">
                <span className="text-xs font-semibold tracking-[0.08em] text-white/85 uppercase">{TAETIGKEIT_WORT[panel.taetigkeit]}</span>
                <Dialog.Title className="text-[22px] leading-tight font-bold">{panel.titel}</Dialog.Title>
              </div>
              <Dialog.Close
                aria-label="Schließen"
                className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/15 outline-none hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white"
              >
                <X className="size-5" aria-hidden="true" />
              </Dialog.Close>
            </div>
            {panel.fortschritt && (
              <div className="flex items-center gap-3">
                <Balken wert={panel.fortschritt.wert} von={panel.fortschritt.von} />
                <span className="shrink-0 text-[13px] font-semibold text-white tabular-nums">{panel.fortschritt.text}</span>
              </div>
            )}
          </div>
          <ul className="flex-1 divide-y divide-line overflow-y-auto px-3 py-3 md:px-5">
            {panel.eintraege.map((e) => (
              <EintragZeile key={e.id} e={e} t={panel.taetigkeit} onWeg={onWeg} />
            ))}
          </ul>
          <div className="border-t border-line bg-page px-5 py-4 md:px-7">
            <ZielLink
              href={panel.knopf.href}
              extern={panel.knopf.extern}
              onClick={panel.knopf.extern ? undefined : onWeg}
              merken={panel.knopf.merken}
              className={cn(PRIMAER, "w-full")}
            >
              {panel.knopf.label}
              <ArrowRight aria-hidden="true" />
            </ZielLink>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/**
 * Eine Zeile je Tätigkeit (Lesen · Ansehen · Üben). Genau ein Inhalt: öffnet
 * ihn direkt, sonst das Panel. Rechts steht, was drin ist („4 Videos“), sobald
 * angefangen der Stand („1 von 4“) und nach nicht bestandenem Test (0086) der
 * Grund („2 Fragen falsch“); der empfohlene Inhalt steht dann unter dem Namen. Der Haken heißt nur „geöffnet“ bzw. „erledigt“.
 */
function TaetigkeitZeile({ k, hier }: { k: KachelDaten; hier: boolean }) {
  const { offen, oeffnen, setzen, verlassen } = usePanel();
  const einzeln = k.panel.eintraege.length === 1 ? k.panel.eintraege[0] : null;
  const e = k.empfehlung;
  const angabe = hier ? "Hier" : e ? e.grund : k.status?.art === "begonnen" && / von /.test(k.status.text) ? k.status.text : k.info;
  const zusatz = e ? (e.haupt ? `Empfohlen: ${e.info}` : e.info) : undefined;
  const name = [
    TAETIGKEIT_WORT[k.taetigkeit],
    zusatz,
    angabe,
    k.status && k.status.text !== angabe ? k.status.text : null,
  ]
    .filter(Boolean)
    .join(", ");
  const klasse = cn(ZEILE_STIL, ZEILE_ANTIPPBAR);
  const inhalt = (
    <ZeileInhalt titel={TAETIGKEIT_WORT[k.taetigkeit]} zusatz={zusatz} angabe={angabe} icon={ICON[k.taetigkeit]} erledigt={k.status?.art === "erledigt"} pfeil />
  );

  if (einzeln) {
    return (
      <ZielLink
        href={einzeln.href}
        extern={einzeln.extern}
        merken={einzeln.merken}
        className={klasse}
        label={einzeln.extern ? `${name} (öffnet in neuem Tab)` : name}
      >
        {inhalt}
      </ZielLink>
    );
  }
  return (
    <>
      <button type="button" onClick={oeffnen} className={klasse} aria-label={name} aria-haspopup="dialog">
        {inhalt}
      </button>
      <TaetigkeitPanel panel={k.panel} offen={offen} onOffenChange={setzen} onWeg={verlassen} />
    </>
  );
}

/** Fehlt eine Tätigkeit (z. B. noch keine Übungen), fehlt nur ihre Zeile. `hier`: Tätigkeit der offenen Fokus-Seite. */
export function TaetigkeitListe({ kacheln, lessonId, hier }: { kacheln: KachelDaten[]; lessonId: string; hier?: Taetigkeit }) {
  return (
    <Liste>
      {kacheln.map((k) => (
        // Klick auf eine Zeile mit Empfehlung (Evaluation, 0090), auch wenn sie das Panel öffnet.
        <div key={k.taetigkeit} onClickCapture={k.empfehlung ? () => empfehlungKachelMelden(lessonId, k.taetigkeit) : undefined}>
          <TaetigkeitZeile k={k} hier={k.taetigkeit === hier} />
        </div>
      ))}
    </Liste>
  );
}
