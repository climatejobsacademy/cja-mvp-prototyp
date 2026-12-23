"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, Check, CircleAlert, Sparkles } from "lucide-react";

import { Knopf } from "@/components/lernen/knopf";
import { Text, Titel } from "@/components/lernen/text";
import {
  arbeitsZeileLeer,
  leereArbeitsZeile,
  leereMaterialZeile,
  materialZeileLeer,
  type ArbeitsZeile,
  type MaterialZeile,
} from "@/components/praxisflow/plan-tabellen";
import { PlanUebersicht } from "@/components/praxisflow/plan-uebersicht";
import { SEKUNDAER } from "@/components/praxisflow/stile";
import { ereignisseMelden, type Einstieg } from "@/lib/praxisflow-ereignis";
import { PHASEN, TEXTE } from "@/lib/praxisflow-inhalte";
import type { AktionErgebnis, PraxisflowDaten } from "@/lib/praxisflow-shared";
import { alleSchritte, phaseNr, phasenName, startPosition, type Phase } from "@/lib/praxisflow-weg";
import { cn } from "@/lib/utils";

import { Bewerten } from "./phasen/bewerten";
import { Durchfuehren } from "./phasen/durchfuehren";
import { Entscheiden } from "./phasen/entscheiden";
import { Informieren } from "./phasen/informieren";
import { Kontrollieren } from "./phasen/kontrollieren";
import { Planen, type PlanEingaben } from "./phasen/planen";
import { Reflexion, type Einschaetzungen } from "./phasen/reflexion";
import { Rueckblick, type RueckblickWerte } from "./phasen/rueckblick";
import { abschliessen, notizenSpeichern, phaseWeiter, plan2Speichern, version2Starten } from "./praxisflow-actions";
import { Fertig } from "./praxisflow-fertig";
import type { Flow } from "./praxisflow-flow";
import { momentKnopf, PhasenMoment, PraxisRahmen, SchlichterRahmen } from "./praxisflow-rahmen";
import { Unterlagen } from "./praxisflow-unterlagen";

// Geführter Praxisflow (SR-64, SR-65, SR-88, SR-89, SR-90): die Ansicht
// "Jetzt dran" aus dem Prototyp auf `demo`, mit Stand auf dem Server. Jeder
// Schritt ist eine Karte; was zählt (Phase, Plan, Haken, Freigaben,
// Einschätzungen), schreibt nur die Datenbank über fn_praxis_*. Lokal sind
// nur die Position innerhalb einer Phase und noch nicht abgeschickte
// Eingaben (Tabellen beim Planen, Punkte einer Einschätzung).
//
// Farben, je eine Bedeutung: Weiß du arbeitest, Lime du bist dran, Lila
// eine Person aus deiner Gruppe, Coral deine Trainer:in, Dunkelgrün geschafft.
//
// Hier stehen Stand und Navigation, die Karten je Phase in ./phasen.

