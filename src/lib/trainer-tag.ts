// Bereich für Trainer:innen (SR-81, Paket G2, Entscheidungen E1-E4 vom
// 2026-10-13): Rollen-Gate, Tageswahl, Zustand eines Termins und was beim
// Speichern einer Anwesenheit passiert. Reine Logik ohne Datenbank und ohne
// Uhr; getestet in src/lib/trainer-tag.test.ts.

export type Zugang = { erlaubt: true } | { erlaubt: false; ziel: string };

/**
 * /trainer nur für Personen mit Rolle trainer und ohne aktive Einschreibung.
 * Lernende (auch mit zusätzlicher Rolle trainer) bleiben in ihrem Bereich.
 */
export function trainerZugang(p: { istTrainer: boolean; hatAktiveEinschreibung: boolean }): Zugang {
  if (p.hatAktiveEinschreibung) return { erlaubt: false, ziel: "/home" };
  if (!p.istTrainer) return { erlaubt: false, ziel: "/login?error=keine-einschreibung" };
  return { erlaubt: true };
}

/** Ziel für eine angemeldete Person ohne aktive Einschreibung (Lernenden-Bereich). */
export function zielOhneEinschreibung(istTrainer: boolean): string {
  return istTrainer ? "/trainer" : "/login?error=keine-einschreibung";
}

