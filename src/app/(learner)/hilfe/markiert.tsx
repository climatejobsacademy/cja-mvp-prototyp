import { Children, cloneElement, Fragment, isValidElement, type ReactNode } from "react";

import { MarkierterText } from "@/components/fachsprache/vokabel-bereich";

// Vokabelklick in der Hilfe (SR-24 Ergänzung C): Texte der Antworten durchgehen und
// Fachwörter markieren. Nicht markiert werden Links, Knöpfe und Bauteile (z. B. die
// Nummern <Nr>); Überschriften der Fragen kommen hier gar nicht vor.

const AUSGENOMMEN = new Set(["a", "button", "summary"]);

export function hilfeMarkiert(knoten: ReactNode): ReactNode {
  if (typeof knoten === "string") return <MarkierterText text={knoten} ort="hilfe" />;
  if (!isValidElement<{ children?: ReactNode }>(knoten)) return knoten;
  // Fragmente und HTML-Elemente durchgehen; eigene Bauteile (z. B. <Nr>), Links und Knöpfe bleiben.
  if (knoten.type !== Fragment && (typeof knoten.type !== "string" || AUSGENOMMEN.has(knoten.type))) return knoten;
  if (knoten.props.children === undefined) return knoten;
  return cloneElement(knoten, undefined, ...Children.toArray(knoten.props.children).map(hilfeMarkiert));
}
