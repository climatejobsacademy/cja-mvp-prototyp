"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { ArrowLeft, Coffee, Flag, Megaphone, MessageCircle, Pin, PinOff, Reply, Send, Trash2, X } from "lucide-react";

import { anheften, nachrichtLoeschen, nachrichtMelden, nachrichtSenden, reagieren } from "@/app/(learner)/chat-actions";
import {
  anheftenTrainer,
  meldungenErledigt,
  nachrichtLoeschenTrainer,
  nachrichtSendenTrainer,
  reagierenTrainer,
} from "@/app/(trainer)/trainer/chat-actions";
import { vokabelnFuerChat } from "@/app/(learner)/vokabeln-actions";
import { ChatRegelnLink } from "@/components/chat/chat-regeln";
import { MarkierterText, VokabelBereich, VokabelPlatz } from "@/components/fachsprache/vokabel-bereich";
import { HilfeLink } from "@/components/hilfe-link";
import { useChatImTest, useChatStandMelden } from "@/components/lernhilfen/chat-hinweis-kontext";
import type { ChatKanal, ChatReaktionArt } from "@/lib/database.types";
import { zeitpunktKurzInBerlin } from "@/lib/date";
import type { Vokabel } from "@/lib/vokabeln";
import {
  ABFRAGE_OFFEN_MS,
  ABFRAGE_ZU_MS,
  anfang,
  CHAT_OEFFNEN_EREIGNIS,
  istKanal,
  type ChatOeffnenWunsch,
  kuerzel,
  NACHRICHT_MAX,
  REAKTIONEN,
  reaktionUmschalten,
  vorschau,
} from "@/lib/kohorten-chat";
import { chatHinweis, ungelesenGesamt as summeUngelesen } from "@/lib/lernhilfen";
import type { ChatNachricht, ChatStand } from "@/lib/queries/kohorten-chat";
import { cn } from "@/lib/utils";

// Kohorten-Chat (SR-83): Für Lernende öffnet der Knopf oben rechts im Kopf
// (SR-107) ein Chat-Fenster (mobil Vollbild) mit den Kanälen "Ankündigungen" und
// "Treffpunkt". Oberfläche aus der Demo (Geschäftsführung 2026-10-11), angebunden an
// Migration 0050: Nachrichten und Lesestand aus der Datenbank, neue
// Nachrichten alle 30 Sekunden bei offenem Chat, sonst alle 2 Minuten für den
// Zähler. Keine Rolle an der Nachricht (Entscheidung Geschäftsführung 2026-10-16).
// Trainer:innen (PR 3, modus "trainer"): Auswahl der eigenen Kohorten,
// Schreiben in beiden Kanälen, Löschen aller Nachrichten, Meldungen sehen und
// erledigen -- was erlaubt ist, entscheidet die Datenbank (stand.moderation).
// SR-106 (0078): unter jeder Nachricht drei Reaktionen mit Anzahl, die eigene
// lila hinterlegt (Entscheidung Produkt-Lead 2026-12-03: immer alle drei);
// im Treffpunkt "Antworten" mit Zitat über der Antwort; Moderierende heften
// je Kanal eine Nachricht an, die als Streifen oben im Kanal steht. Home
// öffnet das Fenster über das Ereignis CHAT_OEFFNEN_EREIGNIS.

const KANAL_ICON = { ankuendigungen: Megaphone, treffpunkt: Coffee } as const;
const KANAL_FARBE = { ankuendigungen: "bg-brand-tint text-brand", treffpunkt: "bg-praxis-tint text-praxis-text" } as const;
// Sichtbar 36 px hoch, antippbar 44 px (unsichtbarer Rand oben und unten): sonst würde jede Nachricht sehr lang.
const TIPP = "relative after:absolute after:inset-x-0 after:-inset-y-1 after:content-['']";
const AKTION = cn(
  "inline-flex min-h-9 items-center gap-1.5 rounded-full text-[16px] font-semibold text-ink outline-none hover:underline focus-visible:ring-2 focus-visible:ring-brand [&_svg]:size-4 [&_svg]:shrink-0",
  TIPP
);

type Vorlage = NonNullable<ChatNachricht["antwortAuf"]>;

function Kreis({ name, eigene }: { name: string | null; eigene: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full text-[14px] font-bold",
        eigene ? "bg-brand-tint text-brand" : "bg-subtle text-ink"
      )}
    >
      {eigene ? "Du" : kuerzel(name)}
    </span>
  );
}

