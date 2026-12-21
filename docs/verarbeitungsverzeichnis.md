# Verzeichnis der Verarbeitungstätigkeiten (Art. 30 DSGVO): Lernplattform

Erstellt von der Geschäftsführung mit Claude, ohne rechtliche Prüfung. Abgeleitet aus `docs/data-model.md`, `docs/access-matrix.md`, der Datenschutzerklärung (`src/app/(rechtliches)/datenschutz/page.tsx`), `docs/loeschweg.md` und `docs/runbook.md`.

Gilt für die Lernplattform learn.climatejobsacademy.com (Production, Supabase Frankfurt). Staging enthält keine echten Personen und ist nicht Teil des Verzeichnisses. Werkzeuge rund um den Pilot (Microsoft Teams, Google Drive) stehen vorläufig unter 9 und 10. Ein Gesamtverzeichnis der Akademie gibt es noch nicht (Stand 18.10.2026); dieses Verzeichnis ist der Anfang und wird nach dem Pilot um die übrigen Tätigkeiten der Akademie (z. B. Buchhaltung, Bewerbungen) erweitert.

## Allgemeine Angaben (gelten für jede der folgenden Tätigkeiten)

| Angabe | Inhalt |
|---|---|
| Verantwortliche Stelle | Akademie für Klimajobs UG (haftungsbeschränkt), vertreten durch die Geschäftsführung; Anschrift und Kontakt siehe Impressum |
| Gemeinsam Verantwortliche | keine für die Plattform; für Microsoft Teams ggf. der Partner (Art. 26 DSGVO, zu klären, siehe Tätigkeit 9) |
| Datenschutzbeauftragte:r | keine:r benannt; nicht verpflichtend, weil weniger als 20 Personen ständig mit der Verarbeitung personenbezogener Daten beschäftigt sind (§ 38 BDSG, Bestätigung Geschäftsführung 18.10.2026) |
| Auftragsverarbeiter (Art. 28 DSGVO) | Supabase Pte. Ltd., Singapur (Datenbank, Login, Dateispeicher; Server in der EU, Frankfurt; DPA Version 1 vom 01.08.2026, gilt ohne gesonderte Unterschrift), Vercel Inc., USA (Hosting; Funktionen in Frankfurt, weltweites Netzwerk), Brevo GmbH, Berlin (Versand der Login-Mails; Hosting laut Unterauftragnehmerliste bei OVH in Frankreich und Deutschland und Google Cloud in Belgien, abgeglichen mit der Notion-Seite „Wie wir es betreiben“ am 27.11.2026), Anthropic Ireland, Limited, Irland (KI-Dienst Claude, Tätigkeit 3e; Speicherung in den USA; DPA Fassung vom 24.02.2025, Teil der Commercial Terms, gilt ohne gesonderte Unterschrift; Unterauftragsverarbeiter: trust.anthropic.com/subprocessors; geprüft 21.12.2026) |
| Drittlandübermittlung (Art. 30 Abs. 1 lit. e) | **Vercel Inc. (USA):** zertifiziert nach dem EU-US Data Privacy Framework, also Angemessenheitsbeschluss (Art. 45 DSGVO); zusätzlich Standardvertragsklauseln im DPA. **Supabase:** Daten auf Servern in Frankfurt; mögliche Zugriffe aus dem Drittland abgesichert über Standardvertragsklauseln (Art. 46 Abs. 2 lit. c DSGVO, Durchführungsbeschluss (EU) 2021/914) im DPA; Risikoanalyse (Transfer Impact Assessment) in `docs/tia-supabase.md`. **Unterauftragsverarbeiter von Brevo:** Standardvertragsklauseln bzw. Data Privacy Framework laut Brevo. **Anthropic (USA):** Speicherung in den USA; abgesichert über Standardvertragsklauseln (Art. 46 Abs. 2 lit. c DSGVO, Module 2 und 3) im DPA; eine Zertifizierung nach dem Data Privacy Framework ist nicht belegt (Stand 21.12.2026). Übermittelt werden nur Auftragstexte ohne Personenbezug (Tätigkeit 3e); Risikoanalyse (TIA) offen. |
| Technische und organisatorische Maßnahmen | siehe Abschnitt „TOM“ am Ende |

## Tätigkeiten

### 1. Nutzerkonto und Anmeldung

