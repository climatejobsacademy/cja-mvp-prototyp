# Fragen-Thread pro Lektion

SR-74 (Thread) und SR-75 (Moderation). Schema: `supabase/migrations/0024_lektion_beitrag.sql`, Anzeige: `src/app/(learner)/content/[lessonId]/lektion-thread.tsx`. Entscheidung zur Sichtbarkeit: `decisions.md`, Eintrag 2026-10-07 „Fragen-Thread gehört der Kohorte, Ausnahme von SR-06“.

## Was gilt

- **Production:** Der Thread ist dort aus, und die Datenschutzerklärung beschreibt ihn nicht (`decisions.md`, 2026-11-30). Bevor er auf Production wieder eingeschaltet wird, muss die Datenschutzerklärung einen Abschnitt dazu bekommen.
- **Schalter `FRAGEN_THREAD` (SR-74):** Mit dem Wert `aus` zeigt keine Lektion einen Fragen-Bereich, und Schreiben, Antworten und Löschen werden abgelehnt, unabhängig von `lesson.chat_aktiv`, also auch an neu angelegten Live-Lektionen. Ohne Variable oder mit jedem anderen Wert gilt `chat_aktiv` wie unten beschrieben. Die Daten bleiben unverändert. Stand je Umgebung: `umgebungen.md`, Abschnitt „Schalter je Umgebung“. Logik: `src/lib/schalter.ts`, Test: `src/lib/schalter.test.ts`. Der Schalter wirkt in der App; ein direkter Aufruf der Datenbank-API ist weiter durch RLS und `chat_aktiv` geregelt.
- Seit 0054 (Geschäftsführung, 2026-10-17) ist der Thread an **Live-Lektionen standardmäßig an**: Neue Live-Lektionen bekommen `chat_aktiv = true`, alle anderen Lektionen `false`, sofern beim Anlegen nichts anderes angegeben ist. Bestehende Live-Lektionen wurden einmal eingeschaltet. Termine, die an einem Kurs statt an einer Lektion hängen (z. B. Deutsch/Fachdeutsch), haben keinen Thread. Ausschalten je Lektion wie unten beschrieben.
- Ein Thread gehört zu einer Lektion und einer Kohorte. Er erscheint unter der Lektion nur, wenn `lesson.chat_aktiv` gesetzt ist und die Person lesen darf (Lektion veröffentlicht, Einschreibung in dieser Kohorte aktiv oder abgeschlossen).
- Schreiben nur mit Einschreibung `aktiv`. Nur Text und Smileys, 1 bis 1000 Zeichen, eine Antwortebene, kein Bearbeiten.
- Löschen: eigene Beiträge durch die Autor:in, alle Beiträge der Kohorte durch Moderierende (`kohorte_moderation`) und AfCJ admin. Gelöschte Beiträge erscheinen als „Beitrag gelöscht“, Antworten bleiben.
- Kein Echtzeit (Button „Aktualisieren“), keine Benachrichtigungen, keine Anhänge, kein Ausblenden, kein Rate-Limit.
- Hat eine Person mehrere passende Einschreibungen, zeigt die Seite nur einen Thread: zuerst die Kohorte des aktuellen Kontexts (älteste aktive Einschreibung), sonst aktive vor abgeschlossenen.
- Zeichen werden wie in der Datenbank gezählt (Unicode-Codepoints): 🙂 zählt 1, 👍🏽 und 🇩🇪 zählen 2, 👨‍👩‍👧 zählt 5.

## Thread einschalten, Moderation eintragen

Immer zuerst auf Staging (Irland, `keijrwvegmwgpvprpoxa`), Production (Frankfurt, `vqfnmkcfjsudsujiuoqm`) erst nach Freigabe.

1. **IDs heraussuchen**: Table Editor → `lesson` (Lektions-ID); für die Moderation `person` (ID der Person) und `cohort` (ID der Kohorte).
2. **SQL-Vorlage ausführen**: Inhalt von `scripts/sql/thread_aktivieren.sql` in den SQL Editor kopieren, im Block „EINGABEN“ die Lektions-ID eintragen und `p_chat_aktiv` setzen (true = an, false = aus). Optional `p_moderation_person` und `p_moderation_kohorte` zusammen setzen.
   - Der erste Lauf ist ein **Probelauf**: Er endet absichtlich mit „PROBELAUF ok, nichts gespeichert …“ und zeigt Lektion, Status, alten und neuen Wert sowie die Moderation.
   - Passt alles: `p_probelauf := false` setzen und noch einmal ausführen.
3. **Prüfen**: Table Editor → `lesson.chat_aktiv`, ggf. `kohorte_moderation`.

Die Vorlage bricht ab, wenn Lektion, Person oder Kohorte fehlen, nur einer der beiden Moderationswerte gesetzt ist oder die Kohorte nicht zum Programm der Lektion gehört. Eine Moderation wird aus der Vorlage nur eingetragen, nicht entfernt; zum Entfernen die Zeile in `kohorte_moderation` löschen.

## Hinweise

- Beitragsinhalte und Namen werden nicht geloggt (CLAUDE.md Regel 9); Fehlermeldungen in der App enthalten keine Inhalte.
- Bei Account-Löschung werden die Beiträge der Person anonymisiert (Text und Anzeigename leer), Antworten anderer bleiben.