/** Zitat über einer Antwort: Name und Anfang der Vorlage oder "Nachricht gelöscht". */
function Zitat({ vorlage, onClick }: { vorlage: Vorlage; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex max-w-full flex-col rounded-lg border-l-[3px] border-brand/50 bg-subtle/70 px-3 py-2 text-left text-[16px] leading-snug outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      {vorlage.text === null ? (
        <span className="italic">Nachricht gelöscht</span>
      ) : (
        <>
          <span className="font-semibold text-ink">{vorlage.eigene ? "Du" : (vorlage.name ?? "Gelöschtes Konto")}</span>
          <span className="line-clamp-2 break-words">{anfang(vorlage.text, 120)}</span>
        </>
      )}
    </button>
  );
}

/**
 * Drei feste Reaktionen mit Anzahl (SR-106). Wer reagieren darf, schaltet per
 * Antippen um; sonst nur die Anzahlen, die es gibt. Wer reagiert hat, zeigt die App nicht.
 */
function Reaktionen({
  summen,
  aktiv,
  onReagieren,
}: {
  summen: ChatNachricht["reaktionen"];
  aktiv: boolean;
  onReagieren: (art: ChatReaktionArt) => void;
}) {
  const sichtbar = aktiv ? summen : summen.filter((s) => s.anzahl > 0);
  if (sichtbar.length === 0) return null;
  return (
    <span className="flex flex-wrap gap-x-1.5 gap-y-2">
      {sichtbar.map((s) => {
        const info = REAKTIONEN.find((r) => r.art === s.art)!;
        const inhalt = (
          <>
            <span aria-hidden="true">{info.text}</span>
            {s.anzahl > 0 && <span aria-hidden="true">{s.anzahl}</span>}
          </>
        );
        const klasse = cn(
          "inline-flex h-9 items-center gap-1 rounded-full border px-3 text-[16px]",
          s.eigene ? "border-brand/40 bg-brand-tint font-semibold text-brand" : "border-control bg-white text-ink"
        );
        const label = `${info.name}: ${s.anzahl}${s.eigene ? ", auch von dir" : ""}`;
        return aktiv ? (
          <button
            key={s.art}
            type="button"
            aria-pressed={s.eigene}
            aria-label={label}
            onClick={() => onReagieren(s.art)}
            className={cn(klasse, TIPP, "after:-inset-y-[5px] outline-none hover:border-brand/40 focus-visible:ring-2 focus-visible:ring-brand")}
          >
            {inhalt}
          </button>
        ) : (
          <span key={s.art} className={klasse} aria-label={label} role="img">
            {inhalt}
          </span>
        );
      })}
    </span>
  );
}