- **Zweck:** Zugang zur Lernplattform, Zuordnung zu Partnerorganisation (Bildungsträger), Rolle und Kohorte.
- **Betroffene:** Lernende, Trainer:innen, Team der Akademie.
- **Daten:** E-Mail-Adresse, Name, Rufname, Benutzername, Rolle, Organisation (Partnerorganisation), Zeitpunkte der Anmeldung; soweit erfasst Geburtsdatum, Geschlecht, Vorerfahrung, Sprache.
- **Herkunft der Daten (Art. 14 DSGVO):** Name und E-Mail-Adresse der Lernenden stammen von der Partnerorganisation (im Pilot der Partner-Bildungsträger); die Information darüber steht in der Datenschutzerklärung.
- **Rechtsgrundlage:** Art. 6 Abs. 1 lit. b DSGVO.
- **Empfänger:** Team der Akademie (Admin); Auftragsverarbeiter Supabase.
- **Löschfrist:** solange das Konto besteht und der Zweck der Qualifizierung es erfordert; Löschung auf Anfrage innerhalb eines Monats (`docs/loeschweg.md`), soweit keine Aufbewahrungspflicht entgegensteht.

### 2. Login-Mails

- **Zweck:** Versand des Anmeldelinks (Magic Link).
- **Betroffene:** alle Nutzer:innen.
- **Daten:** E-Mail-Adresse, Versanddaten (Zeitpunkt, Betreff, Zustellstatus); Öffnungen und Klicks nur anonymisiert.
- **Rechtsgrundlage:** Art. 6 Abs. 1 lit. b DSGVO.
- **Empfänger:** Auftragsverarbeiter Brevo (über Supabase).
- **Löschfrist:** Versandprotokolle bei Brevo 1 Monat, keine Inhaltsvorschauen (Einstellung geprüft 18.10.2026).

### 3. Qualifizierung: Stundenplan, Lernfortschritt, Anwesenheit, Nachweise

- **Zweck:** Durchführung und Nachweis der Qualifizierung (Live-Lektionen, Selbstlernen, Praxistage, Kompetenzprofil).
- **Betroffene:** Lernende; Trainer:innen (als Leitende von Terminen und bei bestätigter Anwesenheit oder Prüfung).
- **Daten:** Einschreibung in Kohorte, persönliche Termine und Praxistage, abgeschlossene Lerneinheiten und SCORM-Pakete, geöffnete oder heruntergeladene Lernmaterialien (alle Lektionen) und geladene Videos (neues Lektionslayout) mit Zeitpunkt des ersten Mals (`material_geoeffnet`, 0085; sichtbar nur für die Person selbst und AfCJ admin, nicht für Trainer:innen), Anwesenheit bei Live-Lektionen, Notiz der Trainer:in je Person und Termin (`anwesenheit_notiz`, 0098; Freitext bis 500 Zeichen, sichtbar nur für Trainer:innen der Kohorte und AfCJ admin, nicht für die lernende Person), Praxisberichte (Datum, Standort, Status, Freitext), Prüfentscheidungen mit Kommentar, daraus abgeleitete Kompetenznachweise. Kennzahlen zum Selbstlernen für Trainer:innen (SR-117, `fn_trainer_selbstlernen`, 0099): je Person Lektionen fertig von geplant, Prüfungen bestanden und Fehlversuche, Tage mit geübten Wörtern in den letzten 7 Tagen, Zeitpunkt der letzten Aktivität im Selbstlernen (über alle Lerninhalte der Person); nur Zahlen, keine Antworten oder Inhalte, nur für Kohorten mit eigenem Termin; es wird nichts zusätzlich gespeichert.
- **Rechtsgrundlage:** Art. 6 Abs. 1 lit. b DSGVO; ggf. Art. 6 Abs. 1 lit. c DSGVO bei förderrechtlichen Nachweispflichten (AZAV, offen).
- **Empfänger:** die lernende Person selbst; Trainer:innen der Kohorte (Name, Termine, Anwesenheit, Praxisberichte, seit SR-117 Kennzahlen zum Selbstlernen und letzte Aktivität, kein Foto, keine E-Mail); Team der Akademie. **Partnerorganisation (Bildungsträger):** erhält Anwesenheit und Lernfortschritt außerhalb der Plattform (Begleitung, Nachweis gegenüber Fördergebern), hat auf der Plattform keinen Zugriff darauf; Rechtsgrundlage Art. 6 Abs. 1 lit. b, soweit förderrechtlich vorgeschrieben lit. c DSGVO.
- **Löschfrist:** wie Tätigkeit 1. Anwesenheit und Prüfungen werden als unveränderlich behandelt; bei einer Löschanfrage Fall für Fall (Aufbewahrungspflicht klären, `docs/loeschweg.md`, E1).

### 3a. Praxisflow: Praxisaufträge, Uploads, Codewort, Ereignisse

Seit Migration 0058–0068 (SR-64, SR-65, SR-88 bis SR-92, SR-03). Technischer Stand, rechtlich nicht geprüft.

