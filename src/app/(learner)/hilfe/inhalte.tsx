import type { ReactNode } from "react";

// Hilfe-Seite (SR-103, Geschäftsführung 2026-11-01): dieselben Fragen und Antworten wie
// die Kurzanleitung (Quelle docs/ux/hilfe/ im Branch demo). Die Frage zum
// Fragen-Thread ist entfallen (Thread auf Production aus, 30.11.2026). Bilder in public/hilfe, mit den
// Markierungen aus der Anleitung; die Zahl im Text zeigt auf die Markierung.

/** Nummer im Text, passend zur Markierung im Bild. */
function Nr({ children }: { children: ReactNode }) {
  return (
    <span className="mx-0.5 inline-flex size-[18px] items-center justify-center rounded-full bg-lime align-[1px] text-[11px] font-bold text-on-lime">
      {children}
    </span>
  );
}

export type HilfeFrage = {
  id: string;
  titel: string;
  antwort: ReactNode;
  /** Bild in public/hilfe; breite = Anzeigebreite in px */
  bild?: { datei: string; breite: number; hoehe: number };
};

export type HilfeGruppe = { titel: string; fragen: HilfeFrage[] };

export const HILFE: HilfeGruppe[] = [
  {
    titel: "Loslegen",
    fragen: [
      {
        id: "anmelden",
        titel: "Wie melde ich mich an?",
        antwort: (
          <>
            <ol>
              <li>
                Öffne <b>learn.climatejobsacademy.com</b>.
              </li>
              <li>
                Gib deine E-Mail-Adresse ein und tippe auf <b>Anmeldelink anfordern</b> <Nr>1</Nr>.
              </li>
              <li>Öffne die E-Mail und tippe auf den Link. Fertig, du bist angemeldet.</li>
            </ol>
            <p>
              Du brauchst <b>kein Passwort</b>. Der Link gilt nur kurz und nur einmal. Kommt keine E-Mail an, schau im
              Spam-Ordner nach oder fordere einfach einen neuen Link an.
            </p>
          </>
        ),
        bild: { datei: "frage-01.jpg", breite: 418, hoehe: 279 },
      },
      {
        id: "home",
        titel: "Was zeigt mir „Home“?",
        antwort: (
          <>
            <p>
              Home zeigt dir, <b>was heute dran ist</b>.
            </p>
            <ul>
              <li>
                <Nr>1</Nr> Die große Karte: dein nächster Termin oder deine Aufgabe für heute, mit dem passenden Knopf,
                z. B. <b>Zum Live-Unterricht</b>. Ist heute frei, steht hier, wann es weitergeht.
              </li>
              <li>
                <Nr>2</Nr> Deine Kompetenzen im aktuellen Modul und wie weit du bist.
              </li>
            </ul>
            <p>
              Oben findest du die vier Bereiche <b>Home, Stundenplan, Kompetenzen, Programm</b>. Am Handy stehen sie
              unten am Bildschirmrand.
            </p>
          </>
        ),
        bild: { datei: "frage-02.jpg", breite: 608, hoehe: 532 },
      },
      {
        id: "handy",
        titel: "Kann ich die Plattform am Handy nutzen?",
        antwort: (
          <>
            <p>
              Ja. Öffne die Adresse einfach im Browser deines Handys. Die vier Bereiche findest du dort <b>unten</b>{" "}
              <Nr>1</Nr>.
            </p>
            <p>
              <b>Tipp:</b> Leg dir die Plattform auf den Startbildschirm.
            </p>
            <ul>
              <li>
                <b>iPhone (Safari):</b> Teilen-Symbol → „Zum Home-Bildschirm“
              </li>
              <li>
                <b>Android (Chrome):</b> Menü ⋮ → „Zum Startbildschirm hinzufügen“
              </li>
            </ul>
          </>
        ),
        bild: { datei: "frage-03.jpg", breite: 258, hoehe: 560 },
      },
    ],
  },
  {
    titel: "Lernen",
    fragen: [
      {
        id: "live",
        titel: "Wie trete ich dem Live-Unterricht bei?",
        antwort: (
          <>
            <p>Der Live-Unterricht findet online statt. So kommst du hinein:</p>
            <ul>
              <li>
                <b>Auf Home:</b> Am Tag des Unterrichts zeigt die große Karte <b>Zum Live-Unterricht</b>.
              </li>
              <li>
                <b>Im Stundenplan:</b> Ab 15 Minuten vor Beginn führt dich ein Klick auf den Termin direkt in den
                Live-Raum.
              </li>
              <li>
                <b>In der Lektion:</b> Tippe auf <b>Beitreten</b> <Nr>1</Nr>.
              </li>
            </ul>
            <p>Der Live-Raum öffnet sich in einem neuen Fenster. Am besten mit Kopfhörern und einige Minuten vor Beginn.</p>
          </>
        ),
        bild: { datei: "frage-04.jpg", breite: 547, hoehe: 173 },
      },
      {
        id: "stundenplan",
        titel: "Wie lese ich meinen Stundenplan?",
        antwort: (
          <>
            <ul>
              <li>
                <Nr>1</Nr> Wechsle zwischen <b>Tag, Woche und Monat</b>. Mit den Pfeilen blätterst du vor und zurück.
              </li>
              <li>
                <Nr>2</Nr> Ein Klick auf einen Termin öffnet die Lektion.
              </li>
              <li>
                <Nr>3</Nr> Oben unter <b>Flexibel</b> stehen Aufgaben ohne feste Uhrzeit: die <b>Wörter des Tages</b> und{" "}
                <b>Wissen festigen</b>. Die machst du, wann es dir passt.
              </li>
            </ul>
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <Farbe klasse="bg-brand">Lila = Live-Unterricht (online)</Farbe>
              <Farbe klasse="bg-praxis">Orange = Praxis (vor Ort)</Farbe>
              <Farbe klasse="bg-self">Grün = Selbstlernen</Farbe>
            </p>
          </>
        ),
        bild: { datei: "frage-05.jpg", breite: 608, hoehe: 425 },
      },
      {
        id: "praxistag",
        titel: "Was ist an einem Praxistag?",
        antwort: (
          <>
            <p>
              An Praxistagen arbeitest du <b>vor Ort in der Werkstatt</b>. Sie sind im Stundenplan{" "}
              <b>orange</b>.
            </p>
            <p>
              Im Termin <Nr>1</Nr> stehen Uhrzeit, Ort, die Aufgabe und wer dich begleitet. Tippe auf den Tag, dann
              siehst du alles in der Tagesansicht. Was du in der Praxis gezeigt hast, bestätigt deine Trainer:in. Dann
              zählt es zu deinen Kompetenzen.
            </p>
          </>
        ),
        bild: { datei: "frage-06.jpg", breite: 547, hoehe: 326 },
      },
      {
        id: "wissen-festigen",
        titel: "Was bedeutet „Wissen festigen“?",
        antwort: (
          <>
            <p>
              Zu jedem Live-Unterricht gehört eine Selbstlern-Lektion <b>Wissen festigen</b>. Du findest sie im
              Stundenplan unter <b>Flexibel</b> und auf der Seite zum Live-Unterricht in der Karte <b>Wissen festigen</b>.
            </p>
            <p>Die Lektion hat bis zu drei Bereiche. Du wählst selbst, womit du anfängst:</p>
            <ul>
              <li>
                <b>Lesen:</b> das Skript zum Thema als PDF, zum Ansehen, Herunterladen und Ausdrucken.
              </li>
              <li>
                <b>Ansehen:</b> kurze Videos zum Thema.
              </li>
              <li>
                <b>Üben:</b> Übungen und der Wissens-Check.
              </li>
            </ul>
            <p>
              Am Ende steht der <b>Abschlusstest</b>. Wenn du ihn bestehst, ist die Lektion geschafft. Bis dahin steht im
              Stundenplan <b>Weiterlernen</b>, sobald du die Lektion einmal geöffnet hast.
            </p>
          </>
        ),
      },
      {
        id: "abschlusstest",
        titel: "Wie funktioniert der Abschlusstest?",
        antwort: (
          <>
            <p>
              Der Abschlusstest hat meist 10 Fragen zum Thema der Lektion. Du bestehst ihn, wenn du mindestens 7 von 10
              Fragen richtig beantwortest.
            </p>
            <ul>
              <li>Du hast 3 Versuche. Bei jedem Versuch werden die Fragen neu gemischt.</li>
              <li>
                Hat es nicht geklappt, zeigt dir die Lektion unter <b>Hier gezielt weiterüben</b>, welche Themen du schon
                kannst und wo du noch üben kannst, mit passenden Videos und Übungen.
              </li>
              <li>Mit dem bestandenen Test und deiner Teilnahme am Live-Unterricht wächst deine Kompetenz.</li>
              <li>
                Nach 3 Versuchen ohne Bestehen zählt die Lektion nicht für deine Kompetenz. Du kannst dann die richtigen
                Antworten mit Erklärung ansehen und mit den Videos und Übungen weiterüben.
              </li>
            </ul>
          </>
        ),
      },
      {
        id: "ueben",
        titel: "Was sind Übungen und der Wissens-Check?",
        antwort: (
          <>
            <p>
              Unter <b>Üben</b> findest du Übungen zum Thema, zum Beispiel Teile in einem Bild beschriften, Fehler in
              einem Schaltplan finden, Schritte in die richtige Reihenfolge bringen oder Lücken füllen.
            </p>
            <ul>
              <li>
                Nach jeder Antwort siehst du sofort, ob sie stimmt. Ab dem zweiten Fehlversuch kannst du dir die Lösung
                zeigen lassen.
              </li>
              <li>
                Der <b>Wissens-Check</b> hat 5 Fragen wie im Abschlusstest, mit Erklärung nach jeder Antwort. Er ist
                eine gute Probe vor dem Test und zählt nicht für das Ergebnis.
              </li>
            </ul>
          </>
        ),
      },
      {
        id: "fachsprache",
        titel: "Was ist „Fachsprache“?",
        antwort: (
          <>
            <p>
              In <b>Fachsprache</b> lernst du in etwa 15 Minuten die wichtigsten Fachwörter zum Thema des Tages: mit
              Bild, Erklärung und Beispielsatz.
            </p>
            <ul>
              <li>
                Mit dem Lautsprecher-Symbol <Nr>1</Nr> hörst du, wie man das Wort ausspricht.
              </li>
              <li>Danach folgen ein kurzes Quiz und Übungen mit Sätzen.</li>
              <li>
                Mit dem runden grünen Knopf unten rechts öffnest du den <b>Sprachtrainer</b> mit allen Wörtern deines
                Moduls. Die Zahl am Knopf zeigt, wie viele Wörter von heute noch offen sind.
              </li>
            </ul>
          </>
        ),
        bild: { datei: "frage-08.jpg", breite: 471, hoehe: 412 },
      },
      {
        id: "unterlagen",
        titel: "Wo finde ich die Unterlagen?",
        antwort: (
          <>
            <ul>
              <li>
                <b>Zur Selbstlern-Lektion:</b> Öffne die Lektion, zum Beispiel aus dem Stundenplan. Unter <b>Lesen</b>{" "}
                findest du das Skript. Du kannst es ansehen, herunterladen und ausdrucken.
              </li>
              <li>
                <b>Zum Live-Unterricht:</b> Unterlagen aus dem Unterricht, zum Beispiel Tafelbilder, stellt deine
                Trainer:in nach der Sitzung bereit. Du findest sie auf der Startseite über den Knopf <b>Unterlagen</b> und
                auf der Seite zum Live-Unterricht.
              </li>
            </ul>
          </>
        ),
      },
    ],
  },
  {
    titel: "Fortschritt und Programm",
    fragen: [
      {
        id: "kompetenzen",
        titel: "Was sind Kompetenzen und wie wächst mein Fortschritt?",
        antwort: (
          <>
            <p>
              Eine <b>Kompetenz</b> ist etwas, das du am Ende sicher kannst, z. B. „Fünf Sicherheitsregeln anwenden“.
              Jede Kompetenz besteht aus mehreren <b>Kompetenzschritten</b>.
            </p>
            <p>
              Der Ring <Nr>1</Nr> zeigt, wie viele Kompetenzschritte du schon erreicht hast. Ein Kompetenzschritt zählt, wenn
            </p>
            <ul>
              <li>
                deine Teilnahme am Live-Unterricht bestätigt ist <b>und</b> du die Selbstlern-Lektion dazu geschafft hast
                (mit Abschlusstest: Test bestanden) oder
              </li>
              <li>deine Trainer:in eine Praxisaufgabe bestätigt hat.</li>
            </ul>
            <p>
              Tippe auf eine Kompetenz: Unter <b>Hier lernst du das</b> <Nr>2</Nr> siehst du, in welchen Lektionen und
              Praxisaufgaben du sie übst.
            </p>
          </>
        ),
        bild: { datei: "frage-11.jpg", breite: 471, hoehe: 371 },
      },
      {
        id: "programm",
        titel: "Wo sehe ich mein Programm und meine Module?",
        antwort: (
          <>
            <p>
              Unter <b>Programm</b> siehst du deinen ganzen Weg durch die Ausbildung.
            </p>
            <ul>
              <li>
                <Nr>1</Nr> <b>Hier bist du</b> zeigt dein aktuelles Modul.
              </li>
              <li>
                <Nr>2</Nr> Darunter: wie viele Kompetenzschritte und Lerntage du im Modul schon erledigt hast.
              </li>
              <li>Ein Klick auf ein Modul öffnet seine Inhalte, Woche für Woche mit allen Lektionen.</li>
            </ul>
          </>
        ),
        bild: { datei: "frage-12.jpg", breite: 608, hoehe: 324 },
      },
      {
        id: "kohorte",
        titel: "Wer ist in meiner Kohorte und wer sind meine Ansprechpersonen?",
        antwort: (
          <p>
            Ganz unten auf der Seite <b>Programm</b> siehst du deine <b>Kohorte</b>, also die Gruppe, mit der du lernst{" "}
            <Nr>1</Nr>, und deine <b>Ansprechpersonen</b> <Nr>2</Nr>, zum Beispiel deine Trainer:innen.
          </p>
        ),
        bild: { datei: "frage-13.jpg", breite: 608, hoehe: 152 },
      },
    ],
  },
  {
    titel: "Austausch und Hilfe",
    fragen: [
      {
        id: "chat",
        titel: "Wie funktioniert der Chat?",
        antwort: (
          <>
            <p>
              Über den runden lila Knopf unten rechts öffnest du den <b>Chat deiner Kohorte</b>. Eine Zahl am Knopf zeigt
              neue Nachrichten.
            </p>
            <ul>
              <li>
                <b>Ankündigungen:</b> Hier schreiben deine Trainer:innen und die Academy for Climate Jobs. Du liest mit.
              </li>
              <li>
                <b>Treffpunkt:</b> Hier tauschst du dich mit deiner Kohorte aus.
              </li>
            </ul>
            <p>
              Unter jeder Nachricht kannst du mit <b>👍</b>, <b>Danke</b> oder <b>Ich auch</b> reagieren. Alle sehen nur, wie
              oft reagiert wurde, nicht von wem. Im Treffpunkt kannst du auf eine Nachricht <b>antworten</b>. Wichtiges heften
              deine Trainer:innen oben im Kanal an.
            </p>
            <p>
              Bitte beachte die <b>Chat-Regeln</b> (Link unten im Chat-Fenster).
            </p>
          </>
        ),
        bild: { datei: "frage-14.jpg", breite: 350, hoehe: 242 },
      },
      {
        id: "profil",
        titel: "Wo ändere ich mein Profil oder melde mich ab?",
        antwort: (
          <p>
            Tippe oben rechts auf dein Bild oder deine Initialen. Dort siehst du dein Programm und deine Kohorte, kannst
            dein <b>Profil bearbeiten</b> <Nr>1</Nr> (z. B. ein Foto hochladen) und dich <b>abmelden</b> <Nr>2</Nr>.
            Hier findest du auch diese Hilfe.
          </p>
        ),
        bild: { datei: "frage-15.jpg", breite: 304, hoehe: 358 },
      },
      {
        id: "kontakt",
        titel: "Wer hilft mir, wenn etwas nicht klappt?",
        antwort: (
          <>
            <p>
              Melde dich bei <b>Malte</b>:{" "}
              <a href="mailto:m.schmiedinghoff@climatejobsacademy.com" className="font-semibold text-brand hover:underline">
                m.schmiedinghoff@climatejobsacademy.com
              </a>
            </p>
            <p>
              Fragen zum Inhalt einer Lektion stellst du am besten im <b>Live-Unterricht</b> oder im <b>Chat</b>.
            </p>
            <p>
              <b>Seite leer oder etwas fehlt?</b> Lade die Seite einmal neu. Hilft das nicht, melde dich ab und wieder an.
            </p>
          </>
        ),
      },
    ],
  },
];

function Farbe({ klasse, children }: { klasse: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <i aria-hidden="true" className={`inline-block size-3 rounded-[4px] ${klasse}`} />
      {children}
    </span>
  );
}
