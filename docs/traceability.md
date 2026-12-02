# Traceability: SR → Umsetzung

Wo jede umgesetzte System Requirement im Repository steckt: Migrationen, Code und Tests. Die SRs selbst (Text, Acceptance Check, Stage, Status) stehen nur in Notion; `requirements.md` ist der Auszug. Diese Datei führt keinen Stand („gemergt“, „offen“) und keine Pull-Request-Nummern; welcher PR eine SR umsetzt, zeigt die Git-Historie (`git log --grep "SR-xx"`). Hat eine SR mehrere Teile, steht je Teil eine Zeile. Die Spalte „Hinweis“ nennt nur, wo der Code die SR erkennbar nicht vollständig abdeckt.

SRs ohne Zeile sind im Code nicht umgesetzt.

## Umsetzung je SR

| SR | Kurzform | Belege (Migrationen, Code, Tests) | Hinweis |
|---|---|---|---|
| SR-02 | Learner reicht Selbstauskunft (field_capture) ein | `0006_progress_and_evidence.sql`, `0011_field_job_praxistag_erfassung.sql`; Abschluss-Selbstauskunft im Praxisflow über `fn_praxis_abschliessen` (`0073_praxisflow_rueckblick.sql`); RLS-Test `002_learner_own_captures.test.sql` | Entfällt in Notion (abgelöst durch den Praxisflow, SR-64, SR-88 bis SR-92). Selbstauskunft heute im Praxisflow; die App ist nicht als PWA installierbar. |
| SR-03 | Nur Admin/Instructor darf submitted → verified/rejected setzen | Access-Matrix-Zeile „Verification" |  |
| SR-06 | Keine organization_id-übergreifenden Datensätze | RLS-Test `001_employer_isolation.test.sql`; Ausnahmen Fragen-Thread `013_lektion_beitrag.test.sql`, Kohorten-Chat (`0050`), Trainer:innen (`021_trainer_anwesenheit_pruefung.test.sql`) |  |
| SR-07 | Bestätigte Anwesenheit/Verifizierung unveränderlich | `0032_trainer_anwesenheit_pruefung.sql`; pgTAP `021_trainer_anwesenheit_pruefung.test.sql`; `decisions.md` (Offene technische Schulden); `CLAUDE.md` (Regel 7) |  |
| SR-08 | Feld-Workflow-Writes klein und atomar | Notion-Entscheidungslog 2026-09-09 |  |
| SR-09 | Binärer Nachweisstatus je Teilschritt-Typ | — |  |
| SR-25 | Learner sieht Nachweistyp + nächsten Schritt im Feld | Praxisflow: `src/app/(learner)/praxistag/[fieldJobId]/`, `src/lib/praxisflow-inhalte.ts` (Test `praxisflow-inhalte.test.ts`) |  |
| SR-13 | Learner sieht Tagesansicht mit allen geplanten Aktivitäten, chronologisch mit Typ-Kennzeichnung | `src/app/(learner)/schedule/`, `src/lib/stundenplan.ts` (Test `stundenplan.test.ts`), `src/lib/date.ts` (Berliner Zeit, Test `date.test.ts`); Uhrzeit des Praxistags `0026` |  |
| SR-13 (Geschafft) | Drei Zustände im Stundenplan: offen, vorbei, geschafft; Tag geschafft in Tagesliste, Wochenkopf und Monat | – (nur Oberfläche, Regel `tagErledigt` unverändert) |  |
| SR-01 | Kompetenzstatus ausschließlich aus Teilschritt-Abschluss berechnet, kein manuelles Schreiben möglich | Views ohne Schreibrecht für irgendeine Rolle: `competency_fulfilment` (`0021`, `0022`, `0052`; Quellen Lektionsabschluss, bestätigte Anwesenheit, Bestätigung) und `competency_evidence` (`0006`, `0032`); kein Formularfeld und keine Funktion schreibt den Kompetenzstatus |  |
| SR-04 | Teilschritte und Belege als N:M-Zuordnung gespeichert | `content_competency_mapping` (`0004_qualification_structure.sql`, `unique(lesson_id, competency_step_id)`) — ein Teilschritt kann mehrere Lektionen referenzieren und umgekehrt, ohne Duplizierung. Praktische Teilschritte analog über `field_capture_step_mapping` (Group 4) |  |
| SR-05 | Lerninhalte in vierstufiger Hierarchie (Programm → Modul → Kurs → Lektion), Modul-Ebene über den Wochen | `0028_modul_ebene.sql`; pgTAP `017_modul_ebene.test.sql`; `scripts/import-plan.mjs`; `decisions.md` (2026-10-13) |  |
| SR-14 | Programm-Seite: je Modul und Woche alle Lektionen mit Typ und Status, Klick öffnet | `src/app/(learner)/content/page.tsx`, `src/app/(learner)/content/inhalte-panel.tsx`, `src/app/(learner)/content/modul-pfad.tsx`, `src/lib/programm-inhalte.ts` (Test `programm-inhalte.test.ts`); Sichtbarkeit nur veröffentlichter Lektionen über RLS (`0012`, `0023` mit `fn_kann_lektion_lesen`) |  |
| SR-15 | Learner sieht Datum, Uhrzeit und Beitritts-Link je geplanter Live-Session | `src/lib/live-termin.ts` (Test `live-termin.test.ts`), `src/app/(learner)/content/[lessonId]/page.tsx`; Sichtbarkeit über `schedule_entry.cohort_id` (`access-matrix.md`) |  |
| SR-30 | Learner können andere Mitglieder ihrer Kohorte mit Namen und Profilbild einsehen | pgTAP `023_kohortensicht.test.sql`; Unit-Tests `src/lib/kohorte.test.ts`; `supabase/migrations/0034_kohortensicht.sql`, `src/lib/queries/kohorte.ts`, `src/app/(learner)/content/kohorte-karten.tsx`, `src/components/nav/profil-dialog.tsx` |  |
| SR-16 | Ausschließlich Magic-Link-Login, kein Passwort | `src/app/login/actions.ts` nutzt ausschließlich `signInWithOtp` (`shouldCreateUser: false`), kein `signInWithPassword` im Code; Rückweg `src/app/auth/callback/route.ts` |  |
| SR-19 | AfCJ admin legt neuen Betrieb + Mitarbeitenden-Accounts an | Admin-Aktion ist reine Dateneingabe (Supabase Table Editor / Terminal-Session mit Claude), keine eigene Admin-UI nötig für die aktuelle Konstellation (2 AfCJ-Admins, Kohorte bis ~11 Lernende) | Ohne Oberfläche in der App: Anlegen im Supabase-Dashboard bzw. per Skript. |
| SR-20 | AfCJ admin legt Kohorte an, ordnet Learner zu | Admin-Aktion ist reine Dateneingabe (Supabase Table Editor / Terminal-Session mit Claude), keine eigene Admin-UI nötig für die aktuelle Konstellation (2 AfCJ-Admins, Kohorte bis ~11 Lernende) | Ohne Oberfläche in der App: Anlegen per Plan-Import bzw. Skript. |
| SR-21 | AfCJ admin legt Live-Session (Datum/Uhrzeit/Link/Kohorte) an | Admin-Aktion ist reine Dateneingabe (Supabase Table Editor / Terminal-Session mit Claude), keine eigene Admin-UI nötig für die aktuelle Konstellation (2 AfCJ-Admins, Kohorte bis ~11 Lernende) | Ohne Oberfläche in der App: Anlegen per Plan-Import, Teams-Links per Skript. |
| SR-22 | AfCJ admin ruft betriebsübergreifende Programm-/Kompetenz-Übersicht ab | Übersicht ist per SQL-Abfrage (SQL Editor / Terminal-Session mit Claude zur Datenauswertung) abbildbar, keine eigene Admin-UI nötig für die aktuelle Konstellation (2 AfCJ-Admins, Kohorte bis ~11 Lernende) | Keine Übersicht in der App. |
| SR-23 | AfCJ admin markiert Repository-Datei als Wissensquelle + Freigabestatus | Markieren/Freigeben einer `knowledge_source`-Zeile ist reine Dateneingabe, RLS bereits vorhanden (`knowledge_source_admin_all`, `0009_rls_policies.sql`). | Tabelle `knowledge_source` vorhanden, keine Oberfläche; Suche und Zitieren hängen an der nicht gebauten Fachberatung (SR-42). |
| SR-48 | AfCJ admin legt Learner-Profil mit Basisfeldern an | Admin-Aktion ist reine Dateneingabe (Supabase Table Editor / Terminal-Session mit Claude), keine eigene Admin-UI nötig für die aktuelle Konstellation (2 AfCJ-Admins, Kohorte bis ~11 Lernende) | Ohne Oberfläche in der App: `scripts/lernende-anlegen.mjs`. |
| SR-55 | AfCJ admin lädt Dateien in zentrales Repository (file_asset) | `0023_lesson_resources_bucket.sql`, `scripts/sql/lernmaterial_anlegen.sql`, `docs/lernmaterialien-upload.md` | Ohne Oberfläche in der App: Upload im Supabase-Dashboard. |
| SR-57 | Lektion hat Pflichtfeld `content_type` (scorm, live, repository) | `0004_qualification_structure.sql`; `0016_scorm_package.sql`; pgTAP `005_scorm_package_access.test.sql` |  |
| SR-58 | field_job_type hängt per XOR entweder an module_id oder programme_id, nie beide, nie keins | `0014_field_job_type_module_programme.sql`; Test `007_field_job_type_constraints.test.sql` |  |
| SR-59 | Programm-Überblick zeigt Field-Job-Typen neben Kursen, mit Theorie-/Praxis-Icon je Modul | `src/lib/programm-inhalte.ts` (Test `programm-inhalte.test.ts`), `src/lib/programm.ts` (Test `programm.test.ts`) |  |
| SR-60 | Drei statische, ohne Login erreichbare Seiten (Impressum, Datenschutz, Barrierefreiheit) | `src/app/(rechtliches)/` (Impressum, Datenschutz, Barrierefreiheit); öffentliche Pfade in `src/lib/supabase/middleware.ts` |  |
| SR-49 | Automatische Einladungs-E-Mail mit Magic-Link bei Learner-Anlage | `scripts/invite-learner.mjs` | Skript vorhanden, wird nicht benutzt; Konten im Dashboard ohne Einladung (`decisions.md`, 2026-11-30). |
| SR-61 | Kompetenz-Fortschrittsbalken je Kompetenz im Kompetenz-Dashboard | `src/app/(learner)/kompetenzen/page.tsx`, `src/lib/queries/competencies.ts`; Modul-Reiter auf der Kompetenzseite, Kompetenzen je Modul aus `modul_competency`, Fortschrittszeile je Modul, Auswahl über `waehleModul` (`src/lib/programm.ts`, Test) |  |
| SR-62 | Fortschrittsanzeige auf Teilschritt-Ebene („x / y Lektionen“ bzw. „x / y Praxisaufgaben“) | `src/lib/queries/competencies.ts`, `src/app/(learner)/kompetenzen/page.tsx` |  |
| SR-63 | AND-Logik auf Teilschritt-Ebene: Teilschritt erst abgeschlossen bei allen zugeordneten Lektionen bzw. Field-Job-Typen | `0022_step_and_logic.sql`, `011_step_and_logic.test.sql`, `src/lib/queries/competencies.ts` |  |
| SR-64 | Praxisaufgabe in sechs Phasen, Schritte in Reihenfolge, serverseitig | RLS-Test `031_praxisflow_ablauf.test.sql` |  |
| SR-65 | Trainer-Gate mit Codewort, serverseitig, Hash, Sperre | RLS-Test `033_praxisflow_codewort.test.sql` |  |
| SR-88 | Uploads im Praxisflow nur für die lernende Person, löschbar bis zum Abschluss | RLS-Test `032_praxisflow_dateien.test.sql` |  |
| SR-89 | Selbst-, Peer- und Trainer-Einschätzung, K.-o. nur durch Trainer:in | RLS-Test `034_praxisflow_abschluss.test.sql` |  |
| SR-65 (Plan-Freigabe) | Drittes Gate: Plan-Freigabe am Ende von Entscheiden, Planen in neuer Reihenfolge | RLS-Test `035_praxisflow_planfreigabe.test.sql`, `031` angepasst |  |
| SR-89 (optional, K.-o.) | Selbst- und Peer-Einschätzung optional; K.-o. führt zurück zu Informieren | RLS-Test `036_praxisflow_ko_ruecksprung.test.sql`, `034` angepasst |  |
| SR-92 | Ereignisprotokoll im Praxisflow, Auswertung nur aggregiert | RLS-Test `037_praxisflow_ereignisse.test.sql`, Unit-Test `praxisflow-ereignis.test.ts` |  |
| SR-64 (Variante B) | Messen in Ausführen, Kontrollieren = Messwerte deuten | RLS-Test `038_praxisflow_variante_b.test.sql`, `031` und `033` angepasst |  |
| SR-90 (Reflexion, nächster Schritt) | Reflexion Pflicht als eigene Karte; Hauptknopf zum nächsten Auftrag des Tages | RLS-Tests `034`, `036`, `038` angepasst |  |
| SR-91 | Prüfprotokoll-Variante je Aufgabe | RLS-Test `039_praxisflow_pruefprotokolle.test.sql`; Einspielen: `scripts/pruefprotokolle.mjs` (Probelauf, Nachtragen bei Aufträgen ohne Variante, nur veröffentlichte Varianten zuordnen) |  |
| SR-64 (nur geführt) | Einfacher Ablauf entfällt, „Praxisauftrag“ in Texten | RLS-Test `031` angepasst |  |
| SR-64 (Navigation) | Zurück-Link zur Herkunft, Zurück je Karte innerhalb der Phase | Unit-Test `src/lib/zurueck.test.ts` |  |
| SR-64 (Deutung ohne Messwert) | Kontrollieren: Deutungsfrage auch für Prüfpunkte ohne Messung | – (nur Text) |  |
| SR-64 (Rückblick und Reflexion) | Bewerten = Rückblick auf die vollständige Handlung, danach Reflexion mit den Einschätzungen; Freitexte ohne Beispieltext | RLS-Test `044_praxisflow_rueckblick.test.sql`; `034`, `036`, `038` angepasst |  |
| SR-64 (Rückblick, Optik) | Rückblick in Bewerten konkreter: je Phase Symbol, Frage und Punkte mit Haken bzw. „fehlt“ | – (nur Oberfläche) |  |
| SR-93 | Home: eine Lage, ein Fokus, ein Call to Action | Unit-Tests `home-tag.test.ts` |  |
| SR-94 | Labortag: Praxis-Tag ohne Praxisflow, nur Unterlagen | `0070_labortag.sql`, `041_labortag.test.sql`, `src/lib/queries/labortag.ts`, `src/app/(learner)/praxistag/[fieldJobId]/labortag-seite.tsx`, `src/lib/home-tag.ts` (Test in `home-tag.test.ts`) |  |
| SR-99 | Dauer der Anmeldung (14 Tage ohne Nutzung, höchstens 30 Tage) und Abmelden nur auf dem aktuellen Gerät | `src/lib/sitzung.ts` (Test in `src/lib/sitzung.test.ts`), `src/app/(learner)/actions.ts`, `src/app/(rechtliches)/datenschutz/page.tsx` |  |
| SR-101 | Sprachtrainer je Modul auf der Programmseite (umgeschrieben 02.12.2026); der Code entspricht der Fassung davor, Glossar der Woche zum Drucken bzw. als PDF | `src/lib/glossar.ts` (Test in `src/lib/glossar.test.ts`), `src/lib/queries/fachsprache.ts` (`getGlossarWoche`), `src/app/(learner)/fachsprache/glossar/page.tsx`, `src/app/(learner)/schedule/page.tsx`, `src/app/(learner)/layout.tsx` |  |
| SR-24 | Vokabelklick: Wörter der Vokabelquelle aus veröffentlichten Warm-ups des Programms in nativen Selbstlern-Lektionen antippbar (ergänzt 02.12.2026) | `src/lib/vokabeln.ts` (Test `src/lib/vokabeln.test.ts`), `src/lib/vokabelklick-quelle.ts` (Test `src/lib/vokabelklick-quelle.test.ts`), `src/lib/queries/fachsprache.ts` (`getVokabelnFuerLektion`), `src/components/fachsprache/vokabel-fenster.tsx`, `src/app/(learner)/content/[lessonId]/native-lektion.tsx`, `scripts/import-plan/fachsprache.mjs` (Test `fachsprache.test.mjs`) |  |
| SR-102 | YouTube-Videos in Lektionen mit Zwei-Klick, Untertitel, youtube-nocookie, Ausschnitt mit Endzeit | `src/lib/youtube.ts` (Test in `src/lib/youtube.test.ts`), `src/app/(learner)/content/[lessonId]/video-abschnitt.tsx`, `src/app/(learner)/content/[lessonId]/page.tsx`, `src/lib/queries/schedule.ts` (`hatUnterlagen`), `src/app/(rechtliches)/datenschutz/page.tsx` |  |
| SR-103 | Hilfe-Seite mit Fragen und Antworten, Kurzanleitung als PDF | `src/app/(learner)/hilfe/page.tsx`, `src/app/(learner)/hilfe/inhalte.tsx`, `src/components/hilfe-link.tsx`, `src/components/nav/account-menu.tsx`, `public/hilfe/` |  |
| SR-03 (Praxisflow) | Automatische Verifizierung beim Abschluss | RLS-Test `034_praxisflow_abschluss.test.sql` |  |
| SR-90 | Zusammenfassung des Praxisauftrags zum Drucken bzw. als PDF | Unit-Tests `praxisflow-liste.test.ts`, `praxisflow-inhalte.test.ts` |  |
| SR-68 | Lernmaterialien je Lektion für Lernende (Liste, Vorschau, Download, Marker „heruntergeladen“) | `0023_lesson_resources_bucket.sql`, `012_lesson_resources_access.test.sql`, `src/app/(learner)/content/[lessonId]/`; Materialien als Kacheln, Vorschau im Fenster (`src/components/datei-vorschau.tsx`); Hilfsunterlagen je Praxisaufgabe: `0069_praxisaufgabe_hilfen.sql`, `040_praxisaufgabe_hilfen.test.sql`, `src/lib/queries/praxisaufgabe-hilfen.ts`, `scripts/praxis-hilfen.mjs`. Abschnitt „Unterlagen“ direkt unter dem Titel mit Knopf „Herunterladen“, Format und Größe; Unit-Tests `dateiInfo`, `unterlagenAufteilen` in `src/lib/materialien.test.ts`. Stundenplan und Home: Knopf „Unterlagen“ (Tagesansicht, Home) bzw. Hinweis-Symbol (Woche), Abfrage `lesson_resource` in `src/lib/queries/schedule.ts`, Unit-Test `unterlagenHref` |  |
| SR-69 | Teilschritt ↔ Kompetenz N:M über `competency_competency_step` | `0019_competency_competency_step.sql`, `008_competency_competency_step.test.sql`. Alte Spalte mit `0075` entfernt, Test `046_alte_kompetenz_spalten.test.sql` |  |
| SR-70 | Kompetenz ↔ Programm N:M über `competency_programme` | `0020_competency_programme.sql`, `009_competency_programme.test.sql`. Alte Spalte mit `0075` entfernt, Test `046_alte_kompetenz_spalten.test.sql` |  |
| SR-71 | Typ-Homogenität: Lektion ↔ nur theoretische, Field-Job-Typ ↔ nur praktische Teilschritte | `0021_type_homogeneity_and_fulfilment.sql`, `010_migration_c.test.sql` |  |
| SR-72 | AND-Logik: Kompetenz erfüllt erst bei allen Teilschritten, View `competency_fulfilment` | `0021_type_homogeneity_and_fulfilment.sql`, `010_migration_c.test.sql` |  |
| SR-73 | Home: Übersicht heutige Agenda + Lernfortschritt | `src/app/(learner)/home/page.tsx`, `src/app/page.tsx`, `src/lib/date.ts` |  |
| SR-74 | Fragen-Thread pro Lektion und Kohorte (asynchron, nur Text, eine Antwortebene, Soft-Delete) | `0024_lektion_beitrag.sql`, `013_lektion_beitrag.test.sql`, `src/app/(learner)/content/[lessonId]/lektion-thread.tsx`, `src/lib/queries/lektion-thread.ts`; Schalter `FRAGEN_THREAD`, `src/lib/schalter.ts`, Unit-Test `src/lib/schalter.test.ts`, Ablehnung in `thread-actions.ts` | In Production per Schalter ausgeblendet (`umgebungen.md`). |
| SR-75 | Moderation im Fragen-Thread (`kohorte_moderation`, Löschen über `fn_beitrag_loeschen`, `moderationsprotokoll`) | `0024_lektion_beitrag.sql`, `013_lektion_beitrag.test.sql`, `scripts/sql/thread_aktivieren.sql` |  |
| SR-76 | Organisations-Logo im Header (Logo der eigenen Organisation hinter der Academy-Wortmarke, Fallback ohne Logo) | `0025_organisation_logo.sql`, `014_organisation_logo.test.sql`, `src/lib/org-logo.ts`, `src/lib/queries/session.ts`, `src/components/nav/app-nav.tsx`, `scripts/sql/organisation_logo_setzen.sql` |  |
| SR-77 | Profilfoto der Lernenden | RLS-Test `019_trainer_profilfotos.test.sql`; Unit-Tests `profilfoto.test.ts`; `src/app/(learner)/profil-actions.ts`, `src/components/nav/profil-dialog.tsx`; pgTAP `022_person_spaltenrechte.test.sql` |  |
| SR-78 | Trainer:innen je Termin | RLS-Test `019_trainer_profilfotos.test.sql`; `src/lib/queries/trainer.ts`, `src/components/trainer-zeile.tsx`; zweite Trainer:in am Praxis- und Labortag nur zur Anzeige: `0071_zweite_trainerin.sql` (`field_job.zweit_trainer_id`, `fn_meine_trainer` erweitert), `042_zweite_trainerin.test.sql`, `src/components/trainer-zeile.tsx` („Praxis mit A und B“) |  |
| SR-79 | An Tagen ohne Termin zeigt Home „Heute frei“ mit einem Rückblick auf die laufende Woche (absolvierte Lektionen, besuchte Live-Termine) und einer kurzen ermutigenden Rückmeldung | Unit-Tests `home-frei.test.ts` (Zählung, Schwellen); `src/lib/home-frei.ts`, `src/app/(learner)/home/freier-tag.tsx` |  |
| SR-80 | Kann-Satz je Kompetenz, Anzeige in der Detailansicht | pgTAP `020_kompetenz_kann_satz.test.sql`; `supabase/migrations/0031_kompetenz_kann_satz.sql` |  |
| SR-81 | Trainer:in bestätigt die Anwesenheit der Lernenden an Live-Terminen ihrer Kohorte | pgTAP `021_trainer_anwesenheit_pruefung.test.sql`; Unit-Tests `src/lib/trainer-tag.test.ts` (Rollen-Gate, Tageswahl, Terminzustand, Speichern/Storno); `supabase/migrations/0032_trainer_anwesenheit_pruefung.sql`, `src/lib/queries/stundenplan.ts` , `src/app/(trainer)/`, `src/lib/queries/trainer-bereich.ts`, `src/lib/trainer-tag.ts` |  |
| SR-82 | Trainer:in prüft Praxisberichte ihrer Kohorte | pgTAP `021_trainer_anwesenheit_pruefung.test.sql`; `supabase/migrations/0032_trainer_anwesenheit_pruefung.sql` | Entfällt in Notion. Nur die Datenbankrechte aus 0032 bestehen (bewusst, `decisions.md`, 2026-11-30); keine Oberfläche. |
| SR-83 | Kohorten-Chat mit zwei Kanälen (Ankündigungen, Treffpunkt), Moderation, Melden, Ungelesen-Zähler | pgTAP `024_kohorten_chat.test.sql`; Unit-Tests `src/lib/kohorten-chat.test.ts`; `supabase/migrations/0050_kohorten_chat.sql`, `src/components/chat/kohorten-chat.tsx`, `src/lib/queries/kohorten-chat.ts`, `src/app/(learner)/chat-actions.ts`, `src/app/(learner)/chat/stand/route.ts`, `src/app/(trainer)/trainer/chat-actions.ts`, `src/app/(trainer)/trainer/chat/stand/route.ts` |  |
| SR-84 | Fachsprache-Einheit je Lektion (Wörter, Quiz, Sätze) mit Bildern | `0051_fachsprache_einheit.sql`, `0053_fachsprache_ohne_pruefung.sql`, `025_fachsprache_einheit.test.sql`. Warm-up, „erledigt“: Migration `0074_fachsprache_erledigt.sql`, pgTAP `045_fachsprache_erledigt.test.sql`, Unit-Tests in `src/lib/fachsprache-einstiege.test.ts` und `src/lib/fachsprache-lesend.test.ts`; Darstellung `src/app/(learner)/schedule/fachsprache-chip.tsx`, `ansichten.tsx`, `src/components/fachsprache/einstieg-kaestchen.tsx`. Warm-up als Flashcards (ergänzt 02.12.2026): Migration `0076_vokabelquelle_warmup.sql` (`warmup`, `warmup_erledigt`, `fn_warmup_erledigt_setzen`), pgTAP `047_vokabelquelle_warmup.test.sql`; Seite `src/app/(learner)/fachsprache/warmup/[warmupId]/`, Abfragen `src/lib/queries/warmup.ts`, Unit-Tests `src/lib/warmup-laden.test.ts` und `src/lib/warmup-karten.test.ts` |  |
| SR-104 | Vokabelquelle je Programm: Fachwörter einmal pflegen (Import mit stabiler Kennung) und Warm-ups des Tages zuordnen | Migration `0076_vokabelquelle_warmup.sql` (`vokabel`, `warmup`, `warmup_vokabel`, `warmup_erledigt`), pgTAP `047_vokabelquelle_warmup.test.sql`; Import `scripts/import-plan/vokabeln.mjs`, `vokabeln.sql`, Unit-Tests `vokabeln.test.mjs`; Anleitung `docs/import-plan.md` (Vokabelquelle und Warm-ups) |  |
| SR-85 | Selbstlern-Lektionen nativ im Plattform-Design statt im SCORM-Player (Kapitel, Schritte, Fragen mit Prüfen und Rückmeldung, Abschluss) | Unit-Tests `src/lib/elephant-kurs.test.ts`, `src/lib/schalter.test.ts`; `src/lib/lernkurs.ts`, `src/lib/elephant-kurs.ts`, `src/lib/elephant-paket.ts`, `src/lib/queries/scorm-paket.ts`, `src/app/(learner)/content/[lessonId]/native-lektion.tsx`, `src/app/(learner)/content/[lessonId]/medium/route.ts` |  |
| SR-50 / SR-85 (Ergänzung) | SCORM-Pakete beim Einspielen auspacken: Medien zusätzlich ausgepackt in `scorm-packages` unter `<storage_pfad>.entpackt/`, WAV als M4A; Medien-Route leitet auf signierte URL um, Rückfall auf die Zip | RLS-Test `supabase/tests/database/028_scorm_entpackt_access.test.sql`; Unit-Test `src/lib/scorm-entpackt.test.ts`; `src/lib/scorm-entpackt.ts`, `src/lib/queries/scorm-paket.ts`, `src/app/(learner)/content/[lessonId]/medium/route.ts`; `docs/decisions.md` 2026-10-17 |  |
| SR-63 (Ergänzung) | Live-Lektion zählt mit bestätigter Anwesenheit als erledigt; Kompetenz-Fortschritt anteilig | pgTAP `026_kompetenz_anwesenheit.test.sql`; `supabase/migrations/0052_kompetenz_anwesenheit.sql`, `src/lib/queries/lektionen-erledigt.ts`, `src/lib/queries/competencies.ts`, `src/lib/queries/kompetenzen-seite.ts` |  |

