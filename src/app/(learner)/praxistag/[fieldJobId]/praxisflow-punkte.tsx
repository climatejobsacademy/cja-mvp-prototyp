import { BEWERTUNGSBOGEN_STANDARD as BOGEN, punkteVeraenderung } from "@/lib/praxisflow-inhalte";
import { cn } from "@/lib/utils";

// Die Punkte der Einschätzungen nebeneinander (SR-89, SR-90), im Ergebnis und in
// der Auftragsakte. Selbst und Gruppe sind freiwillig: Ohne Punkte keine Spalte.

type Punkte = Record<string, number>;
type Einschaetzung = { selbst?: Punkte; peer?: Punkte; trainer?: Punkte };

const ZELLE = "border-t border-line px-1 py-3 text-center text-[17px] tabular-nums";
const KOPF = "px-1 py-3 text-center text-[16px] font-bold md:min-w-20 print:min-w-16";

export function PunkteTabelle({
  einschaetzung: e,
  vorher,
  ausfuehrlich = false,
}: {
  einschaetzung: Einschaetzung;
  /** Trainer-Punkte des letzten K.-o.-Durchlaufs */
  vorher?: Punkte;
  /** Ab Tablet-Breite und im Druck den ganzen Namen des Kriteriums */
  ausfuehrlich?: boolean;
}) {
  // Ohne Namen: Einschätzen darf auch eine andere Person als die eingetragene (SR-89).
  const spalten = [
    ...(e.selbst ? [{ name: "Du", punkte: e.selbst, trainer: false }] : []),
    ...(e.peer ? [{ name: "Gruppe", punkte: e.peer, trainer: false }] : []),
    { name: "Trainer:in", punkte: e.trainer ?? {}, trainer: true },
  ];
  return (
    <div className="overflow-x-auto rounded-zeile border border-line bg-white">
      <table className="w-full border-collapse">
        <caption className="sr-only">Punkte je Frage</caption>
        <thead>
          <tr>
            <td />
            {vorher && (
              <th scope="col" className={KOPF}>
                Vorher
              </th>
            )}
            {spalten.map((x) => (
              <th key={x.name} scope="col" className={KOPF}>
                {x.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {BOGEN.map((x) => (
            <tr key={x.id}>
              <th scope="row" className="border-t border-line py-3 pr-1 pl-4 text-left text-[16px] leading-snug font-semibold">
                <span className={cn(ausfuehrlich && "md:hidden print:hidden")}>{x.kurz}</span>
                {ausfuehrlich && <span className="hidden md:inline print:inline">{x.titel}{x.ko && " (K.-o.-Kriterium)"}</span>}
              </th>
              {vorher && <td className={ZELLE}>{vorher[x.id] ?? "–"}</td>}
              {spalten.map((spalte) => {
                const delta = vorher && spalte.trainer ? punkteVeraenderung(vorher[x.id], spalte.punkte[x.id]) : null;
                return (
                  <td key={spalte.name} className={cn(ZELLE, spalte.trainer && "font-bold")}>
                    {spalte.punkte[x.id] ?? "–"}
                    {delta && delta !== "±0" && <span className="block text-[16px] font-normal">({delta})</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
