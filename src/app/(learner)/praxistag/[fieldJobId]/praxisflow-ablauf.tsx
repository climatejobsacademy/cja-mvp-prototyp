"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  ClipboardCheck,
  FileText,
  KeyRound,
  ListOrdered,
  Package,
  PartyPopper,
  Sparkles,
  ShieldCheck,
  UserRound,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import { Auftragsakte } from "@/components/praxisflow/auftragsakte";
import { CodewortGate, type GateErgebnis } from "@/components/praxisflow/codewort-gate";
import { FreigabeAnfrage } from "@/components/praxisflow/freigabe-anfrage";
import { ListenEditor } from "@/components/praxisflow/listen-editor";
import { GeschafftZeichen } from "@/components/geschafft-zeichen";
import { PhasenAnzeige, PHASEN_SYMBOL } from "@/components/praxisflow/phasen-anzeige";
import { PlanUebersicht } from "@/components/praxisflow/plan-uebersicht";
import {
  ArbeitsTabelle,
  MaterialTabelle,
  PlanLesen,
  arbeitsZeileLeer,
  arbeitsplanUnvollstaendig,
  leereArbeitsZeile,
  leereMaterialZeile,
  materialUnvollstaendig,
  materialZeileLeer,
  type ArbeitsZeile,
  type MaterialZeile,
} from "@/components/praxisflow/plan-tabellen";
import { FOKUS, PRIMAER, SEKUNDAER, TEXT } from "@/components/praxisflow/stile";
import type { PraxisPhase, PraxisRolle } from "@/lib/database.types";
import { jetztInBerlin } from "@/lib/date";
import {
  BEWERTUNGSBOGEN_STANDARD as BOGEN,
  JA_NEIN_BESCHREIBUNGEN,
  NOTEN_BESCHREIBUNGEN,
  PHASEN,
  TEXTE,
} from "@/lib/praxisflow-inhalte";
import {
  eintraegeAnhaengen,
  eintragAnPosition,
  eintragBearbeiten,
  eintragLoeschen,
  eintragVerschieben,
  type Eintrag,
} from "@/lib/praxisflow-liste";
import { ereignisseMelden, type Einstieg } from "@/lib/praxisflow-ereignis";
import type { AktionErgebnis, PraxisflowDaten } from "@/lib/praxisflow-shared";
import { cn } from "@/lib/utils";

import {
  abschliessen,
  einschaetzen,
  deutungSpeichern,
  freigabeAnfragen,
  kontrolleAbhaken,
  notizenSpeichern,
  phaseWeiter,
  planFreigeben,
  plan2Speichern,
  planSpeichern,
  rueckblickSpeichern,
  schrittAbhaken,
  trainerEinschaetzen,
  version2Starten,
  zurueckZumPlan,
  zuschaltenFreigeben,
} from "./praxisflow-actions";
import { AfcjHilfen, DateiUpload, DateiVorschau, UnterlagenLeiste } from "./praxisflow-dateien";

// Geführter Praxisflow (SR-64, SR-65, SR-88, SR-89, SR-90): die Ansicht
// "Jetzt dran" aus dem Prototyp auf `demo`, mit Stand auf dem Server. Jeder
// Schritt ist eine Karte; was zählt (Phase, Plan, Haken, Freigaben,
// Einschätzungen), schreibt nur die Datenbank über fn_praxis_*. Lokal sind
// nur die Position innerhalb einer Phase und noch nicht abgeschickte
// Eingaben (Listen beim Planen, Punkte einer Einschätzung).
//
// Farben, je eine Bedeutung: Weiß du arbeitest, Lime du bist dran, Lila
// eine Person aus deiner Gruppe, Coral deine Trainer:in, Dunkelgrün geschafft.

type Phase = Exclude<PraxisPhase, "abgeschlossen">;
type Schritt = { id: string; phase: Phase };
type Liste = "werkzeuge" | "materialien" | "schritte";

const EDITOR: Record<Liste, { icon: LucideIcon; titel: string; einzahl: string; leerText: string; platzhalter: string }> = {
  werkzeuge: { icon: Wrench, titel: "Werkzeuge", einzahl: "Werkzeug", leerText: "Noch keine Werkzeuge eingetragen.", platzhalter: "Werkzeug eintragen …" },
  materialien: { icon: Package, titel: "Material", einzahl: "Material", leerText: "Noch keine Materialien eingetragen.", platzhalter: "Material eintragen …" },
  schritte: { icon: ListOrdered, titel: "Arbeitsschritte", einzahl: "Schritt", leerText: "Noch keine Arbeitsschritte eingetragen.", platzhalter: "Arbeitsschritt eintragen …" },
};


function alleSchritte(schritte: Eintrag[], liste: Pruefliste): Schritt[] {
  const s = (phase: Phase, ids: string[]) => ids.map((id) => ({ id, phase }));
  return [
    ...s("informieren", ["auftrag", "hilfen"]),
    // Reihenfolge wie in der Werkstatt: der Plan bestimmt Material und Werkzeug (Feedback 09.11.2026).
    ...s("planen", ["plaene", "materialien", "werkzeuge", "schritte"]),
    ...s("entscheiden", ["rueckblick"]),
    // Variante B (09.11.2026): Messen gehört zu Ausführen, Kontrollieren heißt Messwerte deuten.
    ...s("ausfuehren", [
      ...schritte.map((x) => `tun:${x.id}`),
      "start-kontrolle",
      ...liste.spannungsfrei.map((p) => `a:${p.id}`),
      // Freigabe zum Zuschalten nur, wenn die Variante Prüfungen unter Spannung hat (SR-91).
      ...(liste.unterSpannung.length > 0 ? ["freigabe"] : []),
      ...liste.unterSpannung.map((p) => `c:${p.id}`),
      "protokoll",
    ]),
    ...s("kontrollieren", ["start-deuten", ...allePunkte(liste).map((p) => `deuten:${p.id}`)]),
    // Bewerten (SR-64, 13.11.2026): Rückblick auf die vollständige Handlung;
    // danach, technisch weiter in bewerten, die Reflexion (Einschätzungen).
    ...s("bewerten", [
      "handlung",
      "uebergabe-selbst",
      ...BOGEN.map((k) => `selbst:${k.id}`),
      "uebergabe-peer",
      ...BOGEN.map((k) => `peer:${k.id}`),
      "uebergabe-trainer",
      ...BOGEN.map((k) => `trainer:${k.id}`),
      "trainer-codewort",
      "ergebnis",
      "reflexion",
    ]),
    { id: "fertig", phase: "bewerten" },
  ];
}

/**
 * Version 2 (0094, 14.12.2026): Phasen nach der vollständigen Handlung. Messen
 * und Rückblick gehören zu Kontrollieren, das Deuten zu Bewerten; die Reflexion
 * ist eine eigene Phase außerhalb der vollständigen Handlung.
 */
function alleSchritte2(liste: Pruefliste): Schritt[] {
  const s = (phase: Phase, ids: string[]) => ids.map((id) => ({ id, phase }));
  return [
    ...s("informieren", ["auftrag", "hilfen", "notizen"]),
    ...s("planen", ["plaene", "materialplan", "arbeitsplan"]),
    ...s("entscheiden", ["plan-pruefen"]),
    ...s("ausfuehren", ["durchfuehren"]),
    // „Ohne Prüfung“ (SR-123, 0111): kein Messen, keine Freigabe, kein Prüfprotokoll, nur der Rückblick.
    ...s(
      "kontrollieren",
      liste.ohnePruefung
        ? ["handlung"]
        : [
            "start-kontrolle",
            ...liste.spannungsfrei.map((p) => `a:${p.id}`),
            ...(liste.unterSpannung.length > 0 ? ["freigabe"] : []),
            ...liste.unterSpannung.map((p) => `c:${p.id}`),
            "protokoll",
            "handlung",
          ]
    ),
    ...s("bewerten", ["start-deuten", ...allePunkte(liste).map((p) => `deuten:${p.id}`)]),
    ...s("reflexion", [
      "uebergabe-selbst",
      ...BOGEN.map((k) => `selbst:${k.id}`),
      "uebergabe-peer",
      ...BOGEN.map((k) => `peer:${k.id}`),
      "uebergabe-trainer",
      "ergebnis",
    ]),
    { id: "fertig", phase: "reflexion" },
  ];
}

function startPosition2(d: PraxisflowDaten): string {
  const f = d.fortschritt;
  const kontrolle = new Set((f.kontrolle ?? []).map((e) => e.id));
  const liste = d.pruefliste;
  switch (d.phase) {
    case "informieren":
      return d.dateien.some((x) => x.art === "auftrag" && !x.vonAfcj) ? "hilfen" : "auftrag";
    case "planen":
      return "plaene";
    case "entscheiden":
      return "plan-pruefen";
    case "ausfuehren":
      return "durchfuehren";
    case "kontrollieren": {
      if (liste.ohnePruefung) return "handlung";
      if (kontrolle.size === 0) return "start-kontrolle";
      const a = liste.spannungsfrei.find((p) => !kontrolle.has(p.id));
      if (a) return `a:${a.id}`;
      if (liste.unterSpannung.length > 0 && !f.zuschalten_freigegeben_am) return "freigabe";
      const c = liste.unterSpannung.find((p) => !kontrolle.has(p.id));
      if (c) return `c:${c.id}`;
      return d.dateien.some((x) => x.art === "protokoll") ? "handlung" : "protokoll";
    }
    case "bewerten": {
      const gedeutet = new Set((f.deutungen ?? []).map((x) => x.id));
      if (gedeutet.size === 0) return "start-deuten";
      const offen = allePunkte(liste).find((p) => !gedeutet.has(p.id)) ?? allePunkte(liste).at(-1);
      return `deuten:${offen?.id}`;
    }
    case "reflexion": {
      const e = f.einschaetzung ?? {};
      if (e.trainer) return "ergebnis";
      if (e.peer || d.angefragt.includes("bewertung")) return "uebergabe-trainer";
      if (e.selbst) return "uebergabe-peer";
      return "uebergabe-selbst";
    }
    default:
      return "fertig";
  }
}

/** Wo es nach dem Laden weitergeht: aus dem Stand auf dem Server. */
function startPosition(d: PraxisflowDaten): string {
  const f = d.fortschritt;
  const erledigt = new Set((f.erledigt ?? []).map((e) => e.id));
  const kontrolle = new Set((f.kontrolle ?? []).map((e) => e.id));
  const liste = d.pruefliste;
  switch (d.phase) {
    case "informieren":
      return d.dateien.some((x) => x.art === "auftrag" && !x.vonAfcj) ? "hilfen" : "auftrag";
    case "planen":
      return "plaene";
    case "entscheiden":
      return "rueckblick";
    case "ausfuehren": {
      const offen = (f.schritte ?? []).find((x) => !erledigt.has(x.id));
      if (offen) return `tun:${offen.id}`;
      if (kontrolle.size === 0) return "start-kontrolle";
      const a = liste.spannungsfrei.find((p) => !kontrolle.has(p.id));
      if (a) return `a:${a.id}`;
      if (liste.unterSpannung.length > 0 && !f.zuschalten_freigegeben_am) return "freigabe";
      const c = liste.unterSpannung.find((p) => !kontrolle.has(p.id));
      return c ? `c:${c.id}` : "protokoll";
    }
    case "kontrollieren": {
      const gedeutet = new Set((f.deutungen ?? []).map((d) => d.id));
      if (gedeutet.size === 0) return "start-deuten";
      const offen = allePunkte(liste).find((p) => !gedeutet.has(p.id)) ?? allePunkte(liste).at(-1);
      return `deuten:${offen?.id}`;
    }
    case "bewerten": {
      if (!f.rueckblick_am) return "handlung";
      const e = f.einschaetzung ?? {};
      if (e.trainer) return "ergebnis";
      if (e.peer) return "uebergabe-trainer";
      if (e.selbst) return "uebergabe-peer";
      return "uebergabe-selbst";
    }
    default:
      return "fertig";
  }
}

type Pruefliste = PraxisflowDaten["pruefliste"];
/** Reihenfolge der Phasen wie field_job.phase (0094) */
const phaseNr = (p: PraxisPhase) => ["informieren", "planen", "entscheiden", "ausfuehren", "kontrollieren", "bewerten", "reflexion", "abgeschlossen"].indexOf(p);
/** Zahlen aus der Datenbank und aus der Eingabe gleich schreiben (12.5 = 12,5), für den Vergleich auf Änderungen */
const normal = (v: unknown) => String(v ?? "").trim().replace(/^(\d+)\.(\d+)$/, "$1,$2");
const allePunkte = (liste: Pruefliste) => [...liste.spannungsfrei, ...liste.unterSpannung];
const phasenName = (id: Phase) => PHASEN.find((p) => p.id === id)?.name ?? "";
const GROSS = cn(PRIMAER, "min-h-14 w-full text-[17px] sm:w-full");