## Legacy-Nummern (bis 07.10.2026)

<!-- sr-alias:start -->
Alle SR-Nummern in Migrationen, Tests, Commit-Nachrichten und PR-Titeln bis 07.10.2026 sind Legacy; neue Texte nutzen ausschließlich Notion-Nummern.

| Legacy-Nr (Repo) | Bedeutung | Notion-Nr |
|---|---|---|
| SR-65 | Teilschritt ↔ Kompetenz N:M (`competency_competency_step`) | SR-69 |
| SR-66 | Kompetenz ↔ Programm N:M (`competency_programme`) | SR-70 |
| SR-67 | Typ-Homogenität der Teilschritt-Zuordnungen | SR-71 |
| SR-68 (Datenlogik) | AND-Logik auf Kompetenz-Ebene, View `competency_fulfilment` | SR-72 |
| SR-68 (Frontend) | Kompetenz-Fortschrittsbalken | SR-61 |
| SR-69 | Teilschritt-Fortschritt „x / y“ | SR-62 |
| SR-70 | AND-Logik auf Teilschritt-Ebene | SR-63 |
| SR-71 | Home: heutige Agenda und Lernfortschritt | SR-73 |
| „SR folgt“ (Lernmaterialien) | Lernmaterialien je Lektion | SR-68 |
| „SR folgt (Fragen-Thread)“ | Fragen-Thread pro Lektion / Moderation | SR-74 / SR-75 |
| Migration 0024 (Kommentare „SR folgt (Fragen-Thread)“) | Fragen-Thread pro Lektion / Moderation | SR-74 / SR-75; 0024 bleibt unverändert, weil auf Staging angewendet |
| „SR folgt“ (Fachsprache Stufe 2), Migration 0051 | Fachsprache-Einheit je Lektion | SR-84; 0051 bleibt unverändert, weil auf Staging angewendet |

Betroffen sind vor allem die Migrationen 0019 bis 0023 (Kommentare und in der Datenbank gespeicherte Kommentar- und Fehlertexte) sowie die PRs #43 bis #50, #55 und #56. Diese Stellen werden nicht geändert.
<!-- sr-alias:end -->

## SR-Register

`docs/sr-registry.json` listet alle gültigen SR-IDs aus Notion; der Test `src/lib/sr-registry.test.ts` schlägt fehl, wenn in `docs/`, `src/` oder `supabase/tests/` eine SR-Nummer steht, die dort nicht vorkommt. Wird in Notion eine neue SR angelegt, wird das Register im selben PR ergänzt, der die Nummer zum ersten Mal verwendet.

## Pflege

Wer eine SR umsetzt oder ändert, ergänzt oder korrigiert im selben Pull Request ihre Zeile (Definition of Done).
