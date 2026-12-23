import { ArrowRight, Check, CircleAlert, KeyRound, UserRound, Users } from "lucide-react";

import { FreigabeAnfrage } from "@/components/praxisflow/freigabe-anfrage";
import { FOKUS, SEKUNDAER } from "@/components/praxisflow/stile";
import {
  BEWERTUNGSBOGEN_STANDARD as BOGEN,
  JA_NEIN_BESCHREIBUNGEN,
  NOTEN_BESCHREIBUNGEN,
  TEXTE,
} from "@/lib/praxisflow-inhalte";
import { cn } from "@/lib/utils";

import { einschaetzen, freigabeAnfragen } from "../praxisflow-actions";
import type { Flow } from "../praxisflow-flow";
import { GROSS, Karte, ReflexionSchritte, Uebergabe } from "../praxisflow-karten";

// Reflexion nach den sechs Phasen (SR-89): du, eine Person aus deiner Gruppe,
// deine Trainer:in (im Trainer-Bereich), dann das Ergebnis.

export type Einschaetzungen = Record<"selbst" | "peer", Record<string, number>>;

export function Reflexion({
  flow,
  art,
  id,
  werte,
  setWerte,
  abschlussAusloesen,
}: {
  flow: Flow;
  art: string;
  id: string;
  werte: Einschaetzungen;
  setWerte: React.Dispatch<React.SetStateAction<Einschaetzungen>>;
  abschlussAusloesen: () => void;
}) {
  const { daten, f, k, laeuft, gehe, naechster, aktion } = flow;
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
  if (art === "uebergabe-trainer") {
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
  if (art === "selbst" || art === "peer") {
    const rolle = art;
    const kriterium = BOGEN.find((x) => x.id === id);
    if (!kriterium) return null;
    const nr = BOGEN.findIndex((x) => x.id === id);
    const letzter = nr === BOGEN.length - 1;
    const wer = { selbst: TEXTE.bewerten.selbstText, peer: TEXTE.bewerten.peerText }[rolle];
    const titel = { selbst: "Deine Einschätzung", peer: "Einschätzung Peer" }[rolle];
    // Karten neutral; wer dran ist, zeigt ein Badge (du: Lime, Peer: neutral, Trainer:in: Coral hell).
    const ton = "weiss";
    const beschreibung = kriterium.skala.length === 2 ? JA_NEIN_BESCHREIBUNGEN : NOTEN_BESCHREIBUNGEN;
    const wert = werte[rolle][kriterium.id];
    const zurueckZu = nr > 0 ? `${rolle}:${BOGEN[nr - 1].id}` : undefined;
    const waehlen = (p: number) => {
      const neu = { ...werte[rolle], [kriterium.id]: p };
      setWerte((w) => ({ ...w, [rolle]: neu }));
      if (!letzter) {
        setTimeout(() => gehe(naechster()), 180);
        return;
      }
      aktion(() => einschaetzen(daten.fieldJobId, rolle, neu), () => gehe(naechster()));
    };
    return (
      <Karte {...k} phase={`${k.phase} · ${titel}`} frage={kriterium.titel} hinweis={wer} ton={ton} zurueck={zurueckZu ? () => gehe(zurueckZu) : undefined}>
        <div className="flex flex-wrap gap-2">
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
        <button type="button" disabled={laeuft} onClick={() => abschlussAusloesen()} className={GROSS}>
          {ko ? TEXTE.bewerten.nacharbeitButton : "Auftrag abschließen"} {!ko ? <Check aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
        </button>
      </Karte>
    );
  }
  return null;
}