/** Zahlen aus der Datenbank und aus der Eingabe gleich schreiben (12.5 = 12,5), für den Vergleich auf Änderungen */
const normal = (v: unknown) => String(v ?? "").trim().replace(/^(\d+)\.(\d+)$/, "$1,$2");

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
  start,
  moment,
}: {
  daten: PraxisflowDaten;
  zurueck: { href: string; label: string };
  /** Woher die Person kommt (SR-92, 0072) */
  einstieg: Einstieg;
  /** Nur für /vorschau: mit diesem Schritt beginnen statt aus dem Stand */
  start?: string;
  /** Nur für /vorschau: mit dem Ende einer Phase beginnen */
  moment?: { von: Phase; ziel: string };
}) {
  const f = daten.fortschritt;
  const v2 = daten.ablauf === "v2";
  const [position, setPosition] = useState<string>(() => start ?? startPosition(daten));
  const [meldung, setMeldung] = useState<string | null>(null);
  const [protokollOffen, setProtokollOffen] = useState(false);
  // Ende einer Phase: immer derselbe große Moment, dann weiter (ein Muster für alle Phasen).
  const [phasenMoment, setPhasenMoment] = useState<{ von: Phase; ziel: string } | null>(moment ?? null);
  const [alleOffen, setAlleOffen] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laeuft, starten] = useTransition();

  // Reflexion: Punkte der laufenden Einschätzung, beim letzten Kriterium speichern.
  const [werte, setWerte] = useState<Einschaetzungen>({ selbst: {}, peer: {} });
  // Rückblick je Phase am Ende von Kontrollieren (SR-64)
  const [rueckblick, setRueckblick] = useState<RueckblickWerte>({});
  const [ansehen, setAnsehen] = useState(false);
  // Bewerten: Deutungen lokal bearbeiten, je Prüfpunkt beim Weiter speichern.
  const [deutungen, setDeutungen] = useState<Record<string, string>>(() =>
    Object.fromEntries((f.deutungen ?? []).map((d) => [d.id, d.text]))
  );

  // Material- und Arbeitsplan als Tabellen, Notizen (0094)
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
  // Begonnene alte Aufträge sind nur lesbar und haben keinen Schritt: Sie
  // melden nur das Öffnen, sonst zählten sie in der Auswertung falsch mit.
  const nurLesen = daten.ablauf === "alt" && daten.phase !== "abgeschlossen";
  useEffect(() => {
    const abbruch = new AbortController();
    ereignisseMelden(
      daten.fieldJobId,
      [
        { art: "auftrag_geoeffnet", schritt: einstiegRef.current },
        ...(nurLesen ? [] : [{ art: "schritt_geoeffnet" as const, schritt: positionRef.current }]),
      ],
      abbruch.signal
    );
    if (nurLesen) return () => abbruch.abort();
    const verlassen = () => ereignisseMelden(daten.fieldJobId, [{ art: "schritt_beendet", schritt: positionRef.current }]);
    window.addEventListener("pagehide", verlassen);
    return () => {
      abbruch.abort();
      window.removeEventListener("pagehide", verlassen);
    };
  }, [daten.fieldJobId, nurLesen]);
  useEffect(() => {
    positionRef.current = position;
  }, [position]);

  // Beim Schrittwechsel den Fokus auf die neue Frage, damit Screenreader sie ansagen.
  // Gilt auch für das Ende einer Phase und für „Alle Phasen“.
  const ansicht = `${position}|${phasenMoment?.von ?? ""}|${alleOffen}`;
  const letzteAnsicht = useRef(ansicht);
  useEffect(() => {
    if (ansicht === letzteAnsicht.current) return;
    letzteAnsicht.current = ansicht;
    document.getElementById(alleOffen ? "alle-phasen" : "frage")?.focus();
  }, [ansicht, alleOffen]);

  useEffect(() => {
    if (!meldung) return;
    const t = setTimeout(() => setMeldung(null), 2200);
    return () => clearTimeout(t);
  }, [meldung]);

  const schritte = alleSchritte(daten.pruefliste);
  const index = Math.max(0, schritte.findIndex((s) => s.id === position));
  const aktuell = schritte[index];
  const reflexion = aktuell.phase === "reflexion";
  const inPhase = schritte.filter((s) => s.phase === aktuell.phase && s.id !== "fertig");
  const nrInPhase = inPhase.findIndex((s) => s.id === aktuell.id) + 1;
  // In der Reflexion sind alle sechs Phasen geschafft (SR-64).
  const phasenIndex =
    daten.phase === "abgeschlossen" || daten.phase === "reflexion" ? PHASEN.length : PHASEN.findIndex((p) => p.id === daten.phase);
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

  function naechster(): string {
    return schritte[Math.min(index + 1, schritte.length - 1)].id;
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
    // Phase liegt schon hinter uns (Navigation zurück): weiter ohne Serveraufruf und ohne „geschafft“-Moment.
    if (phaseNr(von) < phaseNr(daten.phase)) return gehe(ziel);
    aktion(
      () => phaseWeiter(daten.fieldJobId, von),
      () => {
        vibrieren();
        setFehler(null);
        setAlleOffen(false);
        setPhasenMoment({ von, ziel });
        window.scrollTo({ top: 0, behavior: "smooth" });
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
    if (["materialplan", "arbeitsplan", "plan-pruefen"].includes(art) && planBearbeitbar && !planUnveraendert) {
      const e = plan2Eingaben();
      return aktion(() => plan2Speichern(daten.fieldJobId, e.material, e.arbeit), () => gehe(ziel));
    }
    if (art === "notizen" && daten.phase !== "abgeschlossen" && normal(notizen) !== normal(f.notizen)) {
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
    setAlleOffen(false);
    verlassen(ziel);
  }

  /** Abschluss aus dem Ergebnis; bei K.-o. beginnt der Auftrag bei Informieren neu. */
  function abschlussAusloesen() {
    aktion(
      () => abschliessen(daten.fieldJobId, ""),
      (ergebnis) => {
        if (ergebnis !== "ko") {
          vibrieren();
          return gehe("fertig");
        }
        setWerte({ selbst: {}, peer: {} });
        setDeutungen({});
        setRueckblick({});
        gehe("auftrag", "Neuer Durchlauf");
      }
    );
  }

  // Zurück innerhalb der Phase (SR-64 Navigation): jede Karte außer der
  // ersten führt einen Schritt zurück; nur Anzeige, kein Stand ändert sich.
  // Über eine Phasengrenze nie. Die Reflexion legt Zurück selbst fest (nur
  // innerhalb der Einschätzung einer Person).
  const vorher = !reflexion && nrInPhase > 1 ? inPhase[nrInPhase - 2].id : undefined;
  const k = {
    phase: reflexion ? TEXTE.rueckblick.reflexion : phasenName(aktuell.phase),
    nr: nrInPhase,
    von: inPhase.length,
    zurueck: vorher ? () => verlassen(vorher) : undefined,
  };

  const flow: Flow = { daten, f, k, offen, laeuft, gehe, naechster, aktion, phaseAbschliessen, vibrieren };
  const plan: PlanEingaben = {
    material,
    setMaterial,
    arbeit,
    setArbeit,
    neueId,
    sichern: plan2Sichern,
    speichern: () => {
      const e = plan2Eingaben();
      return plan2Speichern(daten.fieldJobId, e.material, e.arbeit);
    },
    bearbeitbar: planBearbeitbar,
  };

  /** Die Karte zum aktuellen Schritt, eine Datei je Phase (./phasen). */
  function karte() {
    const [art, id = ""] = aktuell.id.split(":");
    if (art === "fertig") return <Fertig daten={daten} zurueck={zurueck} />;
    if (art === "handlung") return <Rueckblick flow={flow} rueckblick={rueckblick} setRueckblick={setRueckblick} setAnsehen={setAnsehen} />;
    switch (aktuell.phase) {
      case "informieren":
        return <Informieren flow={flow} art={art} notizen={notizen} setNotizen={setNotizen} />;
      case "planen":
        return <Planen flow={flow} art={art} plan={plan} />;
      case "entscheiden":
        return <Entscheiden flow={flow} plan={plan} setMeldung={setMeldung} />;
      case "ausfuehren":
        return <Durchfuehren flow={flow} />;
      case "kontrollieren":
        return <Kontrollieren flow={flow} art={art} id={id} />;
      case "bewerten":
        return (
          <Bewerten
            flow={flow}
            art={art}
            id={id}
            deutungen={deutungen}
            setDeutungen={setDeutungen}
            protokollOffen={protokollOffen}
            setProtokollOffen={setProtokollOffen}
          />
        );
      case "reflexion":
        return <Reflexion flow={flow} art={art} id={id} werte={werte} setWerte={setWerte} abschlussAusloesen={abschlussAusloesen} />;
    }
  }

  // Version 2 wird gerade gestartet (unberührter Auftrag), die Seite lädt gleich neu.
  if (daten.ablauf === "neu") {
    return (
      <SchlichterRahmen ort="Praxisauftrag" zurueck={zurueck}>
        <Titel>{daten.titel}</Titel>
        <div aria-busy={!fehler}>
          {fehler ? <Fehler>{fehler}</Fehler> : <p role="status" className="text-[17px]">Dein Praxisauftrag wird vorbereitet …</p>}
        </div>
      </SchlichterRahmen>
    );
  }
  // Nach dem bisherigen Ablauf begonnen: nur noch lesbar (Entscheidung 14.12.2026).
  if (nurLesen) {
    return (
      <SchlichterRahmen ort="Praxisauftrag" zurueck={zurueck}>
        <Titel>{daten.titel}</Titel>
        <Titel ebene={2} klein>
          Dieser Auftrag ist nur noch zum Lesen
        </Titel>
        <Text>
          Du hast ihn nach dem alten Ablauf begonnen. Er lässt sich nicht weiterführen, deine Eingaben und Dateien bleiben. Fragen? Melde dich bei der Academy for Climate Jobs.
        </Text>
        <PlanUebersicht werkzeuge={f.werkzeuge ?? []} materialien={f.materialien ?? []} schritte={f.schritte ?? []} />
      </SchlichterRahmen>
    );
  }

  const hinweise = (
    <>
      <p role="status" aria-live="polite" className={cn("text-[16px] font-semibold text-progress print:hidden", !meldung && "sr-only")}>
        {meldung && (
          <span className="inline-flex items-center gap-1.5">
            <Check className="size-5" strokeWidth={3} aria-hidden="true" /> {meldung}
          </span>
        )}
      </p>
      {fehler && <Fehler>{fehler}</Fehler>}
    </>
  );

  // Die Reflexion und der Abschluss sind ein eigener Screen ohne Phasen und Unterlagen,
  // damit man optisch nicht mehr in der Handlung steckt (Rückmeldung 14.12.2026).
  if (v2 && !phasenMoment && (reflexion || aktuell.id === "fertig")) {
    return (
      <SchlichterRahmen ort={aktuell.id === "fertig" ? "Praxisauftrag" : TEXTE.rueckblick.reflexion} zurueck={zurueck}>
        {aktuell.id === "fertig" ? (
          <h1 className="sr-only">{daten.titel}</h1>
        ) : (
          <header className="flex flex-col items-center gap-3 py-2 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-white text-ink" aria-hidden="true">
              <Sparkles className="size-7" />
            </span>
            <Titel>{TEXTE.rueckblick.reflexion}</Titel>
            <Text className="max-w-md">Dein Auftrag ist erledigt. Jetzt schaust du mit deiner Gruppe und deiner Trainer:in zurück.</Text>
          </header>
        )}
        {hinweise}
        <div key={aktuell.id}>{karte()}</div>
      </SchlichterRahmen>
    );
  }

  // Am Ende einer Phase ist sie schon geschafft, auch bevor der neue Stand vom Server da ist.
  const erreicht = phasenMoment ? Math.max(phasenIndex, phaseNr(phasenMoment.von) + 1) : phasenIndex;
  const angezeigt = phasenMoment ? PHASEN[Math.min(phaseNr(phasenMoment.von) + 1, PHASEN.length - 1)].id : reflexion ? "bewerten" : aktuell.phase;
  return (
    <PraxisRahmen
      titel={daten.titel}
      zurueck={zurueck}
      erreicht={erreicht}
      angezeigt={angezeigt}
      onPhase={v2 && daten.phase !== "abgeschlossen" && !phasenMoment ? zuPhase : undefined}
      planFrei={!!f.plan_freigegeben_am}
      moment={!!phasenMoment}
      alleOffen={alleOffen}
      onAlle={setAlleOffen}
      unterlagen={
        <Unterlagen
          dateien={daten.dateien}
          mitProtokoll={!daten.pruefliste.ohnePruefung || daten.dateien.some((d) => d.art === "protokoll")}
          onGeoeffnet={(art) => ereignisseMelden(daten.fieldJobId, [{ art: art === "hilfe" ? "hilfe_geoeffnet" : "vorschau_geoeffnet", schritt: art }])}
        />
      }
      aktion={
        phasenMoment ? (
          <Knopf
            art="haupt"
            breit
            onClick={() => {
              const ziel = phasenMoment.ziel;
              setPhasenMoment(null);
              gehe(ziel);
            }}
          >
            {momentKnopf(phasenMoment.von)} <ArrowRight aria-hidden="true" />
          </Knopf>
        ) : undefined
      }
      hinweise={hinweise}
    >
      {/* Rückblick: eine frühere Phase nur ansehen (SR-64, 13.11.2026). */}
      {ansehen && aktuell.phase !== "bewerten" && aktuell.id !== "handlung" && !phasenMoment && (
        <div className="flex flex-col gap-3 rounded-zeile border border-line bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[16px]">{TEXTE.rueckblick.ansehen}</p>
          <button type="button" onClick={() => { setAnsehen(false); gehe("handlung"); }} className={cn(SEKUNDAER, "shrink-0")}>
            <ArrowLeft aria-hidden="true" /> Zurück zum Rückblick
          </button>
        </div>
      )}
      <div key={phasenMoment ? `moment-${phasenMoment.von}` : aktuell.id}>{phasenMoment ? <PhasenMoment von={phasenMoment.von} ohnePruefung={!!daten.pruefliste.ohnePruefung} /> : karte()}</div>
    </PraxisRahmen>
  );
}

function Fehler({ children }: { children: string }) {
  return (
    <p role="alert" className="flex items-start gap-2 rounded-zeile border border-destructive/40 bg-destructive/10 px-4 py-3 text-[16px] print:hidden">
      <CircleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
      {children}
    </p>
  );
}
