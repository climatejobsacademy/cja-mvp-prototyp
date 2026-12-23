import type { ReactNode } from "react";
import { EllipsisVertical, Megaphone, MessageCircle, Share, Volume2 } from "lucide-react";

import { REAKTIONEN } from "@/lib/kohorten-chat";
import { NAV_BEREICHE } from "@/lib/nav-bereiche";
import { PHASEN } from "@/lib/praxisflow-inhalte";
import { LIVE_VORLAUF_MIN } from "@/lib/stundenplan";
import { FEHLVERSUCHE_BIS_LOESUNG } from "@/lib/uebung";

// Hilfe-Seite (SR-103, Geschäftsführung 2026-11-01), überarbeitet 15.12.2026: robust gegen
// Änderungen. Statt Bildern mit Markierungen stehen im Text die echten Symbole der
// Plattform; Screenshots nur bei fünf Fragen (anmelden, stundenplan, praxistag,
// kompetenzen, programm), ohne Markierungen und ohne Namen (verwischt), Dateien in public/hilfe.
//
// Aus dem Code gelesen (ändert sich automatisch mit): die vier Bereiche der Navigation (NAV_BEREICHE),
// die sechs Praxisschritte (PHASEN), die Reaktionen im Chat (REAKTIONEN), „Lösung zeigen“ ab dem
// n-ten Fehlversuch und der Vorlauf zum Live-Raum. Was nur in der Datenbank steht (Bestehensgrenze,
// Versuche, Fragenzahlen), steht hier als Text und ist von Hand zu pflegen.
//
// Pflege: Namen von Knöpfen, Reitern und Bereichen, so wie sie auf der Plattform
// stehen, kommen in <Ui>…</Ui>. Der Test src/lib/hilfe-inhalt.test.ts prüft, dass jeder
// dieser Namen noch irgendwo im Code vorkommt, und dass „Kohorte“ nicht im Text steht
// (für Lernende heißt es „Gruppe“). Beim Umbenennen eines Knopfes schlägt er an.

/** Name aus der Oberfläche (Knopf, Reiter, Bereich); wird vom Test gegen den Code geprüft. */
function Ui({ children }: { children: string }) {
  return <b>{children}</b>;
}

type Icon = (typeof NAV_BEREICHE)[number]["icon"];

/** Kleines Symbol im Text, so wie auf der Plattform. */
function Sym({ icon: Icon, name }: { icon: Icon; name: string }) {
  return (
    <span className="mx-0.5 inline-flex items-center align-[-3px]" role="img" aria-label={name}>
      <Icon className="size-5 text-ink" aria-hidden="true" />
    </span>
  );
}

function Farbe({ klasse, children }: { klasse: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <i aria-hidden="true" className={`inline-block size-3 rounded-[4px] ${klasse}`} />
      {children}
    </span>
  );
}

const REIHENFOLGE = ["", "ersten", "zweiten", "dritten", "vierten", "fünften"];
/** „zweiten“ für 2 usw. */
const ordnung = (n: number) => REIHENFOLGE[n] ?? `${n}.`;

/** Beschreibung je Praxisschritt; ein neuer Schritt in PHASEN ohne Eintrag hier ist ein Typfehler. */
const PHASEN_TEXT: Record<Exclude<(typeof PHASEN)[number]["id"], "reflexion">, ReactNode> = {
  informieren: "Du liest deinen Auftrag und klärst, was gefragt ist. Hast du ihn auf Papier, fotografierst du ihn.",
  planen: "Du schreibst auf, welches Material du brauchst und in welchen Schritten du arbeitest.",
  entscheiden: (
    <>
      Du schickst deinen Plan mit <Ui>Zur Freigabe schicken</Ui> an deine Trainer:in. Nach der Freigabe geht es weiter.
    </>
  ),
  ausfuehren: "Du arbeitest nach deinem Plan.",
  kontrollieren: (
    <>
      Du prüfst deine Arbeit Schritt für Schritt und lädst dein Prüfprotokoll hoch.{" "}
      <b>Schalte erst ein, wenn deine Trainer:in es freigegeben hat und dabei ist.</b>
    </>
  ),
  bewerten: "Du schreibst auf, was deine Messwerte zeigen.",
};

