# Gestaltung der Lernenden-Oberfläche

Gilt für alle Seiten unter `src/app/(learner)` und für Bausteine, die dort erscheinen. Wo dieses Dokument und `design-specifications.md`, Abschnitt 1, sich widersprechen, gilt für Lernende dieses Dokument. Abläufe, Seitenbreiten und Begriffe stehen weiter in `design-specifications.md` (Abschnitte 1.1, 1.3 und 2).

**Geltung:** Die Bausteine liegen in `src/components/lernen`. Gibt es den Ordner im eigenen Branch nicht, ist die Umstellung dort nicht enthalten. Dann bleiben bestehende Seiten im vorhandenen Aussehen, neue Teile halten trotzdem die Grundregeln und die Maße ein. Die Bausteine werden nicht nachgebaut.

## Zwei Bereiche, zwei Aussehen

| Bereich | Trägt | Grundlage |
|---|---|---|
| Lernende | Lila (`--brand`), Lime nur für die Hauptaktion | dieses Dokument |
| Trainer:innen und Verwaltung | Grün (eigene Werte derselben Tokens in `globals.css`) | `design-specifications.md`, Abschnitt 1 |

Der Unterschied ist gewollt. Lila kommt nicht in den Trainer-Bereich, Grün wird bei Lernenden nicht zur Hauptfarbe; dort steht es für „erledigt“ und für kleine Symbole.

## Grundregeln

Jede Seite beantwortet: Was mache ich jetzt? Wann bin ich fertig? Was bringt es mir?

1. Eine Hauptaktion je Ansicht, in Lime. Alles andere ist ein Nebenknopf oder ein Link.
2. Höchstens eine große farbige Fläche je Seite, einfarbig, ohne Verlauf.
3. Ordnen und weglassen statt dazustellen: ein kurzer Titel, höchstens eine Angabe daneben, keine Erklärtexte auf Vorrat.
4. Nummerierte Schritte nur für eine feste Reihenfolge, denn Nummern wirken wie Pflicht. Ist etwas darin freiwillig, steht „Freiwillig“ dabei.
5. „Noch nicht geschafft“ steht freundlich auf Coral hell (`--praxis-tint`), nie rot.
6. Nichts schwebt über dem Inhalt. Am Handy sind Aufgabe und Hauptaktion ohne Scrollen sichtbar.
7. Keine Serien, Ranglisten oder Punkte fürs Klicken.

## Maße und Farben

- Text ist dunkel und mindestens 16 px groß, normaler Text 17 px. Ausnahmen: Beschriftungen in Navigation und Kopf, das Zeitraster des Stundenplans, die Zahl im Fortschrittsring und Bildquellen.
- Tippflächen sind mindestens 44 px hoch und breit. Ziel ist WCAG 2.2 AA.
- Überschriften in Anton, Text in Work Sans.
- Farben nur über Tokens aus `globals.css`, keine Hex-Werte und keine Tailwind-Farben im Code.
- Lime (`--lime`) nur als Fläche mit dunkler Schrift, nie als Text oder Symbol auf hellem Grund.
- Listen und Karten sind weiß mit Rand (`--line`), ohne Schatten. Der Rand von Bedienelementen ist `--control` (mindestens 3:1; der Token kommt mit den Bausteinen, bis dahin gilt der Rand der vorhandenen Knöpfe).
- Ein Status steht nie nur in Farbe: immer mit Symbol, das Wort steht sichtbar dabei oder mindestens für Screenreader.
- Jede Seite passt auf 320 px Breite. Lange Fachwörter bekommen `UMBRUCH` aus `text.tsx`.

## Welcher Baustein wofür

| Bedarf | Baustein in `src/components/lernen` |
|---|---|
| Knopf oder Link als Aktion | `Knopf`, `KnopfLink` mit `art` „haupt“, „neben“ oder „text“ |
| Seitentitel, Abschnitt, Text, Angabe | `Titel`, `Abschnitt`, `Text`, `Angabe` |
| Liste antippbarer oder erledigter Einträge | `Liste`, `Zeile` |
| Was jetzt dran ist | `Hauptkarte` |
| Eine Sache zur Zeit (Video, Übung, Test, Schritt im Auftrag) | `FokusRahmen` |
| Feste Reihenfolge und Stand darin | `Weg`, `WegBalken` |
| Moment, in dem etwas geschafft ist | `Abschluss` |

Passt kein Baustein, wird zuerst ein vorhandener erweitert. Ein neuer Baustein gehört in diesen Ordner und in diese Tabelle, mit Begründung im Pull Request.

## Prüfen vor dem Pull Request

- Bei 390 px und 320 px Breite sowie am Laptop ansehen, mit wenig, viel und ganz ohne Inhalt.
- Einmal nur mit der Tastatur bedienen.
- Begriffe mit der Liste in `design-specifications.md`, Abschnitt 1.3, vergleichen.
- Dieselbe Sache auf den Nachbarseiten suchen: gleiches Wort, gleicher Baustein, gleiche Stelle.
