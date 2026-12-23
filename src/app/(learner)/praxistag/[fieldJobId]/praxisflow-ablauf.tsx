"use client";

import { useEffect, useRef, useState, useTransition, type MouseEvent } from "react";
import { unstable_rethrow, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, CircleAlert } from "lucide-react";

import { Knopf } from "@/components/lernen/knopf";
import { Text, Titel } from "@/components/lernen/text";
import {
  arbeitsZeileFertig,
  arbeitsZeileLeer,
  arbeitsplanUnvollstaendig,
  leereArbeitsZeile,
  leereMaterialZeile,
  materialUnvollstaendig,
  materialZeileFertig,
  materialZeileLeer,
  type ArbeitsZeile,
  type MaterialZeile,
} from "@/components/praxisflow/plan-tabellen";
import type { PraxisFortschritt } from "@/lib/database.types";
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
import { Planen } from "./phasen/planen";
import { Reflexion, type Einschaetzungen } from "./phasen/reflexion";
import { Rueckblick, type RueckblickWerte } from "./phasen/rueckblick";
import { abschliessen, deutungSpeichern, notizenSpeichern, phaseWeiter, plan2Speichern, version2Starten } from "./praxisflow-actions";
import { AlterPlan } from "./praxisflow-akte";
import { Fertig } from "./praxisflow-fertig";
import type { Flow } from "./praxisflow-flow";
import type { PlanEingaben } from "./praxisflow-plan";
import { momentKnopf, PhasenMoment, PraxisRahmen, SchlichterRahmen } from "./praxisflow-rahmen";
import { SchliessenFenster, type SchliessenGrund } from "./praxisflow-schliessen";
import { Unterlagen } from "./praxisflow-unterlagen";

// Geführter Praxisflow (SR-64, SR-65, SR-88, SR-89, SR-90): die Ansicht
// "Jetzt dran" aus dem Prototyp auf `demo`, mit Stand auf dem Server. Jeder
// Schritt ist eine Ansicht; was zählt (Phase, Plan, Haken, Freigaben,
// Einschätzungen), schreibt nur die Datenbank über fn_praxis_*. Lokal sind
// nur die Position innerhalb einer Phase und noch nicht abgeschickte
// Eingaben (Tabellen beim Planen, Punkte einer Einschätzung).
//
// Hier stehen Stand und Navigation, die Karten je Phase in ./phasen.

/** Zahlen aus der Datenbank und aus der Eingabe gleich schreiben (12.5 = 12,5), für den Vergleich auf Änderungen */
const normal = (v: unknown) => String(v ?? "").trim().replace(/^(\d+)\.(\d+)$/, "$1,$2");

const zahl = (v: unknown) => (v === undefined || v === null ? "" : String(v).replace(/^(\d+)\.(\d+)$/, "$1,$2"));

function materialAus(f: PraxisFortschritt): MaterialZeile[] {
  const zeilen = (f.materialplan ?? []).map((m) => ({ id: m.id, bezeichnung: m.bezeichnung, stueck: zahl(m.stueck), masse: m.masse ?? "", preis: zahl(m.preis) }));
  // Feste Kennung: Server und Browser müssen dieselbe Zeile zeigen
  return zeilen.length > 0 ? zeilen : [leereMaterialZeile("neu")];
}
function arbeitAus(f: PraxisFortschritt): ArbeitsZeile[] {
  const zeilen = (f.arbeitsplan ?? []).map((a) => ({ id: a.id, schritt: a.schritt, hilfsmittel: a.hilfsmittel ?? "" }));
  return zeilen.length > 0 ? zeilen : [leereArbeitsZeile("neu")];
}
/** Der Inhalt des Plans zum Vergleichen, ohne Kennungen und leere Zeilen (der Server vergibt Kennungen neu) */
function planSchluessel(material: MaterialZeile[], arbeit: ArbeitsZeile[]): string {
  return JSON.stringify([
    material.filter((z) => !materialZeileLeer(z)).map((z) => [z.bezeichnung, z.stueck, z.masse, z.preis].map(normal)),
    arbeit.filter((z) => !arbeitsZeileLeer(z)).map((z) => [z.schritt, z.hilfsmittel].map(normal)),
  ]);
}

const KEINE_VERBINDUNG = "Das hat nicht geklappt. Prüf deine Verbindung und versuch es noch einmal.";

