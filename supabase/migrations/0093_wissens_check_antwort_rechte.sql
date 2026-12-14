-- 0093: Tabellenrechte von wissens_check_antwort aufräumen (Nachtrag zu 0088).
-- 0088 hat die Tabelle mit Zugriffsregeln (RLS) geschützt, aber die Rechte nicht
-- eingeschränkt. Ab jetzt wie bei den übrigen neuen Tabellen (z. B. 0087):
-- erst alles entziehen, dann nur das vergeben, was die Zugriffsregeln brauchen.
-- Lernende schreiben ausschließlich über fn_wissens_check_antworten (security
-- definer); sie lesen ihre eigenen Zeilen, afcj_admin darf alles (Regeln aus 0088).
-- Keine Änderung am Verhalten für angemeldete Nutzer, nur anon und public verlieren
-- den Zugriff, authenticated verliert truncate, references und trigger.

revoke all on wissens_check_antwort from public, anon, authenticated;
grant select, insert, update, delete on wissens_check_antwort to authenticated;
