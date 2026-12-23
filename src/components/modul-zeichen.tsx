// Entscheidung Geschäftsführung 2026-10-12, auf allen Seiten gleich: das Modul klein als
// Text "Modul I · Grundlagen Elektrotechnik", groß steht das Thema der
// Lektion. Ohne Symbol (Geschäftsführung: zu viele Symbole, Zahl allein zu unklar).
// Überzeile und Name aus der Modul-Ebene (0028), nicht aus einer Gliederung.

export function ModulZeichen({
  ueberzeile,
  name,
}: {
  /** modul.ueberzeile, z. B. "Modul I" oder "Abschluss" */
  ueberzeile: string;
  name: string;
}) {
  return (
    <span className="min-w-0 text-[16px] text-ink">
      {ueberzeile} · {name}
    </span>
  );
}
