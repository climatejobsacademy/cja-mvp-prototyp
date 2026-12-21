import Link from "next/link";
import { ClipboardList } from "lucide-react";

import { type AufgabeUeberblick, getAufgabenUeberblick } from "@/lib/queries/trainer-kontrollschritte";
import { getPraxisaufgabenJeModul } from "@/lib/queries/trainer-rahmen";
import { cn } from "@/lib/utils";

import { SeitenKopf } from "../../seiten-kopf";
import { Abzeichen, StandAbzeichen } from "./stand-abzeichen";

// Inhalte › Praxisaufträge (SR-122, SR-123, SR-124): der Pool je Modul als
// Tabelle (Canvas „Praxisaufträge pflegen“, Variante A). Je geführter Aufgabe
// Stand, Schritte, Auftragsblatt, offene Entwürfe und letzte Änderung.
// Zugewiesen wird unter Lernende › Praxistage, hier wird nur gepflegt.

const FILTER = [
  { wert: "alle", text: "Alle" },
  { wert: "offen", text: "Offene Punkte" },
  { wert: "fertig", text: "Fertig" },
  { wert: "ohne", text: "Ohne Prüfung" },
] as const;
type Filter = (typeof FILTER)[number]["wert"];

function offen(u: AufgabeUeberblick): boolean {
  return u.stand !== "ohne_pruefung" && (!u.auftragsblatt || u.entwuerfe > 0 || u.stand === "keine" || u.stand === "entwurf");
}

function passt(filter: Filter, u: AufgabeUeberblick | undefined): boolean {
  if (filter === "alle") return true;
  if (!u) return false;
  if (filter === "offen") return offen(u);
  if (filter === "ohne") return u.stand === "ohne_pruefung";
  return u.stand === "geprueft" && !offen(u);
}

function datum(iso: string | null): string {
  if (!iso) return "–";
  return new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "2-digit", timeZone: "Europe/Berlin" });
}

const FOKUS = "outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