- **Zweck:** Durchführung und Nachweis der Praxisaufträge nach der vollständigen Handlung (Informieren bis Bewerten); Auswertung des Pilots in aggregierter Form.
- **Betroffene:** Lernende; Trainer:innen (Zuordnung zum Praxisauftrag, Prüfer:in der automatischen Verifizierung, Eingabe des Codeworts am Gerät der Lernenden). Mitlernende (Peer) nur als Rolle, ohne Personenbezug.
- **Daten:**
  - *Fortschritt je Praxisauftrag* (`field_job.praxisflow`): Plan (Werkzeuge, Material, Arbeitsschritte als Freitext), Haken und Freigaben mit Zeitpunkt, Deutungen der Messwerte (Freitext), Einschätzungen (Punkte je Kriterium mit Rolle selbst, Peer, Trainer:in), Reflexion (Freitext), abgelegte Durchläufe nach einem K.-o., Verlauf mit Zeitpunkten.
  - *Dateien* (`field_job_datei`, Speicher `praxis-dateien`): Arbeitsauftrag, Hilfsunterlagen, Pläne, Prüfprotokoll; Bilder, PDF, Tabellen, CAD; bis 50 MB; Dateiname, Typ, Größe, Zeitpunkt. Fotos können Räume, Geräte oder Personen zeigen.
  - *Codewort* (`praxis_codewort`): nur als Hash je Kohorte. *Versuche* (`praxis_codewort_versuch`): Zeitpunkt, Praxisauftrag, Freigabe, Ergebnis (Erfolg, Fehlversuch, Entsperrung), angemeldete Person (in der Regel die lernende Person, weil am Gerät der Lernenden eingegeben).
  - *Zuweisungen* (`praxis_zuweisung`, seit 0108, SR-121): Praxistag, lernende Person, Praxisaufgabe, Zeitpunkt und Person der Zuweisung, gegebenenfalls Zeitpunkt und Person der Zurücknahme. Dazu die Trainer:innen je Praxistag (`praxistag_trainer`, 0107) aus dem Planimport.
  - *Kontrollschritte und Unterlagen je Praxisaufgabe* (seit 0111 und 0112, SR-123, SR-124): Person und Zeitpunkt jeder Änderung und jedes Prüfens eines Kontrollschritts (`kontrollschritt`, `kontrollschritt_protokoll`) und die hochladende Person einer Datei (`file_asset.hochgeladen_von`). Die Inhalte (Schritte, Auftragsblatt, Hilfsmittel, Grenzwert-Tabellen) sind Lehrmaterial ohne Personenbezug; beim Hochladen weist die Seite darauf hin, dass sie keine personenbezogenen Daten enthalten dürfen. Sichtbar für Trainer:innen mit Praxistag im Programm und das Team der Akademie.
  - *Ereignisse* (`praxis_ereignis`): Zeitpunkt, Praxisauftrag, Phase, Schritt-Kennung, Art (z. B. Praxisauftrag geöffnet mit Einstieg wie Home oder Stundenplan, Schritt geöffnet, Datei hochgeladen, Freigabe fehlgeschlagen; Einstieg seit 0072); keine Inhalte, keine Dateinamen, kein Freitext.
  - *Abschluss:* Praxisbericht (`field_capture`, Phase Abschluss, mit dem Reflexionstext) und, ohne K.-o. und mit zugeordneter Trainer:in, eine automatisch angelegte Verifizierung mit der Trainer:in als Prüfer:in; daraus Kompetenznachweise wie Tätigkeit 3. Die Entscheidung trifft die Trainer:in mit ihrer Einschätzung; das System setzt sie nur um.
- **Rechtsgrundlage (Vorschlag, nicht geprüft):** Art. 6 Abs. 1 lit. b DSGVO für Durchführung und Nachweis; für die aggregierte Auswertung der Ereignisse Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an der Verbesserung der Qualifizierung).
- **Empfänger und Sichtbarkeit:**
  - Die lernende Person selbst: alles, einschließlich Zusammenfassung zum Drucken.
  - Dateien: in der Plattform nur die lernende Person; sonst nur über den Supabase-Zugang des Projekts (Entscheidung 06.11.2026, SR-88).
  - Fortschritt je Praxisauftrag: technisch lesbar für Trainer:innen der Kohorte und für Rollen der Organisation laut `access-matrix.md` (Zeile „Field job“); die Oberfläche für Trainer:innen zeigt ihn derzeit nicht. Trainer:innen sehen Plan, Deutungen und Einschätzungen am Gerät der Lernenden, wenn sie freigeben oder einschätzen.
  - Zuweisungen: die Trainer:innen dieses Praxistags und AfCJ admin; Lernende sehen nur ihre zugewiesenen Praxisaufträge, nicht das Protokoll. Wird eine nicht begonnene Zuweisung zurückgenommen, wird der Praxisauftrag mit seinen Ereignissen gelöscht; im Protokoll bleibt die Zuweisung mit der Zurücknahme stehen.
  - Ereignisse und Codewort-Versuche: nur Team der Akademie (AfCJ admin); Ereignisse werden nur aggregiert ausgewertet (`scripts/sql/praxis_auswertung.sql`), Ergebnisse als Häufigkeiten.
