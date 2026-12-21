// Rahmen des Trainer-Bereichs (SR-122): oben nur „Heute“, „Lernende“ und
// „Inhalte“, in Lernende und Inhalte links eine Leiste mit Gruppen; jede
// Kachel auf „Heute“ führt auf eine eigene Seite. Vorerst sehen alle
// Trainer:innen alles (Entscheidung 18.12.2026); welche Daten sie darin
// sehen, regeln die Zugriffsrechte. Der Zuschnitt nach Theorie- und
// Praxis-Trainer:innen folgt gesammelt als eigene Story.

export type RahmenStand = {
  /** offene Freigaben dieser Woche (SR-67) */
  freigaben: number;
  /** neue Nachrichten im Kohorten-Chat (SR-117) */
  ungelesen: number;
};

export type Bereich = "heute" | "lernende" | "inhalte";

export type BereichReiter = { key: Bereich; href: string; text: string; zahl: number; zahlText: string };

export type NavPunkt = { key: string; text: string; href: string; zahl: number; zahlText: string };

export type NavGruppe = { titel: string; punkte: NavPunkt[] };

export const TRAINER_PFADE = {
  heute: "/trainer",
  lernende: "/trainer/lernende",
  anwesenheit: "/trainer/lernende/anwesenheit",
  selbstlernen: "/trainer/lernende/selbstlernen",
  auftraege: "/trainer/lernende/auftraege",
  praxistage: "/trainer/lernende/praxistage",
  chat: "/trainer/lernende/chat",
  inhalte: "/trainer/inhalte",
  unterlagen: "/trainer/inhalte/unterlagen",
  praxisauftraege: "/trainer/inhalte/praxisauftraege",
} as const;

export function bereichAusPfad(pfad: string): Bereich {
  if (pfad === TRAINER_PFADE.lernende || pfad.startsWith(`${TRAINER_PFADE.lernende}/`)) return "lernende";
  if (pfad === TRAINER_PFADE.inhalte || pfad.startsWith(`${TRAINER_PFADE.inhalte}/`)) return "inhalte";
  return "heute";
}

const anzahl = (n: number, eins: string, viele: string) => `${n} ${n === 1 ? eins : viele}`;

/** Bereiche oben. Die Zahl an „Lernende“ fasst offene Freigaben und neue Nachrichten zusammen. */
export function bereichReiter(stand: RahmenStand): BereichReiter[] {
  const teile = [
    stand.freigaben ? anzahl(stand.freigaben, "offene Freigabe", "offene Freigaben") : null,
    stand.ungelesen ? anzahl(stand.ungelesen, "neue Nachricht", "neue Nachrichten") : null,
  ].filter(Boolean);
  return [
    { key: "heute", href: TRAINER_PFADE.heute, text: "Heute", zahl: 0, zahlText: "" },
    { key: "lernende", href: TRAINER_PFADE.anwesenheit, text: "Lernende", zahl: stand.freigaben + stand.ungelesen, zahlText: teile.join(", ") },
    { key: "inhalte", href: TRAINER_PFADE.unterlagen, text: "Inhalte", zahl: 0, zahlText: "" },
  ];
}

const punkt = (key: string, text: string, href: string, zahl = 0, zahlText = ""): NavPunkt => ({ key, text, href, zahl, zahlText });

/** Linke Leiste eines Bereichs; „Heute“ hat keine. */
export function leistenGruppen(bereich: Bereich, stand: RahmenStand): NavGruppe[] {
  if (bereich === "lernende") {
    return [
      { titel: "Allgemein", punkte: [punkt("anwesenheit", "Anwesenheit", TRAINER_PFADE.anwesenheit)] },
      { titel: "Theorie", punkte: [punkt("selbstlernen", "Selbstlernen & Prüfungen", TRAINER_PFADE.selbstlernen)] },
      {
        titel: "Praxis",
        punkte: [
          punkt("auftraege", "Aufträge", TRAINER_PFADE.auftraege, stand.freigaben, stand.freigaben === 1 ? "offene Freigabe" : "offene Freigaben"),
          punkt("praxistage", "Praxistage", TRAINER_PFADE.praxistage),
        ],
      },
      {
        titel: "Kommunikation",
        punkte: [punkt("chat", "Chat", TRAINER_PFADE.chat, stand.ungelesen, stand.ungelesen === 1 ? "neue Nachricht" : "neue Nachrichten")],
      },
    ];
  }
  if (bereich === "inhalte") {
    return [
      { titel: "Theorie", punkte: [punkt("unterlagen", "Unterlagen", TRAINER_PFADE.unterlagen)] },
      { titel: "Praxis", punkte: [punkt("praxisauftraege", "Praxisaufträge", TRAINER_PFADE.praxisauftraege)] },
    ];
  }
  return [];
}

/** Aktiver Unterpunkt, auch auf Unterseiten (z. B. eine Freigabe unter „Aufträge“). */
export function punktAktiv(pfad: string, href: string): boolean {
  if (href === TRAINER_PFADE.heute) return pfad === href;
  return pfad === href || pfad.startsWith(`${href}/`);
}

/** Stand eines Praxistags in „Praxis › Praxistage“. */
export function praxistagStand(tag: { labor: boolean; zuweisung: boolean; auftraege: number; personen: number }): string {
  if (tag.labor) return "Labortag";
  if (!tag.zuweisung) return "Aufträge fest im Plan";
  if (tag.auftraege === 0) return "Noch nichts zugewiesen";
  const a = tag.auftraege === 1 ? "1 Auftrag" : `${tag.auftraege} Aufträge`;
  const p = tag.personen === 1 ? "1 Person" : `${tag.personen} Personen`;
  return `${a} für ${p}`;
}
