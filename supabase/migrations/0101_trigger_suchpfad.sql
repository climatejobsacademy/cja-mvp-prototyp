-- 0101_trigger_suchpfad.sql
-- Security Advisor „Function Search Path Mutable“ (Release 16.12.2026):
-- Zwei Schutz-Trigger aus 0077 und 0083 haben keinen festen Suchpfad. Sie
-- lösen nur einen Fehler aus und lesen keine Tabellen; das Risiko ist gering,
-- der feste Suchpfad ist trotzdem Regel (decisions.md 2026-11-04).
-- Kein neues Verhalten.

alter function public.fn_pruefung_antwort_unveraenderlich() set search_path = public;
alter function public.fn_uebung_protokoll_unveraenderlich() set search_path = public;