- **Speicherort:** Supabase, Datenbank und Speicher in Frankfurt (wie oben).
- **Löschfrist:** wie Tätigkeit 3. Dateien kann die lernende Person bis zum Abschluss des Praxisauftrags selbst löschen. Beim Löschen des Kontos werden Fortschritt, Dateizeilen, Ereignisse, Codewort-Versuche und Zuweisungen mitgelöscht; die Dateien im Speicher werden von Hand entfernt (`loeschweg.md`, Schritt 6).
- **Entschieden 09.11.2026 (Produkt-Lead):** Ereignisse werden nach Abschluss der Pilotauswertung gelöscht, spätestens zwölf Monate nach Ende der Qualifizierung; eine automatische Löschung ist technisch noch nicht eingerichtet (von Hand, `loeschweg.md`). Lernende werden gebeten, auf Fotos keine Personen abzubilden. Das technische Leserecht der Trainer:innen der Kohorte auf den Fortschritt bleibt und wird in der Datenschutzerklärung genannt.

### 3b. Prüfungsfragen in Selbstlern-Lektionen

Seit Migration 0077 (SR-100, SR-105). Technischer Stand, rechtlich nicht geprüft.

- **Zweck:** Abschluss einer Selbstlern-Lektion über Prüfungsfragen; Rückmeldung an die lernende Person; Unterstützung durch Trainer:innen; Verbesserung der Fragen in aggregierter Form.
- **Betroffene:** Lernende.
- **Daten:** je Durchgang (`pruefung_durchgang`): Nummer, Fragenzahl, Zeitpunkte, Zahl richtiger Antworten, bestanden, gewertet; gezogene Fragen mit Reihenfolge der Optionen (`pruefung_durchgang_frage`); je Antwort (`pruefung_antwort`, unveränderlich): Frage, Durchgang, gewählte Option, richtig oder falsch, Zeitpunkt. Daraus folgt der Lektionsabschluss in `unit_progress`.
- **Automatische Wertung:** bestanden ab 70 %, gewertet höchstens drei Durchgänge; Folge ist nur der Lektionsabschluss, Weiterüben bleibt möglich. Bewertung nach Art. 22 DSGVO nicht rechtlich geprüft.
- **Rechtsgrundlage (Vorschlag, nicht geprüft):** Art. 6 Abs. 1 lit. b DSGVO; für die aggregierte Auswertung Art. 6 Abs. 1 lit. f DSGVO.
- **Empfänger und Sichtbarkeit:** die lernende Person (eigene Durchgänge und Rückmeldungen); Trainer:innen mit Termin in der Kohorte technisch je Person für das Programm der Prüfung (`fn_trainer_sieht_pruefung`), die Oberfläche zeigt es derzeit nicht; Team der Akademie (AfCJ admin). Auswertung nur aggregiert (`scripts/sql/pruefung_auswertung.sql`), Ergebnisse als Häufigkeiten.
- **Speicherort:** Supabase, Frankfurt (wie oben).
- **Löschfrist:** Antworten und Durchgänge nach Abschluss der Pilotauswertung, spätestens zwölf Monate nach Ende der Qualifizierung; eine automatische Löschung ist nicht eingerichtet (von Hand, `loeschweg.md`). Beim Löschen des Kontos werden sie mitgelöscht. Der Lektionsabschluss bleibt Nachweis wie Tätigkeit 3.
- **Entschieden 03.12.2026 (Produkt-Lead):** Löschfrist wie oben und Text der Datenschutzerklärung (Abschnitt „Prüfungsfragen“, automatische Wertung); rechtliche Prüfung steht aus.

### 3c. Übungen in Selbstlern-Lektionen

Seit Migration 0083 (SR-114, SR-115), Empfehlung seit 0086. Technischer Stand, rechtlich nicht geprüft.

