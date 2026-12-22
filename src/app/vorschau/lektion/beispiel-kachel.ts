import type { KachelDaten, PanelDaten } from "@/app/(learner)/content/[lessonId]/lektion-daten";
import type { Taetigkeit } from "@/lib/lektion-layout";

/** Erfundene Zeile der Lektion für die Vorschauseiten. */
export function kachel(t: Taetigkeit, info: string, titel: string[], fertig: number, grund: string | null, haupt = false): KachelDaten {
  const n = titel.length;
  const panel: PanelDaten = {
    taetigkeit: t,
    titel: "Schütz und Relais",
    eintraege: titel.map((name, i) => ({
      id: `${t}${i}`,
      titel: name,
      info: "",
      status: i < fertig ? { art: "erledigt", text: "Geöffnet" } : { art: "offen", text: "Neu" },
      href: "/vorschau/lektion",
      extern: false,
      download: null,
      merken: null,
    })),
    fortschritt: { wert: fertig, von: n, text: `${fertig} von ${n}` },
    knopf: { label: "Weiter", href: "/vorschau/lektion", extern: false, merken: null },
  };
  const status = fertig === 0 ? { art: "offen" as const, text: "Neu" } : fertig === n ? { art: "erledigt" as const, text: "Geöffnet" } : { art: "begonnen" as const, text: `${fertig} von ${n}` };
  return { taetigkeit: t, info, status, panel, empfehlung: grund ? { info: "Video 3 · Selbsthaltung", grund, haupt } : null };
}
