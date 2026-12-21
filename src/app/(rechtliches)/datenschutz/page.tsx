export const metadata = { title: "Datenschutzerklärung" };

export default function DatenschutzPage() {
  // SR-60 (Pflichtseite). Abschnitte „Fragen und Antworten zu Lektionen“
  // (SR-74, SR-75) und „Lernmaterialien und externe Links“ (SR-68) ergänzt
  // 2026-10-08; Abschnitt „Profilfotos“ (SR-77, SR-78) und Rufname ergänzt
  // 2026-10-13; Abschnitt „Kohortenansicht“ (SR-30), Sichtbarkeit der Fotos
  // und Beiträge, Löschweg 2026-10-14 (Entwurf, Datum „Stand“ setzt Produkt-Lead beim
  // Merge). Abschnitt „Kohorten-Chat“ (SR-83) und Speicherdauer der
  // Chat-Nachrichten 2026-10-16 (Entwurf, Prüfung Geschäftsführung auf Staging; Datum
  // „Stand“ beim Merge setzen). Eigene Formulierung, nicht rechtlich geprüft;
  // offene Punkte damals in docs/archiv/datenschutz-offene-punkte.md.
  // Ergänzungen für den Start 02.11. am 2026-10-18 (Geschäftsführung mit Claude, SR folgt):
  // Chat genauer, Fragen-Thread an Live-Lektionen, Fachsprache-Übungen mit
  // Vorlesen, Anwesenheit und Kompetenzfortschritt, Trainer-Bereich,
  // Anonymisieren beim Löschen eines Kontos. Datum „Stand“ im Release setzen.
  // Entwurf 2026-11-09 für den Praxisflow (SR-64, SR-65, SR-88 bis SR-92,
  // SR-03; Fakten in docs/verarbeitungsverzeichnis.md, Tätigkeit 3a):
  // Abschnitt „Praxisaufträge“, „Uploads“ neu, Hinweise zu Protokollen,
  // automatischer Anrechnung und Speicherdauer. Nicht rechtlich geprüft.
  // 2026-11-30 (Produkt-Lead): Abschnitt „Fragen und Antworten zu Lektionen“
  // entfernt; der Fragen-Thread ist auf Production aus (FRAGEN_THREAD, SR-74),
  // gespeicherte Beiträge auf Production gelöscht.
  // 2026-12-02 (SR-84, ergänzt 02.12.2026): Fachsprache-Übungen auch als
  // Wortkarten (Warm-up, 0076); „erledigt“ wie bisher, einzelne Karten nicht.
  // 2026-12-03 (SR-100, SR-105, Entwurf Produkt-Lead mit Claude, nicht
  // rechtlich geprüft): Abschnitt „Prüfungsfragen“, automatische Wertung im
  // Abschnitt zur automatisierten Entscheidung, Speicherdauer der Antworten.
  // 2026-12-03 (SR-106, Entwurf Produkt-Lead mit Claude, nicht rechtlich
  // geprüft): Kohorten-Chat um Reaktionen, Antworten und Anheften ergänzt.
  // 2026-12-08 (Lektionslayout, 0085, Entwurf Produkt-Lead mit Claude, nicht
  // rechtlich geprüft): geöffnete Lernmaterialien und Videos je Lektion.
  // 2026-12-10 (Evaluation Modul IV, 0090, Entwurf Produkt-Lead mit Claude,
  // nicht rechtlich geprüft): Sprachtrainer geöffnet, Empfehlung geklickt.
  // 2026-12-14 (Vokabelklick B2, 0092, Entwurf Produkt-Lead mit Claude, nicht
  // rechtlich geprüft): Fachwort geöffnet (welches Wort und wo).
  // 2026-12-16 (Prüfungstrainer, 0103, SR-118, Entwurf Produkt-Lead mit Claude,
  // nicht rechtlich geprüft): Einstieg in den Prüfungstrainer.
  // 2026-12-16 (Trainer-Bereich, 0098/0099, SR-81/SR-117, Entwurf Produkt-Lead
  // mit Claude, nicht rechtlich geprüft): Notiz zur Anwesenheit, Kennzahlen
  // zum Selbstlernen für Trainer:innen; Prüfungsfragen-Satz angepasst.
  // 2026-12-16 (Prüfungstrainer, 0102, SR-118, Entwurf Produkt-Lead mit
  // Claude, nicht rechtlich geprüft): Antworten und Runden im Prüfungstrainer.
  // 2026-12-17 (Freigaben im Trainer-Bereich, 0104/0105, SR-65/SR-67/SR-88/
  // SR-89, Entwurf Produkt-Lead mit Claude, nicht rechtlich geprüft): Freigabe
  // und Einschätzung im Trainer-Bereich statt Codewort; was Trainer:innen des
  // Praxistags sehen; Anfragen und Entscheidungen mit Person und Zeitpunkt;
  // „Nicht freigeben“ mit optionalem Kommentar (0106, SR-119).
  return (
    <main className="prose mx-auto px-4 py-12">
      <h1>Datenschutzerklärung</h1>

      <h2>Allgemeine Hinweise</h2>
      <p>
        Diese Datenschutzerklärung erläutert, welche personenbezogenen Daten
        auf der Lernplattform{" "}
        <a href="https://learn.climatejobsacademy.com/">
          https://learn.climatejobsacademy.com/
        </a>{" "}
        verarbeitet werden, zu welchem Zweck und auf welcher Rechtsgrundlage.
        Personenbezogene Daten sind alle Daten, mit denen Sie persönlich
        identifiziert werden können.
      </p>

      <h2>Verantwortliche Stelle</h2>
      <p>
        Akademie für Klimajobs UG (haftungsbeschränkt), Kochstraße 42, 04275
        Leipzig, vertreten durch die Geschäftsführerin Anna Sauter-Getschmann.
        E-Mail:{" "}
        <a href="mailto:info@climatejobsacademy.com">info@climatejobsacademy.com</a>.
        Bei Fragen zum Datenschutz erreichen Sie uns unter dieser Adresse. Eine
        oder ein Datenschutzbeauftragter ist nicht benannt, da die
        gesetzlichen Voraussetzungen dafür (§ 38 BDSG) nicht vorliegen.
      </p>

      <h2>Account und Authentifizierung</h2>
      <p>
        Für die Nutzung der Plattform wird ein Nutzerkonto benötigt. Konten
        werden ausschließlich durch das zuständige Personal der Akademie für
        Klimajobs angelegt, eine Selbstregistrierung ist nicht möglich. Zur
        Anmeldung versenden wir einen Einmallink (Magic Link) an Ihre
        hinterlegte E-Mail-Adresse. Es wird kein Passwort gespeichert.
        Verarbeitet werden E-Mail-Adresse, Name, Rufname, Benutzername, zugeordnete Rolle
        und Organisation, Zeitpunkte der Anmeldung sowie, soweit erfasst,
        Geburtsdatum, Geschlecht (die Angabe „keine Angabe“ ist möglich),
        Vorerfahrung und Sprache. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
      </p>

      <h2>Partnerorganisation (Bildungsträger)</h2>
      <p>
        Sie nehmen an der Qualifizierung über eine Partnerorganisation teil, in
        der Regel einen Bildungsträger. Ihren Namen und Ihre E-Mail-Adresse
        erhalten wir von dieser Partnerorganisation, um Ihr Nutzerkonto
        anzulegen. Wir geben Ihre Anwesenheit und Ihren Lernfortschritt an die
        Partnerorganisation weiter, damit sie die Qualifizierung begleiten und,
        soweit nötig, gegenüber Fördergebern nachweisen kann. Auf der Plattform
        selbst hat die Partnerorganisation keinen Zugriff auf diese Daten.
        Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO, soweit förderrechtlich
        vorgeschrieben Art. 6 Abs. 1 lit. c DSGVO.
      </p>

      <h2>Lernfortschritt und Nachweise</h2>
      <p>
        Die Plattform erfasst abgeschlossene Lerneinheiten und
        SCORM-Lernpakete, bestätigte Teilnahmen und Anwesenheit bei
        Live-Sessions, Praxiseinsätze (Datum, Standort, Status, Ergebnis und
        Ihre Freitextangaben), die zugehörige Dokumentation, Prüfentscheidungen
        mit Kommentar sowie daraus abgeleitete Kompetenznachweise. Außerdem
        speichern wir, welche Lernmaterialien einer Lektion Sie geöffnet oder
        heruntergeladen und welche Videos Sie geladen haben (erstes Mal, mit
        Datum), damit die Lektion
        Ihnen zeigt, was noch offen ist; das sehen nur Sie und berechtigtes
        Personal der Akademie, nicht Ihre Trainerinnen und Trainer. Bestätigt
        Ihre Trainerin oder Ihr Trainer Ihre Anwesenheit bei einer
        Live-Lektion, gilt diese Lektion für Ihren Kompetenzfortschritt als
        erledigt; wird die Anwesenheit später berichtigt, passt sich der
        Fortschritt an. Einsehbar sind diese Daten für Sie selbst und für
        berechtigtes Personal der Akademie für Klimajobs. Trainerinnen und
        Trainer sehen Ihren Namen, Ihre Termine, Ihre Anwesenheit und Ihre
        Praxisberichte, wenn sie in Ihrer Kohorte mindestens einen Termin
        leiten; Ihr Foto, Ihre E-Mail-Adresse und weitere Profilangaben sehen
        sie nicht. Sie tragen dort die Anwesenheit ein und
        können Praxisberichte prüfen, also bestätigen oder mit Kommentar
        zurückgeben. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
      </p>
      <p>
        Zu Ihrer Anwesenheit an einem Termin kann Ihre Trainerin oder Ihr
        Trainer eine kurze Notiz festhalten (höchstens 500 Zeichen, zum
        Beispiel „kam 30 Minuten später“). Die Notiz ist kein Nachweis und
        lässt sich ändern oder löschen; sie sehen nur Trainerinnen und Trainer
        Ihrer Kohorte und berechtigtes Personal der Akademie für Klimajobs.
        Angaben zur Gesundheit gehören nicht hinein. Die Notiz wird mit Ihrem
        Nutzerkonto gelöscht.
      </p>
      <p>
        Außerdem sehen Trainerinnen und Trainer, wie Sie das Selbstlernen
        nutzen, und zwar nur als Zahlen: wie viele der bis heute geplanten
        Selbstlern-Lektionen Sie abgeschlossen haben, wie viele Prüfungen Sie
        bestanden haben und wie viele Fehlversuche es gab, an wie vielen der
        letzten sieben Tage Sie Wörter geübt haben und wann Sie zuletzt im
        Selbstlernen aktiv waren. Waren Sie fünf Tage oder länger nicht aktiv,
        erscheint ein Hinweis. Ihre Antworten sehen sie dort nicht. Dafür
        speichern wir nichts zusätzlich; die Zahlen entstehen beim Aufruf aus
        den oben genannten Daten. So können Trainerinnen und Trainer Sie
        rechtzeitig unterstützen.
      </p>

      <h2>Prüfungsfragen</h2>
      <p>
        Manche Selbstlern-Lektionen schließen Sie mit Prüfungsfragen ab. Wir
        speichern jede Ihrer Antworten mit Frage, Durchgang, gewählter Antwort,
        Ergebnis (richtig oder falsch) und Zeitpunkt, außerdem je Durchgang die
        Zahl der richtigen Antworten und ob er bestanden ist und gewertet wird.
        Eine abgegebene Antwort lässt sich nicht mehr ändern. So können Sie
        einen Durchgang später oder auf einem anderen Gerät fortsetzen, und mit
        dem ersten bestandenen gewerteten Durchgang gilt die Lektion als
        abgeschlossen.
      </p>
      <p>
        Ihre Antworten und Ergebnisse sehen Sie selbst und berechtigtes
        Personal der Akademie für Klimajobs. Trainerinnen und Trainer, die in
        Ihrer Kohorte mindestens einen Termin leiten, sehen je Person, wie
        viele Prüfungen Sie bestanden haben und wie viele Fehlversuche es gab,
        damit sie Sie gezielt unterstützen können; Ihre einzelnen Antworten
        zeigt die Plattform ihnen nicht an. Andere Lernende sehen Ihre
        Antworten und Ergebnisse nicht. Um die Fragen zu verbessern, werten wir die Antworten
        außerdem zusammengefasst für alle Lernenden aus (zum Beispiel: wie
        viele eine Frage beim ersten Versuch richtig beantworten), nicht für
        einzelne Personen. Die Antworten selbst sind kein Kompetenznachweis;
        für Ihren Fortschritt zählt nur der Abschluss der Lektion.
      </p>
      <p>
        Haben Sie einen Durchgang nicht bestanden, empfiehlt Ihnen die Lektion
        Videos und Übungen zu den Themen der Fragen, die Sie falsch beantwortet
        haben. Die Empfehlung wird bei jedem Aufruf aus Ihren gespeicherten
        Antworten neu berechnet und nicht gesondert gespeichert. Nur Sie sehen
        sie, und sie hat keine Folgen für Ihren Fortschritt.
      </p>
      <p>
        Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO; für die zusammengefasste
        Auswertung Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an der
        Verbesserung der Qualifizierung).
      </p>
      <p>
        Im Prüfungstrainer können Sie die Prüfungsfragen der Lektionen, die
        schon dran waren, freiwillig üben. Wir speichern jede Ihrer Antworten
        mit Frage, gewählter Antwort, Ergebnis (richtig oder falsch) und
        Zeitpunkt, außerdem je Runde die Fragen und die Zahl der richtigen
        Antworten. Daraus und aus Ihren Antworten in den Abschlusstests zeigt
        Ihnen die Plattform, welche Fragen Sie sicher beherrschen und welche
        Sie wiederholen sollten. Die Antworten im Prüfungstrainer sehen nur Sie
        selbst und berechtigtes Personal der Akademie für Klimajobs;
        Trainerinnen und Trainer sehen sie nicht. Sie zählen nicht für die
        Prüfung der Lektion und sind kein Kompetenznachweis.
      </p>

      <h2>Übungen in Lektionen</h2>
      <p>
        Manche Selbstlern-Lektionen enthalten Übungen, zum Beispiel ein Bild
        beschriften, einen Fehler im Bild finden, Schritte ordnen oder Lücken
        füllen. Wir speichern jeden Ihrer Versuche mit Ihrer Antwort, dem
        Ergebnis (richtig oder falsch) und dem Zeitpunkt. Beim Fehlerfinden ist
        die Antwort die Stelle, die Sie im Bild angetippt haben. Außerdem
        speichern wir, wann Sie sich die Lösung haben zeigen lassen, und bei
        späteren Versuchen, ob Sie die Lösung vorher gesehen hatten. Einen
        Versuch können Sie nicht mehr ändern, aber Sie können jede Übung
        beliebig oft wiederholen. So zeigt Ihnen die Lektion, was Sie schon
        gelöst haben. Die Übungen sind kein Kompetenznachweis.
      </p>
      <p>
        Ihre Versuche sehen Sie selbst und berechtigtes Personal der Akademie
        für Klimajobs. Trainerinnen und Trainer, die in Ihrer Kohorte
        mindestens einen Termin leiten, können Ihre Versuche je Person
        technisch abrufen, damit sie Sie gezielt unterstützen können. Die
        Plattform zeigt sie ihnen derzeit nicht an. Andere Lernende sehen Ihre
        Versuche nicht. Um die Übungen zu verbessern, werten wir die Versuche
        zusammengefasst für alle Lernenden aus, nicht für einzelne Personen.
        Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO; für die zusammengefasste
        Auswertung Art. 6 Abs. 1 lit. f DSGVO.
      </p>

      <h2>Praxisaufträge</h2>
      <p>
        An Praxistagen bearbeiten Sie Praxisaufträge Schritt für Schritt auf
        der Plattform: Sie informieren sich, planen (Plan, Material,
        Werkzeuge, Arbeitsschritte), führen den Auftrag aus und messen,
        kontrollieren Ihre Messwerte und bewerten das Ergebnis. Dabei speichern
        wir Ihre Eingaben (Plan, abgehakte Schritte und Messungen mit Uhrzeit,
        Ihre Deutungen der Messwerte, Einschätzungen mit Punkten, Ihre
        Antwort auf die Frage, was Sie beim nächsten Mal anders machen), die
        Freigaben Ihrer Trainerin oder Ihres Trainers mit Uhrzeit und den
        Verlauf des Auftrags. Schätzt eine mitlernende Person Ihre Arbeit ein,
        speichern wir nur, dass es eine Einschätzung durch eine Mitlernende
        oder einen Mitlernenden war, nicht von wem.
      </p>
      <p>
        An drei Stellen brauchen Sie Ihre Trainerin oder Ihren Trainer
        (Freigabe des Plans, Zuschalten der Spannung, Einschätzung). Sie
        schicken dazu eine Anfrage aus der Plattform; die Trainerinnen und
        Trainer, die Ihrem Praxistag zugeordnet sind, sehen die Anfrage in
        ihrem Trainer-Bereich und entscheiden dort. Dafür sehen sie Ihren Plan
        mit den hochgeladenen Plan-Dateien, Ihre Messungen und Deutungen, Ihr
        Prüfprotokoll sowie Ihre Selbst- und Peer-Einschätzung. Hochgeladene
        Arbeitsaufträge und Ihre eigenen Hilfen sehen sie nicht. Trainerinnen
        und Trainer Ihrer Kohorte können die Angaben zu Ihren Praxisaufträgen
        (ohne Dateien) auf der Plattform technisch abrufen; angezeigt werden
        sie nur den Trainerinnen und Trainern Ihres Praxistags. Wir speichern
        jede Anfrage und jede Entscheidung mit Zeitpunkt und der Person, die
        entschieden hat. Gibt sie Plan oder Zuschalten nicht frei, kann sie
        Ihnen einen kurzen Kommentar hinterlassen; er wird mit der
        Entscheidung gespeichert. Kann keine Trainerin und kein Trainer entscheiden,
        übernimmt die Academy for Climate Jobs.
      </p>
      <p>
        Bei Praxisaufträgen, die Sie noch im bisherigen Ablauf begonnen haben,
        gibt Ihre Trainerin oder Ihr Trainer stattdessen an Ihrem Gerät ein
        Codewort ein. Wir speichern das Codewort nur verschlüsselt (als Hash)
        und protokollieren jeden Versuch mit Zeitpunkt und Ergebnis, um
        Missbrauch zu verhindern; nach mehreren Fehlversuchen wird die Freigabe
        gesperrt. Am Ende sehen Sie eine Zusammenfassung, die Sie drucken oder
        als PDF speichern können.
      </p>
      <p>
        Um den Praxisablauf zu verbessern, speichern wir außerdem, über welchen
        Weg Sie einen Praxisauftrag öffnen (zum Beispiel Startseite oder
        Stundenplan), welche Schritte Sie wann öffnen und abschließen, ob Sie
        Unterlagen öffnen oder hochladen und ob Freigaben gelingen, jeweils mit
        Zeitpunkt, aber ohne
        Inhalte, Dateinamen oder Freitexte. Diese Angaben werten wir nur
        zusammengefasst für alle Lernenden aus (zum Beispiel: wie lange ein
        Schritt im Mittel dauert), nicht für einzelne Personen.
      </p>
      <p>
        Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO; für die zusammengefasste
        Auswertung Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an der
        Verbesserung der Qualifizierung).
      </p>

      <h2>Kohorten-Chat</h2>
      <p>
        Wenn der Chat für Ihre Kohorte freigeschaltet ist, können Sie sich mit
        den Teilnehmenden Ihrer Kohorte austauschen. Es gibt zwei Kanäle: Im
        Kanal „Ankündigungen“ schreiben nur die Trainerinnen und Trainer Ihrer
        Kohorte, Personen, die Ihre Kohorte moderieren, und das zuständige
        Personal der Akademie für Klimajobs; im Kanal „Treffpunkt“ schreiben
        zusätzlich alle Teilnehmenden Ihrer Kohorte. Möglich sind nur Text und
        Symbole, keine Anhänge; Nachrichten lassen sich nicht bearbeiten. Bitte
        schreiben Sie keine sensiblen Angaben und keine Daten anderer Personen.
        Verarbeitet werden der Text Ihrer Nachricht, der Zeitpunkt, der Kanal,
        Ihre Kohorte, Ihre Partnerorganisation (wird nicht angezeigt), Ihr Rufname mit
        dem Anfangsbuchstaben Ihres Nachnamens in der Form, die beim Schreiben
        galt, sowie, bis wann Sie einen Kanal gelesen haben (für die Anzeige
        ungelesener Nachrichten). Sichtbar sind Ihre Nachrichten für alle
        Teilnehmenden Ihrer Kohorte, auch wenn sie über eine andere
        Partnerorganisation teilnehmen, für die Trainerinnen und Trainer Ihrer
        Kohorte (alle, die dort mindestens einen Termin leiten), für Personen,
        die Ihre Kohorte moderieren, und für das zuständige Personal der
        Akademie für Klimajobs. Nach dem Ende Ihrer Kohorte können Sie und die
        anderen Teilnehmenden den Chat weiter lesen, aber nicht mehr schreiben.
      </p>
      <p>
        Eigene Nachrichten können Sie jederzeit löschen; der Text und Ihr Name
        werden dann entfernt. Die Trainerinnen und Trainer Ihrer Kohorte, die
        Moderierenden und das Personal der Akademie für Klimajobs können
        Nachrichten ebenfalls entfernen. Bei jeder Löschung vermerken wir ohne
        den Text, wer wann welche Nachricht gelöscht hat; diesen Vermerk sieht
        nur das zuständige Personal der Akademie für Klimajobs. Nachrichten
        anderer können Sie melden. Gespeichert wird dabei, wer welche Nachricht
        wann gemeldet hat; die Meldung sehen nur die Moderierenden, also die
        Trainerinnen und Trainer Ihrer Kohorte, die Moderierenden und das
        Personal der Akademie für Klimajobs. Die Person, deren Nachricht Sie
        melden, erfährt nicht, wer gemeldet hat. Rechtsgrundlage: Art. 6 Abs. 1
        lit. b DSGVO.
      </p>
      <p>
        Auf Nachrichten können Sie mit einer von drei festen Reaktionen
        („👍“, „Danke“, „Ich auch“) reagieren, im Kanal „Treffpunkt“ können
        Sie außerdem auf eine Nachricht antworten. Gespeichert wird dabei, wer
        auf welche Nachricht wie reagiert hat, und bei einer Antwort, auf
        welche Nachricht sie sich bezieht; über der Antwort erscheinen Name und
        Anfang der ursprünglichen Nachricht. Angezeigt wird nur die Anzahl je
        Reaktion und, ob Sie selbst reagiert haben; wer reagiert hat, sieht in
        der Plattform niemand. Eine Reaktion wird gelöscht, wenn Sie sie
        zurücknehmen, wenn die Nachricht gelöscht wird oder wenn Ihr
        Nutzerkonto gelöscht wird. Ausgewertet werden Reaktionen nur
        zusammengefasst, nicht je Person. Die Trainerinnen und Trainer Ihrer
        Kohorte, die Moderierenden und das Personal der Akademie für Klimajobs
        können je Kanal eine Nachricht oben anheften, auch eine Nachricht von
        Teilnehmenden; gespeichert wird dabei nur, seit wann sie angeheftet
        ist. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
      </p>

      <h2>Lernmaterialien und externe Links</h2>
      <p>
        Zu Lektionen stellen wir Dateien zum Ansehen und Herunterladen bereit.
        Der Abruf erfolgt über zeitlich begrenzte Links aus unserem
        Datenbankdienst. Welche Dateien Sie in der laufenden Sitzung
        heruntergeladen haben, merkt sich nur Ihr Browser im sogenannten
        sessionStorage, um sie als „heruntergeladen“ zu kennzeichnen. Das ist
        kein Cookie, wird nicht an uns übermittelt und beim Schließen des Tabs
        gelöscht. Einige Lektionen enthalten Verweise auf externe Angebote.
        Diese öffnen sich in einem neuen Tab. Für die verlinkten Seiten gelten
        die Datenschutzhinweise der jeweiligen Anbieter. Rechtsgrundlage: Art. 6
        Abs. 1 lit. b DSGVO. Videos von YouTube betten wir wie im nächsten
        Abschnitt beschrieben ein.
      </p>

      <h2>Videos von YouTube</h2>
      <p>
        In einzelnen Lektionen zeigen wir Erklärvideos von YouTube (Anbieter:
        Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland).
        Das Video wird erst geladen, wenn Sie auf „Video laden“ klicken; vorher
        werden keine Daten an YouTube übertragen, auch kein Vorschaubild. Wir
        nutzen dafür den erweiterten Datenschutzmodus von YouTube
        (youtube-nocookie.com). Nach dem Klick überträgt Ihr Browser unter
        anderem Ihre IP-Adresse, die aufgerufene Seite und technische Angaben
        zu Browser und Gerät an YouTube; YouTube kann beim Abspielen Daten auf
        Ihrem Gerät speichern und Daten auch in die USA übermitteln. Wir
        speichern nur, dass Sie ein Video geladen haben (siehe
        Lernfortschritt), keine Angaben dazu, wie lange oder wie weit Sie es
        ansehen. Rechtsgrundlage für das Laden ist Ihre
        Einwilligung durch den Klick (Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1
        TDDDG); Sie können das Video stattdessen auch über den Link „Auf
        YouTube öffnen“ ansehen. Weitere Informationen finden Sie in der
        Datenschutzerklärung von Google.
      </p>

      <h2>Fachsprache-Übungen</h2>
      <p>
        Wenn diese Funktion freigeschaltet ist, bieten wir zu einzelnen
        Lektionen Übungen zur Fachsprache an (Wörter, Quiz, Beispielsätze oder
        Wortkarten zum Umdrehen). Ihre Antworten im Quiz werden nicht
        gespeichert und nicht ausgewertet; welche Karten Sie ansehen, erfassen
        wir nicht. Beides zählt nicht für Ihren Lernfortschritt. Wenn Sie eine
        Übung bis zum Ende durchgearbeitet haben, speichern wir dies mit Datum, damit
        Stundenplan und Startseite sie als erledigt anzeigen. Diese Angabe
        sehen nur Sie selbst und die Administration der Akademie, nicht Ihre
        Trainer:innen; sie wird mit Ihrem Konto gelöscht. Bilder zu den Übungen rufen
        wir über zeitlich begrenzte Links aus unserem Datenbankdienst ab. Über
        das Lautsprecher-Symbol können Sie sich Wörter und Sätze vorlesen
        lassen. Dafür nutzt die Plattform die Sprachausgabe Ihres Browsers. Je
        nach Browser und Gerät erzeugt Ihr Gerät die Sprache selbst oder Ihr
        Browser nutzt dafür einen Online-Dienst seines Anbieters. In diesem
        Fall übermittelt Ihr Browser den vorzulesenden Text und technische
        Verbindungsdaten wie Ihre IP-Adresse an diesen Anbieter; es gelten
        dessen Datenschutzhinweise. Vorgelesen werden nur Inhalte der Übung,
        keine Angaben über Sie. Wenn Sie das nicht möchten, nutzen Sie die
        Vorlese-Funktion nicht; die Übungen funktionieren auch ohne.
        Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
      </p>

      <h2>Profilfotos</h2>
      <p>
        Sie können im Konto-Menü freiwillig ein Profilfoto hochladen, ändern
        und jederzeit selbst entfernen. Ihr Browser schneidet das Foto
        quadratisch zu und verkleinert es, bevor es übertragen wird.
        Gespeichert wird es in einem nicht öffentlichen Speicher unseres
        Datenbankdienstes Supabase in der EU (Frankfurt). Abgerufen wird es nur
        über zeitlich begrenzte Links (eine Stunde). Sichtbar ist Ihr Foto für
        Sie selbst, für die Teilnehmenden Ihrer Kohorte und für das zuständige
        Personal der Akademie für Klimajobs. Mit dem Hochladen entscheiden Sie
        also, dass Ihre Kohorte Ihr Foto sieht; darauf weisen wir Sie beim
        Hochladen hin. Sie können das Foto jederzeit selbst entfernen. Wenn Sie das Foto entfernen oder ein neues hochladen, löschen wir die
        bisherige Datei; sie kann noch bis zu sieben Tage in den täglichen
        Sicherungskopien (Backups) enthalten sein. Rechtsgrundlage: Ihre
        Einwilligung, Art. 6 Abs. 1 lit. a DSGVO; Sie können sie jederzeit
        widerrufen, indem Sie das Foto entfernen.
      </p>
      <p>
        An Live-Terminen und Praxistagen zeigen wir Namen und, soweit
        vorhanden, das Foto der Trainerin oder des Trainers. Diese Angaben sehen
        nur die Teilnehmenden, für die der Termin geplant ist. Fotos von
        Trainerinnen und Trainern stellen wir nur mit deren Einwilligung ein;
        sie liegen im selben nicht öffentlichen Speicher.
      </p>

      <h2>Kohortenansicht</h2>
      <p>
        Im Bereich „Programm“ zeigen wir die Teilnehmenden Ihrer Kohorte. Alle
        Teilnehmenden einer Kohorte sehen dort den Namen der anderen
        Teilnehmenden, und zwar den Rufnamen, den Sie in Ihrem Profil
        hinterlegt haben, mit dem Anfangsbuchstaben Ihres Nachnamens (zum
        Beispiel „Lea M.“). Den Rufnamen können Sie selbst ändern; der
        Nachname stammt aus Ihrem Nutzerkonto. Das dient dazu, dass die Gruppe
        sich kennt und gemeinsam lernt; eine Abwahl der Namensanzeige ist nicht
        vorgesehen. Haben Sie ein Profilfoto hochgeladen, sehen die
        Teilnehmenden Ihrer Kohorte auch dieses Foto (siehe „Profilfotos“).
        Rechtsgrundlage für die Anzeige des Namens: Art. 6 Abs. 1 lit. b
        DSGVO.
      </p>

      <h2>Uploads</h2>
      <p>
        Außer dem Profilfoto können Sie in Praxisaufträgen Dateien hochladen:
        Ihren Arbeitsauftrag, Hilfsunterlagen, Pläne und das Prüfprotokoll
        (Bilder, PDF, Tabellen, technische Zeichnungen, je Datei bis 50 MB).
        Auf der Plattform sieht diese Dateien nur Sie selbst, weder andere
        Lernende noch Trainerinnen und Trainer. Zugriff hat sonst nur das
        technische Team der Akademie über den Zugang zu unserem
        Datenbankdienst, etwa bei einer Störung oder einer Löschanfrage. Bis
        zum Abschluss eines Praxisauftrags können Sie Ihre Dateien selbst
        löschen; danach bleiben sie Teil Ihres Nachweises. Bitte bilden Sie
        auf Fotos keine Personen ab. Rechtsgrundlage: Art. 6 Abs. 1 lit. b
        DSGVO.
      </p>

      <h2>E-Mail-Versand</h2>
      <p>
        Für den Versand der Anmelde- und Einladungs-E-Mails (Einmallink bzw.
        Magic Link) nutzen wir Brevo, einen Dienst der Brevo GmbH, Köpenicker
        Str. 126, 10179 Berlin. Brevo verarbeitet die Daten in unserem Auftrag als
        Auftragsverarbeiter nach Art. 28 DSGVO; die Datenschutzvereinbarung ist
        Bestandteil der Nutzungsbedingungen von Brevo. Verarbeitet werden Ihre
        E-Mail-Adresse und technische Versanddaten (Zeitpunkt, Betreff,
        Zustellstatus). Öffnungs- und Klickstatistiken werden anonymisiert,
        ohne Zuordnung zu einzelnen Personen, erfasst. Beim Öffnen der E-Mail
        oder beim Klick auf den Link erhält Brevo technisch bedingt Ihre
        IP-Adresse; nach Angaben von Brevo werden E-Mail-Adresse und
        IP-Adresse bei der anonymisierten Erfassung anonymisiert und Ihnen
        nicht zugeordnet. Inhaltsvorschauen der E-Mails speichert Brevo für
        uns nicht.
        {/* Quelle IP: Brevo-Hilfe „Can I anonymize the tracking of opens and clicks for my emails?“ (help.brevo.com/hc/en-us/articles/11643306229906), geprüft 2026-10-18 */}
        {" "}Die Verarbeitung erfolgt in Rechenzentren innerhalb der EU
        (Frankreich, Deutschland, Belgien). Brevo setzt außerdem
        Unterauftragsverarbeiter ein, die auch in Drittländern sitzen können
        (zum Beispiel Cloudflare); Übermittlungen dorthin stützen sich auf
        EU-Standardvertragsklauseln bzw. das EU-US Data Privacy Framework.
        Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO.
      </p>

      <h2>Hosting</h2>
      <p>
        Die Anwendung wird bei der Vercel Inc., USA, gehostet.
        Serverseitige Funktionen laufen in der EU (Frankfurt). Beim Aufruf der
        Plattform verarbeitet Vercel technische Verbindungsdaten wie Ihre
        IP-Adresse; einzelne Anfragen können dabei über das weltweit verteilte
        Netzwerk von Vercel laufen. Vercel ist nach dem EU-US Data Privacy
        Framework zertifiziert; die Übermittlung in die USA stützt sich daher
        auf den Angemessenheitsbeschluss der EU-Kommission (Art. 45 DSGVO) und
        zusätzlich auf die EU-Standardvertragsklauseln nach Art. 46 Abs. 2
        lit. c DSGVO, die in
        die Datenverarbeitungsvereinbarung (DPA) von Vercel eingebunden sind (
        <a href="https://vercel.com/legal/dpa">vercel.com/legal/dpa</a>).
        Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (sicherer und effizienter
        Betrieb der Plattform).
      </p>

      <h2>Datenbankdienst</h2>
      <p>
        Alle Nutzerdaten, Lernfortschritte und Nachweise werden in Supabase
        (Supabase Pte. Ltd., Singapur) gespeichert. Der Datenbankserver befindet
        sich in der EU (Frankfurt). Mit Supabase besteht ein
        Auftragsverarbeitungsvertrag. Da der Anbieter seinen Sitz außerhalb der
        EU hat und zu einer Unternehmensgruppe mit Gesellschaften in den USA
        gehört, sichern wir mögliche Zugriffe zusätzlich durch
        Standardvertragsklauseln nach Art. 46 Abs. 2 lit. c DSGVO ab.
      </p>

      <h2>Cookies und Session-Management</h2>
      <p>
        Die Plattform verwendet ausschließlich technisch notwendige Cookies,
        die Ihre Anmeldung aufrechterhalten (Anmelde-Cookie mit einer Laufzeit
        von bis zu 400 Tagen sowie ein kurzlebiges Cookie während des
        Anmeldevorgangs). Ihre Anmeldung endet automatisch, wenn Sie die
        Plattform 14 Tage nicht genutzt haben, spätestens aber 30 Tage nach
        der Anmeldung; danach melden Sie sich erneut per Einmallink an.
        „Abmelden“ beendet die Anmeldung auf dem Gerät, auf dem Sie es
        wählen. Es werden keine Tracking- oder Analyse-Cookies
        eingesetzt. Rechtsgrundlage: § 25 Abs. 2 Nr. 2 TDDDG sowie Art. 6 Abs.
        1 lit. b DSGVO.
      </p>

      <h2>Technische Protokolle</h2>
      <p>
        Beim Aufruf der Plattform verarbeiten der Hosting-Anbieter und der
        Authentifizierungsdienst technische Daten (IP-Adresse, Zeitpunkt,
        aufgerufene Seite, Browser und Betriebssystem), um Betrieb und
        Sicherheit zu gewährleisten. Die Speicherdauer richtet sich nach den
        Vorgaben dieser Anbieter. Eigene Zugriffsprotokolle führen wir nicht;
        im Praxisablauf speichern wir die oben unter „Praxisaufträge“
        beschriebenen Nutzungsereignisse ohne Inhalte. Außerdem speichern wir
        vier Nutzungsereignisse ohne Inhalte, um die Plattform im Pilot
        auszuwerten: wann Sie den Sprachtrainer eines Moduls öffnen (mit dem
        gewählten Reiter), wann Sie nach einem nicht bestandenen
        Abschlusstest auf eine Empfehlung klicken (zum Beispiel „Video 2“) und
        wann Sie die Erklärung zu einem Fachwort öffnen (welches Wort und wo,
        zum Beispiel in einer Übung) und über welchen Weg Sie den
        Prüfungstrainer öffnen (Startseite, Stundenplan oder nach dem
        Abschlusstest). Was Sie schreiben oder antworten,
        speichern wir dabei nicht.
        Diese Ereignisse sehen weder Sie noch Ihre Trainerinnen und Trainer,
        nur berechtigtes Personal der Akademie, und wir werten sie nur
        zusammengefasst aus, nicht für einzelne Personen.
        Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO.
      </p>

      <h2>Keine automatisierte Entscheidung, keine KI-Dienste</h2>
      <p>
        Es findet derzeit keine automatisierte Entscheidung statt, die Ihnen
        gegenüber rechtliche Wirkung entfaltet oder Sie ähnlich erheblich
        beeinträchtigt (Art. 22 DSGVO), und wir setzen auf der Plattform keine
        KI-Dienste ein. Wenn ein
        Praxisauftrag auf Ihre Kompetenzen angerechnet wird, legt die Plattform
        den Nachweis zwar selbst an; die Entscheidung trifft aber Ihre
        Trainerin oder Ihr Trainer mit der Einschätzung, die Plattform setzt
        sie nur um. Prüfungsfragen wertet die Plattform nach festen Regeln
        selbst aus (bestanden ab 70 Prozent richtiger Antworten); daraus folgt
        nur, ob die Lektion abgeschlossen ist. Sie können jederzeit weiter
        üben, und nichts wird gesperrt. Empfiehlt Ihnen die Lektion nach einem
        nicht bestandenen Durchgang Videos oder Übungen, ist das nur ein
        Hinweis; Sie können frei wählen, was Sie als Nächstes tun. Ändert sich das,
        aktualisieren wir diese Erklärung vorab.
      </p>

      <h2>Speicherdauer</h2>
      <p>
        Wir speichern Ihre Daten, solange Ihr Nutzerkonto besteht und der Zweck
        der Qualifizierung und ihres Nachweises es erfordert. Darüber hinaus
        speichern wir Daten nur, soweit gesetzliche oder förderrechtliche
        Aufbewahrungspflichten es verlangen. Löschanfragen richten Sie bitte
        per E-Mail an info@climatejobsacademy.com. Wir löschen Ihr Nutzerkonto
        und die damit verbundenen Daten innerhalb eines Monats nach Eingang
        Ihrer Anfrage (Art. 12 Abs. 3 DSGVO), soweit keine
        Aufbewahrungspflichten entgegenstehen. Die Löschung erfolgt derzeit
        manuell. Nach dem Ende Ihrer Qualifizierung bewahren wir Ihre
        Nachweise (Anwesenheit, Lernfortschritt, Praxisberichte,
        Kompetenznachweise) auf, um Ihre Qualifizierung Ihnen gegenüber und
        gegenüber Fördergebern belegen zu können (Art. 6 Abs. 1 lit. f DSGVO,
        soweit gesetzlich vorgeschrieben Art. 6 Abs. 1 lit. c DSGVO). Eine
        feste Frist und eine automatische Löschung danach legen wir derzeit
        fest; bis dahin löschen wir auf Anfrage wie oben beschrieben.
      </p>
      <p>
        Nachrichten im Kohorten-Chat speichern wir, solange die jeweilige
        Kohorte besteht; nach ihrem Ende bleiben sie für die Teilnehmenden zum
        Nachlesen verfügbar (Art. 6 Abs. 1 lit. f DSGVO). Wird Ihr
        Nutzerkonto gelöscht, entfernen wir Text und Namen Ihrer Nachrichten;
        an ihrer Stelle erscheint ein Hinweis, dass die Nachricht gelöscht
        wurde. Eine automatische Löschung nach dem Ende der Kohorte
        ist derzeit nicht eingerichtet; auf Anfrage löschen wir sie wie oben
        beschrieben. Gelöschte Daten können bis
        zu sieben Tage in den täglichen Sicherungskopien (Backups) unseres
        Datenbankdienstes enthalten sein.
      </p>
      <p>
        Die Nutzungsereignisse aus dem Praxisablauf und die Ereignisse zu
        Sprachtrainer, Empfehlungen, Fachwörtern und zum Prüfungstrainer (ohne Inhalte) löschen wir
        nach Abschluss der Auswertung des Pilots, spätestens zwölf Monate nach
        dem Ende Ihrer Qualifizierung. Ihre Eingaben und Dateien in
        Praxisaufträgen gehören zu Ihren Nachweisen und werden wie diese
        aufbewahrt.
      </p>
      <p>
        Ihre einzelnen Antworten auf Prüfungsfragen, die Durchgänge und Ihre
        Runden im Prüfungstrainer löschen wir nach Abschluss der Auswertung
        des Pilots, spätestens zwölf Monate
        nach dem Ende Ihrer Qualifizierung. Der Abschluss der Lektion gehört zu
        Ihren Nachweisen und wird wie diese aufbewahrt. Ihre Versuche in
        Übungen löschen wir ebenso nach Abschluss der Auswertung des Pilots,
        spätestens zwölf Monate nach dem Ende Ihrer Qualifizierung.
      </p>

      <h2>Weitergabe an Dritte</h2>
      <p>
        Personenbezogene Daten werden nicht verkauft oder zu Werbezwecken
        weitergegeben. Eine Weitergabe erfolgt ausschließlich an Ihre
        Partnerorganisation (Anwesenheit und Lernfortschritt, siehe oben), an
        die technischen Dienstleister Vercel (Hosting), Supabase (Datenbank)
        und Brevo (E-Mail-Versand), beim Laden eines Videos an YouTube (siehe
        „Videos von YouTube“) sowie, soweit gesetzlich vorgeschrieben, an
        Behörden.
      </p>

      <h2>Ihre Rechte</h2>
      <p>
        Sie haben das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art.
        16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18) und
        Datenübertragbarkeit (Art. 20). Soweit wir Daten auf Grundlage
        berechtigter Interessen (Art. 6 Abs. 1 lit. f DSGVO) verarbeiten, können
        Sie dem aus Gründen, die sich aus Ihrer besonderen Situation ergeben,
        widersprechen (Art. 21 DSGVO); der Widerspruch ist an keine Form
        gebunden. Eine Einwilligung (zum Beispiel für Ihr Profilfoto) können
        Sie jederzeit mit Wirkung für die Zukunft widerrufen (Art. 7 Abs. 3
        DSGVO); die bis dahin erfolgte Verarbeitung bleibt rechtmäßig. Zur
        Ausübung dieser Rechte:{" "}
        <a href="mailto:info@climatejobsacademy.com">info@climatejobsacademy.com</a>
      </p>

      <h2>Beschwerderecht</h2>
      <p>
        Sie haben das Recht, sich bei einer Datenschutz-Aufsichtsbehörde zu
        beschweren, zum Beispiel bei der Sächsischen Datenschutz- und
        Transparenzbeauftragten, Devrientstraße 5, 01067 Dresden,{" "}
        <a href="https://www.saechsdsb.de/">www.saechsdsb.de</a>
      </p>

      <h2>Stand dieser Erklärung</h2>
      <p>
        Diese Datenschutzerklärung gilt für{" "}
        <a href="https://learn.climatejobsacademy.com/">
          https://learn.climatejobsacademy.com/
        </a>{" "}
        und wurde zuletzt am 17.12.2026 aktualisiert.
      </p>
    </main>
  );
}