- **Zweck:** Üben in der Lektion mit Rückmeldung; Anzeige, was gelöst ist; Empfehlung passender Videos und Übungen nach nicht bestandenem Test; Unterstützung durch Trainer:innen; Verbesserung der Übungen in aggregierter Form.
- **Betroffene:** Lernende.
- **Daten:** je Versuch (`uebung_versuch`, unveränderlich): Station, Teilschritt zum Zeitpunkt des Versuchs, Nummer, Antwort (Auswahl, Reihenfolge oder angetippte Stelle im Bild in Prozent), richtig oder falsch, ob die Lösung vorher gezeigt wurde, Zeitpunkt; je Anzeigen der Lösung (`uebung_loesung_gezeigt`): Station, Zeitpunkt. Die Empfehlung (`fn_lektion_empfehlung`) wird bei jedem Aufruf aus den eigenen Prüfungsantworten (Tätigkeit 3b) berechnet und nicht gespeichert.
- **Automatische Wertung:** richtig oder falsch je Versuch nach festen Regeln; keine Folgen für Fortschritt oder Nachweise. Die Empfehlung ist nur ein Hinweis.
- **Rechtsgrundlage (Vorschlag, nicht geprüft):** Art. 6 Abs. 1 lit. b DSGVO; für die aggregierte Auswertung Art. 6 Abs. 1 lit. f DSGVO.
- **Empfänger und Sichtbarkeit:** die lernende Person; Trainer:innen mit Termin in der Kohorte technisch je Person (`fn_trainer_sieht_uebung`), die Oberfläche zeigt es derzeit nicht; Team der Akademie (AfCJ admin). Empfehlung nur für die Person selbst. Aggregierte Auswertung geplant, noch kein Skript.
- **Speicherort:** Supabase, Frankfurt (wie oben).
- **Löschfrist:** Versuche und gezeigte Lösungen nach Abschluss der Pilotauswertung, spätestens zwölf Monate nach Ende der Qualifizierung; eine automatische Löschung ist nicht eingerichtet (von Hand, `loeschweg.md`). Beim Löschen des Kontos werden sie mitgelöscht.
- **Entschieden 08.12.2026 (Produkt-Lead):** Löschfrist wie Tätigkeit 3b und Text der Datenschutzerklärung (Abschnitt „Übungen in Lektionen“, Empfehlung im Abschnitt „Prüfungsfragen“); rechtliche Prüfung steht aus.

### 3d. Lern-Ereignisse für die Pilot-Auswertung

Seit Migration 0090 (Evaluation Modul IV, Entscheidung Produkt-Lead 10.12.2026). Technischer Stand, rechtlich nicht geprüft.

- **Zweck:** Auswertung des Pilots in aggregierter Form: Wird der Sprachtrainer genutzt, und werden Empfehlungen nach nicht bestandenem Abschlusstest angeklickt? Kein Nachweis, keine Leistungsbewertung einzelner Personen.
- **Betroffene:** Lernende mit Einschreibung (ohne Einschreibung, z. B. AfCJ admin oder Trainer:innen, wird nichts gespeichert).
- **Daten** (`lern_ereignis`): Zeitpunkt, Person, Organisation, Art (`sprachtrainer_geoeffnet` mit Modul und Reiter; `empfehlung_geklickt` mit Lektion und Ziel-Kennung, z. B. „teilschritt:ansehen:2“, „gezielt_ueben“, „kachel:ueben“; seit 0092 `vokabel_geoeffnet` mit Wort-Kennung aus der Vokabelquelle und Ort: lektion, uebung, wissens_check, hilfe, chat; seit 0103 `pruefungstrainer_geoeffnet` mit Einstieg: home, stundenplan, abschlusstest). Keine Inhalte, keine Titel, kein Freitext. Gleiches Ereignis innerhalb von 3 Sekunden nur einmal.
- **Rechtsgrundlage (Vorschlag, nicht geprüft):** Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an der Verbesserung der Qualifizierung).
- **Empfänger und Sichtbarkeit:** nur Team der Akademie (AfCJ admin); weder die Person selbst noch Trainer:innen. Auswertung nur aggregiert (`scripts/sql/lern_ereignis_auswertung.sql`), ohne Team- und Trainer-Konten.
- **Speicherort:** Supabase, Frankfurt (wie oben).
- **Löschfrist:** wie die Ereignisse im Praxisflow (3a): nach Abschluss der Pilotauswertung, spätestens zwölf Monate nach Ende der Qualifizierung; von Hand (`loeschweg.md`). Beim Löschen des Kontos, der Lektion oder des Moduls werden die Zeilen mitgelöscht.

### 3e. KI-Vorschläge für Kontrollschritte (Claude-API)

Stand 21.12.2026: **Erprobung**, noch nicht in der Plattform. Ein internes Testskript schickt Musteraufträge (Namen entfernt) an die Claude-API und prüft, ob das passende Prüfprotokoll erkannt wird; dabei werden keine personenbezogenen Daten verarbeitet. Geplant ist ein Knopf „Vorschlag erstellen“ im Trainer-Bereich (Inhalte › Praxisaufträge). Mit dessen Release wird die Datenschutzerklärung ergänzt; bis dahin gilt dort „keine KI-Dienste“. Technischer Stand, rechtlich nicht geprüft; Entwurf und offene Fragen in Asana (Karte „Automatische Zuordnung von Prüfungsprotokollen zu Aufträgen“, Unteraufgabe Datenschutz).

