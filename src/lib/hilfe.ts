// Hilfe-Seite (SR-103): Wo der Link „Hilfe“ erscheint. /hilfe liegt im
// Lernenden-Bereich; auf Login und im Trainer-Bereich würde der Link nur
// zurück zum Login bzw. nach /trainer führen und wird deshalb ausgeblendet.
// Getestet in src/lib/hilfe.test.ts.

const OHNE_HILFE_LINK = ["/login", "/auth", "/trainer"];

/** true, wenn auf dieser Seite der Link zur Hilfe-Seite erscheint. */
export function hilfeLinkSichtbar(pfad: string): boolean {
  return !OHNE_HILFE_LINK.some((p) => pfad === p || pfad.startsWith(`${p}/`));
}