export default async function InhaltePraxisauftraege({ searchParams }: { searchParams: Promise<{ stand?: string }> }) {
  const { stand: roh } = await searchParams;
  const filter: Filter = FILTER.find((f) => f.wert === roh)?.wert ?? "alle";
  const liste = await getPraxisaufgabenJeModul();
  const gefuehrte = (liste ?? []).flatMap((m) => m.wochen.flatMap((w) => w.aufgaben.filter((a) => a.gefuehrt).map((a) => a.id)));
  const ueberblick = await getAufgabenUeberblick(gefuehrte);
  const alle = gefuehrte.map((id) => ueberblick?.get(id));
  const zahl = (f: Filter) => (f === "alle" ? gefuehrte.length : alle.filter((u) => passt(f, u)).length);

  return (
    <div className="flex flex-col gap-5">
      <SeitenKopf titel="Praxisaufträge" hinweis="Inhalte" />
      {liste === null ? (
        <p role="alert" className="rounded-2xl bg-achtung-tint p-5 text-[15px] text-ink">
          Die Praxisaufträge konnten gerade nicht geladen werden. Bitte lade die Seite gleich noch einmal.
        </p>
      ) : liste.length === 0 ? (
        <p className="flex items-center gap-3 rounded-2xl bg-brand-tint p-5 text-[15px] text-ink-muted">
          <ClipboardList className="size-5 shrink-0" aria-hidden="true" /> Zu deinen Praxistagen gibt es noch keine Praxisaufträge.
        </p>
      ) : (
        <>
          {ueberblick && (
            <nav aria-label="Nach Stand filtern" className="flex flex-wrap gap-2">
              {FILTER.map((f) => {
                const an = f.wert === filter;
                return (
                  <Link
                    key={f.wert}
                    href={f.wert === "alle" ? "/trainer/inhalte/praxisauftraege" : `/trainer/inhalte/praxisauftraege?stand=${f.wert}`}
                    aria-current={an ? "page" : undefined}
                    className={cn(
                      "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold",
                      an ? "border-brand bg-brand text-white" : "border-line bg-white text-brand hover:bg-brand-soft",
                      FOKUS,
                    )}
                  >
                    {f.text} · {zahl(f.wert)}
                  </Link>
                );
              })}
            </nav>
          )}
          {liste.map((m) => {
            const zeilen = m.wochen.flatMap((w) =>
              w.aufgaben.filter((a) => (a.gefuehrt ? passt(filter, ueberblick?.get(a.id)) : filter === "alle")).map((a) => ({ ...a, woche: w.name })),
            );
            if (filter !== "alle" && zeilen.length === 0) return null;
            return (
              <section key={m.id} aria-labelledby={`modul-${m.id}`} className="flex flex-col gap-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 id={`modul-${m.id}`} className="text-xl font-semibold text-ink">
                    {m.titel}
                  </h2>
                  {m.zuweisung ? (
                    <Link href="/trainer/lernende/praxistage" className={cn("rounded text-sm font-semibold text-brand underline-offset-2 hover:underline", FOKUS)}>
                      Pool · zuweisen in Lernende › Praxistage
                    </Link>
                  ) : (
                    <span className="text-sm text-ink-muted">Aufträge fest im Plan</span>
                  )}
                </div>
                {zeilen.length === 0 ? (
                  <p className="rounded-2xl bg-brand-tint p-4 text-[15px] text-ink-muted">Noch keine veröffentlichten Praxisaufträge.</p>
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-line">
                    <table className="w-full min-w-[760px] border-collapse text-left text-[15px]">
                      <thead className="bg-brand-tint text-[13px] text-ink">
                        <tr>
                          <th scope="col" className="px-4 py-2.5 font-semibold">
                            Aufgabe
                          </th>
                          <th scope="col" className="px-2 py-2.5 font-semibold">
                            Stand
                          </th>
                          <th scope="col" className="px-2 py-2.5 font-semibold">
                            Kontrollschritte
                          </th>
                          <th scope="col" className="px-2 py-2.5 font-semibold">
                            Auftragsblatt
                          </th>
                          <th scope="col" className="px-2 py-2.5 font-semibold">
                            Offene Entwürfe
                          </th>
                          <th scope="col" className="py-2.5 pr-4 pl-2 font-semibold">
                            Zuletzt geändert
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {zeilen.map((a) => {
                          const u = a.gefuehrt ? ueberblick?.get(a.id) : undefined;
                          const titel = (
                            <>
                              {a.titel}
                              <span className="text-xs font-medium text-ink-muted">{a.woche}</span>
                            </>
                          );
                          return (
                            <tr key={a.id} className="border-t border-line/60 bg-white">
                              <th scope="row" className="px-4 py-1.5 font-semibold">
                                {a.gefuehrt ? (
                                  <Link
                                    href={`/trainer/inhalte/praxisauftraege/${a.id}`}
                                    className={cn("flex min-h-11 flex-col justify-center rounded text-ink hover:text-brand hover:underline", FOKUS)}
                                  >
                                    {titel}
                                  </Link>
                                ) : (
                                  <span className="flex min-h-11 flex-col justify-center">{titel}</span>
                                )}
                              </th>
                              {!a.gefuehrt ? (
                                <td colSpan={5} className="px-2 text-sm text-ink-muted">
                                  {a.labor ? "Labortag, nicht im Pool" : "Ohne geführten Ablauf, keine Kontrollschritte"}
                                </td>
                              ) : !u ? (
                                <td colSpan={5} className="px-2 text-sm text-ink-muted">
                                  Stand gerade nicht lesbar
                                </td>
                              ) : (
                                <>
                                  <td className="px-2">
                                    <StandAbzeichen stand={u.stand} />
                                  </td>
                                  <td className={cn("px-2", u.sichtbar === 0 && "text-ink-muted")}>
                                    {u.stand === "ohne_pruefung" ? "–" : u.sichtbar === 0 ? "noch keine" : `${u.geprueft} von ${u.sichtbar} geprüft`}
                                  </td>
                                  <td className="px-2">
                                    {u.auftragsblatt ? (
                                      "Ja"
                                    ) : (
                                      <Abzeichen ton="warn" klein>
                                        Fehlt
                                      </Abzeichen>
                                    )}
                                  </td>
                                  <td className={cn("px-2", u.entwuerfe > 0 ? "font-bold text-coral-text" : "text-ink-muted")}>
                                    {u.entwuerfe > 0 ? u.entwuerfe : "keine"}
                                  </td>
                                  <td className="pr-4 pl-2 text-sm whitespace-nowrap text-ink-muted">{datum(u.zuletzt)}</td>
                                </>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}