function vibrieren() {
  try {
    navigator.vibrate?.(15);
  } catch {
    // ohne Vibration weiter
  }
}

export function PraxisflowAblauf({
  daten,
  zurueck,
  einstieg,
}: {
  daten: PraxisflowDaten;
  zurueck: { href: string; label: string };
  /** Woher die Person kommt (SR-92, 0072) */
  einstieg: Einstieg;
}) {
  const f = daten.fortschritt;
  const v2 = daten.ablauf === "v2";
  const [position, setPosition] = useState<string>(() => (daten.ablauf === "v2" ? startPosition2(daten) : startPosition(daten)));
  const [meldung, setMeldung] = useState<string | null>(null);
  const [protokollOffen, setProtokollOffen] = useState(false);
  // Ende einer Phase: immer derselbe große Moment, dann weiter (ein Muster für alle Phasen).
  const [phasenMoment, setPhasenMoment] = useState<{ von: Phase; ziel: string } | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laeuft, starten] = useTransition();

  // Planen: Listen lokal bearbeiten, beim Weiter speichern.
  const [listen, setListen] = useState<Record<Liste, Eintrag[]>>(() => ({
    werkzeuge: f.werkzeuge ?? [],
    materialien: f.materialien ?? [],
    schritte: f.schritte ?? [],
  }));
  // Bewerten: Punkte der laufenden Einschätzung, beim letzten Kriterium speichern.
  const [werte, setWerte] = useState<Record<PraxisRolle, Record<string, number>>>({ selbst: {}, peer: {}, trainer: {} });
  const [naechstesMal, setNaechstesMal] = useState("");
  // Bewerten: Rückblick je Phase (SR-64, 0073); nach dem Speichern beginnt die Reflexion.
  const [rueckblickFertig, setRueckblickFertig] = useState(daten.ablauf !== "v2" && !!f.rueckblick_am);
  const [rueckblick, setRueckblick] = useState<Partial<Record<Phase, boolean>>>({});
  const [ansehen, setAnsehen] = useState(false);
  // Kontrollieren: Deutungen lokal bearbeiten, je Prüfpunkt beim Weiter speichern.
  const [deutungen, setDeutungen] = useState<Record<string, string>>(() =>
    Object.fromEntries((f.deutungen ?? []).map((d) => [d.id, d.text]))
  );

  // Version 2 (0094): Material- und Arbeitsplan als Tabellen, Notizen, gewählte Trainer:in.
  const neueId = () => crypto.randomUUID();
  const [material, setMaterial] = useState<MaterialZeile[]>(() =>
    (f.materialplan ?? []).length > 0
      ? (f.materialplan ?? []).map((m) => ({
          id: m.id,
          bezeichnung: m.bezeichnung,
          stueck: String(m.stueck).replace(/^(\d+)\.(\d+)$/, "$1,$2"),
          masse: m.masse ?? "",
          preis: m.preis === undefined || m.preis === null ? "" : String(m.preis).replace(/^(\d+)\.(\d+)$/, "$1,$2"),
        }))
      : [leereMaterialZeile(crypto.randomUUID())]
  );
  const [arbeit, setArbeit] = useState<ArbeitsZeile[]>(() =>
    (f.arbeitsplan ?? []).length > 0
      ? (f.arbeitsplan ?? []).map((a) => ({ id: a.id, schritt: a.schritt, hilfsmittel: a.hilfsmittel ?? "" }))
      : [leereArbeitsZeile(crypto.randomUUID())]
  );
  const [notizen, setNotizen] = useState(f.notizen ?? "");

  // Unberührter Auftrag: auf den neuen Ablauf stellen; die Seite lädt danach neu.
  useEffect(() => {
    if (daten.ablauf !== "neu") return;
    version2Starten(daten.fieldJobId).then((r) => {
      if (!r.ok) setFehler(r.fehler);
    });
  }, [daten.ablauf, daten.fieldJobId]);

  // Ereignisse (SR-92): beim Öffnen der Einstieg (0072) und der erste
  // Schritt, Schritt beendet beim Verlassen der Seite; Wechsel meldet gehe().
  // Nur Kennungen, keine Inhalte.
  const positionRef = useRef(position);
  const einstiegRef = useRef(einstieg);
  useEffect(() => {
    const abbruch = new AbortController();
    ereignisseMelden(
      daten.fieldJobId,
      [
        { art: "auftrag_geoeffnet", schritt: einstiegRef.current },
        { art: "schritt_geoeffnet", schritt: positionRef.current },
      ],
      abbruch.signal
    );
    const verlassen = () => ereignisseMelden(daten.fieldJobId, [{ art: "schritt_beendet", schritt: positionRef.current }]);
    window.addEventListener("pagehide", verlassen);
    return () => {
      abbruch.abort();
      window.removeEventListener("pagehide", verlassen);
    };
  }, [daten.fieldJobId]);
  useEffect(() => {
    positionRef.current = position;
  }, [position]);

  // Beim Schrittwechsel den Fokus auf die neue Frage, damit Screenreader sie ansagen.
  const erstePosition = useRef(position);
  useEffect(() => {
    if (position === erstePosition.current) return;
    erstePosition.current = "";
    document.getElementById("frage")?.focus();
  }, [position]);

  useEffect(() => {
    if (!meldung) return;
    const t = setTimeout(() => setMeldung(null), 2200);
    return () => clearTimeout(t);
  }, [meldung]);

  const PUNKTE = allePunkte(daten.pruefliste);
  const schritte = v2 ? alleSchritte2(daten.pruefliste) : alleSchritte(f.schritte ?? [], daten.pruefliste);
  const index = Math.max(0, schritte.findIndex((s) => s.id === position));
  const aktuell = schritte[index];
  // Reflexion: alle Schritte von Bewerten nach dem Rückblick, eigene Zählung.
  const reflexion = v2 ? aktuell.phase === "reflexion" : aktuell.phase === "bewerten" && aktuell.id !== "handlung";
  // Ausführen zählt in zwei Teilen (SR-64): die eigenen Arbeitsschritte
  // („2 von 3“) und danach das Messen (Start, Prüfpunkte, Freigabe, Protokoll).
  const arbeitsschritt = aktuell.id.startsWith("tun:");
  const messen = !v2 && aktuell.phase === "ausfuehren" && !arbeitsschritt;
  const inPhase = schritte.filter(
    (s) =>
      s.phase === aktuell.phase &&
      s.id !== "fertig" &&
      (v2 || aktuell.phase !== "bewerten" || (s.id !== "handlung") === reflexion) &&
      (aktuell.phase !== "ausfuehren" || s.id.startsWith("tun:") === arbeitsschritt)
  );
  const nrInPhase = inPhase.findIndex((s) => s.id === aktuell.id) + 1;
  // Nach dem Rückblick sind alle sechs Phasen geschafft (SR-64, 13.11.2026).
  const phasenIndex =
    daten.phase === "abgeschlossen" || daten.phase === "reflexion" || rueckblickFertig ? PHASEN.length : PHASEN.findIndex((p) => p.id === daten.phase);
  const offen = daten.phase !== "abgeschlossen";

  function gehe(id: string, phasenMeldung?: string) {
    if (id !== position) {
      ereignisseMelden(daten.fieldJobId, [
        { art: "schritt_beendet", schritt: position },
        { art: "schritt_geoeffnet", schritt: id },
      ]);
    }
    vibrieren();
    if (phasenMeldung) setMeldung(phasenMeldung);
    setFehler(null);
    setPosition(id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function naechster(von: string = aktuell.id, liste: Schritt[] = schritte): string {
    const i = liste.findIndex((s) => s.id === von);
    return liste[Math.min(i + 1, liste.length - 1)].id;
  }

  /** Server-Aktion ausführen; bei Erfolg weiter. */
  function aktion<T>(aufruf: () => Promise<AktionErgebnis<T>>, danach: (wert: T) => void) {
    setFehler(null);
    starten(async () => {
      const r = await aufruf();
      if (r.ok) danach(r.wert);
      else setFehler(r.fehler);
    });
  }

  function phaseAbschliessen(von: Phase, ziel: string) {
    // Phase liegt schon hinter uns (Navigation zurück, Version 2): weiter ohne Serveraufruf und ohne „geschafft“-Moment.
    if (v2 && phaseNr(von) < phaseNr(daten.phase)) return gehe(ziel);
    aktion(
      () => phaseWeiter(daten.fieldJobId, von),
      () => {
        vibrieren();
        setFehler(null);
        setPhasenMoment({ von, ziel });
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    );
  }

  function planSichern(danach: () => void) {
    aktion(
      () => planSpeichern(daten.fieldJobId, listen.werkzeuge.map((e) => e.text), listen.materialien.map((e) => e.text), listen.schritte.map((e) => e.text)),
      (flow) => {
        const neu = flow as typeof f;
        setListen({ werkzeuge: neu.werkzeuge ?? [], materialien: neu.materialien ?? [], schritte: neu.schritte ?? [] });
        danach();
      }
    );
  }

  /** Material- und Arbeitsplan speichern (Planen; Entscheiden bis zur Freigabe). */
  function plan2Eingaben() {
    return {
      material: material.filter((z) => !materialZeileLeer(z)).map((z) => ({ bezeichnung: z.bezeichnung, stueck: z.stueck, masse: z.masse, preis: z.preis })),
      arbeit: arbeit.filter((z) => !arbeitsZeileLeer(z)).map((z) => ({ schritt: z.schritt, hilfsmittel: z.hilfsmittel })),
    };
  }
  function plan2Sichern(danach: () => void) {
    const e = plan2Eingaben();
    aktion(() => plan2Speichern(daten.fieldJobId, e.material, e.arbeit), danach);
  }

  // Plan und Notizen: beim Wechsel automatisch speichern, wenn sich etwas geändert hat und es noch geht.
  const planBearbeitbar = v2 && !f.plan_freigegeben_am && (daten.phase === "planen" || daten.phase === "entscheiden");
  const planUnveraendert = (() => {
    const e = plan2Eingaben();
    const lokal = JSON.stringify([e.material.map((z) => [normal(z.bezeichnung), normal(z.stueck), normal(z.masse), normal(z.preis)]), e.arbeit.map((z) => [normal(z.schritt), normal(z.hilfsmittel)])]);
    const gespeichert = JSON.stringify([
      (f.materialplan ?? []).map((z) => [normal(z.bezeichnung), normal(z.stueck), normal(z.masse), normal(z.preis)]),
      (f.arbeitsplan ?? []).map((z) => [normal(z.schritt), normal(z.hilfsmittel)]),
    ]);
    return lokal === gespeichert;
  })();
  function verlassen(ziel: string) {
    const art = aktuell.id.split(":")[0];
    if (v2 && ["materialplan", "arbeitsplan", "plan-pruefen"].includes(art) && planBearbeitbar && !planUnveraendert) {
      const e = plan2Eingaben();
      return aktion(() => plan2Speichern(daten.fieldJobId, e.material, e.arbeit), () => gehe(ziel));
    }
    if (v2 && art === "notizen" && daten.phase !== "abgeschlossen" && normal(notizen) !== normal(f.notizen)) {
      return aktion(() => notizenSpeichern(daten.fieldJobId, notizen), () => gehe(ziel));
    }
    gehe(ziel);
  }
  /** Phasenleiste (Version 2): zu einer bereits erreichten Phase springen, zu ihrem ersten Schritt. */
  function zuPhase(id: string) {
    const ziel = schritte.find((s) => s.phase === id)?.id;
    if (!ziel) return;
    setPhasenMoment(null);
    setAnsehen(false);
    verlassen(ziel);
  }

  /** Abschluss aus dem Ergebnis (Version 2) oder der Reflexion; bei K.-o. beginnt der Auftrag bei Informieren neu. */
  function abschlussAusloesen(text: string) {
    aktion(
      () => abschliessen(daten.fieldJobId, text),
      (ergebnis) => {
        if (ergebnis !== "ko") {
          vibrieren();
          return gehe("fertig");
        }
        setWerte({ selbst: {}, peer: {}, trainer: {} });
        setDeutungen({});
        setNaechstesMal("");
        setRueckblick({});
        setRueckblickFertig(false);
        gehe("auftrag", "Neuer Durchlauf");
      }
    );
  }

  function gateErgebnis(r: AktionErgebnis<boolean>): GateErgebnis {
    if (!r.ok) return { ok: false, fehler: r.fehler };
    return r.wert ? { ok: true } : { ok: false, fehler: TEXTE.codewort.falsch };
  }

  // Zurück innerhalb der Phase (SR-64 Navigation): jede Karte außer der
  // ersten führt einen Schritt zurück; nur Anzeige, kein Stand ändert sich.
  // Über eine Phasengrenze nie. Bewerten legt Zurück selbst fest (nur
  // innerhalb der Einschätzung einer Person).
  const vorher = aktuell.phase !== (v2 ? "reflexion" : "bewerten") && nrInPhase > 1 ? inPhase[nrInPhase - 2].id : undefined;
  const k = {
    phase: reflexion ? TEXTE.rueckblick.reflexion : messen ? `${phasenName(aktuell.phase)} · Messen` : phasenName(aktuell.phase),
    nr: nrInPhase,
    von: inPhase.length,
    zurueck: vorher ? () => verlassen(vorher) : undefined,
  };

  // Version 2 wird gerade gestartet (unberührter Auftrag), die Seite lädt gleich neu.
  if (daten.ablauf === "neu") {
    return (
      <div className="flex flex-col gap-4" aria-busy={!fehler}>
        <Link href={zurueck.href} className={cn("inline-flex min-h-11 w-fit items-center gap-1 rounded-sm text-sm text-ink-muted hover:text-ink", FOKUS)}>
          <ArrowLeft className="size-4" aria-hidden="true" /> {zurueck.label}
        </Link>
        <h1 className="text-[22px] leading-tight font-semibold text-ink md:text-[26px]">{daten.titel}</h1>
        {fehler ? (
          <p role="alert" className="rounded-zeile border border-destructive/40 bg-destructive/10 px-4 py-3 text-[15px] text-ink">{fehler}</p>
        ) : (
          <p role="status" className="text-[15px] text-ink-muted">Dein Praxisauftrag wird vorbereitet …</p>
        )}
      </div>
    );
  }
  // Nach dem bisherigen Ablauf begonnen: nur noch lesbar (Entscheidung 14.12.2026).
  if (daten.ablauf === "alt" && daten.phase !== "abgeschlossen") {
    return (
      <div className="flex flex-col gap-4">
        <Link href={zurueck.href} className={cn("inline-flex min-h-11 w-fit items-center gap-1 rounded-sm text-sm text-ink-muted hover:text-ink", FOKUS)}>
          <ArrowLeft className="size-4" aria-hidden="true" /> {zurueck.label}
        </Link>
        <h1 className="text-[22px] leading-tight font-semibold text-ink md:text-[26px]">{daten.titel}</h1>
        <section aria-labelledby="alt-titel" className="flex flex-col gap-4 rounded-karte bg-card p-5 text-ink shadow-card md:p-7">
          <h2 id="alt-titel" className="font-heading text-[26px] leading-tight md:text-[32px]">Dieser Auftrag ist nur noch zum Lesen</h2>
          <p className="text-[15px] text-ink">
            Du hast ihn nach dem alten Ablauf begonnen. Er lässt sich nicht weiterführen, deine Eingaben und Dateien bleiben. Fragen? Melde dich bei der Academy for Climate Jobs.
          </p>
          <PlanUebersicht werkzeuge={f.werkzeuge ?? []} materialien={f.materialien ?? []} schritte={f.schritte ?? []} />
        </section>
      </div>
    );
  }

  // Version 2: Die Reflexion ist ein eigener Screen ohne Phasenleiste, Unterlagen und Auftragskopf,
  // damit man optisch nicht mehr in der Struktur der Handlung steckt (Rückmeldung 14.12.2026).
  const eigener = v2 && (reflexion || aktuell.id === "fertig");

  return (
    <div className={cn("flex flex-col gap-4", eigener && "rounded-karte bg-subtle p-4 md:p-8")}>
      {eigener && !phasenMoment && aktuell.id !== "fertig" && (
        <header className="flex flex-col items-center gap-3 py-2 text-center print:hidden">
          <span className="flex size-14 items-center justify-center rounded-full bg-white text-ink" aria-hidden="true">
            <Sparkles className="size-7" />
          </span>
          <h1 className="font-heading text-[32px] leading-tight text-ink md:text-[40px]">{TEXTE.rueckblick.reflexion}</h1>
          <p className="max-w-md text-[15px] text-ink-muted">Dein Auftrag ist erledigt. Jetzt schaust du mit deiner Gruppe und deiner Trainer:in zurück.</p>
        </header>
      )}
      <div className={cn("flex flex-col gap-1 print:hidden", eigener && "hidden")}>
        <Link href={zurueck.href} className={cn("inline-flex min-h-11 w-fit items-center gap-1 rounded-sm text-sm text-ink-muted hover:text-ink", FOKUS)}>
          <ArrowLeft className="size-4" aria-hidden="true" /> {zurueck.label}
        </Link>
        {/* Titel zur Orientierung wie in der Tagesübersicht (22/26 px, Work Sans);
            die Frage der Karte bleibt die größte Zeile (Anton). */}
        <span className="mt-1 text-sm text-ink-muted">Praxisauftrag</span>
        <h1 className="text-[22px] leading-tight font-semibold text-ink md:text-[26px]">{daten.titel}</h1>
      </div>
      <div className={cn("flex flex-col gap-3 rounded-karte bg-card px-4 pt-4 pb-3 text-ink shadow-card md:px-6 print:hidden", eigener && "hidden")}>
        <PhasenAnzeige
          phasen={PHASEN}
          aktuell={phasenIndex}
          hell
          onPhase={v2 && daten.phase !== "abgeschlossen" ? zuPhase : undefined}
          angezeigt={v2 ? aktuell.phase : undefined}
        />
        {v2 && daten.phase !== "abgeschlossen" && (
          <p className="text-center text-xs text-ink-muted">
            <span className="font-semibold text-ink sm:hidden">{PHASEN.find((p) => p.id === aktuell.phase)?.name} · </span>
            Tippe auf eine Phase, um dorthin zu springen.
          </p>
        )}
      </div>
      <p role="status" aria-live="polite" className={cn("min-h-6 text-center text-sm font-semibold text-progress print:hidden", !meldung && "sr-only")}>
        {meldung && (
          <span className="inline-flex items-center gap-1.5">
            <Check className="size-4" strokeWidth={3} aria-hidden="true" /> {meldung}
          </span>
        )}
      </p>
      {fehler && (
        <p role="alert" className="flex items-start gap-2 rounded-zeile border border-destructive/40 bg-destructive/10 px-4 py-3 text-[15px] text-ink print:hidden">
          <CircleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
          {fehler}
        </p>
      )}
      {/* Rückblick: eine frühere Phase nur ansehen (SR-64, 13.11.2026). */}
      {ansehen && aktuell.phase !== "bewerten" && aktuell.id !== "handlung" && !phasenMoment && (
        <div className="flex flex-col gap-3 rounded-zeile border border-line bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
          <p className="text-[15px] text-ink">{TEXTE.rueckblick.ansehen}</p>
          <button type="button" onClick={() => { setAnsehen(false); gehe("handlung"); }} className={cn(SEKUNDAER, "shrink-0")}>
            <ArrowLeft aria-hidden="true" /> {v2 ? "Zurück zum Rückblick" : TEXTE.rueckblick.zurueckZuBewerten}
          </button>
        </div>
      )}
      {/* Reflexion: deutlich abgesetzt, außerhalb der vollständigen Handlung. */}
      {reflexion && !v2 && !phasenMoment && aktuell.id !== "fertig" && (
        <div className="flex items-center gap-3 rounded-zeile bg-subtle px-4 py-3 print:hidden">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-ink" aria-hidden="true">
            <Sparkles className="size-[18px]" />
          </span>
          <p className="flex flex-col">
            <span className="text-[17px] font-bold text-ink">{TEXTE.rueckblick.reflexion}</span>
            <span className="text-sm text-ink-muted">{TEXTE.rueckblick.reflexionHinweis}</span>
          </p>
        </div>
      )}
      <div className="flex flex-col gap-4 md:flex-row md:items-start">
        {!eigener && (
          <UnterlagenLeiste
            dateien={daten.dateien}
            onGeoeffnet={(art) => ereignisseMelden(daten.fieldJobId, [{ art: art === "hilfe" ? "hilfe_geoeffnet" : "vorschau_geoeffnet", schritt: art }])}
          />
        )}
        <div key={phasenMoment ? `moment-${phasenMoment.von}` : aktuell.id} className="min-w-0 flex-1 md:order-first">
          {phasenMoment ? (
            <PhasenMoment
              von={phasenMoment.von}
              onWeiter={() => {
                const ziel = phasenMoment.ziel;
                setPhasenMoment(null);
                gehe(ziel);
              }}
            />
          ) : (() => {
            const [art, id] = aktuell.id.includes(":") ? aktuell.id.split(":") : [aktuell.id, ""];

            // ----- Informieren
            if (art === "auftrag") {
              const hat = daten.dateien.some((x) => x.art === "auftrag");
              // SR-124, SR-88 (0112): Auftragsblatt der Aufgabe ersetzt den eigenen Upload.
              const blatt = daten.dateien.filter((x) => x.art === "auftrag" && x.vonAfcj);
              return (
                <Karte {...k} frage="Hast du deinen Auftrag bekommen?" hinweis={blatt.length > 0 ? TEXTE.analyse.auftragsblattText : TEXTE.analyse.auftragText}>
                  {blatt.length > 0 ? (
                    <AfcjHilfen dateien={blatt} links={[]} titel="Dein Auftragsblatt" />
                  ) : (
                    <DateiUpload id="upload-auftrag" art="auftrag" fieldJobId={daten.fieldJobId} learnerId={daten.learnerId} organisationId={daten.organisationId} dateien={daten.dateien} offen={offen} />
                  )}
                  <button type="button" disabled={!hat || laeuft} onClick={() => gehe("hilfen")} className={GROSS}>
                    Auftrag angenommen <ArrowRight aria-hidden="true" />
                  </button>
                </Karte>
              );
            }
            if (art === "hilfen") {
              return (
                <Karte {...k} frage="Deine Hilfsunterlagen" hinweis="Damit planst du dein Material und deine Arbeit.">
                  {daten.beschreibung && <p className="rounded-zeile bg-subtle p-4 text-[15px] text-ink">{daten.beschreibung}</p>}
                  <AfcjHilfen dateien={daten.dateien.filter((x) => x.art === "hilfe")} links={daten.hilfeLinks} />
                  <div className="flex flex-col gap-2">
                    <span className="text-[15px] font-semibold text-ink">Hast du noch etwas, das dir hilft?</span>
                    <span className="text-sm text-ink-muted">Lade es hier dazu, zum Beispiel das Handbuch eines Schalters. Das ist freiwillig.</span>
                    <DateiUpload id="upload-hilfe" art="hilfe" fieldJobId={daten.fieldJobId} learnerId={daten.learnerId} organisationId={daten.organisationId} dateien={daten.dateien} offen={offen} />
                  </div>
                  <button type="button" disabled={laeuft} onClick={() => (v2 ? gehe("notizen") : phaseAbschliessen("informieren", "plaene"))} className={GROSS}>
                    Weiter zum Planen <ArrowRight aria-hidden="true" />
                  </button>
                </Karte>
              );
            }

            // ----- Version 2 (0094): Informieren, Notizen
            if (art === "notizen") {
              return (
                <Karte {...k} frage="Was willst du dir merken?" hinweis="Schreib auf, was dir am Auftrag wichtig ist. Das ist freiwillig.">
                  <label className="flex flex-col gap-2">
                    <span className="sr-only">Deine Notizen</span>
                    <textarea
                      rows={6}
                      maxLength={4000}
                      value={notizen}
                      onChange={(ev) => setNotizen(ev.target.value)}
                      className={cn("rounded-zeile border border-line bg-white px-4 py-3 text-[16px] text-ink placeholder:text-ink-subtle", FOKUS)}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={laeuft}
                    onClick={() => aktion(() => notizenSpeichern(daten.fieldJobId, notizen), () => phaseAbschliessen("informieren", "plaene"))}
                    className={GROSS}
                  >
                    Weiter zum Planen <ArrowRight aria-hidden="true" />
                  </button>
                </Karte>
              );
            }

            // ----- Version 2: Planen mit Tabellen
            if (v2 && (art === "materialplan" || art === "arbeitsplan") && !planBearbeitbar) {
              return (
                <Karte {...k} frage={art === "materialplan" ? "Dein Material" : "Deine Arbeitsschritte"} hinweis="Dein Plan ist freigegeben und lässt sich nicht mehr ändern.">
                  <PlanLesen material={f.materialplan ?? []} arbeit={f.arbeitsplan ?? []} />
                  <button type="button" onClick={() => gehe(art === "materialplan" ? "arbeitsplan" : "plan-pruefen")} className={GROSS}>
                    Weiter <ArrowRight aria-hidden="true" />
                  </button>
                </Karte>
              );
            }
            if (art === "materialplan") {
              const unvollstaendig = materialUnvollstaendig(material);
              return (
                <Karte {...k} frage="Welches Material brauchst du?" hinweis="Mit * = Pflicht, z. B. Menge „5 m“.">
                  <MaterialTabelle zeilen={material} onChange={setMaterial} neueId={neueId} />
                  {unvollstaendig && <p className="text-sm text-ink-muted">Trag bei jeder Zeile Bezeichnung und Menge ein oder entferne die Zeile.</p>}
                  <button type="button" disabled={unvollstaendig || laeuft} onClick={() => plan2Sichern(() => gehe("arbeitsplan"))} className={GROSS}>
                    Weiter <ArrowRight aria-hidden="true" />
                  </button>
                </Karte>
              );
            }
            if (art === "arbeitsplan") {
              const unvollstaendig = arbeitsplanUnvollstaendig(arbeit);
              const gesperrt = unvollstaendig || arbeit.every(arbeitsZeileLeer);
              return (
                <Karte {...k} frage="In welchen Schritten arbeitest du?">
                  <ArbeitsTabelle zeilen={arbeit} onChange={setArbeit} neueId={neueId} />
                  <button type="button" disabled={gesperrt || laeuft} onClick={() => plan2Sichern(() => phaseAbschliessen("planen", "plan-pruefen"))} className={GROSS}>
                    Plan abschließen <ArrowRight aria-hidden="true" />
                  </button>
                  {gesperrt && <p className="text-center text-sm text-ink-muted">{TEXTE.planen.gesperrt}</p>}
                </Karte>
              );
            }

            // ----- Version 2: Entscheiden, der Plan lässt sich hier bis zur Freigabe ändern
            if (art === "plan-pruefen") {
              const planDateien = daten.dateien.filter((x) => x.art === "plan");
              if (f.plan_freigegeben_am) {
                return (
                  <Karte {...k} frage="Dein Plan ist freigegeben" hinweis="Deine Trainer:in hat deinen Plan abgenommen. Du kannst anfangen.">
                    <Freigegeben am={f.plan_freigegeben_am} />
                    <PlanLesen material={f.materialplan ?? []} arbeit={f.arbeitsplan ?? []} />
                    <button type="button" disabled={laeuft} onClick={() => phaseAbschliessen("entscheiden", "durchfuehren")} className={GROSS}>
                      {TEXTE.entscheiden.button} <ArrowRight aria-hidden="true" />
                    </button>
                  </Karte>
                );
              }
              const unvollstaendig = materialUnvollstaendig(material) || arbeitsplanUnvollstaendig(arbeit) || arbeit.every(arbeitsZeileLeer);
              return (
                <Karte {...k} frage="Prüfe deinen Plan" hinweis="Prüf deinen Plan, du kannst ihn hier noch ändern.">
                  {planDateien.length > 0 && <DateiVorschau dateien={planDateien} />}
                  <MaterialTabelle zeilen={material} onChange={setMaterial} neueId={neueId} />
                  <ArbeitsTabelle zeilen={arbeit} onChange={setArbeit} neueId={neueId} />
                  <button type="button" disabled={unvollstaendig || laeuft} onClick={() => plan2Sichern(() => setMeldung("Plan gespeichert"))} className={SEKUNDAER}>
                    Änderungen speichern
                  </button>
                  <div className="flex flex-col gap-3 rounded-zeile bg-subtle p-4">
                    <TrainerBadge />
                    {unvollstaendig ? (
                      <p className="text-sm text-ink-muted">Erst alle Pflichtfelder ausfüllen.</p>
                    ) : (
                      <FreigabeAnfrage
                        angefragt={daten.angefragt.includes("plan")}
                        nichtFreigegeben={daten.nichtFreigegeben.plan}
                        buttonText="Zur Freigabe schicken"
                        wartenText="Sie sieht deinen Plan im Trainer-Bereich und gibt ihn frei. Änderst du den Plan noch, schick ihn danach neu."
                        anfragen={async () => {
                          // Zuerst den Stand speichern, damit die Freigabe genau diesen Plan abnimmt.
                          const eingaben = plan2Eingaben();
                          const gespeichert = await plan2Speichern(daten.fieldJobId, eingaben.material, eingaben.arbeit);
                          if (!gespeichert.ok) return gespeichert;
                          return freigabeAnfragen(daten.fieldJobId, "plan");
                        }}
                      />
                    )}
                  </div>
                </Karte>
              );
            }

            // ----- Version 2: Durchführen, der ganze Plan zum Lesen
            if (art === "durchfuehren") {
              const planDateien = daten.dateien.filter((x) => x.art === "plan");
              return (
                <Karte {...k} frage="Arbeite nach deinem Plan" hinweis="Das ist dein ganzer Plan. Wenn du fertig bist, geht es zum Messen.">
                  {planDateien.length > 0 && <DateiVorschau dateien={planDateien} />}
                  <PlanLesen material={f.materialplan ?? []} arbeit={f.arbeitsplan ?? []} />
                  <button type="button" disabled={laeuft} onClick={() => phaseAbschliessen("ausfuehren", daten.pruefliste.ohnePruefung ? "handlung" : "start-kontrolle")} className={GROSS}>
                    <Check aria-hidden="true" /> Durchführung abgeschlossen
                  </button>
                </Karte>
              );
            }

            // ----- Planen
            if (art === "werkzeuge" || art === "materialien" || art === "schritte") {
              const name = art as Liste;
              const fragen: Record<Liste, string> = {
                werkzeuge: "Welche Werkzeuge brauchst du?",
                materialien: "Welches Material brauchst du?",
                schritte: "In welchen Schritten arbeitest du?",
              };
              const hinweise: Record<Liste, string> = {
                werkzeuge: "Schreib jedes Werkzeug in eine Zeile.",
                materialien: "Schau in deinen Plan. Das wird deine Materialliste für das Lager.",
                schritte: "Bring die Schritte in die Reihenfolge, in der du arbeitest.",
              };
              const aendern = (fn: (l: Eintrag[]) => Eintrag[]) => setListen((l) => ({ ...l, [name]: fn(l[name]) }));
              const gesperrt = name === "schritte" && listen.schritte.length === 0;
              // Der letzte Teil von Planen speichert den Plan und schließt die Phase ab.
              const weiter = () =>
                name === "schritte" ? planSichern(() => phaseAbschliessen("planen", "rueckblick")) : planSichern(() => gehe(naechster()));
              return (
                <Karte {...k} frage={fragen[name]} hinweis={hinweise[name]}>
                  <ListenEditor
                    id={name}
                    {...EDITOR[name]}
                    eintraege={listen[name]}
                    onHinzufuegen={(t) => aendern((l) => eintraegeAnhaengen(l, t, () => crypto.randomUUID()))}
                    onBearbeiten={(eid, t) => aendern((l) => eintragBearbeiten(l, eid, t))}
                    onLoeschen={(eid) => aendern((l) => eintragLoeschen(l, eid))}
                    onVerschieben={name === "schritte" ? (eid, r) => aendern((l) => eintragVerschieben(l, eid, r)) : undefined}
                    onAnordnen={name === "schritte" ? (eid, ziel) => aendern((l) => eintragAnPosition(l, eid, ziel)) : undefined}
                    eingabeTexte={TEXTE.eingabe}
                  />
                  <button type="button" disabled={gesperrt || laeuft} onClick={weiter} className={GROSS}>
                    {name === "schritte" ? "Plan abschließen" : "Weiter"} <ArrowRight aria-hidden="true" />
                  </button>
                  {gesperrt && <p className="text-center text-sm text-ink-muted">{TEXTE.planen.gesperrt}</p>}
                </Karte>
              );
            }
            if (art === "plaene") {
              const hat = daten.dateien.some((x) => x.art === "plan");
              return (
                <Karte {...k} frage="Zeichne deinen Plan" hinweis="Foto oder Datei deines Plans hochladen.">
                  <DateiUpload id="upload-plan" art="plan" fieldJobId={daten.fieldJobId} learnerId={daten.learnerId} organisationId={daten.organisationId} dateien={daten.dateien} offen={offen} />
                  <button type="button" disabled={laeuft} onClick={() => gehe(v2 ? "materialplan" : "materialien")} className={GROSS}>
                    {hat ? "Weiter" : "Ohne Plan weiter"} <ArrowRight aria-hidden="true" />
                  </button>
                </Karte>
              );
            }

            // ----- Entscheiden
            if (art === "rueckblick") {
              const erster = (f.schritte ?? [])[0];
              const planDateien = daten.dateien.filter((x) => x.art === "plan");
              const planAendern = (
                <button
                  type="button"
                  disabled={laeuft}
                  onClick={() => aktion(() => zurueckZumPlan(daten.fieldJobId), () => gehe("plaene"))}
                  className={cn(SEKUNDAER, "sm:self-center")}
                >
                  Plan ändern
                </button>
              );
              if (f.plan_freigegeben_am) {
                return (
                  <Karte {...k} frage="Dein Plan ist freigegeben" hinweis="Deine Trainer:in hat deinen Plan abgenommen. Du kannst anfangen.">
                    <Freigegeben am={f.plan_freigegeben_am} />
                    <button type="button" disabled={laeuft || !erster} onClick={() => erster && phaseAbschliessen("entscheiden", `tun:${erster.id}`)} className={GROSS}>
                      {TEXTE.entscheiden.button} <ArrowRight aria-hidden="true" />
                    </button>
                  </Karte>
                );
              }
              return (
                <Uebergabe {...k} ton="trainer" icon={KeyRound} frage="Zeig deinen Plan deiner Trainer:in" hinweis={TEXTE.entscheiden.bestaetigen}>
                  <div className="flex flex-col gap-3">
                  <PlanUebersicht
                    mitPlan
                    plan={planDateien.length > 0 ? <DateiVorschau dateien={planDateien} /> : undefined}
                    werkzeuge={f.werkzeuge ?? []}
                    materialien={f.materialien ?? []}
                    schritte={f.schritte ?? []}
                  />
                  <CodewortGate
                    id="gate-plan"
                    hinweis={TEXTE.gates.entscheiden}
                    label={TEXTE.codewort.label}
                    buttonText="Plan freigeben"
                    trainer={daten.trainer}
                    trainer2={daten.trainer2}
                    pruefen={async (e) => gateErgebnis(await planFreigeben(daten.fieldJobId, e))}
                    onFreigabe={() => vibrieren()}
                  />
                  {planAendern}
                  </div>
                </Uebergabe>
              );
            }

            // ----- Ausführen: ein Arbeitsschritt pro Karte
            if (art === "tun") {
              const s = (f.schritte ?? []).find((x) => x.id === id);
              const letzter = nrInPhase === inPhase.length;
              const schonErledigt = (f.erledigt ?? []).some((e) => e.id === id);
              return (
                <Karte {...k} frage={s?.text ?? "Arbeitsschritt"} hinweis={letzter ? "Das ist dein letzter Arbeitsschritt. Danach misst du." : undefined}>
                  <button
                    type="button"
                    disabled={laeuft}
                    onClick={() => {
                      // Nach dem letzten Arbeitsschritt geht es in Ausführen mit dem Messen weiter (Variante B).
                      const danach = () => gehe(naechster());
                      if (schonErledigt) danach();
                      else aktion(() => schrittAbhaken(daten.fieldJobId, id), danach);
                    }}
                    className={GROSS}
                  >
                    <Check aria-hidden="true" /> Erledigt
                  </button>
                </Karte>
              );
            }

            // ----- Ausführen: Messen (Variante B)
            if (art === "start-kontrolle") {
              const teile = [
                { titel: "Prüfen ohne Spannung", text: "Das machst du allein." },
                { titel: "Freigabe", text: "Deine Trainer:in prüft die Anlage." },
                { titel: "Prüfen unter Spannung", text: "Mit Trainer:in: erst messen, dann die Funktion. Am Ende das Prüfprotokoll." },
              ];
              return (
                <Uebergabe {...k} ton="weiss" icon={ClipboardCheck} frage="Dein Aufbau ist erledigt" hinweis="Jetzt misst du. Das passiert in diesen Teilen:">
                  <ol className="flex flex-col gap-2">
                    {teile.map((t, i) => (
                      <li key={t.titel} className="flex items-center gap-3 rounded-zeile bg-subtle px-4 py-3">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">{i + 1}</span>
                        <span className="flex flex-col">
                          <span className="text-[15px] font-semibold">{t.titel}</span>
                          <span className="text-sm">{t.text}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                  <button type="button" onClick={() => gehe(naechster())} className={cn(GROSS, "mt-4")}>
                    Messen beginnen <ArrowRight aria-hidden="true" />
                  </button>
                </Uebergabe>
              );
            }
            if (art === "a" || art === "c") {
              const p = (art === "a" ? daten.pruefliste.spannungsfrei : daten.pruefliste.unterSpannung).find((x) => x.id === id);
              const schonErledigt = (f.kontrolle ?? []).some((e) => e.id === id);
              return (
                <Karte {...k} frage={p?.titel ?? "Prüfung"} hinweis={p?.text}>
                  {p?.punkte && (
                    <ul className="flex list-disc flex-col gap-1 pl-5 text-[15px] text-ink">
                      {p.punkte.map((punkt) => (
                        <li key={punkt}>{punkt}</li>
                      ))}
                    </ul>
                  )}
                  {p?.hinweis && <p className="rounded-zeile bg-subtle p-3 text-sm text-ink">{p.hinweis}</p>}
                  {p?.dateien && p.dateien.length > 0 && (
                    <AfcjHilfen
                      titel="Zum Nachschlagen"
                      links={[]}
                      dateien={p.dateien.map((d) => ({ id: d.id, art: "hilfe", dateiname: d.titel, mimeType: "", storagePfad: "", url: d.url, vonAfcj: true }))}
                    />
                  )}
                  <p className="text-sm text-ink-muted">{art === "a" ? TEXTE.kontrolle.spannungsfreiText : TEXTE.kontrolle.unterSpannungText}</p>
                  <button
                    type="button"
                    disabled={laeuft}
                    onClick={() => (schonErledigt ? gehe(naechster()) : aktion(() => kontrolleAbhaken(daten.fieldJobId, id), () => gehe(naechster())))}
                    className={GROSS}
                  >
                    <Check aria-hidden="true" /> Erledigt
                  </button>
                </Karte>
              );
            }
            if (art === "freigabe") {
              if (f.zuschalten_freigegeben_am) {
                return (
                  <Karte {...k} frage="Du darfst zuschalten" hinweis="Deine Trainer:in hat die Anlage geprüft und bleibt dabei.">
                    <Freigegeben am={f.zuschalten_freigegeben_am} />
                    <button type="button" onClick={() => gehe(naechster())} className={GROSS}>
                      Weiter messen <ArrowRight aria-hidden="true" />
                    </button>
                  </Karte>
                );
              }
              if (v2) {
                return (
                  <Uebergabe {...k} ton="trainer" icon={KeyRound} frage="Frag deine Trainer:in" hinweis={TEXTE.kontrolle.freigabeText}>
                    <FreigabeAnfrage
                      angefragt={daten.angefragt.includes("zuschalten")}
                      nichtFreigegeben={daten.nichtFreigegeben.zuschalten}
                      buttonText="Freigabe zum Zuschalten anfragen"
                      wartenText="Sie prüft deine Anlage und gibt das Zuschalten im Trainer-Bereich frei."
                      anfragen={() => freigabeAnfragen(daten.fieldJobId, "zuschalten")}
                    />
                  </Uebergabe>
                );
              }
              return (
                <Uebergabe {...k} ton="trainer" icon={KeyRound} frage="Hol deine Trainer:in" hinweis={`${TEXTE.kontrolle.freigabeText} Gib das Gerät deiner Trainer:in.`}>
                  <CodewortGate
                    id="gate-zuschalten"
                    hinweis={TEXTE.gates.kontrolle}
                    label={TEXTE.codewort.label}
                    buttonText="Inbetriebnahme freigeben"
                    trainer={daten.trainer}
                    trainer2={daten.trainer2}
                    pruefen={async (e) => gateErgebnis(await zuschaltenFreigeben(daten.fieldJobId, e))}
                    onFreigabe={() => vibrieren()}
                  />
                </Uebergabe>
              );
            }
            if (art === "protokoll") {
              const hat = daten.dateien.some((x) => x.art === "protokoll");
              return (
                <Karte {...k} frage="Lade das Prüfprotokoll hoch" hinweis={TEXTE.kontrolle.protokollText}>
                  <DateiUpload id="upload-protokoll" art="protokoll" fieldJobId={daten.fieldJobId} learnerId={daten.learnerId} organisationId={daten.organisationId} dateien={daten.dateien} offen={offen} />
                  <button type="button" disabled={!hat || laeuft} onClick={() => (v2 ? gehe("handlung") : phaseAbschliessen("ausfuehren", "start-deuten"))} className={GROSS}>
                    Weiter <ArrowRight aria-hidden="true" />
                  </button>
                </Karte>
              );
            }

            // ----- Kontrollieren: Messwerte deuten (Variante B)
            if (art === "start-deuten") {
              if (v2 && PUNKTE.length === 0) {
                // „Ohne Prüfung“: nichts zu deuten, Bewerten endet hier (SR-123).
                const vorbei = phaseNr(daten.phase) > phaseNr("bewerten");
                return (
                  <Uebergabe {...k} ton="weiss" icon={ClipboardCheck} frage={TEXTE.deuten.ohnePruefungTitel} hinweis={TEXTE.deuten.ohnePruefungText}>
                    <button
                      type="button"
                      disabled={laeuft}
                      onClick={() => (vorbei ? gehe("uebergabe-selbst") : phaseAbschliessen("bewerten", "uebergabe-selbst"))}
                      className={cn(GROSS, "mt-4")}
                    >
                      {TEXTE.deuten.ohnePruefungButton} <ArrowRight aria-hidden="true" />
                    </button>
                  </Uebergabe>
                );
              }
              return (
                <Uebergabe {...k} ton="weiss" icon={ClipboardCheck} frage={TEXTE.deuten.startTitel} hinweis={TEXTE.deuten.startText}>
                  <button type="button" onClick={() => gehe(naechster())} className={cn(GROSS, "mt-4")}>
                    Los geht&apos;s <ArrowRight aria-hidden="true" />
                  </button>
                </Uebergabe>
              );
            }
            if (art === "deuten") {
              const p = PUNKTE.find((x) => x.id === id);
              const nr = PUNKTE.findIndex((x) => x.id === id);
              const letzter = nr === PUNKTE.length - 1;
              const text = deutungen[id] ?? "";
              // Nach Bewerten lässt die Datenbank keine Änderung mehr zu (0094): nur lesen.
              const nurLesen = v2 && phaseNr(daten.phase) > phaseNr("bewerten");
              return (
                <Karte
                  {...k}
                  frage={p?.titel ?? "Prüfpunkt"}
                  hinweis={TEXTE.deuten.frage}
                >
                  <label className="flex flex-col gap-2">
                    <span className="sr-only">Deine Deutung zu {p?.titel}</span>
                    <textarea
                      rows={4}
                      maxLength={1000}
                      value={text}
                      readOnly={nurLesen}
                      onChange={(ev) => setDeutungen((d) => ({ ...d, [id]: ev.target.value }))}
                      className={cn("rounded-zeile border border-line bg-white px-4 py-3 text-[15px] text-ink placeholder:text-ink-subtle", FOKUS)}
                    />
                  </label>
                  {daten.dateien.some((x) => x.art === "protokoll") && (
                    <>
                      <button type="button" onClick={() => setProtokollOffen((o) => !o)} aria-expanded={protokollOffen} className={cn(SEKUNDAER, "self-start")}>
                        <FileText aria-hidden="true" /> {protokollOffen ? "Protokoll ausblenden" : "Protokoll ansehen"}
                      </button>
                      {protokollOffen && <DateiVorschau dateien={daten.dateien.filter((x) => x.art === "protokoll")} />}
                    </>
                  )}
                  {!text.trim() && <p className="text-sm text-ink-muted">{TEXTE.deuten.leer}</p>}
                  <button
                    type="button"
                    disabled={laeuft || !text.trim()}
                    onClick={() =>
                      nurLesen
                        ? gehe(letzter ? "uebergabe-selbst" : naechster())
                        : aktion(
                        () => deutungSpeichern(daten.fieldJobId, id, text),
                        () => (letzter ? (v2 ? phaseAbschliessen("bewerten", "uebergabe-selbst") : phaseAbschliessen("kontrollieren", "handlung")) : gehe(naechster()))
                      )
                    }
                    className={GROSS}
                  >
                    {letzter ? (v2 ? "Deutung abschließen" : "Kontrolle abschließen") : "Weiter"} <ArrowRight aria-hidden="true" />
                  </button>
                </Karte>
              );
            }

            // ----- Bewerten: Rückblick auf die vollständige Handlung (SR-64, 13.11.2026)
            if (art === "handlung") {
              // Rückblick (SR-64, 13.11.2026): je Phase Symbol, Frage und konkret,
              // was gemacht ist (grüner Haken) oder fehlt (Coral), dann „Ja, habe ich“.
              const anzahl = (x: string) => daten.dateien.filter((d) => d.art === x).length;
              const n = (zahl: number, eins: string, mehr: string) => `${zahl} ${zahl === 1 ? eins : mehr}`;
              const schritte = (f.schritte ?? []).length;
              const erledigt = (f.erledigt ?? []).length;
              const geprueft = (f.kontrolle ?? []).length;
              const gedeutet = (f.deutungen ?? []).length;
              const uhr = (am?: string) => (am ? `, ${jetztInBerlin(new Date(am)).slice(11, 16)} Uhr` : "");
              type Punkt = { text: string; ok: boolean };
              const zeilenV1: { phase: Phase; punkte: Punkt[]; ziel: string }[] = [
                {
                  phase: "informieren",
                  punkte: [{ text: anzahl("auftrag") > 0 ? "Auftrag hochgeladen" : "Kein Auftrag hochgeladen", ok: anzahl("auftrag") > 0 }],
                  ziel: "auftrag",
                },
                {
                  phase: "planen",
                  punkte: [
                    { text: anzahl("plan") > 0 ? "Plan hochgeladen" : "Kein Plan hochgeladen", ok: anzahl("plan") > 0 },
                    { text: n((f.materialien ?? []).length, "Material", "Materialien"), ok: (f.materialien ?? []).length > 0 },
                    { text: n((f.werkzeuge ?? []).length, "Werkzeug", "Werkzeuge"), ok: (f.werkzeuge ?? []).length > 0 },
                    { text: n(schritte, "Arbeitsschritt", "Arbeitsschritte"), ok: schritte > 0 },
                  ],
                  ziel: "plaene",
                },
                {
                  phase: "entscheiden",
                  punkte: [{ text: f.plan_freigegeben_am ? `Plan freigegeben${uhr(f.plan_freigegeben_am)}` : "Plan nicht freigegeben", ok: !!f.plan_freigegeben_am }],
                  ziel: "rueckblick",
                },
                {
                  phase: "ausfuehren",
                  punkte: [
                    { text: `${erledigt} von ${schritte} Arbeitsschritten`, ok: schritte > 0 && erledigt >= schritte },
                    { text: `${geprueft} von ${PUNKTE.length} Prüfpunkten`, ok: geprueft >= PUNKTE.length },
                    { text: anzahl("protokoll") > 0 ? "Prüfprotokoll hochgeladen" : "Kein Prüfprotokoll hochgeladen", ok: anzahl("protokoll") > 0 },
                  ],
                  ziel: (f.schritte ?? [])[0] ? `tun:${(f.schritte ?? [])[0].id}` : "start-kontrolle",
                },
                {
                  phase: "kontrollieren",
                  punkte: [{ text: `${gedeutet} von ${PUNKTE.length} Prüfpunkten gedeutet`, ok: gedeutet >= PUNKTE.length }],
                  ziel: "start-deuten",
                },
              ];
              const planZeilen = (f.arbeitsplan ?? []).length;
              const zeilenV2: { phase: Phase; punkte: Punkt[]; ziel: string }[] = [
                {
                  phase: "informieren",
                  punkte: [{ text: anzahl("auftrag") > 0 ? "Auftrag hochgeladen" : "Kein Auftrag hochgeladen", ok: anzahl("auftrag") > 0 }],
                  ziel: "auftrag",
                },
                {
                  phase: "planen",
                  punkte: [
                    { text: anzahl("plan") > 0 ? "Plan hochgeladen" : "Kein Plan hochgeladen", ok: anzahl("plan") > 0 },
                    { text: n((f.materialplan ?? []).length, "Material", "Materialien"), ok: (f.materialplan ?? []).length > 0 },
                    { text: n(planZeilen, "Arbeitsschritt", "Arbeitsschritte"), ok: planZeilen > 0 },
                  ],
                  ziel: "plaene",
                },
                {
                  phase: "entscheiden",
                  punkte: [{ text: f.plan_freigegeben_am ? `Plan freigegeben${uhr(f.plan_freigegeben_am)}` : "Plan nicht freigegeben", ok: !!f.plan_freigegeben_am }],
                  ziel: "plan-pruefen",
                },
                { phase: "ausfuehren", punkte: [{ text: "Nach Plan durchgeführt", ok: true }], ziel: "durchfuehren" },
                {
                  phase: "kontrollieren",
                  punkte: daten.pruefliste.ohnePruefung
                    ? [{ text: TEXTE.deuten.ohnePruefungZeile, ok: true }]
                    : [
                        { text: `${geprueft} von ${PUNKTE.length} Prüfpunkten gemessen`, ok: geprueft >= PUNKTE.length },
                        { text: anzahl("protokoll") > 0 ? "Prüfprotokoll hochgeladen" : "Kein Prüfprotokoll hochgeladen", ok: anzahl("protokoll") > 0 },
                      ],
                  ziel: daten.pruefliste.ohnePruefung ? "handlung" : "start-kontrolle",
                },
              ];
              const zeilen = v2 ? zeilenV2 : zeilenV1;
              const alleJa = zeilen.every((z) => rueckblick[z.phase] === true);
              const bestaetigt = zeilen.filter((z) => rueckblick[z.phase] === true).length;
              return (
                <Karte {...k} frage={TEXTE.rueckblick.titel} hinweis={v2 ? TEXTE.rueckblick.hinweisV2 : TEXTE.rueckblick.hinweis}>
                  <ol className="flex flex-col gap-3">
                    {zeilen.map((z, i) => {
                      const wert = rueckblick[z.phase];
                      const setze = (v: boolean) => setRueckblick((r) => ({ ...r, [z.phase]: v }));
                      const Symbol = PHASEN_SYMBOL[z.phase];
                      const fehlt = z.punkte.some((x) => !x.ok);
                      return (
                        <li
                          key={z.phase}
                          className={cn(
                            "flex flex-col gap-3 rounded-zeile border bg-card p-4",
                            wert === true ? "border-line border-l-[3px] border-l-progress" : wert === false ? "border-praxis" : "border-line"
                          )}
                        >
                          <div className="flex items-start gap-3">
                            <span
                              aria-hidden="true"
                              className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", wert === true ? "bg-brand text-white" : "bg-subtle text-ink")}
                            >
                              {wert === true ? <Check className="size-4" strokeWidth={3} /> : <Symbol className="size-[18px]" />}
                            </span>
                            <div className="flex min-w-0 flex-col">
                              <span className="text-sm font-semibold text-ink-muted">
                                Phase {i + 1} · {phasenName(z.phase)}
                              </span>
                              <span className="text-[17px] leading-snug font-bold text-ink">
                                {TEXTE.rueckblick.fragen[z.phase as keyof typeof TEXTE.rueckblick.fragen]}
                              </span>
                            </div>
                          </div>
                          <ul className="flex flex-wrap gap-2 pl-0 sm:pl-[52px]">
                            {z.punkte.map((x) => (
                              <li
                                key={x.text}
                                className={cn(
                                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium text-ink",
                                  x.ok ? "bg-subtle" : "bg-praxis-tint"
                                )}
                              >
                                {x.ok ? (
                                  <GeschafftZeichen klein />
                                ) : (
                                  <CircleAlert className="size-3.5 shrink-0 text-praxis-text" aria-hidden="true" />
                                )}
                                {x.text}
                                {!x.ok && <span className="sr-only">, fehlt</span>}
                              </li>
                            ))}
                          </ul>
                          <div className="flex flex-wrap gap-2 sm:pl-[52px]" role="group" aria-label={`${phasenName(z.phase)}: ${TEXTE.rueckblick.ja} oder ${TEXTE.rueckblick.nein}`}>
                            <button
                              type="button"
                              aria-pressed={wert === true}
                              onClick={() => setze(true)}
                              className={cn(
                                "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-[15px] font-semibold",
                                wert === true ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:bg-subtle",
                                FOKUS
                              )}
                            >
                              <Check className="size-4" aria-hidden="true" /> {TEXTE.rueckblick.ja}
                            </button>
                            <button
                              type="button"
                              aria-pressed={wert === false}
                              onClick={() => setze(false)}
                              className={cn(
                                "inline-flex min-h-11 items-center rounded-full border px-4 text-[15px] font-semibold",
                                wert === false ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:bg-subtle",
                                FOKUS
                              )}
                            >
                              {TEXTE.rueckblick.nein}
                            </button>
                          </div>
                          {(wert === false || (fehlt && wert !== true)) && (
                            <div className="flex flex-col gap-2 sm:pl-[52px]">
                              {wert === false && <p className="text-sm text-ink">{TEXTE.rueckblick.neinHinweis}</p>}
                              <button
                                type="button"
                                onClick={() => {
                                  setAnsehen(true);
                                  gehe(z.ziel);
                                }}
                                className={cn(SEKUNDAER, "sm:self-start")}
                              >
                                <ArrowLeft aria-hidden="true" /> Zurück zu {phasenName(z.phase)}
                              </button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                  <p className="text-center text-sm font-semibold text-ink-muted" aria-live="polite">
                    {bestaetigt} von {zeilen.length} Phasen bestätigt
                  </p>
                  <button
                    type="button"
                    disabled={!alleJa || laeuft}
                    onClick={() =>
                      v2 && phaseNr(daten.phase) > phaseNr("kontrollieren")
                        ? gehe("start-deuten")
                        : aktion(
                        () => rueckblickSpeichern(daten.fieldJobId),
                        () => {
                          vibrieren();
                          setAnsehen(false);
                          if (v2) return phaseAbschliessen("kontrollieren", "start-deuten");
                          setRueckblickFertig(true);
                          setPhasenMoment({ von: "bewerten", ziel: "uebergabe-selbst" });
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }
                      )
                    }
                    className={GROSS}
                  >
                    {v2
                      ? phaseNr(daten.phase) > phaseNr("kontrollieren")
                        ? TEXTE.rueckblick.weiterV2Ansehen
                        : TEXTE.rueckblick.weiterV2
                      : TEXTE.rueckblick.weiter}{" "}
                    <ArrowRight aria-hidden="true" />
                  </button>
                </Karte>
              );
            }

            // ----- Reflexion: ein Kriterium pro Karte, Antippen geht weiter
            if (art === "selbst" || art === "peer" || art === "trainer") {
              const rolle = art as PraxisRolle;
              const kriterium = BOGEN.find((x) => x.id === id);
              if (!kriterium) return null;
              const nr = BOGEN.findIndex((x) => x.id === id);
              const letzter = nr === BOGEN.length - 1;
              const wer = { selbst: TEXTE.bewerten.selbstText, peer: TEXTE.bewerten.peerText, trainer: TEXTE.bewerten.fremdText }[rolle];
              const titel = { selbst: "Deine Einschätzung", peer: "Einschätzung Peer", trainer: "Einschätzung Trainer:in" }[rolle];
              // Karten neutral; wer dran ist, zeigt ein Badge (du: Lime, Peer: neutral, Trainer:in: Coral hell).
              const ton = "weiss";
              const beschreibung = kriterium.skala.length === 2 ? JA_NEIN_BESCHREIBUNGEN : NOTEN_BESCHREIBUNGEN;
              const wert = werte[rolle][kriterium.id];
              const zurueckZu = nr > 0 ? `${rolle}:${BOGEN[nr - 1].id}` : undefined;
              const waehlen = (p: number) => {
                const neu = { ...werte[rolle], [kriterium.id]: p };
                setWerte((w) => ({ ...w, [rolle]: neu }));
                if (!letzter || rolle === "trainer") {
                  // Trainer:in (bisheriger Ablauf): gespeichert wird erst mit dem Codewort im nächsten Schritt.
                  setTimeout(() => gehe(naechster()), 180);
                  return;
                }
                aktion(() => einschaetzen(daten.fieldJobId, rolle, neu), () => gehe(naechster()));
              };
              return (
                <Karte {...k} phase={`${k.phase} · ${titel}`} frage={kriterium.titel} hinweis={wer} ton={ton} zurueck={zurueckZu ? () => gehe(zurueckZu) : undefined}>
                  <div className="flex flex-wrap gap-2">
                    {rolle === "trainer" && <TrainerBadge />}
                    {rolle === "peer" && (
                      <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-subtle px-2.5 py-0.5 text-xs font-bold text-ink">
                        <Users className="size-3.5" aria-hidden="true" /> Peer
                      </span>
                    )}
                    {rolle === "selbst" && (
                      <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-lime px-2.5 py-0.5 text-xs font-bold text-on-lime">
                        <UserRound className="size-3.5" aria-hidden="true" /> Du bist dran
                      </span>
                    )}
                    {kriterium.ko && <span className="w-fit rounded-full bg-white/70 px-2.5 py-0.5 text-xs font-semibold text-ink">{TEXTE.bewerten.ko}</span>}
                  </div>
                  <ul className="flex flex-col gap-2">
                    {kriterium.skala.map((p) => (
                      <li key={p}>
                        <button
                          type="button"
                          disabled={laeuft}
                          aria-pressed={wert === p}
                          onClick={() => waehlen(p)}
                          className={cn("flex min-h-14 w-full items-center gap-4 rounded-zeile px-4 py-2.5 text-left text-ink", wert === p ? "bg-brand text-white" : "bg-white hover:bg-subtle", FOKUS)}
                        >
                          <span className="w-10 shrink-0 text-center text-[22px] font-bold tabular-nums">{p}</span>
                          <span className={cn("text-[15px]", wert === p ? "text-white" : "text-ink")}>{beschreibung[p]}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </Karte>
              );
            }
            if (art === "uebergabe-selbst") {
              return (
                <Uebergabe {...k} ton="lime" icon={UserRound} frage="Jetzt bist du dran" hinweis="Wie gut ist dir der Auftrag gelungen? Freiwillig.">
                  <div className="flex flex-col gap-3">
                    <ReflexionSchritte aktiv={0} />
                    <button type="button" onClick={() => gehe(naechster())} className={cn(GROSS, "bg-ink text-white hover:brightness-110")}>
                      Ich schätze mich ein <ArrowRight aria-hidden="true" />
                    </button>
                    <button type="button" onClick={() => gehe("uebergabe-peer")} className={cn(SEKUNDAER, "sm:self-center")}>
                      Überspringen
                    </button>
                  </div>
                </Uebergabe>
              );
            }
            if (art === "uebergabe-peer") {
              return (
                <Uebergabe {...k} ton="weiss" icon={Users} frage="Gib das Gerät einer Person aus deiner Gruppe" hinweis="Freiwillig. Danach bekommst du das Gerät zurück.">
                  <div className="flex flex-col gap-3">
                    <ReflexionSchritte aktiv={1} />
                    <button type="button" onClick={() => gehe(naechster())} className={GROSS}>
                      Ich bin dran <ArrowRight aria-hidden="true" />
                    </button>
                    <button type="button" onClick={() => gehe("uebergabe-trainer")} className={cn(SEKUNDAER, "sm:self-center")}>
                      Überspringen
                    </button>
                  </div>
                </Uebergabe>
              );
            }
            if (art === "uebergabe-trainer" && v2) {
              const eingeschaetzt = !!f.einschaetzung?.trainer;
              return (
                <Uebergabe
                  {...k}
                  ton="trainer"
                  icon={KeyRound}
                  frage={eingeschaetzt ? "Deine Trainer:in hat dich eingeschätzt" : "Jetzt ist deine Trainer:in dran"}
                  hinweis={eingeschaetzt ? "Schau dir das Ergebnis an." : "Sie schätzt deine Arbeit im Trainer-Bereich ein."}
                >
                  <div className="flex flex-col gap-3">
                    <ReflexionSchritte aktiv={2} />
                    {eingeschaetzt ? (
                      <button type="button" onClick={() => gehe("ergebnis")} className={GROSS}>
                        Zum Ergebnis <ArrowRight aria-hidden="true" />
                      </button>
                    ) : (
                      <FreigabeAnfrage
                        automatisch
                        angefragt={daten.angefragt.includes("bewertung")}
                        buttonText="Einschätzung anfragen"
                        wartenText="Sobald sie fertig ist, geht es hier weiter."
                        anfragen={() => freigabeAnfragen(daten.fieldJobId, "bewertung")}
                      />
                    )}
                  </div>
                </Uebergabe>
              );
            }
            if (art === "uebergabe-trainer") {
              return (
                <Uebergabe {...k} ton="trainer" icon={KeyRound} frage="Jetzt ist deine Trainer:in dran" hinweis="Gib das Gerät deiner Trainer:in.">
                  <div className="flex flex-col gap-3">
                    <ReflexionSchritte aktiv={2} />
                    {/* Deutungen der Messwerte vor der Einschätzung (Variante B, SR-64) */}
                    {(f.deutungen ?? []).length > 0 && (
                      <section aria-labelledby="deutungen-trainer" className="flex flex-col gap-2 rounded-zeile bg-white p-4">
                        <h3 id="deutungen-trainer" className="text-base font-bold text-ink">So deutet die lernende Person ihre Messwerte</h3>
                        <dl className="flex flex-col gap-2">
                          {PUNKTE.map((p) => {
                            const d = (f.deutungen ?? []).find((x) => x.id === p.id);
                            return (
                              <div key={p.id} className="flex flex-col gap-0.5">
                                <dt className="text-sm font-semibold text-ink-muted">{p.titel}</dt>
                                <dd className="text-[15px] break-words text-ink">{d?.text ?? "–"}</dd>
                              </div>
                            );
                          })}
                        </dl>
                      </section>
                    )}
                    <button type="button" onClick={() => gehe(naechster())} className={GROSS}>
                      Ich bin die Trainer:in <ArrowRight aria-hidden="true" />
                    </button>
                  </div>
                </Uebergabe>
              );
            }
            if (art === "trainer-codewort") {
              const vollstaendig = BOGEN.every((x) => werte.trainer[x.id] !== undefined);
              return (
                <Uebergabe {...k} ton="trainer" icon={KeyRound} frage="Einschätzung bestätigen" hinweis="Gespeichert wird deine Einschätzung erst mit deinem Codewort.">
                  {vollstaendig ? (
                    <CodewortGate
                      id="gate-bewertung"
                      hinweis={TEXTE.gates.bewerten}
                      label={TEXTE.codewort.label}
                      buttonText="Einschätzung speichern"
                      trainer={daten.trainer}
                      trainer2={daten.trainer2}
                      pruefen={async (e) => gateErgebnis(await trainerEinschaetzen(daten.fieldJobId, werte.trainer, e))}
                      onFreigabe={() => gehe(naechster())}
                    />
                  ) : (
                    <button type="button" onClick={() => gehe(`trainer:${BOGEN[0].id}`)} className={GROSS}>
                      Einschätzung vervollständigen <ArrowRight aria-hidden="true" />
                    </button>
                  )}
                </Uebergabe>
              );
            }
            if (art === "ergebnis") {
              const e = f.einschaetzung ?? {};
              const selbst = e.selbst ?? {};
              const peer = e.peer ?? {};
              const trainer = e.trainer ?? {};
              const ko = BOGEN.some((x) => x.ko && trainer[x.id] === 0);
              // Nur abgegebene Einschätzungen vergleichen; Selbst und Peer sind freiwillig.
              const unterschiede = BOGEN.filter(
                (x) => (selbst[x.id] !== undefined && selbst[x.id] !== trainer[x.id]) || (peer[x.id] !== undefined && peer[x.id] !== trainer[x.id])
              );
              return (
                <Karte
                  {...k}
                  frage={ko ? TEXTE.bewerten.nacharbeitTitel : "Gut gemacht"}
                  hinweis={
                    ko
                      ? TEXTE.bewerten.nacharbeitText
                      : unterschiede.length === 0
                        ? "Ihr wart euch überall einig."
                        : "Hier wart ihr euch nicht einig. Sprich mit deiner Trainer:in darüber."
                  }
                >
                  <p className="text-sm text-ink-muted">Gib das Gerät zurück an die Person, die den Auftrag gemacht hat.</p>
                  <ul className="flex flex-col gap-2">
                    {BOGEN.map((x) => (
                      <li key={x.id} className={cn("flex flex-col gap-1 rounded-zeile px-4 py-3", x.ko && trainer[x.id] === 0 ? "border border-destructive/40 bg-destructive/10" : "bg-subtle")}>
                        <span className="flex flex-wrap items-center gap-2 text-[15px] font-semibold">
                          {x.titel}
                          {x.ko && <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-ink">{TEXTE.bewerten.ko}</span>}
                          {x.ko && trainer[x.id] === 0 && (
                            <span className="inline-flex items-center gap-1 text-sm font-semibold text-ink">
                              <CircleAlert className="size-4 text-destructive" aria-hidden="true" /> nicht erfüllt
                            </span>
                          )}
                        </span>
                        <span className="flex gap-4 text-sm text-ink-muted tabular-nums">
                          <span>Du: {selbst[x.id] ?? "–"}</span>
                          <span>Peer: {peer[x.id] ?? "–"}</span>
                          <span className="font-semibold text-ink">Trainer:in: {trainer[x.id] ?? "–"}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <button type="button" disabled={laeuft} onClick={() => (v2 ? abschlussAusloesen("") : gehe("reflexion"))} className={GROSS}>
                    {v2 ? (ko ? TEXTE.bewerten.nacharbeitButton : "Auftrag abschließen") : "Weiter"} {v2 && !ko ? <Check aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
                  </button>
                </Karte>
              );
            }

            // Reflexion: eigene Karte, Pflicht (SR-90, 09.11.2026), auch nach einem K.-o.
            if (art === "reflexion") {
              const ko = BOGEN.some((x) => x.ko && (f.einschaetzung?.trainer ?? {})[x.id] === 0);
              const genug = naechstesMal.trim().length >= 3;
              const anfang = (t: string) => setNaechstesMal((v) => `${v.trim() ? `${v.trimEnd()}\n` : ""}${t.replace(/\s*…$/, "")} `);
              return (
                <Karte {...k} frage={TEXTE.reflexion.titel} hinweis={TEXTE.reflexion.frage} zurueck={() => gehe("ergebnis")}>
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Satzanfänge">
                    {TEXTE.reflexion.anfaenge.map((t) => (
                      <button key={t} type="button" onClick={() => anfang(t)} className={cn("rounded-full bg-subtle px-3 py-1.5 text-sm font-semibold text-ink hover:bg-brand-tint", FOKUS)}>
                        {t}
                      </button>
                    ))}
                  </div>
                  <label className="flex flex-col gap-2">
                    <span className="sr-only">{TEXTE.reflexion.frage}</span>
                    <textarea
                      rows={5}
                      maxLength={2000}
                      value={naechstesMal}
                      onChange={(ev) => setNaechstesMal(ev.target.value)}
                      className={cn("rounded-zeile border border-line bg-white px-4 py-3 text-[16px] text-ink placeholder:text-ink-subtle", FOKUS)}
                    />
                  </label>
                  <p className="text-sm text-ink-muted">{TEXTE.reflexion.hinweis}</p>
                  <button
                    type="button"
                    disabled={laeuft || !genug}
                    onClick={() =>
                      aktion(
                        () => abschliessen(daten.fieldJobId, naechstesMal),
                        (ergebnis) => {
                          if (ergebnis !== "ko") {
                            vibrieren();
                            return gehe("fertig");
                          }
                          // K.-o.: derselbe Praxisauftrag beginnt neu bei Informieren (SR-89, SR-64).
                          setWerte({ selbst: {}, peer: {}, trainer: {} });
                          setDeutungen({});
                          setNaechstesMal("");
                          // Auch der Rückblick wird neu erfasst (0073).
                          setRueckblick({});
                          setRueckblickFertig(false);
                          gehe("auftrag", "Neuer Durchlauf");
                        }
                      )
                    }
                    className={GROSS}
                  >
                    {ko ? TEXTE.bewerten.nacharbeitButton : "Auftrag abschließen"} {ko ? <ArrowRight aria-hidden="true" /> : <Check aria-hidden="true" />}
                  </button>
                </Karte>
              );
            }

            // ----- Ende: Zusammenfassung (SR-90)
            if (art === "fertig") {
              return <Fertig daten={daten} zurueck={zurueck} />;
            }
            return null;
          })()}
        </div>
      </div>
    </div>
  );
}

const ZEIT = (iso: string | undefined | null) => (iso ? jetztInBerlin(new Date(iso)) : null);

const VERLAUF_TEXT: Record<string, string> = {
  "phase:planen": "Auftrag angenommen, Informieren erledigt",
  "phase:entscheiden": "Plan erledigt",
  "phase:ausfuehren": "Durchführen begonnen",
  "phase:reflexion": "Reflexion begonnen",
  "phase:kontrollieren": "Aufbau, Messungen und Prüfprotokoll erledigt",
  "phase:bewerten": "Messwerte gedeutet",
  rueckblick: "Rückblick und vollständige Handlung erledigt",
  "zurueck:planen": "Zurück zum Plan",
  "gate:plan": "Plan freigegeben (Codewort der Trainer:in)",
  "gate:zuschalten": "Inbetriebnahme freigegeben (Codewort der Trainer:in)",
  "einschaetzung:selbst": "Selbsteinschätzung abgegeben",
  "einschaetzung:peer": "Peer-Einschätzung abgegeben",
  "einschaetzung:trainer": "Einschätzung der Trainer:in mit Codewort bestätigt",
  "abgeschlossen:angerechnet": "Auftrag erledigt",
  "abgeschlossen:ko": "Auftrag erledigt, K.-o.-Kriterium nicht erfüllt",
  "ko:informieren": "K.-o.-Kriterium nicht erfüllt, neuer Durchlauf ab Informieren",
  "abgeschlossen:ohne_trainer": "Auftrag erledigt",
};

// Version 2 (0094): andere Phasenzuschnitte, andere Worte im Verlauf.
const VERLAUF_TEXT_V2: Record<string, string> = {
  "phase:ausfuehren": "Plan freigegeben, Durchführen begonnen",
  "phase:kontrollieren": "Durchführen erledigt, Kontrollieren begonnen",
  "phase:bewerten": "Messen, Prüfprotokoll und Rückblick erledigt",
  "phase:reflexion": "Messwerte gedeutet, Reflexion begonnen",
  "ko:informieren": "K.-o.-Kriterium nicht erfüllt, neuer Durchlauf ab Informieren, Plan bleibt",
  "gate:plan": "Plan von der Trainer:in freigegeben",
  "gate:zuschalten": "Zuschalten von der Trainer:in freigegeben",
  "einschaetzung:trainer": "Einschätzung der Trainer:in gespeichert",
};

function Fertig({ daten, zurueck }: { daten: PraxisflowDaten; zurueck: { href: string; label: string } }) {
  const f = daten.fortschritt;
  const kontrolle = new Set((f.kontrolle ?? []).map((e) => e.id));
  const namen = (art: string) => daten.dateien.filter((d) => d.art === art).map((d) => d.dateiname);
  const e = f.einschaetzung ?? {};
  const PUNKTE = allePunkte(daten.pruefliste);
  const istV2 = daten.ablauf === "v2";
  const zahl = (n: number | string) => String(n).replace(/^(\d+)\.(\d+)$/, "$1,$2");
  const materialien = istV2
    ? (f.materialplan ?? []).map((m) => ({
        id: m.id,
        text: `${zahl(m.stueck)} ${m.bezeichnung}${m.masse ? `, ${m.masse}` : ""}${m.preis !== undefined && m.preis !== null && m.preis !== "" ? `, ${zahl(m.preis)}` : ""}`,
      }))
    : (f.materialien ?? []);
  const planSchritte = istV2
    ? (f.arbeitsplan ?? []).map((a) => ({ id: a.id, text: a.hilfsmittel ? `${a.schritt} (${a.hilfsmittel})` : a.schritt }))
    : (f.schritte ?? []);
  // Letzter K.-o.-Durchlauf zum Vergleich (SR-90).
  const letzterKo = (f.durchlaeufe ?? []).at(-1);
  const vorher = letzterKo?.einschaetzung?.trainer
    ? { durchlauf: letzterKo.nr, werte: letzterKo.einschaetzung.trainer, bezug: "Trainer:in" }
    : undefined;
  return (
    <div className="flex flex-col gap-4">
      {/* Abschluss: ein klarer nächster Schritt (SR-90); Drucken/PDF bleibt Nebenaktion in der Akte. */}
      <section aria-labelledby="frage" className="flex flex-col gap-4 rounded-karte bg-progress p-5 text-white shadow-card md:p-7 print:hidden">
        <div className="flex items-center gap-4">
          <PartyPopper className="size-8 shrink-0" aria-hidden="true" />
          <div className="flex flex-col">
            <h2 id="frage" tabIndex={-1} className="font-heading text-[26px] leading-tight outline-none md:text-[32px]">
              {istV2 ? "Reflexion geschafft!" : "Praxisauftrag geschafft!"}
            </h2>
            <p className="text-[15px]">{istV2 ? "Dein Praxisauftrag ist abgeschlossen. Unten steht alles, was du gemacht hast." : "Unten steht alles, was du gemacht hast."}</p>
          </div>
        </div>
        {daten.naechster ? (
          <Link href={`/praxistag/${daten.naechster.fieldJobId}?von=naechster`} className={cn(GROSS, "sm:w-auto sm:self-start")}>
            Weiter zum nächsten Auftrag: {daten.naechster.titel} <ArrowRight aria-hidden="true" />
          </Link>
        ) : (
          <Link href={zurueck.href} className={cn(GROSS, "sm:w-auto sm:self-start")}>
            {zurueck.label} <ArrowRight aria-hidden="true" />
          </Link>
        )}
      </section>
      <Auftragsakte
        auftrag={{ titel: daten.titel, ausgabe: daten.datum.split("-").reverse().join("."), trainer: [daten.trainer?.name, daten.trainer2?.name].filter(Boolean).join(" und ") || "–" }}
        auftragDateien={namen("auftrag")}
        hilfeDateien={namen("hilfe")}
        werkzeuge={istV2 ? [] : (f.werkzeuge ?? [])}
        materialien={materialien}
        schritte={planSchritte}
        ausgefuehrt={planSchritte.map((x) => ({ titel: x.text, erledigt: istV2 || (f.erledigt ?? []).some((e) => e.id === x.id) }))}
        planDateien={namen("plan")}
        pruefungenOhneSpannung={daten.pruefliste.spannungsfrei.map((p) => ({ titel: p.titel, erledigt: kontrolle.has(p.id) }))}
        unterSpannung={daten.pruefliste.unterSpannung.length > 0}
        pruefungenUnterSpannung={daten.pruefliste.unterSpannung.map((p) => ({ titel: p.titel, erledigt: kontrolle.has(p.id) }))}
        protokollDateien={namen("protokoll")}
        deutungen={PUNKTE.map((p) => ({ titel: p.titel, text: (f.deutungen ?? []).find((d) => d.id === p.id)?.text ?? null }))}
        freigabe={ZEIT(f.zuschalten_freigegeben_am)}
        kriterien={BOGEN}
        einschaetzungen={[
          { name: "Du", werte: e.selbst ?? {} },
          { name: "Peer", werte: e.peer ?? {} },
          { name: "Trainer:in", werte: e.trainer ?? {} },
        ]}
        vorher={vorher}
        abgabe={ZEIT(f.abgeschlossen_am)}
        status={
          f.ergebnis === "angerechnet"
            ? "Erledigt, zählt für deine Kompetenzen"
            : f.ergebnis === "ko"
              ? "Erledigt, zählt nicht (K.-o.-Kriterium)"
              : "Erledigt, Bestätigung durch die Academy for Climate Jobs folgt"
        }
        naechstesMal={f.naechstes_mal ?? null}
        verlauf={(f.verlauf ?? []).map((v) => ({
          zeit: jetztInBerlin(new Date(v.zeit)),
          text: (istV2 ? VERLAUF_TEXT_V2[v.ereignis] : undefined) ?? VERLAUF_TEXT[v.ereignis] ?? v.ereignis,
        }))}
        planV2={istV2 ? { material: f.materialplan ?? [], arbeit: f.arbeitsplan ?? [] } : undefined}
        notizen={istV2 ? (f.notizen ?? null) : undefined}
      />
    </div>
  );
}

/** Eine Karte: oben klein die Phase, groß die Frage, darunter die Antwort. */
function Karte({
  phase,
  nr,
  von,
  frage,
  hinweis,
  zurueck,
  ton = "weiss",
  children,
}: {
  phase: string;
  nr?: number;
  von?: number;
  frage: string;
  hinweis?: string;
  zurueck?: () => void;
  ton?: "weiss" | "praxis" | "brand" | "lime";
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex flex-col gap-5 rounded-karte p-5 shadow-card md:p-7",
        ton === "weiss" && "bg-card text-ink",
        ton === "praxis" && "bg-praxis text-ink",
        ton === "brand" && "bg-brand text-white",
        ton === "lime" && "bg-lime text-on-lime"
      )}
      aria-labelledby="frage"
    >
      <div className="flex items-center justify-between gap-3">
        <span className={cn("text-sm font-semibold", ton === "brand" ? "text-white/85" : "text-ink-muted")}>
          {phase}
          {nr && von && von > 1 ? ` · ${nr} von ${von}` : ""}
        </span>
        {zurueck && (
          <button
            type="button"
            onClick={zurueck}
            className={cn("inline-flex min-h-11 items-center gap-1 rounded-sm text-sm", ton === "brand" ? "text-white/85 hover:text-white" : "text-ink-muted hover:text-ink", FOKUS)}
          >
            <ArrowLeft className="size-4" aria-hidden="true" /> Zurück
          </button>
        )}
      </div>
      {/* Fortschritt innerhalb der Phase: klein und neutral (Phasenwechsel bekommt den großen Moment). */}
      {nr && von && von > 1 ? (
        <div className="-mt-3 h-1.5 w-full overflow-hidden rounded-full bg-progress-track" aria-hidden="true">
          <div className="h-full rounded-full bg-progress" style={{ width: `${Math.round((nr / von) * 100)}%` }} />
        </div>
      ) : null}
      <div className="flex flex-col gap-2">
        <h2 id="frage" tabIndex={-1} className="font-heading text-[28px] leading-tight outline-none md:text-[36px]">
          {frage}
        </h2>
        {hinweis && <p className={cn(TEXT, ton === "brand" && "text-white/90")}>{hinweis}</p>}
      </div>
      {children}
    </section>
  );
}

/** Übergabe an eine andere Person: eigene Farbe, klar, wer dran ist. */
function Uebergabe({
  icon: Icon,
  frage,
  hinweis,
  ton,
  phase,
  zurueck,
  children,
}: {
  icon: LucideIcon;
  frage: string;
  hinweis: string;
  ton: "weiss" | "trainer" | "brand" | "lime";
  phase: string;
  nr?: number;
  von?: number;
  zurueck?: () => void;
  children: React.ReactNode;
}) {
  // Trainer:in ist dran: weiße Karte, Coral nur als kleines Badge (Dosis, 09.11.2026).
  if (ton === "trainer") {
    return (
      <Karte phase={phase} frage={frage} hinweis={hinweis} zurueck={zurueck}>
        <TrainerBadge />
        <div>{children}</div>
      </Karte>
    );
  }
  return (
    <Karte phase={phase} frage={frage} hinweis={hinweis} ton={ton} zurueck={zurueck}>
      <span
        className={cn(
          "flex size-14 items-center justify-center rounded-full",
          ton === "brand" ? "bg-white/15 text-white" : ton === "lime" ? "bg-white/50 text-on-lime" : ton === "weiss" ? "bg-subtle text-ink" : "bg-white/60 text-ink"
        )}
        aria-hidden="true"
      >
        <Icon className="size-7" />
      </span>
      <div className={cn(ton === "brand" && "rounded-zeile bg-white p-4 text-ink")}>{children}</div>
    </Karte>
  );
}

/** Einziger Coral-Akzent im Flow: „Trainer:in ist dran“ (Praxis-Farbe, hell, dunkle Schrift). */
/** Die drei Schritte der Reflexion als Anzeige statt eines erklärenden Satzes: du, deine Gruppe, deine Trainer:in. */
function ReflexionSchritte({ aktiv }: { aktiv: 0 | 1 | 2 }) {
  const namen = ["Du", "Gruppe", "Trainer:in"];
  return (
    <ol aria-label="Reflexion in drei Schritten" className="flex items-center gap-2 text-sm">
      {namen.map((n, i) => (
        <li
          key={n}
          aria-current={i === aktiv ? "step" : undefined}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1",
            i === aktiv ? "bg-ink font-semibold text-white" : i < aktiv ? "bg-subtle text-ink-muted" : "border border-line text-ink-muted"
          )}
        >
          {i < aktiv && <Check className="size-3.5" aria-hidden="true" />}
          {n}
        </li>
      ))}
    </ol>
  );
}

function TrainerBadge() {
  return (
    <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-praxis-tint px-3 py-1 text-sm font-bold text-ink">
      <KeyRound className="size-4" aria-hidden="true" /> Trainer:in ist dran
    </span>
  );
}

const ALS_NAECHSTES: Record<Exclude<Phase, "informieren">, string> = {
  planen: "Du zeichnest deinen Plan und schreibst Material, Werkzeuge und Arbeitsschritte auf.",
  entscheiden: "Deine Trainer:in schaut sich deinen Plan an und gibt ihn frei.",
  ausfuehren: "Du arbeitest nach deinem Plan.",
  kontrollieren: "Du misst, lädst das Prüfprotokoll hoch und schaust auf deine Arbeit zurück.",
  bewerten: "Du deutest deine Messwerte.",
  reflexion: "Du, eine Person aus deiner Gruppe und deine Trainer:in schätzen die Arbeit ein.",
};

/** Ende einer Phase: immer derselbe große Moment (dunkelgrün, Häkchen, was als Nächstes kommt, ein Knopf). */
function PhasenMoment({ von, onWeiter }: { von: Phase; onWeiter: () => void }) {
  const nr = PHASEN.findIndex((p) => p.id === von);
  const naechste = PHASEN[nr + 1];
  // Nach Bewerten: Ende der vollständigen Handlung, dann die Reflexion (SR-64, 13.11.2026).
  if (von === "bewerten") {
    return (
      <section aria-labelledby="frage" className="flex flex-col items-center gap-4 rounded-karte bg-progress p-7 text-center text-white shadow-card md:p-10">
        <span className="flex size-20 items-center justify-center rounded-full bg-white/15" aria-hidden="true">
          <Check className="size-10" strokeWidth={3} />
        </span>
        <span className="text-sm font-semibold text-white/85">
          {PHASEN.length} von {PHASEN.length} Phasen
        </span>
        <h2 id="frage" tabIndex={-1} className="font-heading text-[36px] leading-none outline-none md:text-[44px]">
          {TEXTE.rueckblick.momentTitel}
        </h2>
        <p className="max-w-sm text-[16px] text-white/90">{TEXTE.rueckblick.momentText}</p>
        <button type="button" onClick={onWeiter} className={cn(GROSS, "max-w-sm")}>
          {TEXTE.rueckblick.momentButton} <ArrowRight aria-hidden="true" />
        </button>
      </section>
    );
  }
  return (
    <section aria-labelledby="frage" className="flex flex-col items-center gap-4 rounded-karte bg-progress p-7 text-center text-white shadow-card md:p-10">
      <span className="flex size-20 items-center justify-center rounded-full bg-white/15" aria-hidden="true">
        <Check className="size-10" strokeWidth={3} />
      </span>
      <span className="text-sm font-semibold text-white/85">Phase {nr + 1} von {PHASEN.length}</span>
      <h2 id="frage" tabIndex={-1} className="font-heading text-[36px] leading-none outline-none md:text-[44px]">
        {phasenName(von)} geschafft
      </h2>
      {naechste && naechste.id !== "informieren" && (
        <p className="max-w-sm text-[16px] text-white/90">
          Als Nächstes: <strong>{naechste.name}</strong>. {ALS_NAECHSTES[naechste.id]}
        </p>
      )}
      <button type="button" onClick={onWeiter} className={cn(GROSS, "max-w-sm")}>
        {naechste ? `Weiter zu ${naechste.name}` : "Weiter"} <ArrowRight aria-hidden="true" />
      </button>
    </section>
  );
}

/** Freigabe der Trainer:in: schlichte Bestätigung auf der Karte, kein großer Moment. */
function Freigegeben({ am }: { am: string | undefined }) {
  return (
    <p className="flex items-center gap-2 rounded-zeile bg-subtle px-4 py-3 text-[15px] font-semibold text-ink">
      <ShieldCheck className="size-5 shrink-0 text-progress" aria-hidden="true" />
      Freigegeben von deiner Trainer:in{am ? `, ${jetztInBerlin(new Date(am)).slice(11, 16)} Uhr` : ""}
    </p>
  );
}