export type HilfeFrage = {
  id: string;
  titel: string;
  antwort: ReactNode;
  /** Screenshot in public/hilfe (ohne Markierungen); breite = Anzeigebreite in px */
  bild?: { datei: string; breite: number; hoehe: number; alt: string };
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
                Gib deine E-Mail-Adresse ein und tippe auf <Ui>Anmeldelink anfordern</Ui>.
              </li>
              <li>Öffne die E-Mail und tippe auf den Link. Fertig, du bist angemeldet.</li>
            </ol>
            <p>
              Du brauchst <b>kein Passwort</b>. Der Link gilt nur kurz und nur einmal. Kommt keine E-Mail an, schau im
              Spam-Ordner nach oder fordere einfach einen neuen Link an.
            </p>
            <p>
              Brauchst du Hilfe? Wir sind für dich da:{" "}
              <a href="mailto:info@climatejobsacademy.com" className="font-semibold text-brand hover:underline">
                info@climatejobsacademy.com
              </a>
            </p>
          </>
        ),
        bild: { datei: "anmelden.jpg", breite: 600, hoehe: 278, alt: "Die Anmeldeseite: rechts das Feld für die E-Mail-Adresse, darunter der grüne Knopf „Anmeldelink anfordern“ und der Link „Probleme beim Anmelden?“" },
      },
      {
        id: "home",
        titel: "Was zeigt mir „Home“?",
        antwort: (
          <>
            <p>
              Home zeigt dir, <b>was heute dran ist</b>: Ganz oben steht das Wichtigste. Steht noch mehr an, siehst du es darunter bei <Ui>Heute außerdem</Ui>.
            </p>
            <p>
              Unter <Ui>Jeden Tag ein bisschen</Ui> übst du freiwillig: Im <Ui>Prüfungstrainer</Ui> beantwortest du Fragen aus
              deinen Lektionen, im <Ui>Sprachtrainer</Ui> lernst du Fachwörter. Danach kommen dein nächster Termin und deine
              Kompetenzen im aktuellen Modul.
            </p>
            <p>
              Die vier Bereiche findest du oben, am Handy unten am Bildschirmrand:{" "}
              {NAV_BEREICHE.map((b, i) => (
                <span key={b.href}>
                  <Sym icon={b.icon} name={b.label} />
                  <b>{b.label}</b>
                  {i < NAV_BEREICHE.length - 2 ? ", " : i === NAV_BEREICHE.length - 2 ? " und " : "."}
                </span>
              ))}
            </p>
          </>
        ),
      },
      {
        id: "handy",
        titel: "Kann ich die Plattform am Handy nutzen?",
        antwort: (
          <>
            <p>Ja. Öffne die Adresse einfach im Browser deines Handys. Die vier Bereiche findest du dort unten.</p>
            <p>
              <b>Tipp:</b> Leg dir die Plattform auf den Startbildschirm.
            </p>
            <ul>
              <li>
                <b>iPhone (Safari):</b> Teilen-Symbol <Sym icon={Share} name="Teilen" /> → „Zum Home-Bildschirm“
              </li>
              <li>
                <b>Android (Chrome):</b> Menü <Sym icon={EllipsisVertical} name="Menü" /> → „Zum Startbildschirm
                hinzufügen“
              </li>
            </ul>
          </>
        ),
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
                <b>Auf Home:</b> Am Tag des Unterrichts steht oben der Knopf <Ui>Zum Live-Unterricht</Ui>.
              </li>
              <li>
                <b>Im Stundenplan:</b> Ab {LIVE_VORLAUF_MIN} Minuten vor Beginn führt dich ein Klick auf den Termin direkt in den
                Live-Raum.
              </li>
              <li>
                <b>In der Lektion:</b> Tippe auf <Ui>Beitreten</Ui>.
              </li>
            </ul>
            <p>Der Live-Raum öffnet sich in einem neuen Fenster. Am besten mit Kopfhörern und einige Minuten vor Beginn.</p>
          </>
        ),
      },
      {
        id: "stundenplan",
        titel: "Wie lese ich meinen Stundenplan?",
        antwort: (
          <>
            <ul>
              <li>
                Wechsle zwischen <b>Tag, Woche und Monat</b>. Mit den Pfeilen blätterst du vor und zurück.
              </li>
              <li>Ein Klick auf einen Termin öffnet die Lektion.</li>
              <li>
                Aufgaben <b>ohne feste Uhrzeit</b> stehen in den Zeilen <Ui>Start</Ui> und <Ui>Flexibel</Ui>: oben
                der <Ui>Sprachtrainer</Ui> mit den Wörtern des Tages, unten <Ui>Wissen festigen</Ui>. Die machst du, wann es dir
                passt.
              </li>
            </ul>
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-[16px]">
              <Farbe klasse="bg-brand">Lila = Live-Unterricht (online)</Farbe>
              <Farbe klasse="bg-praxis">Orange = Praxis (vor Ort)</Farbe>
              <Farbe klasse="bg-self">Grün = Selbstlernen</Farbe>
            </p>
          </>
        ),
        bild: { datei: "stundenplan.jpg", breite: 640, hoehe: 425, alt: "Die Wochenansicht des Stundenplans am Vormittag: oben die Zeile „Start“ mit dem Sprachtrainer, darunter Live-Termine in Lila und Praxistage in Orange im Zeitraster" },
      },
      {
        id: "praxistag",
        titel: "Was ist an einem Praxistag?",
        antwort: (
          <>
            <p>
              An Praxistagen arbeitest du <b>vor Ort in der Werkstatt</b>. Sie sind im Stundenplan <b>orange</b>. Im Termin
              stehen Uhrzeit, Ort und die Aufgabe.
            </p>
            <p>Dein Auftrag führt dich durch {PHASEN.length === 6 ? "sechs" : PHASEN.length} Schritte, in dieser Reihenfolge:</p>
            <ol>
              {PHASEN.map((p) => (
                <li key={p.id}>
                  <b>{p.name}:</b> {PHASEN_TEXT[p.id as keyof typeof PHASEN_TEXT]}
                </li>
              ))}
            </ol>
            <p>Bei manchen Aufträgen misst du nichts. Dann gibt es auch kein Prüfprotokoll.</p>
            <p>
              Danach folgt die <Ui>Reflexion</Ui>. Du und eine Person aus deiner Gruppe könnt deine Arbeit einschätzen, das
              ist freiwillig. Zum Schluss schätzt deine Trainer:in sie ein. Ist alles Wichtige erfüllt und schließt du den
              Auftrag ab, zählt er für deine Kompetenzen.
            </p>
            <p>
              Unten unter <Ui>Unterlagen</Ui> findest du deinen Auftrag, Hilfen, Pläne und dein Prüfprotokoll. Fertige
              Schritte kannst du wieder ansehen: am Handy über <Ui>Alle Phasen</Ui>, am Laptop links.
            </p>
            <p>
              An einem <b>Labortag</b> gibt es diese Schritte nicht. Dort findest du nur die Unterlagen.
            </p>
          </>
        ),
        bild: { datei: "praxistag.jpg", breite: 380, hoehe: 682, alt: "Ein Praxisauftrag am Handy: oben der Balken mit „4 von 6“, darunter „Arbeite nach deinem Plan“ mit drei Arbeitsschritten, Zeichnung und Material. Unten der Knopf „Meine Arbeit ist fertig“, darunter „Unterlagen“ und „Alle Phasen“" },
      },
      {
        id: "wissen-festigen",
        titel: "Was bedeutet „Wissen festigen“?",
        antwort: (
          <>
            <p>
              Zu jedem Live-Unterricht gehört eine Selbstlern-Lektion <Ui>Wissen festigen</Ui>. Du findest sie im
              Stundenplan unten am Tag und auf der Seite zum Live-Unterricht.
            </p>
            <p>
              Unter <Ui>Zum Vorbereiten</Ui> gibt es bis zu drei Bereiche. Sie sind freiwillig. Wir empfehlen sie dir vor dem
              Test, und du wählst selbst, womit du anfängst:
            </p>
            <ul>
              <li>
                <Ui>Lesen</Ui>: das Skript zum Thema als PDF, zum Ansehen, Herunterladen und Ausdrucken.
              </li>
              <li>
                <Ui>Ansehen</Ui>: kurze Videos zum Thema.
              </li>
              <li>
                <Ui>Üben</Ui>: Übungen und der Wissens-Check.
              </li>
            </ul>
            <p>
              Ein Video oder eine Übung passt gerade nicht? Mit <Ui>Überspringen</Ui> kommst du zum nächsten Inhalt, mit{" "}
              <Ui>Direkt zum Test</Ui> zum Abschlusstest.
            </p>
            <p>
              Pflicht ist nur der <Ui>Abschlusstest</Ui>. Du kannst ihn jederzeit starten. Wenn du ihn bestehst, ist die Lektion
              geschafft. Bis dahin steht im Stundenplan <Ui>Weiterlernen</Ui>, sobald du die Lektion einmal geöffnet hast. Nach
              dem Test findest du Skript, Videos und Übungen unter <Ui>Zum Wiederholen</Ui>.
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
                Hat es nicht geklappt, zeigt dir die Lektion unter <Ui>Hier gezielt weiterüben</Ui>, welche Themen du
                schon kannst und wo du noch üben kannst, mit passenden Videos und Übungen.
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
              Unter <Ui>Üben</Ui> findest du Übungen zum Thema, zum Beispiel Teile in einem Bild beschriften, Fehler in
              einem Schaltplan finden, Schritte in die richtige Reihenfolge bringen oder Lücken füllen.
            </p>
            <ul>
              <li>
                Nach jeder Antwort siehst du sofort, ob sie stimmt. Ab dem {ordnung(FEHLVERSUCHE_BIS_LOESUNG)} Fehlversuch kannst du dir die Lösung
                zeigen lassen.
              </li>
              <li>
                Der <Ui>Wissens-Check</Ui> hat 5 Fragen wie im Abschlusstest, mit Erklärung nach jeder Antwort. Er ist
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
              In <b>Fachsprache</b> lernst du in etwa 15 Minuten die wichtigsten Fachwörter zum Thema des Tages: mit Bild,
              Erklärung und Beispielsatz.
            </p>
            <ul>
              <li>
                Mit dem Lautsprecher-Symbol <Sym icon={Volume2} name="Vorlesen" /> hörst du, wie man das Wort ausspricht.
              </li>
              <li>Danach folgen ein kurzes Quiz und Übungen mit Sätzen.</li>
              <li>
                Den <Ui>Sprachtrainer</Ui> öffnest du auf Home, im Stundenplan oder über ein gepunktetes Wort in der Lektion.
                Dort findest du die Wörter nach <Ui>Heute</Ui>,{" "}
                <Ui>Diese Woche</Ui> und <Ui>Modul</Ui>.
              </li>
              <li>
                Im <Ui>Prüfungstrainer</Ui> auf Home übst du jeden Tag Prüfungsfragen aus deinen Lektionen.
              </li>
            </ul>
          </>
        ),
      },
      {
        id: "fachwoerter",
        titel: "Was bedeuten die gepunkteten Wörter?",
        antwort: (
          <>
            <p>
              Manche Wörter sind <b>grün gepunktet unterstrichen</b>, zum Beispiel in Lektionen, Übungen, im Wissens-Check, bei
              den Kompetenzen, im Chat und hier in der Hilfe. Das sind Fachwörter aus dem Sprachtrainer.
            </p>
            <ul>
              <li>
                <b>Tippe oder klicke</b> auf so ein Wort. Direkt darunter klappt die Erklärung auf, mit einem Beispielsatz und,
                wenn es eines gibt, einem Bild.
              </li>
              <li>
                Mit <Ui>Im Sprachtrainer wiederholen</Ui> springst du direkt zu den Wörtern zum Üben.
              </li>
              <li>Zum Schließen tippst du noch einmal auf das Wort oder auf das X. Am Laptop geht auch die Esc-Taste.</li>
            </ul>
            <p>
              In einem Text ist jedes Wort nur beim ersten Mal unterstrichen. Im Abschlusstest ist nichts unterstrichen. Das
              Nachschlagen ändert nichts an deinem Ergebnis.
            </p>
          </>
        ),
      },
      {
        id: "unterlagen",
        titel: "Wo finde ich die Unterlagen?",
        antwort: (
          <ul>
            <li>
              <b>Zur Selbstlern-Lektion:</b> Öffne die Lektion, zum Beispiel aus dem Stundenplan. Unter <Ui>Lesen</Ui>{" "}
              findest du das Skript. Du kannst es ansehen, herunterladen und ausdrucken.
            </li>
            <li>
              <b>Zum Live-Unterricht:</b> Unterlagen aus dem Unterricht, zum Beispiel Tafelbilder, stellt deine Trainer:in
              nach der Sitzung bereit. Am selben Tag findest du sie auf Home, danach auf der Seite zum Live-Unterricht.
            </li>
          </ul>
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
              Eine <b>Kompetenz</b> ist etwas, das du am Ende sicher kannst, z. B. „Fünf Sicherheitsregeln anwenden“. Jede
              Kompetenz besteht aus mehreren <b>Kompetenzschritten</b>.
            </p>
            <p>
              Der Ring zeigt, wie weit du bist. Auch angefangene Kompetenzschritte zählen schon zum Teil. Ganz erreicht ist
              ein Kompetenzschritt, wenn
            </p>
            <ul>
              <li>
                deine Teilnahme am Live-Unterricht bestätigt ist <b>und</b> du die Selbstlern-Lektion dazu geschafft hast
                (mit Abschlusstest: Test bestanden) oder
              </li>
              <li>deine Trainer:in eine Praxisaufgabe bestätigt hat.</li>
            </ul>
            <p>
              Tippe auf eine Kompetenz: Unter <Ui>Hier lernst du das</Ui> siehst du, in welchen Lektionen und
              Praxisaufgaben du sie übst.
            </p>
          </>
        ),
        bild: { datei: "kompetenzen.jpg", breite: 380, hoehe: 630, alt: "Eine Kompetenz geöffnet: oben der Ring mit 27 Prozent und „1 von 5 Kompetenzschritten erreicht“, darunter die Kompetenzschritte. Bei einem Schritt stehen unter „Hier lernst du das“ die passenden Lektionen" },
      },
      {
        id: "programm",
        titel: "Wo sehe ich mein Programm und meine Module?",
        antwort: (
          <>
            <p>
              Unter <Ui>Programm</Ui> siehst du deinen ganzen Weg durch die Ausbildung.
            </p>
            <ul>
              <li>
                Hast du diese Woche Termine, stehen sie oben unter <Ui>Diese Woche</Ui>. Tippe auf eine Lektion, dann öffnet sie
                sich direkt.
              </li>
              <li>
                <Ui>Hier bist du</Ui> zeigt dein aktuelles Modul, darunter wie viele Kompetenzschritte und Lerntage du
                im Modul schon erledigt hast.
              </li>
              <li>Ein Klick auf ein Modul öffnet seine Inhalte, Woche für Woche mit allen Lektionen.</li>
              <li>
                Module ohne Termine auf der Plattform, die schon vorbei sind, stehen als <Ui>Ohne Plattform-Termine</Ui>.
              </li>
            </ul>
          </>
        ),
        bild: { datei: "programm.jpg", breite: 520, hoehe: 769, alt: "Die Seite Programm: oben „Diese Woche“ mit den Lektionen, darunter der Fortschritt über alle Module und der Weg mit dem aktuellen Modul „Hier bist du“" },
      },
      {
        id: "gruppe",
        titel: "Wer ist in meiner Gruppe und wer sind meine Ansprechpersonen?",
        antwort: (
          <p>
            Ganz unten auf der Seite <Ui>Programm</Ui> siehst du in der Karte <Ui>Deine Gruppe</Ui>, mit wem du lernst, und
            deine Trainer:innen als Ansprechpersonen.
          </p>
        ),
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
              Oben rechts neben deinem Profil öffnest du mit <Sym icon={MessageCircle} name="Sprechblase" /> <Ui>Chat</Ui> den{" "}
              <b>Chat deiner Gruppe</b>. Eine Zahl zeigt neue Nachrichten. Ein Megafon{" "}
              <Sym icon={Megaphone} name="Megafon" /> zeigt eine neue Ankündigung.
            </p>
            <ul>
              <li>
                <Ui>Ankündigungen</Ui>: Hier schreiben deine Trainer:innen und die Academy for Climate Jobs. Du liest mit.
              </li>
              <li>
                <Ui>Treffpunkt</Ui>: Hier tauschst du dich mit deiner Gruppe aus.
              </li>
            </ul>
            <p>
              Unter jeder Nachricht kannst du mit{" "}
              {REAKTIONEN.map((r, i) => (
                <span key={r.art}>
                  <b>{r.text}</b>
                  {i < REAKTIONEN.length - 2 ? ", " : i === REAKTIONEN.length - 2 ? " oder " : ""}
                </span>
              ))}{" "}
              reagieren. Alle sehen
              nur, wie oft reagiert wurde, nicht von wem. Im Treffpunkt kannst du auf eine Nachricht <b>antworten</b>.
              Wichtiges heften deine Trainer:innen oben im Kanal an.
            </p>
            <p>
              Bitte beachte die <Ui>Chat-Regeln</Ui> (Link unten im Chat-Fenster).
            </p>
          </>
        ),
      },
      {
        id: "profil",
        titel: "Wo ändere ich mein Profil oder melde mich ab?",
        antwort: (
          <p>
            Tippe oben rechts auf dein Bild oder deine Initialen. Dort siehst du dein Programm und deine Gruppe, kannst
            dein Profil bearbeiten (z. B. ein Foto hochladen) und dich abmelden. Hier findest du auch diese Hilfe.
          </p>
        ),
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