export function KohortenChat({
  vorname,
  modus = "lernende",
  kohorten = [],
  eingebettet = false,
}: {
  vorname: string;
  modus?: "lernende" | "trainer";
  /** Nur Trainer:innen: Kohorten mit freigeschaltetem Chat, die sie moderieren */
  kohorten?: { id: string; name: string }[];
  /** SR-117 (18.12.2026): im Trainer-Bereich als eigene Seite statt Fenster -- immer offen, ohne runden Knopf und ohne Schließen. */
  eingebettet?: boolean;
}) {
  const trainer = modus === "trainer";
  const [kohorteId, setKohorteId] = useState<string | null>(kohorten[0]?.id ?? null);
  const [offenZustand, setOffen] = useState(eingebettet);
  // Im laufenden Abschlusstest ist das Fenster zu (SR-107); danach steht es wieder da wie vorher.
  const imTest = useChatImTest();
  const offen = eingebettet || (offenZustand && !imTest);
  const fensterRef = useRef<HTMLElement>(null);
  // Vokabelklick (SR-24 Ergänzung C): Fachwörter erst beim ersten Öffnen laden; Trainer:innen haben kein Programm.
  const [vokabeln, setVokabeln] = useState<Vokabel[] | null>(null);
  useEffect(() => {
    if (!offen || trainer || vokabeln !== null) return;
    vokabelnFuerChat().then(setVokabeln, () => setVokabeln([]));
  }, [offen, trainer, vokabeln]);
  const [kanal, setKanal] = useState<ChatKanal | null>(null);
  const [stand, setStand] = useState<ChatStand | null>(null);
  const [entwurf, setEntwurf] = useState("");
  const [fehler, setFehler] = useState<string | null>(null);
  const [gemeldet, setGemeldet] = useState<Set<string>>(new Set());
  // Rückfrage vor Löschen oder Melden direkt an der Nachricht statt Browser-Dialog (07.12.2026).
  const [rueckfrage, setRueckfrage] = useState<{ id: string; art: "loeschen" | "melden" } | null>(null);
  // Stabile Ref: fokussiert den Bestätigen-Knopf nur beim Erscheinen, nicht bei jedem Abruf.
  const rueckfrageFokus = useCallback((el: HTMLButtonElement | null) => el?.focus(), []);
  // Nach Abbrechen zurück auf „Löschen“/„Melden“ der Nachricht, sonst (Nachricht weg,
  // Knopf ersetzt) ins Schreibfeld -- der Fokus fällt nie auf die Seite zurück.
  function rueckfrageSchliessen(id: string, abgebrochen: boolean) {
    setRueckfrage(null);
    requestAnimationFrame(() => {
      const knopf = abgebrochen ? document.querySelector<HTMLElement>(`[data-rueckfrage-knopf="${id}"]`) : null;
      (knopf ?? eingabeRef.current)?.focus();
    });
  }
  const [neuLaden, setNeuLaden] = useState(0);
  const [antwortAuf, setAntwortAuf] = useState<Vorlage | null>(null);
  const [senden, startSenden] = useTransition();
  const listeRef = useRef<HTMLDivElement>(null);
  const knopfRef = useRef<HTMLButtonElement>(null);
  const eingabeRef = useRef<HTMLTextAreaElement>(null);

  const aktualisieren = useCallback(() => setNeuLaden((n) => n + 1), []);

  // Lernhilfen (SR-107, seit 10.12.2026): Für Lernende öffnet der Chat-Knopf
  // im Kopf (22.12.2026) das Fenster; der eigene runde Knopf bleibt nur für
  // Trainer:innen. Den Stand (ungelesen je Kanal) meldet das Fenster an den
  // Knopf, damit er keine eigene Abfrage braucht.
  const mitLernhilfen = !trainer;
  const standMelden = useChatStandMelden();
  useEffect(() => {
    if (trainer || !stand || !standMelden) return;
    const kanaele = stand.kanaele.map((k) => ({ kanal: k.kanal, ungelesen: k.ungelesen, letzteName: k.letzte?.name ?? null }));
    standMelden({ hinweis: chatHinweis(kanaele), gesamt: summeUngelesen(kanaele) });
  }, [stand, trainer, standMelden]);

  /** Fokus nach dem Schließen zurück auf den Knopf, der das Fenster geöffnet hat. */
  function fokusZurueck() {
    if (knopfRef.current) knopfRef.current.focus();
    // Der Kopf hat je eine Fassung für Handy und Laptop; nur die sichtbare kann den Fokus bekommen.
    else [...document.querySelectorAll<HTMLElement>("[data-chat-knopf]")].find((k) => k.getClientRects().length > 0)?.focus();
  }

  // Neues gelesen: Zwischenspeicher der Seiten leeren, sonst stünde die Nachricht
  // auf der Programmseite noch bis zu eine Minute als „Neu im Chat“ (Ladezeit, 23.12.2026).
  const router = useRouter();
  const ungelesenRef = useRef<Map<ChatKanal, number> | null>(null);

  // Stand holen: sofort, dann regelmäßig; bei Kanalwechsel, Öffnen und nach
  // eigenen Aktionen neu. Jede Abfrage wird beim Aufräumen abgebrochen.
  useEffect(() => {
    let controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function laden() {
      const eigener = new AbortController();
      controller = eigener;
      try {
        // Offener Kanal: der Server setzt dabei den Lesestand (gelesen=1).
        const basis = trainer ? `/trainer/chat/stand?kohorte=${kohorteId}` : "/chat/stand?";
        const adresse = kanal && offen ? `${basis}&kanal=${kanal}&gelesen=1` : basis;
        const antwort = await fetch(adresse, { signal: eigener.signal, cache: "no-store" });
        if (antwort.ok) {
          const neu = (await antwort.json()) as ChatStand;
          setStand(neu);
          const geradeGelesen = !trainer && offen && kanal !== null && ungelesenRef.current?.get(kanal) !== 0;
          ungelesenRef.current = new Map(neu.kanaele.map((k) => [k.kanal, k.ungelesen]));
          if (geradeGelesen) router.refresh();
        }
      } catch {
        // abgebrochen oder offline: beim nächsten Durchlauf erneut
      }
      if (eigener.signal.aborted) return;
      timer = setTimeout(laden, offen ? ABFRAGE_OFFEN_MS : ABFRAGE_ZU_MS);
    }

    laden();
    const sichtbar = () => {
      if (document.visibilityState === "visible") {
        clearTimeout(timer);
        controller.abort();
        laden();
      }
    };
    document.addEventListener("visibilitychange", sichtbar);
    return () => {
      clearTimeout(timer);
      controller.abort();
      document.removeEventListener("visibilitychange", sichtbar);
    };
  }, [offen, kanal, neuLaden, trainer, kohorteId, router]);

  // Chat-Knopf und Programmseite (SR-107, SR-113) öffnen das Fenster, auf Wunsch
  // gleich in einem Kanal, bei einer Nachricht (als Antwort-Bezug) oder mit
  // offenem Schreibfeld. Ausgeführt wird das, sobald die Nachrichten da sind.
  const zielRef = useRef<ChatOeffnenWunsch | null>(null);
  useEffect(() => {
    const oeffnen = (e: Event) => {
      const wunsch = (e as CustomEvent<ChatOeffnenWunsch | undefined>).detail;
      const ziel = istKanal(wunsch?.kanal) ? wunsch!.kanal! : null;
      zielRef.current = ziel && (wunsch?.nachrichtId || wunsch?.schreiben || wunsch?.antworten) ? wunsch! : null;
      if (zielRef.current) {
        // Alten Stand verwerfen und sofort neu laden: so gehört der nächste
        // Stand sicher zum Zielkanal, auch wenn das Fenster schon offen war.
        setStand((alt) => (alt ? { ...alt, nachrichten: null, angeheftet: null } : alt));
        aktualisieren();
      }
      setFehler(null);
      setAntwortAuf(null);
      // Ist das Fenster schon offen, bleibt ein Tipp auf den Knopf im gewählten Kanal.
      const schonOffen = fensterRef.current !== null;
      setKanal((alt) => ziel ?? (schonOffen ? alt : null));
      setRueckfrage(null);
      setOffen(true);
      // Der Knopf steht im Kopf, das Fenster am Ende der Seite: Tastatur und Screenreader springen mit.
      requestAnimationFrame(() => fensterRef.current?.focus());
    };
    window.addEventListener(CHAT_OEFFNEN_EREIGNIS, oeffnen);
    return () => window.removeEventListener(CHAT_OEFFNEN_EREIGNIS, oeffnen);
  }, [aktualisieren]);

  // Ans Ende scrollen, wenn Nachrichten dazukommen.
  const anzahl = stand?.nachrichten?.length ?? 0;
  // Nicht bei fremden Nachrichten, solange eine Worterklärung offen ist: Die Leseposition bleibt (SR-24).
  const letzteEigene = stand?.nachrichten?.at(-1)?.eigene ?? false;
  useEffect(() => {
    const liste = listeRef.current;
    if (liste && (letzteEigene || !liste.querySelector("[data-worterklaerung]"))) liste.scrollTo({ top: liste.scrollHeight });
  }, [kanal, anzahl, letzteEigene]);

  // SR-113: gewünschte Nachricht zeigen bzw. als Antwort-Bezug setzen und das
  // Schreibfeld fokussieren -- mit dem ersten frischen Stand nach dem Öffnen.
  // Fehlt die Nachricht dort (gelöscht, zu alt), bleibt nur das Schreibfeld.
  useEffect(() => {
    const ziel = zielRef.current;
    const nachrichten = stand?.nachrichten;
    if (!ziel || !offen || !kanal || !nachrichten) return;
    const n = ziel.nachrichtId ? nachrichten.find((x) => x.id === ziel.nachrichtId) : undefined;
    zielRef.current = null;
    requestAnimationFrame(() => {
      if (n) document.getElementById(`chat-nachricht-${n.id}`)?.scrollIntoView({ block: "center" });
      if (n && ziel.antworten && n.text !== null) setAntwortAuf({ id: n.id, name: n.name, text: n.text, eigene: n.eigene });
      if (ziel.antworten || ziel.schreiben) eingabeRef.current?.focus();
    });
  }, [stand, offen, kanal]);

  // Esc schließt das Fenster (bzw. führt aus einem Kanal zurück zur Liste).
  useEffect(() => {
    if (!offen) return;
    const taste = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (kanal) {
        setKanal(null);
        setRueckfrage(null);
        setAntwortAuf(null);
      } else if (!eingebettet) {
        setOffen(false);
        // Nach dem Rendern: der runde Knopf erscheint erst, wenn das Fenster zu ist.
        requestAnimationFrame(fokusZurueck);
      }
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  }, [offen, kanal, eingebettet]);

  const ungelesenGesamt = stand?.kanaele.reduce((s, k) => s + k.ungelesen, 0) ?? 0;
  const aktiv = stand?.kanaele.find((k) => k.kanal === kanal) ?? null;
  const nachrichten = kanal ? (stand?.nachrichten ?? []) : [];
  // Reagieren darf, wer im Treffpunkt schreiben darf -- auch in "Ankündigungen" (0078).
  const darfReagieren = stand?.kanaele.find((k) => k.kanal === "treffpunkt")?.darfSchreiben ?? false;
  const darfAntworten = kanal === "treffpunkt" && darfReagieren;

  function kanalWaehlen(k: ChatKanal) {
    setFehler(null);
    setAntwortAuf(null);
    setStand((s) => (s ? { ...s, nachrichten: null } : s));
    setKanal(k);
    setRueckfrage(null);
  }

  function absenden() {
    const text = entwurf.trim();
    if (!kanal || !text || senden) return;
    startSenden(async () => {
      const vorlage = kanal === "treffpunkt" ? (antwortAuf?.id ?? null) : null;
      const ergebnis =
        trainer && kohorteId
          ? await nachrichtSendenTrainer(kohorteId, kanal, text, vorlage)
          : await nachrichtSenden(kanal, text, vorlage);
      if (ergebnis.ok) {
        setEntwurf("");
        setAntwortAuf(null);
        setFehler(null);
      } else setFehler(ergebnis.fehler);
      aktualisieren();
    });
  }

  function loeschen(id: string) {
    rueckfrageSchliessen(id, false);
    startSenden(async () => {
      const ergebnis = trainer ? await nachrichtLoeschenTrainer(id) : await nachrichtLoeschen(id);
      setFehler(ergebnis.ok ? null : ergebnis.fehler);
      aktualisieren();
    });
  }

  function erledigen(meldungIds: string[]) {
    startSenden(async () => {
      const ergebnis = await meldungenErledigt(meldungIds);
      setFehler(ergebnis.ok ? null : ergebnis.fehler);
      aktualisieren();
    });
  }

  function reaktion(id: string, art: ChatReaktionArt) {
    // Sofort umschalten; der nächste Abruf bringt den echten Stand.
    setStand((s) =>
      s?.nachrichten
        ? { ...s, nachrichten: s.nachrichten.map((n) => (n.id === id ? { ...n, reaktionen: reaktionUmschalten(n.reaktionen, art) } : n)) }
        : s
    );
    startSenden(async () => {
      const ergebnis = trainer ? await reagierenTrainer(id, art) : await reagieren(id, art);
      setFehler(ergebnis.ok ? null : ergebnis.fehler);
      aktualisieren();
    });
  }

  function anheftenUmschalten(id: string, an: boolean) {
    startSenden(async () => {
      const ergebnis = trainer ? await anheftenTrainer(id, an) : await anheften(id, an);
      setFehler(ergebnis.ok ? null : ergebnis.fehler);
      aktualisieren();
    });
  }

  function antworten(n: ChatNachricht) {
    if (n.text === null) return;
    setAntwortAuf({ id: n.id, name: n.name, text: n.text, eigene: n.eigene });
    eingabeRef.current?.focus();
  }

  function zurNachricht(id: string) {
    document.getElementById(`chat-nachricht-${id}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  function kohorteWaehlen(id: string) {
    setKohorteId(id);
    setKanal(null);
    setRueckfrage(null);
    setAntwortAuf(null);
    setStand(null);
  }

  function melden(id: string) {
    rueckfrageSchliessen(id, false);
    startSenden(async () => {
      const ergebnis = await nachrichtMelden(id);
      if (ergebnis.ok) setGemeldet((alt) => new Set(alt).add(id));
      else setFehler(ergebnis.fehler);
    });
  }

  return (
    <VokabelBereich vokabeln={vokabeln ?? []} ort="chat">
      {!offen && !mitLernhilfen && !eingebettet && (
        <button
          ref={knopfRef}
          type="button"
          onClick={() => setOffen(true)}
          aria-label={`Chat öffnen${ungelesenGesamt ? `, ${ungelesenGesamt} ungelesen` : ""}`}
          className="fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 flex size-14 items-center justify-center rounded-full bg-brand text-white shadow-anchor-brand outline-none transition-transform duration-150 hover:scale-105 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 motion-reduce:transition-none md:right-8 md:bottom-8"
        >
          <MessageCircle className="size-6" aria-hidden="true" />
          {ungelesenGesamt > 0 && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 flex size-6 items-center justify-center rounded-full border-2 border-brand bg-white text-xs font-bold text-brand"
            >
              {ungelesenGesamt > 99 ? "99+" : ungelesenGesamt}
            </span>
          )}
        </button>
      )}

      {offen && (
        <section
          ref={fensterRef}
          tabIndex={-1}
          role={eingebettet ? "region" : "dialog"}
          aria-label={aktiv ? `Chat: ${aktiv.titel}` : "Chat"}
          className={
            eingebettet
              ? "flex h-[min(720px,calc(100dvh-220px))] min-h-[420px] flex-col rounded-2xl border border-border bg-white text-ink outline-none"
              : "outline-none fixed inset-0 z-50 flex flex-col bg-white text-ink md:inset-auto md:right-8 md:bottom-8 md:h-[min(680px,calc(100dvh-64px))] md:w-[440px] md:rounded-2xl md:border md:border-border md:shadow-[0_12px_40px_rgb(35_50_30/0.22)]"
          }
        >
          {/* Kopf */}
          <div className="flex items-center gap-2 border-b border-border px-3 py-3">
            {kanal ? (
              <button
                type="button"
                onClick={() => {
                  setKanal(null);
                  setRueckfrage(null);
                  setAntwortAuf(null);
                }}
                aria-label="Zurück zu den Kanälen"
                className="flex size-11 items-center justify-center rounded-full outline-none hover:bg-subtle focus-visible:ring-2 focus-visible:ring-brand"
              >
                <ArrowLeft className="size-5" aria-hidden="true" />
              </button>
            ) : (
              <span className="flex size-11 items-center justify-center">
                <MessageCircle className="size-5" aria-hidden="true" />
              </span>
            )}
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[17px] font-bold">{aktiv ? aktiv.titel : trainer ? "Chat deiner Kohorte" : "Chat deiner Gruppe"}</span>
              <span className="line-clamp-3 text-[16px] leading-snug">
                {aktiv
                  ? trainer
                    ? (kohorten.find((k) => k.id === kohorteId)?.name ?? aktiv.zusatz)
                    : aktiv.zusatz
                  : trainer && kohorten.length === 1
                    ? kohorten[0].name
                    : `Hallo ${vorname}`}
              </span>
            </span>
            {!eingebettet && (
            <button
              type="button"
              autoFocus
              onClick={() => {
                setOffen(false);
                setKanal(null);
                setRueckfrage(null);
                setAntwortAuf(null);
                requestAnimationFrame(fokusZurueck);
              }}
              aria-label="Chat schließen"
              className="flex size-11 items-center justify-center rounded-full outline-none hover:bg-subtle focus-visible:ring-2 focus-visible:ring-brand"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
            )}
          </div>

          {/* Kanalliste */}
          {!kanal && (
            <div className="flex-1 overflow-y-auto px-2 py-3">
              {trainer && kohorten.length > 1 && (
                <label className="mb-3 flex flex-col gap-1 px-3 text-[16px] font-semibold">
                  Kohorte
                  <select
                    value={kohorteId ?? ""}
                    onChange={(e) => kohorteWaehlen(e.target.value)}
                    className="min-h-11 rounded-xl border border-control bg-white px-3 text-[16px] font-semibold text-ink outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    {kohorten.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {!stand ? (
                <p className="mt-8 text-center text-[17px]">Chat wird geladen …</p>
              ) : (
                <ul className="flex flex-col">
                  {stand.kanaele.map((k) => {
                    const Icon = KANAL_ICON[k.kanal];
                    return (
                      <li key={k.kanal}>
                        <button
                          type="button"
                          onClick={() => kanalWaehlen(k.kanal)}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left outline-none hover:bg-subtle focus-visible:ring-2 focus-visible:ring-brand"
                        >
                          <span aria-hidden="true" className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl", KANAL_FARBE[k.kanal])}>
                            <Icon className="size-5" />
                          </span>
                          <span className="flex min-w-0 flex-1 flex-col">
                            <span className={cn("truncate text-[17px]", k.ungelesen ? "font-bold" : "font-semibold")}>{k.titel}</span>
                            <span className="truncate text-[16px]">
                              {k.letzte ? vorschau(k.letzte.eigene ? "Du" : (k.letzte.name ?? "Jemand"), k.letzte.text) : "Noch keine Nachrichten"}
                            </span>
                          </span>
                          {k.ungelesen > 0 && (
                            <span className="flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full bg-brand px-2 text-[16px] font-bold text-white">
                              {k.ungelesen}
                              <span className="sr-only"> ungelesen</span>
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
          {!kanal && !trainer && (
            <p className="border-t border-border px-4 py-3 text-[16px] leading-relaxed">
              Bitte beachte unsere <ChatRegelnLink />. Fragen zur Plattform? <HilfeLink className="rounded underline underline-offset-2 outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-brand" />
            </p>
          )}

          {/* Unterhaltung */}
          {kanal && (
            <>
              {stand?.angeheftet && (
                <div className="flex items-center gap-2 border-b border-border bg-brand-tint px-3 py-2">
                  <button
                    type="button"
                    onClick={() => zurNachricht(stand.angeheftet!.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-1 py-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <Pin className="size-4 shrink-0 text-brand" aria-hidden="true" />
                    <span className="flex min-w-0 flex-col">
                      <span className="text-[16px] font-semibold text-brand">Angeheftet</span>
                      <span className="truncate text-[16px]">
                        {stand.angeheftet.eigene ? "Du" : (stand.angeheftet.name ?? "Gelöschtes Konto")}: {anfang(stand.angeheftet.text)}
                      </span>
                    </span>
                  </button>
                  {stand.moderation && (
                    <button
                      type="button"
                      onClick={() => anheftenUmschalten(stand.angeheftet!.id, false)}
                      className={cn(AKTION, "shrink-0 px-1")}
                    >
                      <PinOff aria-hidden="true" /> Lösen
                    </button>
                  )}
                </div>
              )}
              <div ref={listeRef} className="flex-1 overflow-y-auto px-4 py-4" aria-live="polite">
                {stand?.nachrichten == null ? (
                  <p className="mt-8 text-center text-[17px]">Nachrichten werden geladen …</p>
                ) : nachrichten.length === 0 ? (
                  <p className="mt-8 text-center text-[17px]">Noch keine Nachrichten.</p>
                ) : (
                  <ul className="flex flex-col gap-6">
                    {nachrichten.map((n) => (
                      <VokabelPlatz key={n.id} als="li">
                      <li id={`chat-nachricht-${n.id}`} className={cn("flex scroll-mt-4 gap-2.5", n.eigene && "flex-row-reverse")}>
                        <Kreis name={n.name} eigene={n.eigene} />
                        <span className={cn("flex max-w-[84%] min-w-0 flex-col gap-2.5", n.eigene && "items-end")}>
                          <span className="flex flex-wrap items-center gap-x-1.5 text-[16px]">
                            <span className="font-semibold text-ink">{n.eigene ? "Du" : (n.name ?? "Gelöschtes Konto")}</span>
                            <span>{zeitpunktKurzInBerlin(n.zeit)}</span>
                            {n.angeheftet && (
                              <span className="inline-flex items-center gap-0.5 font-semibold text-brand">
                                <Pin className="size-4" aria-hidden="true" /> Angeheftet
                              </span>
                            )}
                          </span>
                          {n.antwortAuf && <Zitat vorlage={n.antwortAuf} onClick={() => zurNachricht(n.antwortAuf!.id)} />}
                          {n.text === null ? (
                            <span className="rounded-2xl bg-subtle px-3.5 py-2.5 text-[17px] italic">Nachricht gelöscht</span>
                          ) : (
                            <span
                              className={cn(
                                "rounded-2xl px-3.5 py-2.5 text-[17px] max-w-full leading-snug break-words hyphens-auto whitespace-pre-wrap",
                                n.eigene ? "rounded-tr-md bg-brand text-white" : "rounded-tl-md bg-subtle"
                              )}
                            >
                              <MarkierterText text={n.text} hell={n.eigene} />
                            </span>
                          )}
                          {n.text !== null && (
                            <Reaktionen summen={n.reaktionen} aktiv={darfReagieren} onReagieren={(art) => reaktion(n.id, art)} />
                          )}
                          {n.text !== null && (
                            <span className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[16px]">
                              {darfAntworten && (
                                <button type="button" onClick={() => antworten(n)} className={AKTION}>
                                  <Reply aria-hidden="true" /> Antworten
                                </button>
                              )}
                              {stand?.moderation && (
                                <button type="button" onClick={() => anheftenUmschalten(n.id, !n.angeheftet)} className={AKTION}>
                                  {n.angeheftet ? <PinOff aria-hidden="true" /> : <Pin aria-hidden="true" />}
                                  {n.angeheftet ? "Lösen" : "Anheften"}
                                </button>
                              )}
                              {n.meldungIds.length > 0 && (
                                <>
                                  <span className="rounded-full bg-praxis-tint px-2 font-semibold text-praxis-text">
                                    Gemeldet{n.meldungIds.length > 1 ? ` (${n.meldungIds.length})` : ""}
                                  </span>
                                  <button type="button" onClick={() => erledigen(n.meldungIds)} className={AKTION}>
                                    Erledigt
                                  </button>
                                </>
                              )}
                              {rueckfrage?.id === n.id ? (
                                <span role="group" aria-label={rueckfrage.art === "loeschen" ? "Nachricht löschen?" : "Nachricht melden?"} onKeyDown={(e) => {
                                    if (e.key !== "Escape") return;
                                    e.stopPropagation();
                                    rueckfrageSchliessen(n.id, true);
                                  }} className="inline-flex flex-wrap items-center gap-2 text-ink">
                                  <span className="font-semibold">{rueckfrage.art === "loeschen" ? "Wirklich löschen?" : "Dem Team melden?"}</span>
                                  <button
                                    type="button"
                                    ref={rueckfrageFokus}
                                    onClick={() => (rueckfrage.art === "loeschen" ? loeschen(n.id) : melden(n.id))}
                                    className="inline-flex min-h-11 items-center rounded-full bg-brand px-4 font-semibold text-white outline-none hover:bg-brand/90 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-1"
                                  >
                                    {rueckfrage.art === "loeschen" ? "Löschen" : "Melden"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => rueckfrageSchliessen(n.id, true)}
                                    className="inline-flex min-h-11 items-center rounded-full border border-border bg-white px-4 font-semibold text-ink outline-none hover:bg-subtle focus-visible:ring-2 focus-visible:ring-brand"
                                  >
                                    Abbrechen
                                  </button>
                                </span>
                              ) : n.eigene || stand?.moderation ? (
                                <button type="button" data-rueckfrage-knopf={n.id} onClick={() => setRueckfrage({ id: n.id, art: "loeschen" })} className={AKTION}>
                                  <Trash2 aria-hidden="true" /> Löschen
                                </button>
                              ) : gemeldet.has(n.id) ? (
                                <span>Gemeldet</span>
                              ) : (
                                <button type="button" data-rueckfrage-knopf={n.id} onClick={() => setRueckfrage({ id: n.id, art: "melden" })} className={AKTION}>
                                  <Flag aria-hidden="true" /> Melden
                                </button>
                              )}
                            </span>
                          )}
                        </span>
                      </li>
                      </VokabelPlatz>
                    ))}
                  </ul>
                )}
              </div>

              {fehler && (
                <p role="alert" className="border-t border-border px-4 py-2 text-[16px] font-semibold text-coral-text">
                  {fehler}
                </p>
              )}

              {aktiv?.darfSchreiben && antwortAuf && (
                <div className="flex items-center gap-2 border-t border-border bg-subtle/60 px-3 py-2">
                  <Reply className="size-5 shrink-0" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate text-[16px]">
                    <span className="font-semibold">Antwort an {antwortAuf.eigene ? "dich" : (antwortAuf.name ?? "Gelöschtes Konto")}</span>
                    {antwortAuf.text ? `: ${anfang(antwortAuf.text)}` : ""}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAntwortAuf(null)}
                    aria-label="Antwort abbrechen"
                    className="flex size-11 shrink-0 items-center justify-center rounded-full outline-none hover:bg-subtle focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>
              )}
              {aktiv?.darfSchreiben ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    absenden();
                  }}
                  className="flex items-end gap-2 border-t border-border p-3"
                >
                  <label className="sr-only" htmlFor="chat-eingabe">
                    Nachricht an {aktiv.titel}
                  </label>
                  <textarea
                    ref={eingabeRef}
                    id="chat-eingabe"
                    value={entwurf}
                    onChange={(e) => setEntwurf(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        absenden();
                      }
                    }}
                    rows={1}
                    maxLength={NACHRICHT_MAX}
                    placeholder={`Nachricht an ${aktiv.titel}`}
                    className="max-h-32 min-h-12 min-w-0 flex-1 resize-none rounded-xl border border-control px-3 py-2.5 text-[17px] placeholder:text-ink-muted outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  />
                  <button
                    type="submit"
                    disabled={!entwurf.trim() || senden}
                    aria-label="Senden"
                    className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand text-white outline-none hover:bg-brand/90 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 disabled:opacity-40"
                  >
                    <Send className="size-5" aria-hidden="true" />
                  </button>
                </form>
              ) : null}
              {aktiv?.darfSchreiben && !trainer && (
                <p className="-mt-1 px-4 pb-3 text-[16px] leading-relaxed">
                  Bitte beachte unsere <ChatRegelnLink />. Fragen zur Plattform? <HilfeLink className="rounded underline underline-offset-2 outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-brand" />
                </p>
              )}
              {aktiv?.darfSchreiben ? null : (
                aktiv && (
                  <p className="border-t border-border px-4 py-3 text-center text-[16px]">
                    Nur Trainer:innen und Team schreiben hier.
                    {!trainer && (
                      <>
                        {" · "}
                        <ChatRegelnLink />
                      </>
                    )}
                  </p>
                )
              )}
            </>
          )}
        </section>
      )}
    </VokabelBereich>
  );
}