- **Zweck:** Trainer:innen beim Anlegen der Kontrollschritte einer Praxisaufgabe unterstützen. Die KI liest Merkmale aus dem Auftragstext, die Plattform wählt das Prüfprotokoll nach festen Regeln, die KI formuliert Entwürfe der Schritte. Eine Trainer:in prüft jeden Schritt, bevor Lernende ihn sehen.
- **Betroffene:** Trainer:innen (wer einen Vorschlag erstellt und prüft). Lernende sind nicht betroffen.
- **Daten an Anthropic:** Titel, Beschreibung und Text des Auftragsblatts einer Praxisaufgabe, Namen vorher entfernt. Keine Daten von Lernenden, keine Konto- oder Kennungsdaten.
- **Daten bei uns:** Kontrollschritte mit Herkunft „KI-Vorschlag“, Person und Zeitpunkt des Erstellens und Prüfens (`kontrollschritt`, `kontrollschritt_protokoll`, siehe 3a).
- **Rechtsgrundlage (Vorschlag, nicht geprüft):** für die Daten der Trainer:innen Art. 6 Abs. 1 lit. b DSGVO (externe Trainer:innen) bzw. § 26 BDSG (Beschäftigte); für die Auftragstexte keine, da ohne Personenbezug.
- **Empfänger:** Anthropic Ireland, Limited (Auftragsverarbeiter), Speicherung in den USA (siehe Drittlandübermittlung); keine Nutzung zum Training (Commercial Terms). Intern: Trainer:innen mit Praxistag im Programm, Team der Akademie.
- **Löschfrist:** bei Anthropic innerhalb von 30 Tagen, bei Verdacht auf Verstoß gegen die Nutzungsrichtlinie bis 2 Jahre (Anbieterangabe). Bei uns wie die Kontrollschritte der Aufgabe.
- **Automatisierte Entscheidung:** keine (Art. 22 DSGVO). Die KI bewertet keine Lernenden; alle Vorschläge sind Entwürfe, die ein Mensch prüft.

### 4. Profilfoto und Kohortenansicht

- **Zweck:** Gruppe kennt sich, gemeinsames Lernen.
- **Betroffene:** Lernende, Trainer:innen.
- **Daten:** freiwilliges Profilfoto; Rufname mit Anfangsbuchstabe des Nachnamens.
- **Rechtsgrundlage:** Foto: Einwilligung nach Art. 6 Abs. 1 lit. a DSGVO, jederzeit widerrufbar durch Entfernen des Fotos (so auch in der Datenschutzerklärung). Namensanzeige (Rufname und Anfangsbuchstabe des Nachnamens): Art. 6 Abs. 1 lit. b DSGVO, hilfsweise lit. f (berechtigtes Interesse an einer gemeinsamen Lernumgebung); nicht rechtlich geprüft.
- **Empfänger:** Lernende derselben Kohorte und derselben Partnerorganisation; Fotos der Trainer:innen sehen ihre Lernenden; Team der Akademie.
- **Löschfrist:** Foto jederzeit selbst entfernbar; sonst wie Tätigkeit 1 (Datei im Speicher wird beim Löschen des Kontos von Hand entfernt).

### 5. Kohorten-Chat (nur wenn für die Kohorte eingeschaltet)

Der Fragen-Thread je Lektion ist auf Production abgeschaltet (`umgebungen.md`); die dort gespeicherten Beiträge sind gelöscht (`decisions.md`, 2026-11-30). Er ist deshalb keine Verarbeitungstätigkeit der Plattform.

- **Zweck:** Austausch in der Kohorte, Ankündigungen.
- **Betroffene:** Lernende, Trainer:innen, Team der Akademie.
- **Daten:** Text der Nachricht, Zeitpunkt, Kanal, Kohorte, Partnerorganisation (nicht angezeigt), Anzeigename; bei Antworten der Verweis auf die ursprüngliche Nachricht; Gelesen-Stand; Meldungen (wer welche Nachricht gemeldet hat); Reaktionen (wer auf welche Nachricht wie reagiert hat, `chat_reaktion`, SR-106; angezeigt nur als Anzahl, ausgewertet nur zusammengefasst); Zeitpunkt des Anheftens; Löschvermerk ohne Text.
- **Rechtsgrundlage:** Art. 6 Abs. 1 lit. b DSGVO.
- **Empfänger:** alle Lernenden der Kohorte (über Partnerorganisationen hinweg), Trainer:innen der Kohorte bzw. Moderierende, Team der Akademie; Löschvermerke nur das Team.
- **Löschfrist:** solange die Kohorte besteht; keine automatische Löschung nach Kohortenende. Reaktionen werden mit der Nachricht (beim Löschen) und mit dem Konto der Person gelöscht. Beim Löschen eines Kontos werden Text **und** Name der Nachrichten entfernt; es bleibt nur ein Platzhalter „gelöscht“, der Personenbezug ist damit aufgehoben.

### 6. Fachsprache-Übungen (nur wenn eingeschaltet)