/** Ohne Verbindung eine Meldung zeigen statt der Fehlerseite, die Eingaben bleiben stehen. */
async function versuchen<T>(aufruf: () => Promise<AktionErgebnis<T>>): Promise<AktionErgebnis<T>> {
  try {
    return await aufruf();
  } catch (e) {
    unstable_rethrow(e);
    return { ok: false, fehler: KEINE_VERBINDUNG };
  }
}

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
  // Ende einer Phase: immer derselbe große Moment, dann weiter (ein Muster für alle Phasen).
  const [phasenMoment, setPhasenMoment] = useState<{ von: Phase; ziel: string } | null>(moment ?? null);
  const [alleOffen, setAlleOffen] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [laeuft, starten] = useTransition();
  const router = useRouter();
  const [schliessenGrund, setSchliessenGrund] = useState<SchliessenGrund | null>(null);
  const [schliesst, setSchliesst] = useState(false);
  // Nach „Zeile fertig machen“: das fehlende Feld markieren
  const [zeilePruefen, setZeilePruefen] = useState(false);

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
  const [material, setMaterial] = useState<MaterialZeile[]>(() => materialAus(f));
  const [arbeit, setArbeit] = useState<ArbeitsZeile[]>(() => arbeitAus(f));
  const [notizen, setNotizen] = useState(f.notizen ?? "");

  // Zweites Gerät: Kommt ein neuerer Stand vom Server und hier ist nichts
  // geändert, gilt der neue. Sonst würde der alte Stand ihn beim Weiter überschreiben.
  const planLokal = planSchluessel(material, arbeit);
  const planServer = planSchluessel(materialAus(f), arbeitAus(f));
  const [planBasis, setPlanBasis] = useState(planServer);
  if (planServer !== planBasis) {
    setPlanBasis(planServer);
    if (planLokal === planBasis) {
      setMaterial(materialAus(f));
      setArbeit(arbeitAus(f));
    }
  }
  const [notizenBasis, setNotizenBasis] = useState(f.notizen ?? "");
  if ((f.notizen ?? "") !== notizenBasis) {
    setNotizenBasis(f.notizen ?? "");
    if (normal(notizen) === normal(notizenBasis)) setNotizen(f.notizen ?? "");
  }

  // Deutungen je Prüfung abgleichen
  const deutungenServer = JSON.stringify((f.deutungen ?? []).map((d) => [d.id, d.text]));
  const [deutungenBasis, setDeutungenBasis] = useState(deutungenServer);
  if (deutungenServer !== deutungenBasis) {
    const alt: Record<string, string> = Object.fromEntries(JSON.parse(deutungenBasis));
    setDeutungenBasis(deutungenServer);
    setDeutungen((lokal) => {
      const neu = { ...lokal };
      for (const d of f.deutungen ?? []) if (normal(lokal[d.id]) === normal(alt[d.id])) neu[d.id] = d.text;
      return neu;
    });
  }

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

  // Die Meldung steht über der Aufgabe: hinscrollen, wenn die Seite weiter unten steht.
  useEffect(() => {
    if (fehler) document.getElementById("praxis-fehler")?.scrollIntoView({ block: "nearest" });
  }, [fehler]);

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
    setZeilePruefen(false);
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
      const r = await versuchen(aufruf);
      if (r.ok) danach(r.wert);
      else setFehler(r.fehler);
    });
  }

  function phaseAbschliessen(von: Phase, ziel: string, direkt = false) {
    // Phase liegt schon hinter uns (Navigation zurück): weiter ohne Serveraufruf und ohne „geschafft“-Moment.
    if (phaseNr(von) < phaseNr(daten.phase)) return gehe(ziel);
    aktion(
      () => phaseWeiter(daten.fieldJobId, von),
      () => {
        if (direkt) return gehe(ziel);
        vibrieren();
        setFehler(null);
        setAlleOffen(false);
        setPhasenMoment({ von, ziel });
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    );
  }

  /** Material- und Arbeitsplan speichern (Planen; Entscheiden bis zur Anfrage). */
  function plan2Eingaben(m = material, a = arbeit) {
    return {
      material: m.filter((z) => !materialZeileLeer(z)).map((z) => ({ bezeichnung: z.bezeichnung, stueck: z.stueck, masse: z.masse, preis: z.preis })),
      arbeit: a.filter((z) => !arbeitsZeileLeer(z)).map((z) => ({ schritt: z.schritt, hilfsmittel: z.hilfsmittel })),
    };
  }
  function planSpeichern(m = material, a = arbeit) {
    const e = plan2Eingaben(m, a);
    return plan2Speichern(daten.fieldJobId, e.material, e.arbeit);
  }

  // Plan und Notizen: beim Wechsel automatisch speichern, wenn sich etwas geändert hat und es noch geht.
  // Solange die Trainer:in prüft, ist der Plan gesperrt (SR-64).
  const planWartet = daten.angefragt.includes("plan");
  const planBearbeitbar = v2 && !f.plan_freigegeben_am && !planWartet && (daten.phase === "planen" || daten.phase === "entscheiden");
  const planUnveraendert = planLokal === planServer;
  /** Hat diese Deutung Text, der noch nicht gespeichert ist? Nach Bewerten lässt die Datenbank nichts mehr zu (0094). */
  function deutungOffen(id: string): boolean {
    const text = (deutungen[id] ?? "").trim();
    return daten.phase === "bewerten" && text !== "" && text !== (f.deutungen ?? []).find((d) => d.id === id)?.text.trim();
  }
  /** Was im aktuellen Schritt noch nicht gespeichert ist, sonst null */
  function ungesichert(): "plan" | "notizen" | "deutung" | null {
    const [art, id = ""] = aktuell.id.split(":");
    if (art === "deuten" && deutungOffen(id)) return "deutung";
    if (["materialplan", "arbeitsplan", "plan-pruefen"].includes(art) && planBearbeitbar && !planUnveraendert) return "plan";
    if (art === "notizen" && daten.phase !== "abgeschlossen" && normal(notizen) !== normal(f.notizen)) return "notizen";
    return null;
  }
  /** Notizen oder die Deutung im aktuellen Schritt speichern */
  function textSpeichern(was: "notizen" | "deutung"): Promise<AktionErgebnis<unknown>> {
    if (was === "notizen") return notizenSpeichern(daten.fieldJobId, notizen);
    const id = aktuell.id.split(":")[1];
    return deutungSpeichern(daten.fieldJobId, id, deutungen[id]);
  }
  function verlassen(ziel: string) {
    const was = ungesichert();
    // Leer lässt sich eine Deutung nicht speichern: wieder zeigen, was gespeichert ist.
    const [art, id = ""] = aktuell.id.split(":");
    const gespeichert = art === "deuten" && !(deutungen[id] ?? "").trim() && (f.deutungen ?? []).find((d) => d.id === id)?.text;
    if (gespeichert) setDeutungen((d) => ({ ...d, [id]: gespeichert }));
    if (!was) return gehe(ziel);
    aktion<unknown>(() => (was === "plan" ? planSpeichern() : textSpeichern(was)), () => gehe(ziel));
  }
  /** „Schließen“: erst sichern, dann zur Seite davor. Neuer Tab und Ähnliches bleibt beim Browser. */
  function schliessen(e: MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const was = ungesichert();
    if (!was) return;
    e.preventDefault();
    if (schliesst) return;
    if (was === "plan" && (materialUnvollstaendig(material) || arbeitsplanUnvollstaendig(arbeit))) return setSchliessenGrund({ art: "zeile" });
    sichernUndSchliessen();
  }
  /** Halb fertige Zeilen kommen hier nur an, wenn die Person sie bewusst weglässt. */
  function sichernUndSchliessen() {
    setSchliesst(true);
    starten(async () => {
      const zuLangsam = new Promise<AktionErgebnis<unknown>>((fertig) => setTimeout(() => fertig({ ok: false, fehler: KEINE_VERBINDUNG }), 10_000));
      const r = await Promise.race([
        zuLangsam,
        versuchen<unknown>(() => {
          const was = ungesichert();
          return was === "notizen" || was === "deutung"
            ? textSpeichern(was)
            : planSpeichern(material.filter(materialZeileFertig), arbeit.filter(arbeitsZeileFertig));
        }),
      ]);
      if (r.ok) return router.push(zurueck.href);
      setSchliesst(false);
      setSchliessenGrund({ art: "fehler", text: r.fehler });
    });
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

  const flow: Flow = { daten, f, k, offen, laeuft, gehe, naechster, aktion, phaseAbschliessen };
  const plan: PlanEingaben = {
    material,
    setMaterial,
    arbeit,
    setArbeit,
    neueId,
    uebernehmen: (teil) => {
      const m = teil.material ?? material;
      const a = teil.arbeit ?? arbeit;
      setMaterial(m);
      setArbeit(a);
      // Steht anderswo noch eine halbe Zeile, speichert erst der Hauptknopf.
      if (materialUnvollstaendig(m) || arbeitsplanUnvollstaendig(a)) return;
      aktion(() => planSpeichern(m, a), () => setMeldung("Gespeichert"));
    },
    sichern: (danach) => (planUnveraendert ? danach() : aktion(() => planSpeichern(), danach)),
    // Unverändert heißt: nichts schreiben. Jedes Speichern zöge eine offene Anfrage zurück (0105).
    speichern: async () => (planUnveraendert ? { ok: true, wert: undefined } : planSpeichern()),
    bearbeitbar: planBearbeitbar,
    wartet: planWartet,
    pruefen: zeilePruefen,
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
        return <Entscheiden flow={flow} plan={plan} />;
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
            gespeichert={!deutungOffen(id)}
          />
        );
      case "reflexion":
        return <Reflexion flow={flow} art={art} id={id} werte={werte} setWerte={setWerte} zurueck={zurueck} abschlussAusloesen={abschlussAusloesen} />;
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
        <AlterPlan f={f} />
      </SchlichterRahmen>
    );
  }

  const hinweise = (
    <>
      <p role="status" aria-live="polite" className={cn("text-[16px] font-semibold text-progress print:hidden", !meldung && !schliesst && "sr-only")}>
        {schliesst && "Wird gespeichert …"}
        {meldung && !schliesst && (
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
  if (!phasenMoment && (reflexion || aktuell.id === "fertig")) {
    return (
      <SchlichterRahmen mitFuss ort={aktuell.id === "fertig" ? "Praxisauftrag" : TEXTE.rueckblick.reflexion} zurueck={zurueck}>
        <h1 className="sr-only">{daten.titel}</h1>
        {hinweise}
        <div key={aktuell.id}>{karte()}</div>
      </SchlichterRahmen>
    );
  }

  // Am Ende einer Phase ist sie schon geschafft, auch bevor der neue Stand vom Server da ist.
  // Bei Entscheiden ist die Freigabe selbst dieser Moment.
  const freigabeMoment = !phasenMoment && aktuell.id === "plan-pruefen" && daten.phase === "entscheiden" && !!f.plan_freigegeben_am;
  const erreicht = freigabeMoment ? phasenIndex + 1 : phasenMoment ? Math.max(phasenIndex, phaseNr(phasenMoment.von) + 1) : phasenIndex;
  const angezeigt = freigabeMoment ? "ausfuehren" : phasenMoment ? PHASEN[Math.min(phaseNr(phasenMoment.von) + 1, PHASEN.length - 1)].id : reflexion ? "bewerten" : aktuell.phase;
  return (
    <PraxisRahmen
      titel={daten.titel}
      zurueck={zurueck}
      onSchliessen={schliessen}
      erreicht={erreicht}
      angezeigt={angezeigt}
      onPhase={v2 && daten.phase !== "abgeschlossen" && !phasenMoment && !freigabeMoment ? zuPhase : undefined}
      planFrei={!!f.plan_freigegeben_am}
      moment={!!phasenMoment || freigabeMoment}
      alleOffen={alleOffen}
      onAlle={setAlleOffen}
      unterlagen={
        !phasenMoment && <Unterlagen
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
          <Knopf art="neben" className="shrink-0" onClick={() => { setAnsehen(false); gehe("handlung"); }}>
            <ArrowLeft aria-hidden="true" /> Zum Rückblick
          </Knopf>
        </div>
      )}
      <div key={phasenMoment ? `moment-${phasenMoment.von}` : aktuell.id}>{phasenMoment ? <PhasenMoment von={phasenMoment.von} ohnePruefung={!!daten.pruefliste.ohnePruefung} /> : karte()}</div>
      <SchliessenFenster
        grund={schliessenGrund}
        onZu={() => setSchliessenGrund(null)}
        onBleiben={() => {
          if (schliessenGrund?.art === "zeile") setZeilePruefen(true);
          setSchliessenGrund(null);
        }}
        onWeg={() => {
          setSchliessenGrund(null);
          if (schliessenGrund?.art === "zeile") sichernUndSchliessen();
          else router.push(zurueck.href);
        }}
      />
    </PraxisRahmen>
  );
}

function Fehler({ children }: { children: string }) {
  return (
    <p id="praxis-fehler" role="alert" className="flex items-start gap-2 rounded-zeile border border-destructive/40 bg-destructive/10 px-4 py-3 text-[16px] print:hidden">
      <CircleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
      {children}
    </p>
  );
}