/** "?datum=2026-11-03" -> "2026-11-03"; ungültig oder leer -> heute. */
export function datumAusParameter(wert: string | undefined, heute: string): string {
  if (!wert || !/^\d{4}-\d{2}-\d{2}$/.test(wert)) return heute;
  const d = new Date(`${wert}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== wert ? heute : wert;
}

export type TerminZustand = "vorbei" | "jetzt" | "spaeter";

/**
 * Zustand eines Termins am Tag `datum` relativ zu `jetzt` ("JJJJ-MM-TTTHH:MM:SS",
 * Berliner Zeit). Ohne Uhrzeit (ganztägiger Praxistag) zählt der ganze Tag.
 */
export function terminZustand(jetzt: string, datum: string, start: string | null, ende: string | null): TerminZustand {
  const von = `${datum}T${start ?? "00:00:00"}`;
  const bis = `${datum}T${ende ?? "23:59:59"}`;
  if (jetzt >= bis) return "vorbei";
  if (jetzt >= von) return "jetzt";
  return "spaeter";
}

export type AnwesenheitStatus = "anwesend" | "nicht anwesend";

/** Aktuelle Zeile aus attendance_aktuell (ohne Storno), null = noch nicht bestätigt. */
export type AktuelleAnwesenheit = { id: string; status: AnwesenheitStatus } | null;

export type AnwesenheitAktion =
  | { art: "neu" }
  | { art: "storno"; korrigiertId: string }
  | { art: "unveraendert" };

/**
 * Was Speichern auslöst (E4): noch nichts bestätigt -> neue Zeile; anderer
 * Status als bestätigt -> Storno-Eintrag auf die aktuelle Zeile (die App fragt
 * vorher nach); gleicher Status -> nichts.
 */
export function anwesenheitAktion(aktuell: AktuelleAnwesenheit, gewaehlt: AnwesenheitStatus): AnwesenheitAktion {
  if (!aktuell) return { art: "neu" };
  if (aktuell.status === gewaehlt) return { art: "unveraendert" };
  return { art: "storno", korrigiertId: aktuell.id };
}

/** "3 von 5 bestätigt" -- Zählung für die Kopfzeile eines Termins. */
export function bestaetigtZaehlen(stand: AktuelleAnwesenheit[]): { bestaetigt: number; gesamt: number } {
  return { bestaetigt: stand.filter(Boolean).length, gesamt: stand.length };
}

/** Höchstlänge der Notiz je Person und Termin (0098: 500 Zeichen). */
export const NOTIZ_MAX = 500;

export type NachtragTermin = { id: string; datum: string; start: string | null; titel: string; erfasst: number; gesamt: number };
export type NachtragStand = { anzahl: number; aeltester: NachtragTermin };

/**
 * Zählt eine Person für den Nachtrag-Hinweis eines Termins? Nur, wenn sie am
 * Termintag schon eingeschrieben war (Einschreibedatum in Berlin,
 * "JJJJ-MM-TT"). Wer erst später dazukam, war nicht da und fehlt nicht.
 * Unbekanntes Datum zählt wie bisher.
 */
export function zumTerminEingeschrieben(eingeschriebenAm: string | undefined, datum: string): boolean {
  return !eingeschriebenAm || eingeschriebenAm <= datum;
}

/**
 * Vergangene Termine mit fehlender Anwesenheit (SR-81, Nachtragen ohne
 * Frist): vor heute, mit Lernenden, nicht alle erfasst. Mehrere Termine
 * ergeben einen Hinweis mit Anzahl und dem ältesten Termin.
 */
export function nachtragOffen(termine: NachtragTermin[], heute: string): NachtragStand | null {
  const offen = termine
    .filter((t) => t.datum < heute && t.gesamt > 0 && t.erfasst < t.gesamt)
    .sort((a, b) => a.datum.localeCompare(b.datum) || (a.start ?? "").localeCompare(b.start ?? ""));
  return offen.length ? { anzahl: offen.length, aeltester: offen[0] } : null;
}

// ---------- Kacheln auf „Heute“ (SR-81, ergänzt 16.12.2026) ----------

export type KachelTermin = {
  id: string;
  titel: string;
  start: string | null;
  zustand: TerminZustand;
  erfasst: number;
  gesamt: number;
  /** Live-Lektion vorhanden: Unterlagen möglich (Begleitkurse nicht) */
  unterlagenPlatz: boolean;
  unterlagen: number;
};

export type KachelZiel = "anwesenheit" | "unterlagen" | "naechster" | "naechster-unterlagen" | "lernende" | "chat";

export type Kachel = {
  titel: string;
  zahl: string;
  text: string;
  knopf: { text: string; ziel: KachelZiel } | null;
  /** erledigt oder ohne Handlungsbedarf: ruhig darstellen (weißer Knopf) */
  fertig: boolean;
  /** „achtung“ hebt fehlende Unterlagen hervor (braun), „neu“ = Neuigkeit (grün, Chat), „ruhig“ graut aus */
  ton: "offen" | "fertig" | "achtung" | "neu" | "ruhig";
};

export type HeuteKacheln = { anwesenheit: Kachel; unterlagen: Kachel; allesErledigt: boolean };

const uhr = (t: string | null) => (t ? t.slice(0, 5) : "");
const terminName = (t: KachelTermin) => [uhr(t.start), t.titel].filter(Boolean).join(" ");

/**
 * Kacheln „Anwesenheit“ und „Unterlagen“ für einen Tag. Jede Kachel hat
 * höchstens einen Knopf; Erledigtes wird ruhig. Zustände: kein Termin (mit
 * nächstem Termin), noch nicht begonnen bzw. künftiger Tag, offen, erledigt.
 * `naechster`: z. B. { text: "Montag, 11. Januar, 08:00", tag: "Montag" }.
 */
export function heuteKacheln(termine: KachelTermin[], naechster: { text: string; tag: string } | null): HeuteKacheln {
  if (termine.length === 0) {
    return {
      anwesenheit: {
        titel: "Anwesenheit",
        zahl: "Kein Termin",
        text: naechster ? `Nächster Live-Termin: ${naechster.text}` : "Kein weiterer Live-Termin geplant.",
        knopf: naechster ? { text: "Zum nächsten Termin", ziel: "naechster" } : null,
        fertig: true,
        ton: "ruhig",
      },
      unterlagen: {
        titel: "Unterlagen",
        zahl: "Kein Termin",
        text: naechster ? `Du kannst schon vorab Unterlagen für ${naechster.tag} hochladen.` : "Ohne Live-Termin gibt es nichts hochzuladen.",
        knopf: naechster ? { text: "Vorab hochladen", ziel: "naechster-unterlagen" } : null,
        fertig: true,
        ton: "ruhig",
      },
      allesErledigt: false,
    };
  }

  const platz = termine.filter((t) => t.unterlagenPlatz);
  const ohne = platz.filter((t) => t.unterlagen === 0);
  // Unterlagen kommen meist nach dem Termin: Hervorheben erst, wenn er vorbei ist (16.12.2026).
  const ohneVorbei = ohne.filter((t) => t.zustand === "vorbei");
  const begonnen = termine.filter((t) => t.zustand !== "spaeter");

  let unterlagen: Kachel;
  if (platz.length === 0) {
    unterlagen = { titel: "Unterlagen", zahl: "–", text: "Zu diesen Terminen gibt es keinen Platz für Unterlagen.", knopf: null, fertig: true, ton: "ruhig" };
  } else if (ohne.length === 0) {
    unterlagen = {
      titel: "Unterlagen",
      zahl: "✓ Alle",
      text: platz.length === 1 ? "zum Termin hochgeladen" : "zu allen Terminen hochgeladen",
      knopf: { text: "Unterlagen ansehen", ziel: "unterlagen" },
      fertig: true,
      ton: "fertig",
    };
  } else if (begonnen.length === 0) {
    unterlagen = {
      titel: "Unterlagen",
      zahl: ohne.length === 1 ? "1 Termin" : `${ohne.length} Termine`,
      text: "noch ohne Unterlagen · wenn du magst, lädst du schon vorab hoch",
      knopf: { text: "Vorab hochladen", ziel: "unterlagen" },
      fertig: true,
      ton: "ruhig",
    };
  } else if (ohneVorbei.length === 0) {
    unterlagen = {
      titel: "Unterlagen",
      zahl: ohne.length === 1 ? "1 Termin" : `${ohne.length} Termine`,
      text: "noch ohne Unterlagen · hochladen kannst du jederzeit, auch nach dem Termin",
      knopf: { text: "Unterlagen hochladen", ziel: "unterlagen" },
      fertig: true,
      ton: "ruhig",
    };
  } else {
    unterlagen = {
      titel: "Unterlagen",
      zahl: ohneVorbei.length === 1 ? "1 Termin" : `${ohneVorbei.length} Termine`,
      text: `fehlen noch: ${ohneVorbei.map(terminName).join(", ")}`,
      knopf: { text: "Unterlagen hochladen", ziel: "unterlagen" },
      fertig: false,
      ton: "achtung",
    };
  }

  if (begonnen.length === 0) {
    return {
      anwesenheit: {
        titel: "Anwesenheit",
        zahl: `ab ${uhr(termine[0].start) || "Beginn"}`,
        text: "Erfassen kannst du sie ab Beginn des Termins.",
        knopf: null,
        fertig: true,
        ton: "ruhig",
      },
      unterlagen,
      allesErledigt: false,
    };
  }

  const erfasst = begonnen.reduce((s, t) => s + t.erfasst, 0);
  const gesamt = begonnen.reduce((s, t) => s + t.gesamt, 0);
  const offen = begonnen.find((t) => t.erfasst < t.gesamt);
  const spaeter = termine.find((t) => t.zustand === "spaeter");
  let anwesenheit: Kachel;
  if (gesamt === 0) {
    anwesenheit = { titel: "Anwesenheit", zahl: "–", text: "Keine Lernenden eingeschrieben.", knopf: null, fertig: true, ton: "ruhig" };
  } else if (!offen) {
    anwesenheit = {
      titel: "Anwesenheit",
      zahl: begonnen.length === 1 ? `✓ ${erfasst} von ${gesamt}` : spaeter ? "✓ bisher alle" : "✓ Alle",
      text: spaeter ? `bestätigt · nächster Termin ab ${uhr(spaeter.start)}` : begonnen.length === 1 ? "bestätigt" : "an allen Terminen bestätigt",
      knopf: { text: "Anwesenheit ansehen", ziel: "anwesenheit" },
      fertig: true,
      ton: "fertig",
    };
  } else {
    anwesenheit = {
      titel: "Anwesenheit",
      zahl: `${offen.erfasst} von ${offen.gesamt}`,
      text: `${terminName(offen)} · noch nicht vollständig`,
      knopf: { text: "Anwesenheit erfassen", ziel: "anwesenheit" },
      fertig: false,
      ton: "offen",
    };
  }

  return {
    anwesenheit,
    unterlagen,
    allesErledigt: !spaeter && anwesenheit.ton === "fertig" && ohne.length === 0,
  };
}