- **Zweck:** Lernen der Fachsprache.
- **Betroffene:** Lernende.
- **Daten:** gespeichert wird nur, dass eine Person eine Einheit bis zum Ende durchgearbeitet hat, mit Zeitpunkt (`fachsprache_erledigt`, SR-84, 0074); ebenso, dass eine Person ein Warm-up bis zur letzten Karte durchgeblättert hat (`warmup_erledigt`, SR-84, 0076); sichtbar nur für die Person selbst und AfCJ admin, nicht für Trainer:innen. Quizantworten werden nicht gespeichert. Beim Vorlesen kann der Browser den Übungstext und Verbindungsdaten an den Browser-Anbieter senden (nicht durch die Akademie veranlasst).
- **Rechtsgrundlage:** Art. 6 Abs. 1 lit. b DSGVO.
- **Löschfrist:** mit dem Konto der Person (`on delete cascade`, `loeschweg.md`).

### 6a. Videos von YouTube in Lektionen (SR-102)

- **Zweck:** Erklärvideos direkt in der Lektion zeigen.
- **Betroffene:** Lernende, die ein Video laden.
- **Daten:** Die Plattform speichert nur, dass eine Person ein Video auf der Fokus-Seite des neuen Lektionslayouts geladen hat (erstes Laden, `material_geoeffnet`, 0085, siehe Tätigkeit 3); keine Position, Dauer oder Wiedergabe. Erst nach dem Klick auf „Video laden“ überträgt der Browser IP-Adresse, aufgerufene Seite und technische Angaben zu Browser und Gerät an YouTube (erweiterter Datenschutzmodus, youtube-nocookie.com); vorher wird nichts von YouTube geladen.
- **Rechtsgrundlage:** Einwilligung durch den Klick (Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG).
- **Empfänger:** Google Ireland Limited (eigene Verantwortung von YouTube, kein Auftragsverarbeiter); Übermittlung in die USA möglich (Google ist nach dem EU-US Data Privacy Framework zertifiziert).
- **Löschfrist:** „geöffnet“ wie Tätigkeit 3 (mit dem Konto gelöscht); bei YouTube nach dessen Vorgaben.

### 7. Betrieb, Sicherheit und Backups

- **Zweck:** sicherer Betrieb der Plattform, Wiederherstellung nach Fehlern.
- **Betroffene:** alle Nutzer:innen.
- **Daten:** technische Protokolle der Anbieter (IP-Adresse, Zeitpunkt, aufgerufene Seite, Browser); vollständige Datenbank-Sicherungen.
- **Rechtsgrundlage:** Art. 6 Abs. 1 lit. f DSGVO.
- **Empfänger:** Auftragsverarbeiter Vercel und Supabase.
- **Löschfrist:** Protokolle nach Vorgaben der Anbieter; Backups täglich, 7 Tage aufbewahrt (Dateien im Speicher werden nicht gesichert).

### 8. Anfragen von Betroffenen

- **Zweck:** Bearbeitung von Auskunfts-, Lösch- und anderen Anfragen nach Art. 15–21 DSGVO.
- **Betroffene:** anfragende Personen.
- **Daten:** Anfrage, Kontaktdaten, Vorgangsnummer, Ergebnis (nur Zahlen, keine Inhalte).
- **Rechtsgrundlage:** Art. 6 Abs. 1 lit. c DSGVO.
- **Empfänger:** Geschäftsführung (Freigabe), ausführende Person im Team.
- **Löschfrist:** 3 Jahre nach Abschluss der Anfrage, als Nachweis der Bearbeitung (Entscheidung Geschäftsführung 18.10.2026).

### 9. Live-Unterricht in Microsoft Teams (vorläufig, außerhalb der Plattform)

- **Zweck:** Durchführung der Live-Lektionen; die Plattform enthält nur den Link zum Termin.
- **Betroffene:** Lernende, Trainer:innen.
- **Daten:** Name bzw. Anzeigename, ggf. E-Mail-Adresse, Bild und Ton während des Termins (keine Aufzeichnung, Stand 18.10.2026), Teilnahme- bzw. Anwesenheitslisten (in Klassenräumen automatisch), Chat in Teams.
- **Rechtsgrundlage:** Art. 6 Abs. 1 lit. b DSGVO.
- **Verantwortlich:** Der Teams-Bereich gehört dem Partner. Die Akademie stellt den Link bereit, ihre Trainer:innen leiten die Termine, und sie bestätigt die Anwesenheit auf der Plattform (ggf. anhand der Teams-Liste) für eigene Zwecke. Damit liegt wahrscheinlich eine gemeinsame Verantwortlichkeit (Art. 26 DSGVO) vor; zu klären.
- **Empfänger:** Microsoft (Auftragsverarbeiter des Partners).
- **Löschfrist:** nach den Vorgaben des Partners.
- **Klärung mit dem Partner** (wer wofür verantwortlich ist, Vereinbarung nach Art. 26 DSGVO): Asana-Karte „Datenschutz: Verarbeitungsverzeichnis erweitern und Teams-Verantwortung mit dem Partner klären“.

### 10. Ablage in Google Drive (vorläufig, außerhalb der Plattform)

