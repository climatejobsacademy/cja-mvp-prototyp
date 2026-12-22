"use client";

// Panels und Zeilen des neuen Lektionslayouts (Entscheidungen 08.12.2026).
// Panel = Liste zum Auswählen: weißer Kopf mit Titel und Fortschritt,
// darunter die Einträge, unten genau ein Hauptknopf (22.12.2026). Gearbeitet wird auf den Fokus-Seiten. Desktop rechts
// (ca. 520 px, Seite abgedunkelt), mobil ganzer Bildschirm; die Zurück-Geste
// schließt nur das Panel (eigener Verlaufseintrag).

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Dialog } from "@base-ui/react/dialog";

import { empfehlungKachelMelden } from "@/components/lern-ereignis/lern-ereignis";
import { knopfStil } from "@/components/lernen/knopf";
import { Liste, ZEILE_ANTIPPBAR, ZEILE_STIL, ZeileInhalt } from "@/components/lernen/zeile";
import { ArrowRight, Download, FileText, Link2, Play, Target, X } from "lucide-react";

import { TAETIGKEIT_WORT, type Taetigkeit } from "@/lib/lektion-layout";
import { cn } from "@/lib/utils";

import { FOKUS } from "./knoepfe";
import { materialGeoeffnet } from "./geoeffnet-actions";
import type { KachelDaten, Merken, PanelDaten, PanelEintrag } from "./lektion-daten";

const ICON: Record<Taetigkeit, typeof FileText> = { lesen: FileText, ansehen: Play, ueben: Target };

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
    <div className="flex items-center">
      <ZielLink
        href={e.href}
        extern={e.extern}
        onClick={e.extern ? undefined : onWeg}
        merken={e.merken}
        label={e.extern ? [e.titel, e.info, e.status?.text].filter(Boolean).join(", ") + " (öffnet in neuem Tab)" : undefined}
        className={cn(ZEILE_STIL, ZEILE_ANTIPPBAR, "min-w-0 flex-1 py-3")}
      >
        {/* Status immer als Text, der Haken kommt nur dazu; kein Kreis für „offen“ (Regel 09.12.2026). */}
        <ZeileInhalt
          titel={e.titel}
          zusatz={[e.info, e.status?.text].filter(Boolean).join(" · ") || undefined}
          icon={Icon}
          erledigt={e.status?.art === "erledigt"}
          ohneAngabe
          pfeil={!e.extern}
        />
      </ZielLink>
      {e.download && (
        <a
          href={e.download.href}
          download={e.download.name}
          aria-label={`Herunterladen: ${e.titel}`}
          className={cn("mr-3 flex size-11 shrink-0 items-center justify-center rounded-full border-[1.5px] border-control bg-white text-ink hover:bg-subtle", FOKUS)}
        >
          <Download className="size-5" aria-hidden="true" />
        </a>
      )}
    </div>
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
          <div className="flex flex-col gap-3 border-b border-line bg-white px-4 pt-3 pb-4 md:px-7 md:pt-5">
            <div className="flex items-center justify-between gap-4">
              <Dialog.Title className="font-heading min-w-0 text-[26px] leading-tight break-words">
                <span className="sr-only">{TAETIGKEIT_WORT[panel.taetigkeit]}: </span>
                {panel.titel}
              </Dialog.Title>
              <Dialog.Close
                aria-label="Schließen"
                className="flex size-11 shrink-0 items-center justify-center rounded-full outline-hidden hover:bg-subtle focus-visible:ring-2 focus-visible:ring-brand"
              >
                <X className="size-6" aria-hidden="true" />
              </Dialog.Close>
            </div>
            {panel.fortschritt && (
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="block h-2 w-full overflow-hidden rounded-full bg-line">
                  <span
                    className="block h-full rounded-full bg-progress"
                    style={{ width: `${panel.fortschritt.von > 0 ? Math.round((panel.fortschritt.wert / panel.fortschritt.von) * 100) : 0}%` }}
                  />
                </span>
                <span className="shrink-0 text-[16px] font-bold tabular-nums">{panel.fortschritt.text}</span>
              </div>
            )}
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-4 md:px-7">
            <Liste>
              {panel.eintraege.map((e) => (
                <EintragZeile key={e.id} e={e} t={panel.taetigkeit} onWeg={onWeg} />
              ))}
            </Liste>
          </div>
          <div className="border-t border-line bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:px-7">
            <ZielLink
              href={panel.knopf.href}
              extern={panel.knopf.extern}
              onClick={panel.knopf.extern ? undefined : onWeg}
              merken={panel.knopf.merken}
              className={knopfStil("haupt", true)}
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
