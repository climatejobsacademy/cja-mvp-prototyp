import { ArrowLeft, ArrowRight, Check, KeyRound, ShieldCheck, type LucideIcon } from "lucide-react";

import { FOKUS, PRIMAER, TEXT } from "@/components/praxisflow/stile";
import { jetztInBerlin } from "@/lib/date";
import { PHASEN, TEXTE } from "@/lib/praxisflow-inhalte";
import { phasenName, type Phase } from "@/lib/praxisflow-weg";
import { cn } from "@/lib/utils";

// Karten des Praxisflows, von allen Phasen genutzt.

/** Hauptknopf einer Karte */
export const GROSS = cn(PRIMAER, "min-h-14 w-full text-[17px] sm:w-full");

/** Eine Karte: oben klein die Phase, groß die Frage, darunter die Antwort. */
export function Karte({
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
export function Uebergabe({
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

/** Die drei Schritte der Reflexion als Anzeige statt eines erklärenden Satzes: du, deine Gruppe, deine Trainer:in. */
export function ReflexionSchritte({ aktiv }: { aktiv: 0 | 1 | 2 }) {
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

/** Einziger Coral-Akzent im Flow: „Trainer:in ist dran“ (Praxis-Farbe, hell, dunkle Schrift). */
export function TrainerBadge() {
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
export function PhasenMoment({ von, onWeiter }: { von: Phase; onWeiter: () => void }) {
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
export function Freigegeben({ am }: { am: string | undefined }) {
  return (
    <p className="flex items-center gap-2 rounded-zeile bg-subtle px-4 py-3 text-[15px] font-semibold text-ink">
      <ShieldCheck className="size-5 shrink-0 text-progress" aria-hidden="true" />
      Freigegeben von deiner Trainer:in{am ? `, ${jetztInBerlin(new Date(am)).slice(11, 16)} Uhr` : ""}
    </p>
  );
}