- **Zweck:** Ablage von Lernmaterial, SCORM-Paketen, Fachsprache-Bildern und Trainerfotos.
- **Betroffene:** Trainer:innen (Fotos); Lernende nur, falls Listen dort liegen (Lernendenlisten gehören nicht dorthin, sie liegen nur lokal).
- **Daten:** Fotos der Trainer:innen (mit Einwilligung); sonst keine Personendaten vorgesehen.
- **Rechtsgrundlage:** Einwilligung der Trainer:innen (Art. 6 Abs. 1 lit. a DSGVO) bzw. Art. 6 Abs. 1 lit. b DSGVO.
- **Empfänger:** Google (Auftragsverarbeiter, Vertrag über Google Workspace prüfen).
- **Löschfrist:** solange die Person als Trainer:in tätig ist bzw. bis zum Widerruf.

## TOM (technische und organisatorische Maßnahmen, Kurzfassung)

- **Zugriff:** Rechte je Rolle und Kohorte in der Datenbank erzwungen (Row Level Security auf jeder Tabelle, getestet in `supabase/tests`); Zugriffsregeln in `docs/access-matrix.md`.
- **Anmeldung:** ohne Passwort per Einmallink; Konten legt nur das Team an. Eine Sitzung endet in Production nach 14 Tagen ohne Nutzung und spätestens 30 Tage nach dem Login; Abmelden beendet nur die Sitzung auf dem aktuellen Gerät (SR-99, `docs/runbook.md`, Abschnitt 7).
- **Mandantentrennung:** jede Tabelle einer Partnerorganisation mit `organisation_id`.
- **Unveränderlichkeit:** Anwesenheit und Prüfungen werden nicht geändert, Korrekturen als neuer Eintrag.
- **Speicherort:** Datenbank und Dateien in der EU (Frankfurt); Dateien nur über zeitlich begrenzte Links.
- **Protokolle:** keine personenbezogenen Daten und keine Nachrichteninhalte in App-Logs.
- **Verschlüsselung:** Übertragung per HTTPS; Verschlüsselung der gespeicherten Daten durch Supabase (Anbieterangabe, nicht geprüft).
- **Backups:** täglich, 7 Tage (`docs/runbook.md`).
- **Änderungen:** Datenbank nur über geprüfte Migrationen, Release mit Probelauf, getippter Freigabe, automatischen Tests (Pflicht-Checks auf `main`) und Prüfung auf Staging; eine Zweitfreigabe durch eine zweite Person ist vorerst keine Pflicht (`docs/release.md`, `docs/decisions.md` 2026-11-04).
- **KI-Dienst (3e):** Aufruf nur über den Server; der API-Schlüssel liegt als geheime Umgebungsvariable bei Vercel (bisher nur Preview) und erscheint nie im Browser; Ausgabenlimit in der Claude Console; Namen werden vor jeder Übermittlung entfernt, übermittelt werden nur Auftragstexte.
- **Zugänge des Teams:** eigene Konten in Supabase und GitHub; Vercel und Brevo als geteilte Konten (Zwei-Faktor-Anmeldung für Brevo nach dem Start).

## Offene Aufgaben

Die Aufgaben selbst stehen in Asana; hier nur der Verweis.

- Auftragsverarbeitungsverträge von Supabase, Vercel und Brevo als PDF ablegen: Asana-Karte „Datenschutz: Restpunkte ohne Ort aus dem Doku-Aufräumen klären“.
- Verzeichnis um die übrigen Tätigkeiten der Akademie erweitern: Asana-Karte „Datenschutz: Verarbeitungsverzeichnis erweitern und Teams-Verantwortung mit dem Partner klären“.
- Teams: gemeinsame Verantwortlichkeit mit dem Partner (Tätigkeit 9): Asana-Karte „Datenschutz: Verarbeitungsverzeichnis erweitern und Teams-Verantwortung mit dem Partner klären“.
- Aufbewahrungspflichten (AZAV) für Nachweise: Asana-Karte „Rechtliche Fragen klären“.
- Rechtliche Prüfinstanz für Datenschutzerklärung, Einwilligung und Löschweg: Asana-Karte „Rechtliche Fragen klären“.
- Automatische Löschung der Praxisflow-Ereignisse nach zwölf Monaten (Tätigkeit 3a): Asana-Karte „Datenschutz: Praxisflow-Ereignisse nach 12 Monaten automatisch löschen (nach dem Start)“.
- Anthropic (Tätigkeit 3e): DPA und Liste der Unterauftragsverarbeiter als PDF ablegen, Risikoanalyse zur Übermittlung in die USA (TIA) analog `docs/tia-supabase.md`, Entscheidung über Zero Data Retention: Asana-Unteraufgabe „Datenschutz: Anthropic als Auftragsverarbeiter (AVV, Verarbeitungsverzeichnis)“.
