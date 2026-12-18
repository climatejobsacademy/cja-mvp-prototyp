// Rahmen des Trainer-Bereichs (SR-122): oben nur „Heute“, „Lernende“ und
// „Inhalte“, in Lernende und Inhalte links eine Leiste mit Gruppen. Was eine
// Trainer:in sieht, richtet sich nach der Zuordnung: „Praxis“ und „Inhalte“
// nur mit mindestens einem Praxistag; „Theorie“ und „Kommunikation“ für alle
// (Entscheidung 18.12.2026). AfCJ admin sieht alles. Die Navigation blendet
// nur aus; die Zugriffsrechte bleiben, wie sie sind.

export type RahmenStand = {
  istAdmin: boolean;
  /** mindestens ein zugeordneter Praxistag (RLS liefert nur eigene) */
  hatPraxistag: boolean;
  /** offene Freigaben dieser Woche (SR-67) */
  freigaben: number;
  /** neue Nachrichten im Kohorten-Chat (SR-117) */
  ungelesen: number;
  /** Kohorten mit freigeschaltetem Chat */
  chatKohorten: number;
};

export type Bereich = "heute" | "lernende" | "inhalte";

export type BereichReiter = { key: Bereich; href: string; text: string; zahl: number; zahlText: string };

export type NavPunkt = {
  key: string;
  text: string;
  /** Seite; fehlt bei „Chat“, der ein Fenster öffnet */
  href: string | null;
  zahl: number;
  zahlText: string;
};

export type NavGruppe = { titel: string; punkte: NavPunkt[] };

export const TRAINER_PFADE = {
  heute: "/trainer",
  selbstlernen: "/trainer/lernende",
  auftraege: "/trainer/lernende/auftraege",
  praxistage: "/trainer/lernende/praxistage",
  inhalte: "/trainer/inhalte",
} as const;

export function siehtPraxis(stand: Pick<RahmenStand, "istAdmin" | "hatPraxistag">): boolean {
  return stand.istAdmin || stand.hatPraxistag;
}

export function bereichAusPfad(pfad: string): Bereich {
  if (pfad === TRAINER_PFADE.selbstlernen || pfad.startsWith(`${TRAINER_PFADE.selbstlernen}/`)) return "lernende";
  if (pfad === TRAINER_PFADE.inhalte || pfad.startsWith(`${TRAINER_PFADE.inhalte}/`)) return "inhalte";
  return "heute";
}

/** Bereiche oben. Die Zahl an „Lernende“ fasst offene Freigaben und neue Nachrichten zusammen. */
export function bereichReiter(stand: RahmenStand): BereichReiter[] {
  const praxis = siehtPraxis(stand);
  const freigaben = praxis ? stand.freigaben : 0;
  const teile = [
    freigaben ? `${freigaben} ${freigaben === 1 ? "offene Freigabe" : "offene Freigaben"}` : null,
    stand.ungelesen ? `${stand.ungelesen} ${stand.ungelesen === 1 ? "neue Nachricht" : "neue Nachrichten"}` : null,
  ].filter(Boolean);
  const reiter: BereichReiter[] = [
    { key: "heute", href: TRAINER_PFADE.heute, text: "Heute", zahl: 0, zahlText: "" },
    { key: "lernende", href: TRAINER_PFADE.selbstlernen, text: "Lernende", zahl: freigaben + stand.ungelesen, zahlText: teile.join(", ") },
  ];
  if (praxis) reiter.push({ key: "inhalte", href: TRAINER_PFADE.inhalte, text: "Inhalte", zahl: 0, zahlText: "" });
  return reiter;
}

const punkt = (key: string, text: string, href: string | null, zahl = 0, zahlText = ""): NavPunkt => ({ key, text, href, zahl, zahlText });

/** Linke Leiste eines Bereichs; „Heute“ hat keine. */
export function leistenGruppen(bereich: Bereich, stand: RahmenStand): NavGruppe[] {
  const praxis = siehtPraxis(stand);
  if (bereich === "lernende") {
    const gruppen: NavGruppe[] = [{ titel: "Theorie", punkte: [punkt("selbstlernen", "Selbstlernen & Prüfungen", TRAINER_PFADE.selbstlernen)] }];
    if (praxis) {
      gruppen.push({
        titel: "Praxis",
        punkte: [
          punkt("auftraege", "Aufträge", TRAINER_PFADE.auftraege, stand.freigaben, stand.freigaben === 1 ? "offene Freigabe" : "offene Freigaben"),
          punkt("praxistage", "Praxistage", TRAINER_PFADE.praxistage),
        ],
      });
    }
    gruppen.push({
      titel: "Kommunikation",
      punkte: [
        punkt(
          "chat",
          "Chat",
          stand.chatKohorten > 0 ? null : `${TRAINER_PFADE.selbstlernen}#chat`,
          stand.ungelesen,
          stand.ungelesen === 1 ? "neue Nachricht" : "neue Nachrichten"
        ),
      ],
    });
    return gruppen;
  }
  if (bereich === "inhalte" && praxis) {
    return [{ titel: "Praxis", punkte: [punkt("praxisauftraege", "Praxisaufträge", TRAINER_PFADE.inhalte)] }];
  }
  return [];
}

/** Aktiver Unterpunkt: „Selbstlernen“ nur genau, die anderen auch mit Unterseiten. */
export function punktAktiv(pfad: string, href: string | null): boolean {
  if (!href || href.includes("#")) return false;
  if (href === TRAINER_PFADE.selbstlernen || href === TRAINER_PFADE.heute) return pfad === href;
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
