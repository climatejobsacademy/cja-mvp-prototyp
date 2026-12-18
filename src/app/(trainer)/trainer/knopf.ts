// Knöpfe im Trainer-Bereich (SR-122): überall gleich. Hauptknopf in der
// Backend-Farbe, Nebenknopf weiß mit Rand, gleiches Verhalten beim Überfahren.
const BASIS =
  "inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-semibold whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

export const HAUPTKNOPF = `${BASIS} bg-brand text-white hover:bg-brand-2`;
export const NEBENKNOPF = `${BASIS} border border-line bg-white text-brand hover:bg-brand-soft`;
