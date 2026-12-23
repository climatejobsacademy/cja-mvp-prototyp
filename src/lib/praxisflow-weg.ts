import type { PraxisPhase } from "./database.types";
// @ts-expect-error TS5097: .ts-Endung für node:test nötig
import { BEWERTUNGSBOGEN_STANDARD as BOGEN, PHASEN } from "./praxisflow-inhalte.ts";
import type { PraxisflowDaten } from "./praxisflow-shared";

// Weg durch den Praxisauftrag (SR-64): welche Schritte es gibt, in welcher
// Reihenfolge, und wo es nach dem Laden weitergeht. Ohne React, damit es sich
// einzeln testen lässt. Der frühere Zuschnitt (Version 1) ist seit dem
// 14.12.2026 nur noch lesbar und hat hier keine Schritte mehr.

export type Phase = Exclude<PraxisPhase, "abgeschlossen">;
export type Schritt = { id: string; phase: Phase };
export type Pruefliste = PraxisflowDaten["pruefliste"];

/** Reihenfolge der Phasen wie field_job.phase (0094) */
export const phaseNr = (p: PraxisPhase) =>
  ["informieren", "planen", "entscheiden", "ausfuehren", "kontrollieren", "bewerten", "reflexion", "abgeschlossen"].indexOf(p);
export const allePunkte = (liste: Pruefliste) => [...liste.spannungsfrei, ...liste.unterSpannung];
export const phasenName = (id: Phase) => PHASEN.find((p) => p.id === id)?.name ?? "";

/**
 * Zuschnitt seit 0094 (14.12.2026): Phasen nach der vollständigen Handlung. Messen
 * und Rückblick gehören zu Kontrollieren, das Deuten zu Bewerten; die Reflexion
 * ist eine eigene Phase außerhalb der vollständigen Handlung.
 */
export function alleSchritte(liste: Pruefliste): Schritt[] {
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

/** Wo es nach dem Laden weitergeht: aus dem Stand auf dem Server. */
export function startPosition(d: PraxisflowDaten): string {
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
