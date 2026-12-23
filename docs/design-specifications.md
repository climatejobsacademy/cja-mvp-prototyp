# Design Specifications — Qualifizierungsplattform Elektrofachkraft Erneuerbare Energien (Prototyp)

> Quelle: Notion-Seite "MVP April 2027: Design Specifications" unter „Wie es
> aussieht“ (schließt die im ursprünglichen Projekt-Briefing vorgesehene, in den
> Schritten 1–6 des früheren Playbooks, heute „Wie wir arbeiten“, aber nicht
> verortete Lücke "Design Specifications").
>
> Diese Datei wird zusammen mit `data-model.md` und `access-matrix.md` gelesen —
> sie liefert das Design-System-Fundament und die kritischsten User-Flows, so
> weit spezifiziert, dass Claude Code sie bauen kann, ohne visuelle
> Grundsatzentscheidungen selbst zu treffen. Bewusst schlank, kein vollständiges
> UI-Kit vor dem Prototyp.

## 1. Design-Prinzipien (Design-System-Fundament)

| Frage | Antwort / Entscheidung | Status |
|---|---|---|
| Komponentenbibliothek | shadcn/ui + Tailwind — kuratierte, zugängliche Komponenten statt Eigendesign, Standard-Stack für Teams ohne Designer:in, die KI-gestützt bauen | Entschieden 2026-09-09 |
| Ton & Stil | Nüchtern-pragmatisch, passend zur Zielgruppe (Fachkräfte im Elektrohandwerk, Quereinsteiger:innen) | Entschieden 2026-09-09 |
| Corporate-Design-Tokens (Farben, Logo, Schrift) | **Primärfarben:** Eco Green `#239669` (Marken-/Aktionsfarbe für große UI-Elemente, Buttons, Icons — 3.72:1 auf Weiß, reicht für große Schrift/UI, nicht für Fließtext), Charge Green `#A2E500` (nur als Hintergrund mit dunkler Schrift, 1.53:1 auf Weiß reicht nicht als Vordergrundfarbe), Eco Deep Green `#23321E` (Haupt-Textfarbe, 13.58:1 auf Weiß — beste Wahl für Fließtext und kleine Icons). **Sekundärfarben:** Lylac `#9164E1` (4.11:1 auf Weiß, für große Schrift/UI-Umrandungen ok, für Fließtext knapp zu hell), Coral `#FFA573` (1.93:1 auf Weiß, wie Charge Green nur als Hintergrundfarbe geeignet). **Ergänzt 2026-09-18 (Produkt-Lead, Login-Branding):** Off-White `#F5F5F0`, reine Hintergrundfläche (z. B. Bildpanel-Hintergrund), ersetzt nicht das App-weite Weiß (`--background`). **Revidiert 2026-09-28:** Off-White ist ab jetzt `--background` (App-weiter Seitenhintergrund); Cards bleiben `#ffffff`, um sich vom Untergrund abzuheben. **Zurückgenommen 2026-09-29:** `--background` ist wieder `#ffffff`, Off-White bleibt reine Hintergrundfläche (z. B. Login-Bildpanel). **Ergänzt 2026-10-09 (Geschäftsführung, Home v6, `docs/design_handoff_home_v6/`, SR folgt):** Lylac hell `#B79BF0` und Eco Green hell `#9FDCC0` nur als Vordergrund auf Eco Deep Green (5.79:1 bzw. 8.71:1); Coral-Text `#A9541C` für Praxis-Beschriftung auf Weiß (5.29:1; auf der Warn-Fläche `#FFE4D5` nur 4.36:1, dort nicht für kleinen Text); Charge-Glow (`0 0 0 6px` / `0 0 28px 6px` Charge Green mit 22 % / 45 % Deckkraft) als Hervorhebung heute relevanter Kompetenzen. **Ergänzt 2026-10-10 (Geschäftsführung, Home v12, `docs/design_handoff_home_v6/design/home-v12-referenz.html`):** kleiner Charge-Glow (`0 0 0 3px` / `0 0 12px 2px` Charge Green mit 25 % / 55 % Deckkraft) für den 24-px-Mini-Ring der „Stärkt“-Pill. **Ergänzt 2026-10-10 (Geschäftsführung, Stundenplan v2, Änderungsliste, SR-13):** Rasterlinie `#F1F3EF` (feine Stundenlinien), Heute-Fläche `#F7FAF3` (Tönung der heutigen Spalte), Flex-Fläche `#EEF7F2` (offene Selbstlern-Einträge in „Flexibel“) -- nur als Linie/Hintergrund, Text darauf Eco Deep Green. **Ergänzt 2026-10-11 (Geschäftsführung, Home freier Tag, SR folgt):** Frei-Text `#5B4636` für die Unterzeile und Tageskürzel auf der Coral-Karte „Heute frei“ (Hintergrund ist das vorhandene Coral-hell `--warning`); 7.5:1 auf `--warning`. Die übrigen Hilfsfarben des Home-v6-Briefs werden auf Off-White, `--muted-foreground` und `--border` abgebildet. **Visuelles Update 2026-10-11 (Geschäftsführung, `docs/ux/visual-update/`):** Lila ist die Plattform-Farbe (aktive Navigation, Primär-Buttons, Avatar), je Seite genau eine Anker-Fläche im Verlauf; Farbe zeigt die Aktivität (Live Lila, Praxis Coral, Selbstlernen Eco Green nur als helle Fläche/Icon); Charge Green (`--lime`) = jetzt/aktuell; Fortschritt neutral in Eco Deep Green. So nah wie möglich an der Marke: Text = Eco Deep Green, Seitenhintergrund `#FAFAF7` (`--page`/`--background`, etwas heller als Off-White, Wunsch Geschäftsführung; Karten weiß mit Schatten statt Rahmen, Radius 26 px; der Kalender im Stundenplan steht auf einer weißen Karte), Selbstlernen = Eco Green, Lime = Charge Green. Nur als Abstufungen der Marke, wo weiße Schrift sonst AA verfehlt: Lylac dunkel `#6E44D6` (`--brand`, Weiß 6.07:1), Lylac `#8959DF` (`--brand-2`, 4.61:1), Coral dunkel `#B9501E` (`--praxis`, 4.97:1) und `#C2551E` (`--praxis-2`, 4.55:1); helle Flächen Lylac hell `#F1EBFC`, Coral hell `#FFF1E8`, Eco Green hell `#E9F5EF`; Neutraltöne `--subtle` `#ECEDE6`, `--line` `#ECEEE8`, `--ink-muted` `#5F6B5A` (5.37:1 auf `--page`), `--ink-subtle` `#697364` (4.75:1), `--progress-track` `#E7E9E2`. Alle Werte zentral in `src/app/globals.css`. Entfallen: Lylac/Eco Green hell auf Dunkel, Rasterlinie, Flex-Fläche, Frei-Text. **Geändert 2026-10-12 (Geschäftsführung, SR folgt):** Praxis-Fläche ist das Marken-Coral `#FFA573` (`--praxis` = `--coral`, auch der Praxis-Anker), Schrift und Symbole darauf Eco Deep Green (7.0:1), nie Weiß; Coral dunkel `#B9501E` als Fläche entfällt (zu massiv). Praxis-Termine, die nicht als Nächstes dran sind, bleiben in Coral hell `#FFF1E8`. Im Praxis-Flow: Hauptknöpfe Lime, Auswahl und Häkchen Lila, Fortschritt Eco Deep Green, aktuelle Station Lime. **Schrift:** Anton für Headlines/Hero/CTA-Labels (reine Display-Schrift, für Fließtext zu schwer lesbar), Work Sans für Fließtext, UI-Labels und Formulare. Logo, Icons und Key Visuals liegen im [Brand-Assets-Ordner (Drive)](https://drive.google.com/drive/folders/1rWvlIqeL9P1OOrJBaaspzbQny-QNKYhf) — **Übernahme ins Repo ist bewusst Schritt 5, nicht Teil dieser Datei/dieses Commits.** | Werte erfasst 2026-09-09, WCAG-Einsatzregeln festgelegt |
| Barrierefreiheit | Ziel: WCAG 2.1 AA von Anfang an (nicht nachrüsten) — umsetzbar über shadcn/ui, dessen Basis (Base UI) Tastaturbedienung, ARIA-Rollen und Fokus-Management für die meisten Komponenten schon mitbringt. Eigene Aufgabe bleibt: Fokus-Ring-Kontrast erhöhen (Standard 2.4:1, gefordert 3:1), Platzhaltertext-Kontrast prüfen (`text-muted-foreground` liegt oft unter 4.5:1), Alt-Texte/Screenreader-Labels für Icons und Kompetenz-Dashboard, `prefers-reduced-motion` bei Animationen | Entschieden 2026-09-09 |
| Referenz-Plattformen / Vorbilder | — | Bewusst übersprungen 2026-09-09 — für den Prototyp nicht vertieft, geplant für die nächste Phase mit dedizierter UX-Kapazität |
| Icons | Interaktive UI-Icons (Buttons, Navigation, Status) über die Standard-Icon-Bibliothek von shadcn/ui (Lucide) statt eigener Icons — konsistent, mit denselben Fokus-/Kontrast-Garantien wie die übrigen shadcn-Komponenten. Das eigene Icon-Set wird gezielt für Marken-/Illustrations-Zwecke eingesetzt (z. B. Kategorie-Icons für Praxistag-Tätigkeiten, Onboarding), nicht für jedes UI-Element. Quelle: [Brand-Assets-Ordner (Drive)](https://drive.google.com/drive/folders/1rWvlIqeL9P1OOrJBaaspzbQny-QNKYhf) — Übernahme ins Repo erfolgt in Schritt 5 | Entschieden 2026-09-09 |
| Semantische Farben (Erfolg / Warnung / Info / Fehler) | shadcn/ui bringt von Haus aus nur `destructive` (Fehler/kritische Aktionen) mit — `success`/`warning`/`info` fehlen und müssen ergänzt werden. Erfolg = Eco Green/Eco Deep Green, Warnung = Coral, Info = Lylac — jeweils als helle Hintergrundfläche mit Eco Deep Green als Text/Icon-Farbe (nicht als Textfarbe direkt, Kontrastgründe s. o.). Fehler/Destructive bleibt bewusst shadcn-Standard-Rot statt Markenfarbe (Rot = universelle Fehler-Konvention). **Prinzip: Status nie nur über Farbe zeigen (WCAG 1.4.1), immer zusätzlich Icon + Text-Label** — relevant vor allem für Verifizierungs-Status (pending/verified/rejected) im Praxistag-Flow und Kompetenz-Dashboard | Entschieden 2026-09-09 |

## 1.1 Seitenbreite

Ergänzt 2026-10-14 (Produkt-Lead): Die maximale Breite des Seiteninhalts ist festgelegt und
an einer Stelle gesetzt. Stand `dev` (fd3b279).

| Bereich | Maximale Breite | Seitenrand | Wo gesetzt |
|---|---|---|---|
| Inhalt und Header der Lernenden-Seiten Home, Stundenplan, Kompetenzen, Programm und der Übersicht einer Selbstlern-Lektion ohne SCORM-Paket (seit 2026-12-22) | 1120 px | 40 px (`md:px-10`, mobil 16 px) | `src/app/(learner)/layout.tsx` (`has-[[data-breit]]:max-w-[1120px]`), Header in `src/components/nav/app-nav.tsx` (`max-w-[1120px]`, `px-10`) |
| Praxisauftrag (Fokus-Rahmen) | 1120 px, Reflexion und Abschluss 768 px | 16 px, ab 768 px 40 px (`md:px-10`) | `src/components/lernen/fokus-rahmen.tsx` |
| Übrige Lektionsseiten, Praxistag und Labortag | 768 px (`max-w-3xl`, Standard des Layouts) | 16 px (`px-4`) | `src/app/(learner)/layout.tsx` (ohne `data-breit`) |
| Footer | 1280 px (`max-w-7xl`) | 24 px (`px-6`) | `src/components/footer.tsx`, einmal global in `src/app/layout.tsx` eingebunden |
| Trainer-Bereich | 768 px (`max-w-3xl`) | 16 px, ab 768 px 24 px (`md:px-6`) | `src/app/(trainer)/layout.tsx` |

Die Breiten gelten einschließlich des seitlichen Rands (Tailwind rechnet mit
`border-box`); bei 1120 px bleiben für den Inhalt also höchstens 1040 px.

Entscheidung Geschäftsführung vom 13.10.2026 nach Vergleich von 1080, 1120, 1200 und 1280 px;
umgesetzt in PR #97 (zuvor 1080 px aus PR #85).

Umsetzung: Die Breite ist zentral im Layout der Lernenden-Seiten
(`(learner)/layout.tsx`) und im Header (`components/nav/app-nav.tsx`) gesetzt.
Seiten wählen die breite Variante nur über das Attribut `data-breit` am
Wurzelelement (Home, Stundenplan, Kompetenzen, Programm, Übersicht der Selbstlern-Lektion) und setzen keinen
eigenen Wert. Änderungen an der Breite gehören ausschließlich dorthin und in
diese Tabelle; Footer und Trainer-Bereich setzen ihre Werte in den oben
genannten Dateien.

Hinweis: Frühere Design-Briefs (im Branch `demo`, `docs/design_handoff_*`) nennen
abweichende Werte (Kompetenzen v1: 1200 px, Programm v8 und Stundenplan v2:
1240 px; Home v6 nennt 1120 px). Für die Breite maßgeblich ist dieser Abschnitt.

Nicht Teil dieser Festlegung: Login (Formular `max-w-[380px]`) und die
statischen Seiten Datenschutz, Impressum und Barrierefreiheit (`prose`,
Lesebreite).

## 1.1a Bausteine der Lernenden-Oberfläche

Entschieden 2026-12-22 (Produkt-Lead), gilt für Seiten, die auf die Bausteine in
`src/components/lernen` umgestellt sind; alle anderen Seiten bleiben bei Abschnitt 1:

- Höchstens eine große farbige Fläche je Seite, die Hauptkarte, einfarbig in `--brand`
  (ohne Verlauf). Lime trägt nur die eine Hauptaktion.
- Listen und Karten sind weiß mit Rand (`--line`), ohne Schatten.
- „Noch nicht geschafft“ steht in Coral hell (`--praxis-tint`) statt auf der lila Fläche,
  freundlich und nie rot.
- Text ist dunkel und mindestens 16 px groß, Tippflächen mindestens 44 px.
- Eine Sache zur Zeit (Video, Übung, Test, Schritt im Praxisauftrag) steht im
  Fokus-Rahmen: oben Schließen, Ort und Chat, unten die Hauptaktion. Nichts schwebt
  über dem Inhalt.
- Nummerierte Schritte (Weg) nur für eine feste Reihenfolge, nie für Freiwilliges.
- Token `--control` (`#78836f`): Rand von Bedienelementen auf Weiß oder `--page`,
  mindestens 3:1. `--line` ist dafür zu hell und bleibt für reine Trennlinien.

## 1.2 Dienste mit Personendaten

Diese Grundsätze gelten für jede Funktion, die einen externen Dienst einbindet.
Die Bewertung der heutigen Dienste (Hosting, Datenbank, Mailversand) steht in
`decisions.md`, die Regeln für den Code in `CLAUDE.md`.

- Jeder Dienst, der Personendaten verarbeitet, braucht einen
  Auftragsverarbeitungsvertrag, bevor er produktiv genutzt wird.
- Personendaten verlassen die Datenbank in Frankfurt nur für den Mailversand
  und für die Darstellung der App. Der Hosting-Dienst rendert die Seiten und
  soll selbst keine Personendaten der Lernenden speichern; das ist eine
  eigene Einschätzung des Teams, rechtlich nicht geprüft.
- Analytics- und Tracking-Dienste, insbesondere US-amerikanische, werden nicht
  ohne ausdrückliche Entscheidung eingebaut. Das Vorgehen ohne Banner im Pilot
  gilt nur, solange keiner läuft (`decisions.md`, Eintrag zur Consent-Bewertung).
- Neue Dienste mit Personenbezug, etwa ein Speicher für hochgeladene Dateien,
  Sprachdienste oder ein KI-Assistent, werden erst nach einer Bewertung
  eingebunden, die Vertrag, Verarbeitungsort, Aufbewahrung, Löschweg und die
  Ergänzung der Datenschutzerklärung klärt.
- Es werden keine proprietären Dienste des Hosting-Anbieters genutzt (Regel 11 in
  `CLAUDE.md`), damit ein Wechsel des Hosters möglich bleibt.

## 1.3 Sprache und Begriffe

Entschieden 2026-11-10 (Produkt-Lead, `decisions.md`). Ein Begriff je Sache, in allen Texten für Lernende und Trainer:innen gleich. Anrede in der App: du; Rechtsseiten: Sie. Gendern mit Doppelpunkt (Trainer:in, Trainer:innen).

| Sache | Begriff | Nicht verwenden |
|---|---|---|
| Vorlage, die geübt wird (Programm, Kompetenzen) | Praxisaufgabe | – |
| Bearbeitung einer Praxisaufgabe durch eine lernende Person | Praxisauftrag (im Praxisflow kurz „Auftrag“) | Praxisaufgabe, Praxistag (für den Auftrag) |
| Tag mit Praxisaufträgen | Praxistag | – |
| Papier-Dokument zu Beginn eines Praxisauftrags | Arbeitsauftrag | – |
| Live-Veranstaltung | Live-Unterricht; Kurzlabel „Live“; der Teams-Link heißt „Live-Raum“ | Live-Termin, Live-Lektion, Live-Session |
| Selbstlern-Inhalt | Selbstlern-Lektion; Kategorie „Selbstlernen“ | Selbstlernmodul, Selbstlern-Einheit, Einheit, SCORM-Paket |
| Status eines Eintrags (Haken, Stundenplan, Prüfpunkt) | erledigt | fertig, absolviert, besucht, durchgeführt |
| Lektion oder Praxisauftrag dauerhaft fertig | erledigt (seit 07.12.2026 ein Statuswort für alles; `abgeschlossen` nur noch als Datenbankwert) | abgeschlossen, geschafft, fertig |
| Lob im Erfolgsmoment (Abschluss-Bildschirm, Rückblick) | Geschafft! | nicht als Statuswort |
| Zählt für die Kompetenzen | angerechnet | – |
| Kompetenzschritt fertig | erreicht | – |
| Prüfung durch Akademie oder Trainer:in | bestätigt / wird bestätigt | verifiziert, Verifizierung |
| Kompetenz und ihre Teile | Kompetenz, Kompetenzschritt | „Schritt“ allein |
| Lerngruppe | Lernende lesen „Gruppe“ (seit 2026-12-23), Trainer-Bereich und Verwaltung „Kohorte“ | Kohorte bei Lernenden (Ausnahme: Foto-Einwilligung „Gruppe (Kohorte)“ und Chat-Regeln) |
| Mitlernende Person bei der Einschätzung | eine Person aus deiner Gruppe; kurz in Tabellen „Gruppe“ (Entscheidung 23.12.2026, Oberfläche der Lernenden; im Trainer-Bereich bleibt „Peer“) | Peer, Mitlernende:r, lernende Person |
| Einschätzung der Trainer:in | Einschätzung der Trainer:in | Trainer-Einschätzung |
| Fragen-Thread einer Lektion | Fragen zur Lektion | Chat (Chat heißt nur der Kohorten-Chat) |
| Bereiche | Home, Stundenplan, Kompetenzen, Programm; Verweise mit diesen Namen („Zum Stundenplan“) | Startseite |
| Anmelden | anmelden, abmelden, Anmeldelink | einloggen, Login-Link |
| Absender | Academy for Climate Jobs | AfCJ, Akademie, das Team |
| Pläne im Praxisflow | Pläne und Zeichnungen | Pläne und Skizzen |
| Ort der Ausbildung im Pilot | nicht „Betrieb“ (Pilot-Regel, CLAUDE.md) | Betrieb |
| Zeit und Datum | „13:00“ ohne „Uhr“; in Listen „Mo, 19.10.“, in Sätzen „Montag, 19.10.“ | – |

## 2. Kritische Flows

Priorisierung entschieden am 2026-09-09: 1. Praxistag-Flow — 2. Learner Day
View/Schedule — 3. Kompetenz-Dashboard — 4. Content Library/Lektionsansicht
(niedrigere Priorität, kann nach Pilotstart folgen).

### 2.1 Praxistag-Flow (Priorität 1)

| Screen / Schritt | Elemente | Datenbezug (siehe `data-model.md`) | Offene Fragen / Entscheidung |
|---|---|---|---|
| Mein Schedule (Programm / Woche / Tag) | Ansicht-Umschalter, Tageskachel markiert Praxistag | `schedule_entry`, `cohort` | Entschieden 2026-09-09: Eigenes Icon (Lucide, z. B. Werkzeug) plus Text-Label "Praxistag" auf der Tageskachel, nicht nur Farbe |
| Aufgabenliste | Liste von Tätigkeiten mit Titel, Bild/Icon, Beschreibung | `field_job_type`, `field_job` | Entschieden 2026-09-09: Für den Prototyp reicht eine einfache Liste ohne Filter/Sortierung, überschaubare Anzahl Aufgaben pro Tag; Filter erst ab MVP |
| Vorbereitung | Fragen / Instruktion / Theory-Refresh zur gewählten Tätigkeit, optional verlinkte Lektion | `field_job_type.vorbereitung_text` / `vorbereitung_content_id` | Entschieden 2026-09-09: Klarer Primär-Button "Vorbereitung abgeschlossen, Einsatz starten" am Ende, danach kein weiterer Screen bis zur Bestätigung nach dem Einsatz |
| Durchführung | Kein Screen — User ist nicht am Telefon | — | — |
| Bestätigung nach Einsatz | Bestätigungs-Button "Einsatz erledigt" | `field_job.durchgefuehrt_bestaetigt_am` | Entschieden 2026-09-09: Ein Klick "Erledigt", kein Formular — passt zum schlanken Prototyp-Ansatz |
| Reflexion / Nachbereitung | Vorgegebene Auswahl-Fragen zur Reflexion/Wiederholung (kein Freitext im Prototyp), optional verlinkte Lektion | `field_job_type.nachbereitung_text` / `nachbereitung_content_id`, `field_capture` | Entschieden 2026-09-09: Vorgegebene Auswahl-Fragen, kein Freitext — schneller für Learner, einfacher auszuwerten |
| Abschluss-Hinweis | Meldung "wird verifiziert" | `verification` (Status: pending) | — |

### 2.2 Learner Day View / Schedule (Priorität 2)

Standardansicht beim Öffnen von "Mein Schedule" ist Tag (heute), mit Umschalter
zu Woche und Programm-Überblick.

| Screen / Schritt | Elemente | Datenbezug | Offene Fragen / Entscheidung |
|---|---|---|---|
| Ansicht-Einstieg "Mein Schedule" | Standardansicht Tag (heute), Umschalter zu Woche und Programm-Überblick | `schedule_entry`, `cohort`, `enrolment` | Entschieden 2026-09-09: Tabs (shadcn/ui-Standardkomponente, barrierefrei out of the box) |
| Tagesansicht — Praxistag | Verweist auf den eigenen Praxistag-Flow (siehe 2.1) | `field_job_type`, `field_job` | — |
| Tagesansicht — Theorietag | Volle Tagesagenda: alle für den Tag angesetzten Lektionen unabhängig vom Format (SCORM/Live/Repository) als gemeinsame Liste, je Eintrag Titel, Format-Icon, Status | `schedule_entry`, `lesson` (content_type), `unit_progress` | Entschieden 2026-09-09: Chronologisch nach Uhrzeit; Live-Termine bekommen einen "Jetzt beitreten"-Button in der Liste, sobald die Session beginnt |
| Wochenansicht | Kalenderartige Übersicht über die Woche, je Tag Typ-Kennzeichnung (Praxistag/Theorietag/frei) plus grobe Anzahl offener Lektionen | `schedule_entry`, `cohort` | Entschieden 2026-09-09: Zusätzlich ein einfacher Abschluss-Indikator je Tag, da die Daten über `unit_progress`/`attendance` ohnehin vorliegen. Ergänzt 2026-09-15: Klick auf einen Tag wechselt sowohl das Datum als auch den aktiven Reiter zur Tagesansicht. |
| Home (seit 22.12.2026) | Begrüßung (Anton), dann die Hauptkarte in `--brand` mit höchstens einem Lime-Knopf, darunter Zeilenlisten: „Heute außerdem“ (nur wenn etwas ansteht), „Jeden Tag ein bisschen“, „Nächster Termin“, „Das lernst du in Modul …“ mit Ring 56 px je Kompetenz. Ab 960 px zwei Spalten (1.35 : 1), rechts „Jeden Tag ein bisschen“ und „Nächster Termin“. Praxistage sind nicht mehr Coral. Text ab 16 px, im Ring 13 px | `getDayState`, `weitereHeute`, `freieLage` in `src/lib/home-tag.ts` | Entschieden 2026-12-22 (Produkt-Lead, SR-73, SR-79, SR-93, SR-109, SR-118) |
| Unterlagen in Stundenplan und Home | Termine und Lektionen mit Unterlagen: in der Tagesansicht ein eigener Knopf „Unterlagen“ (Download-Symbol) neben der Hauptaktion des Blocks bzw. neben der Selbstlern-Leiste, auch während des Live-Fensters; in der Wochenansicht nur ein Hinweis-Symbol im Block bzw. Chip (der Block führt zur Lektion, wo die Unterlagen oben stehen). Home (seit 22.12.2026): Knopf „Unterlagen“ unter der Hauptaktion des Live-Termins, danach die Zeile „Unterlagen von heute“, ohne Unterlagen „Zur Lektion von heute“. Ziel jeweils `/content/[id]…#unterlagen`; Screenreader-Text „Unterlagen“ bzw. „mit Unterlagen“; ohne Unterlagen kein Symbol | `lesson_resource` (nur `lesson_id`, RLS wie Lektionsseite) | Entschieden 2026-11-26 (Produkt-Lead, SR-68 ergänzt): zweite Tippfläche im Block der Tagesansicht ist bewusste Ausnahme von „genau eine Aktion je Termin“ (2026-10-11). Revidiert 2026-11-26 (Produkt-Lead, nach Abgleich mit dem Acceptance Check von SR-68): In der Wochenansicht springt ein Termin bzw. Chip mit Unterlagen direkt zum Abschnitt „Unterlagen“ der Lektion, damit auch dort ein Tippen zu den Unterlagen führt; im Live-Fenster führt der Block weiter in den Live-Raum |
| Warm-up Fachsprache | An Tagen mit veröffentlichter Fachsprache-Einheit zur Live-Lektion: Tagesansicht erste Zeile über dem Zeitraster (Zeile „Start“), Leiste in Eco-Green-hell mit Streifen, „Zum Start: Fachsprache · N Min“; Wochenansicht Eintrag „Fachsprache“ in der Zeile „Start“ über dem Raster; Home als Zeile in „Jeden Tag ein bisschen“. Durchgearbeitet: weiß mit grünem Streifen und Haken wie andere geschaffte Einträge | `fachsprache_einheit`, `fachsprache_erledigt` | Entschieden 2026-11-27 (Produkt-Lead, SR-84 ergänzt): löst „Fachsprache steht mit in Flexibel“ (2026-10-17) ab |
| Warm-up als Flashcards | Ab Modul IV (Einstiege seit SR-109, 22.12.2026): Home Zeile „Sprachtrainer“ in „Jeden Tag ein bisschen“ (Hantel, rechts „N Wörter“, erledigt Haken mit „Erledigt“); Stundenplan Tagesansicht „Sprachtrainer · N Wörter“ als erste Zeile, Wochenansicht Hantel, „Sprachtrainer“, Haken; ein Tag mit Warm-up zeigt keine Einheit alter Form. Seite: Fortschrittsbalken in Lila mit „Karte n von N“, Karte vorne Eco-Green-hell (Wort groß, Bild mit Zoom, darunter die Bildquelle, falls vorhanden, zentriert in 14 px, ebenso im Vokabelklick-Fenster linksbündig unter dem Bild; ohne Bild oder wenn es nicht lädt: weiße Fläche mit Symbol „Bild aus“ im Kreis `bg-self-tint`/`text-self` und „Zu diesem Wort gibt es kein Bild.“; gilt auch im Sprachtrainer), hinten `bg-subtle` (Erklärung, Beispiel in weißem Kasten), Vorlesen je Karte; Knöpfe „Zurück“, „Umdrehen“ (Rand, weiß), „Nächste Karte“ bzw. „Fertig“ (Lime); Abschluss „Geschafft!“ wie die Einheit mit „Noch einmal ansehen“ | `warmup`, `warmup_vokabel`, `vokabel`, `warmup_erledigt` | Entschieden 2026-12-02 (Produkt-Lead, SR-84 ergänzt): Kartenzahl statt Dauer; 2026-12-03 (Produkt-Lead, SR-84 und SR-101 ergänzt): Hinweis statt Bild |
| Sprachtrainer | Einstiege (seit 22.12.2026, SR-108/109): Zeile „Sprachtrainer“ auf Home, Eintrag im Stundenplan, Vokabelklick und am Warm-up-Ende: „Weiter üben im Sprachtrainer“. Seite (seit 22.12.2026) im Fokus-Rahmen mit Chat: Zeile mit Modul, Tab-Leiste „Heute | Diese Woche | Modul“ (SR-110; Pill auf `bg-subtle`, aktiv `bg-ink`, Pfeiltasten), „Wort n von N“, eine Karte mit Text ab 16 px. Im Fuß ein Hauptknopf in Lime: „Erklärung zeigen“, dann „Nächstes Wort“ bzw. „Fertig“; daneben „Zurück“ und auf der Vorderseite „Nächstes Wort“. Unter der Karte „Vorderseite zeigen“, „Neu mischen“, „Liste drucken“. Ende: „Geschafft!“ mit Zahl der Wörter, Hauptknopf zurück zum Ausgangspunkt. Druckliste: Tabelle A–Z mit drei Spalten Wort (fett) | Erklärung | Beispielsatz (kursiv), ohne Bilder; im Druck ohne Navigation, Reiter, Knöpfe und Chat, Kopfzeile auf jeder Seite, Zeilen brechen nicht um | `vokabel` über `warmup_vokabel` und `warmup` (veröffentlicht), Tage aus dem Stundenplan | Entschieden 2026-12-02 (Produkt-Lead, SR-101): je Modul, gemischt, ohne Speichern (seit SR-110 außer „erledigt“ im Reiter „Heute“); Platz als Streifen in der Modul-Karte; Einstiege am Warm-up-Ende und in der Wochenansicht; Reiter und Tabelle 2026-12-04 (SR-110) |
| Kohorten-Chat: Reaktionen, Antworten, Anheften | Unter jeder nicht gelöschten Nachricht immer drei Chips „👍“, „Danke“, „Ich auch“ (`rounded-full`, 16 px, sichtbar 36 px, Tippfläche 44 px hoch) mit Anzahl; die eigene `bg-brand-tint`/`text-brand`, Antippen schaltet um; wer nicht reagieren darf, sieht nur Chips mit Anzahl > 0 ohne Knopf. Im Treffpunkt „Antworten“ neben „Melden“/„Löschen“; über dem Eingabefeld „Antwort an …“ mit Abbrechen; über der Antwort ein Zitat (linker Rand Lila, Name und Anfang, sonst „Nachricht gelöscht“), Antippen springt zur Vorlage. Angeheftete Nachricht als Streifen `bg-brand-tint` unter dem Kopf (Pin-Symbol, „Angeheftet“, Name und Anfang), Antippen springt zur Nachricht; an der Nachricht ein kleines „Angeheftet“. Moderierende: „Anheften“/„Lösen“ an jeder Nachricht und „Lösen“ im Streifen | `chat_reaktion` über `fn_chat_reaktionen` (nur Summen), `chat_nachricht.antwort_auf_id`, `chat_nachricht.angeheftet_am`, `fn_chat_reagieren`, `fn_chat_anheften` | Entschieden 2026-12-03 (Produkt-Lead, SR-106): immer alle drei Reaktionen, nur Anzahl, eine angeheftete Nachricht je Kanal |
| Chat-Karte auf Home (entfallen 07.12.2026, SR-108) | Unter „Dein Tag“, am freien Tag unter den Frei-Zeilen: weiße Karte „Chat deiner Kohorte“ (Sprechblase im Lila-hell-Kreis); angeheftete bzw. neueste Ankündigung als Fläche `bg-brand-tint` (Kennzeichen, Zeit, Name und bis drei Zeilen Text, öffnet „Ankündigungen“); „N neue Nachrichten im Treffpunkt“ (Coral-hell-Kreis, öffnet den Treffpunkt); ohne beides ein Satz als Einstieg; Knopf „Chat öffnen“ (Lila, `rounded-full`). Ohne freigeschalteten Chat keine Karte | `chat_nachricht` (Kanal „ankuendigungen“), `fn_chat_ungelesen`, `fn_chat_darf_lesen` | Entschieden 2026-12-03 (Produkt-Lead, SR-106): Platz unter „Dein Tag“ |
| Programm-Überblick | Start-/Enddatum des Programms, grobe Phasen/Module als Zeitleiste | `programme`, `module`, `cohort` (start_datum/end_datum) | Entschieden 2026-09-09: Für den Prototyp reine Orientierung, nicht interaktiv klickbar. Revidiert 2026-09-15: Programm-Phasen sind klickbar, führen zur passenden Sektion in der Content Library (/content#modul-{id} bzw. #kurs-{id}). Grund: Nutzer:innentest zeigte, dass eine reine Zeitleiste ohne Zugriff auf den Inhalt selbst nicht der Erwartung entspricht. Ergänzt 2026-09-16 (SR-58/SR-59): Bei Modulen zeigt die Modul-Phase selbst zwei unabhängige Icons -- Theorie (mind. ein Kurs im Modul) und Praxis (mind. ein `field_job_type` im Modul) -- statt einer eigenen Praxis-Zeile je Modul. Ohne Modul hängen `field_job_type`-Einträge direkt am Programm und erscheinen dort, analog zu den Kursen, als eigene, einzeln klickbare Praxis-Phasen (Klick führt zu /content#praxis-{id}). |

### 2.3 Kompetenz-Dashboard (Priorität 3)

Zwei parallele Fortschrittsansichten: Kompetenz-Fortschritt (aufklappbar bis auf
Teilschritt-Ebene) und Curriculum-Fortschritt (wie weit im Programm/Modul), beide
als einfache Prozent-Balken.

| Screen / Schritt | Elemente | Datenbezug | Offene Fragen / Entscheidung |
|---|---|---|---|
| Kompetenz-Fortschritt (Übersicht) | Je Kompetenz eine Zeile mit Fortschrittsbalken (%), ausklappbar | `competency`, `competency_evidence` | Entschieden 2026-09-09: Nach Curriculum-Reihenfolge, spiegelt wider, wie unterrichtet wird |
| Kompetenz-Fortschritt (Detail, ausgeklappt) | Teilschritte je Kompetenz mit Status (abgeschlossen/offen/in Prüfung/abgelehnt), visuelle Unterscheidung praktisch vs. theoretisch über Icon + Label, nicht nur Farbe | `competency_step`, `unit_progress`, `attendance`, `verification`, `field_capture` | Entschieden 2026-09-09: Icon plus Text-Label (z. B. "Praxis"/"Theorie"), nicht nur Farbe |
| Curriculum-Fortschritt | Paralleler Fortschrittsbalken für Programm/Modul (% abgeschlossen), unabhängig von der Kompetenz-Ansicht | `programme`, `module`, `course`, `unit_progress` | Entschieden 2026-09-09: Auf derselben Seite, parallel zum Kompetenz-Fortschritt, kein eigener Tab |
| Verifizierungsstatus sichtbar | Teilschritte mit offenem (pending) oder abgelehntem (rejected) Status werden mit Status-Icon + Text-Label markiert (Info-Farbe für pending, Warnung/Fehler für rejected) | `verification` | Entschieden 2026-09-09: Im Prototyp nur Status anzeigen, kein "Erneut einreichen"-Button; Klärung läuft vorerst außerhalb der App |

> **Hinweis für die Umsetzung:** `verification`-Status hier ist "pending" /
> "rejected" (UI-Sprache) — im Schema (`data-model.md`/`0006_progress_and_evidence.sql`)
> gibt es kein `pending`; ein `field_capture` ohne `verification`-Zeile *ist*
> pending. Siehe `docs/archiv/open-questions.md`, neuer Punkt Q-CAPTURE-PENDING-UI unten.

### 2.4 Content Library / Lektionsansicht (Priorität 4)

| Screen / Schritt | Elemente | Datenbezug | Offene Fragen / Entscheidung |
|---|---|---|---|
| Content Library (Einstieg) | Liste aller Kurse/Lektionen des Programms, gruppiert nach Kurs (Modul falls vorhanden), mit Format-Icon (SCORM/Live/Repository). Abgeschlossene Kurse bleiben sichtbar, Badge mit Häkchen-Icon + Text "Abgeschlossen" (Erfolgsfarbe Eco Green). Begonnene, noch nicht abgeschlossene Kurse zeigen einen Fortschrittsbalken (Eco Green) darunter | `course`, `module` (optional), `lesson`, `unit_progress` | Entschieden 2026-09-09: Abgeschlossene und laufende Kurse bleiben beide sichtbar, mit visueller Unterscheidung — keine Kurse werden ausgeblendet |
| Content Library — Praxis-Abschnitt | Zusätzlicher Abschnitt je Modul (bzw. ungruppiert), zeigt `field_job_type`-Einträge informativ (Titel, Beschreibung, Vorbereitungsmaterial), analog zur Kurs-Darstellung, gleiches id-Anker-Muster (`id="praxis-{id}"`) | `field_job_type` (nur `status=published`), `module`/`programme` (Zuordnung) | Ergänzt 2026-09-16 (SR-58/SR-59): rein informativ, kein eigener Abschluss-/Fortschrittsstatus wie bei Kursen — der eigentliche Nachweis läuft weiterhin über den Praxistag-Flow (siehe 2.1), nicht über die Content Library |
| Lektion öffnen — SCORM | Startet eingebetteten SCORM-Player, merkt sich Fortschritt | `lesson` (content_type=scorm), `unit_progress` | — |
| Lektion öffnen — Live | Zeigt Termin-Info; bei bevorstehender Session Link zum Beitreten. Keine Aufzeichnungs-Wiedergabe im Prototyp | `lesson` (content_type=live), `live_session` | Entschieden 2026-09-09: Sessions werden extern aufgezeichnet (z. B. Fathom), im Prototyp nicht in die Plattform eingebunden; Nutzung zur Skalierung wird nach der Testphase entschieden |
| Lektion öffnen — Repository | Öffnet verlinkte Datei/Link in neuem Tab oder als Download | `lesson` (content_type=repository) | — |
| Lektion — Abschnitt „Unterlagen“ | Bei allen Lektionsarten direkt unter dem Titel (vor Termin-Karte, Selbstlern-Ansicht oder Material-Liste), weiße Karte mit Überschrift „Unterlagen (n)“. Je Datei eine Zeile: Symbol, Titel, „Format · Größe“, Knopf „Herunterladen“ (seit 07.12.2026 weiß mit Rand, Download-Symbol, Text immer sichtbar; Hauptknopf der Lektion ist „Weiter“, seit 23.12.2026 in Lime), bei PDF und Bildern zusätzlich „Vorschau“ (Fenster über der Seite; auf dem Smartphone nur Symbol). Links mit Knopf „Öffnen“. Mehr als drei Einträge: die ersten drei, Rest hinter „Alle anzeigen“. Anker `#unterlagen` für Stundenplan und Home | `lesson_resource`, `file_asset`, Storage-Metadaten (Größe) | Entschieden 2026-11-26 (Produkt-Lead, SR-68 ergänzt): ersetzt die Kacheln „Zum Nachlesen“ ohne Download-Knopf (Entscheidung 2026-10-12), weil Lernende die Unterlagen im Pilot oft erst nach Zeigen fanden; „heruntergeladen“ weiter nur in der Browser-Sitzung |
| Lektion — Vokabelklick | In der nativen Selbstlern-Ansicht sind die Wörter der Vokabelquelle aus veröffentlichten Warm-ups des Programms gepunktet unterstrichen (Eco Green), je Schritt nur das erste Vorkommen; Antippen öffnet ein Fenster (mobil unten, Desktop mittig) mit Wort, Vorlesen, Bild, Erklärung und Beispielsatz mit Vorlesen; Schließen per X, Esc oder Klick daneben | `vokabel` (mit Formen) über `warmup_vokabel` und `warmup` (veröffentlicht) | Entschieden 2026-12-02 (Produkt-Lead, SR-24): alle Wörter der veröffentlichten Warm-ups des Programms, nur aus der Vokabelquelle |
| Filter/Suche | Für den Prototyp keine Filter/Suche, einfache Liste reicht bei überschaubarer Lektionsanzahl | — | Offen: Ab welcher Lektionsanzahl wird Suche/Filter nötig (spätestens MVP)? |

## 2.5 Account-/Profil-Menü

Ergänzt 2026-09-21 (Produkt-Lead): Ersetzt den vorherigen eigenständigen "Abmelden"-Punkt
in der Top-Nav (SR-16) durch ein reguläres Account-Menü.

| Element | Spezifikation |
|---|---|
| Trigger | Kreis mit Initialen (aus Name, Fallback: erster Buchstabe der E-Mail-Adresse), rechtsbündig in der Top-Nav, letztes Element |
| Chat (seit 2026-12-22, SR-107) | Links neben dem Profil, am Handy und am Laptop gleich: Symbol über dem Wort „Chat“ (13 px), Tippfläche mindestens 56 × 44 px, ohne Fläche. Neue Nachrichten: rote Zahl am Symbol. Neue Ankündigung: Megafon statt Sprechblase, dazu die Zahl. Kein weiterer Text |
| Dropdown-Inhalt (shadcn DropdownMenu) | 1. Kopfzeile, nicht klickbar: Name + E-Mail-Adresse — 2. Trennlinie — 3. Platzhalter/Kommentar im Code für spätere Einträge (Profil, Einstellungen/Sprache — nicht Teil des Prototyps) — 4. Trennlinie — 5. "Abmelden" als einzige aktive Aktion im Prototyp |

Begründung: Standard-Pattern für Account-Menüs bei Top-Nav-Apps (Trigger oben
rechts), Logout bewusst im Menü verschachtelt statt als eigenständiges
Top-Nav-Element, da die Plattform regelmäßig und personalisiert genutzt wird.

## 3. Admin-Oberfläche (AfCJ)

> Bewusst zurückgestellt (Entscheidung 2026-09-09): Fokus für den Prototyp liegt
> auf den Learner-Flows. Verifizierung von Field Captures und
> Fortschritts-Übersicht für AfCJ-Admin werden nach Prototyp-Start spezifiziert,
> bis dahin ggf. übergangsweise direkt in Supabase erledigt.

Ergänzung 2026-09-15: Admin-bezogene Build-now-Anforderungen, die sich vollständig
über direkte Dateneingabe/-pflege abbilden lassen (Supabase Table Editor, Storage,
SQL Editor, oder eine Terminal-Session mit Claude zur Datenauswertung/-aufbereitung),
benötigen im Prototyp keine eigene Admin-Oberfläche. Gilt für die aktuelle
Konstellation: zwei AfCJ-Admins (Produkt-Lead, Fachliche Leitung Praxis), Kohorte von bis zu ca. 11 Lernenden.
Betrifft SR-19, 20, 21, 22, 23 (Kuratierungsteil), 48, 55.

## 4. Offene Fragen

| Frage | Betrifft | Seit wann offen | Status |
|---|---|---|---|
| Welche Corporate-Design-Elemente bestehen schon genau (Farbe/Logo/Font) und wo liegen sie? | Abschnitt 1 | 2026-09-09 | Beantwortet 2026-09-09: Farben, Fonts, Logo, Icons und Key Visuals erfasst bzw. verlinkt (siehe Abschnitt 1) |
| Braucht die Content Library vor Pilotstart eine eigene Spezifikation oder reicht zunächst eine generische Listen-Ansicht? | Abschnitt 2.4 | 2026-09-09 | Beantwortet 2026-09-09: Eigene kurze Spezifikation erstellt, siehe Abschnitt 2.4 |
| Ab wann werden motivierende/gamifizierte Elemente (Fortschrittsbalken, Badges) ergänzt? | Abschnitt 1 | 2026-09-09 | Zurückgestellt auf MVP/V1 |
| Gibt es durch AZAV-Förderung zusätzlich zu WCAG 2.1 AA noch eigene Barrierefreiheits-Vorgaben? | Abschnitt 1 | 2026-09-09 | WCAG 2.1 AA als Zielstandard entschieden; ob AZAV darüber hinaus etwas verlangt, offen — ggf. beim Fördergeber nachfragen |
| Gilt das BFSG (Barrierefreiheitsstärkungsgesetz) für unser B2B-finanziertes, individuell genutztes Angebot? Falls ja: Pflicht zur Barrierefreiheitserklärung nach § 14 BFSG | Abschnitt 1 | An Rechtsberatung übergeben (2026-09-14), noch offen. WCAG 2.1 AA als Zielstandard gilt davon unabhängig. Details und Quellen: [Barrierefreiheit & Einwilligung — offene rechtliche Fragen](https://app.notion.com/p/3db48915565b81e4a5b0de82c5b4e52f) (Notion) |

## 5. Entscheidungs-Log

| Datum | Entscheidung | Begründung | Verworfene Alternative |
|---|---|---|---|
| 2026-09-09 | Komponentenbibliothek shadcn/ui + Tailwind statt Eigenentwicklung | Kein Designer:in im Team, KI-gestütztes Bauen, etablierter Referenz-Stack für genau diese Situation | Custom-Design-System von Grund auf |
| 2026-09-09 | Ton & Stil: nüchtern-pragmatisch | Passt zur Zielgruppe berufliche Qualifizierung, schnellste und konsistenteste Umsetzung mit shadcn/ui | Gamifizierter Stil (vorerst zurückgestellt) |
| 2026-09-09 | Admin-Oberfläche zunächst zurückgestellt | Fokus auf Learner-Flows für den Prototyp, begrenzte Kapazität | Admin-UI jetzt mitspezifizieren |
| 2026-09-09 | Priorisierung der Flows: Praxistag > Day View > Kompetenz-Dashboard > Content Library | Praxistag ist der komplexeste und gerade erst im Detail finalisierte Flow | Gleichrangige Behandlung aller vier Flows |
| 2026-09-09 | Ziel-Standard Barrierefreiheit: WCAG 2.1 AA von Anfang an | Bei reinem B2B-Vertrieb rechtlich unklar ob BFSG greift, aber Nachrüsten war beim alten LMS teuer; shadcn/ui (damals Radix-Basis, heute Base UI) deckt Kernanforderungen weitgehend ab | Barrierefreiheit erst bei Bedarf/Nachfrage nachrüsten |
| 2026-09-09 | Farbeinsatz nach Kontrastprüfung festgelegt: Eco Deep Green als Textfarbe, Eco Green/Lylac für große UI-Elemente, Charge Green/Coral nur als Hintergrundfarbe | Markenfarben halten nicht alle WCAG-2.1-AA-Kontraste in jeder Verwendung ein, richtig aufgeteilt bleibt die Palette trotzdem nutzbar | Palette unabhängig vom Einsatzort einheitlich verwenden |
| 2026-09-09 | Anton nur für Headlines/CTA-Labels, Work Sans für Fließtext und UI | Anton ist reine Display-Schrift, bei längeren Texten schwer lesbar; Work Sans für Bildschirme optimiert | Anton durchgängig verwenden |
| 2026-09-09 | Semantische Farben bestätigt: Erfolg = Eco Green/Eco Deep Green, Warnung = Coral, Info = Lylac, Fehler = shadcn-Standard-Rot | Konsistenz mit etablierten Farb-Konventionen (Rot = Fehler) wichtiger als durchgängiger Marken-Purismus bei seltenen negativen Zuständen | Eigene Markenfarbe auch für Fehlerzustände |
| 2026-09-09 | Bestätigung nach Praxis-Einsatz: ein Klick statt Formular | Passt zum schlanken Prototyp-Ansatz, kein zusätzliches Datenfeld nötig außer Zeitstempel | Kurzes Formular mit Dauer/Notiz |
| 2026-09-09 | Reflexion/Nachbereitung: vorgegebene Auswahl-Fragen statt Freitext | Schneller für Learner, einfacher auszuwerten; Freitext im Prototyp für alle Tätigkeiten schwer vorzubereiten | Freitext oder Kombination |
| 2026-09-09 | Content Library bekommt vor dem Piloten eine eigene Kurzspezifikation | Vermeidet Überraschungen bei Sonderfällen (Formate, Gruppierung), obwohl Flow-Priorität niedrig bleibt | Nur generische Listenansicht |
| 2026-09-09 | Abgelehnte Verifizierung: im Prototyp nur Status anzeigen, kein Resubmit-Flow in der App | Spart einen zusätzlichen Screen/Flow; Klärung bei Ablehnung ist selten und läuft außerhalb der App | Direkter "Erneut einreichen"-Button |
| 2026-09-09 | Abgeschlossene und laufende Kurse bleiben in der Content Library sichtbar, markiert mit Erfolgsfarbe/Badge bzw. Fortschrittsbalken | Orientierung für den Learner; nutzt bereits definierte semantische Farben | Abgeschlossene Kurse ausblenden |
| 2026-09-09 | Live-Session-Aufzeichnungen im Prototyp nicht in die Plattform integriert | Aufzeichnung läuft ohnehin extern (z. B. Fathom); Einbindung erst bei Skalierung relevant | Aufzeichnungen direkt im Prototyp einbinden |
| 2026-09-09 | Referenz-Plattformen/Vorbilder für den Prototyp nicht vertieft | Fehlende UX-Kapazität aktuell, bewusst auf nächste Phase verschoben | Jetzt noch selbst recherchieren |
| 2026-10-11 | Visuelles Update (Geschäftsführung, `docs/ux/visual-update/claude-code-visual-update.md`): Lila als Plattform-Farbe, ein Anker pro Seite, Aktivitätsfarben Live/Praxis/Selbstlernen, Lime für „jetzt“, Fortschritt neutral; Anton nur für Seitentitel und große Zahlen. Werte so nah wie möglich an den Markenfarben, Lylac/Coral nur als AA-Abstufung | Ruhigeres, einheitlicheres Bild über alle Seiten; Struktur, Texte und Verhalten unverändert | Werte genau wie im Brief (u. a. Text `#1F1A2E`, Coral `#E8692A`): weicher von der Marke ab und mit weißer Schrift auf Coral unter AA |
| 2026-10-12 | Praxis-Farbe = Marken-Coral `#FFA573` mit dunkler Schrift (Geschäftsführung) | Coral dunkel wirkte zu massiv; das helle Coral ist die Markenfarbe und mit Eco Deep Green gut lesbar (7.0:1) | Coral dunkel `#B9501E` mit weißer Schrift beibehalten |
| 2026-09-21 | Account-/Profil-Menü (Initialen-Kreis, oben rechts) ersetzt den eigenständigen "Abmelden"-Punkt in der Top-Nav | Standard-Pattern für Top-Nav-Apps; Logout bewusst im Menü verschachtelt statt als eigenständiges Element, da die Plattform regelmäßig und personalisiert genutzt wird | Abmelden bleibt eigenständiger Top-Nav-Punkt |

## 6. Instruktion für Claude Code

> Design-Tokens und Komponentenbibliothek respektieren, die beschriebenen Flows
> umsetzen, nichts darüber hinaus erfinden, Lücken als Rückfrage markieren statt
> zu raten. Gilt zusammen mit der Instruktion in `data-model.md` (4e): dieselben
> Grundsätze — nichts über das hier Gelistete hinaus bauen, Fehlendes als offene
> Frage zurückmelden.

*(Quelle: Notion-Abschnitt "6. Handoff an Claude Code" — dort als Ankündigung
formuliert, dass `data-model.md`s Instruktion um den Verweis auf diese Datei
ergänzt wird, sobald sie existiert. Diese Datei ist dieser Verweis; die
Ergänzung in `data-model.md` steht als kurzer Zusatz direkt unter der
ursprünglichen 4e-Instruktion, siehe dort.)*

## Nicht Teil dieser Datei (bewusst, siehe Quelle)

- **Brand-Assets** (Logo, Icons, Key Visuals aus dem [Drive-Ordner](https://drive.google.com/drive/folders/1rWvlIqeL9P1OOrJBaaspzbQny-QNKYhf)) —
  Übernahme ins Repo ist explizit "Schritt 5" und damit nicht Teil dieses Commits.
- **Admin-Oberfläche** — zurückgestellt, siehe Abschnitt 3.
- **Gamifizierte Elemente, Referenz-Plattformen** — siehe Abschnitt 4/5.
