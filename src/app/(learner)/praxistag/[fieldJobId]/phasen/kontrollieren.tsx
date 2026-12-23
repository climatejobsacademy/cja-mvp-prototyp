"use client";

import { ArrowRight, Check } from "lucide-react";

import { Knopf } from "@/components/lernen/knopf";
import { Text } from "@/components/lernen/text";
import { Weg, type Schritt as WegSchritt } from "@/components/lernen/weg";
import { Liste, Zeile } from "@/components/lernen/zeile";
import { useFreigabe, useNeuLaden } from "@/components/praxisflow/freigabe-anfrage";
import { TEXTE, UPLOAD_FORMATE } from "@/lib/praxisflow-inhalte";
import type { PraxisDatei } from "@/lib/praxisflow-shared";
import { startPosition } from "@/lib/praxisflow-weg";

import { freigabeAnfragen, kontrolleAbhaken } from "../praxisflow-actions";
import { ablageVon, useDateiAblage } from "../praxisflow-dateien";
import type { Flow } from "../praxisflow-flow";
import { Achtung, FreigabeAnsicht, freigegebenText, NichtFreigegeben, Wartet, werPrueft } from "../praxisflow-freigabe";
import {
  BlattZeichnung,
  DateiKnopf,
  DateiZeile,
  EigeneDateien,
  ErsetzenKnopf,
  FotoKnopf,
  Laedt,
  Schritt,
  UploadFehler,
  useFokusNach,
  ZurueckKnopf,
} from "../praxisflow-schritt";

// Kontrollieren: Messen ohne und unter Spannung, Freigabe zum Zuschalten, Prüfprotokoll.
// Der Rückblick am Ende der Phase steht in rueckblick.tsx.

const T = TEXTE.kontrolle;

export function Kontrollieren({ flow, art, id }: { flow: Flow; art: string; id: string }) {
  // Wer beim Warten zurückblättert, soll die Entscheidung trotzdem bekommen.
  useNeuLaden(art !== "freigabe" && flow.daten.angefragt.includes("zuschalten"));
  if (art === "start-kontrolle") return <Ueberblick flow={flow} />;
  if (art === "a" || art === "c") return <Pruefschritt flow={flow} teil={art} id={id} />;
  if (art === "freigabe") return <Zuschalten flow={flow} />;
  if (art === "protokoll") return <Protokoll flow={flow} />;
  return null;
}

/** Was in dieser Phase kommt. Ohne Schritt unter Spannung gibt es auch keine Freigabe (SR-91). */
function Ueberblick({ flow }: { flow: Flow }) {
  const { daten, f, k, gehe, naechster } = flow;
  const { spannungsfrei, unterSpannung } = daten.pruefliste;
  const erledigt = new Set((f.kontrolle ?? []).map((e) => e.id));
  const wer = werPrueft(daten);
  // Läuft das Messen schon, geht es gleich zum offenen Schritt.
  const mittendrin = daten.phase === "kontrollieren" && erledigt.size > 0;
  const teile: { titel: string; zusatz?: string; fertig: boolean }[] = [];
  if (spannungsfrei.length > 0) {
    teile.push({ titel: "Messen ohne Spannung", zusatz: "Das machst du allein.", fertig: spannungsfrei.every((p) => erledigt.has(p.id)) });
  }
  if (unterSpannung.length > 0) {
    teile.push({ titel: "Freigabe holen", zusatz: `${wer} prüft deine Anlage.`, fertig: !!f.zuschalten_freigegeben_am });
    teile.push({ titel: "Messen unter Spannung", zusatz: `${wer} ist dabei.`, fertig: unterSpannung.every((p) => erledigt.has(p.id)) });
  }
  teile.push({ titel: "Protokoll hochladen", fertig: daten.dateien.some((d) => d.art === "protokoll") });
  const jetzt = teile.findIndex((t) => !t.fertig);
  const schritte: WegSchritt[] = teile.map(({ titel, zusatz, fertig }, i) => ({ titel, zusatz, stand: fertig ? "erledigt" : i === jetzt ? "aktuell" : "offen" }));
  return (
    <Schritt
      k={{ ...k, von: 1 }}
      frage={T.startTitel}
      aktionen={
        <Knopf art="haupt" breit onClick={() => gehe(mittendrin ? startPosition(daten) : naechster())}>
          {erledigt.size === 0 ? "Messen beginnen" : "Weiter"} <ArrowRight aria-hidden="true" />
        </Knopf>
      }
    >
      <Weg name="Teile von Kontrollieren" schritte={schritte} />
    </Schritt>
  );
}

function Pruefschritt({ flow, teil, id }: { flow: Flow; teil: "a" | "c"; id: string }) {
  const { daten, f, k, laeuft, gehe, naechster, aktion } = flow;
  const liste = teil === "a" ? daten.pruefliste.spannungsfrei : daten.pruefliste.unterSpannung;
  const nr = liste.findIndex((x) => x.id === id);
  const p = liste[nr];
  const erledigt = (f.kontrolle ?? []).some((e) => e.id === id);
  const dateien: PraxisDatei[] = (p?.dateien ?? []).map((d) => ({ id: d.id, art: "hilfe", dateiname: d.titel, mimeType: "", storagePfad: "", url: d.url, vonAfcj: true }));
  return (
    <Schritt
      k={{ ...k, phase: teil === "a" ? "Ohne Spannung" : "Unter Spannung", nr: nr + 1, von: liste.length }}
      frage={p?.titel ?? "Prüfung"}
      text={p?.text}
      aktionen={
        <>
          <Knopf
            art="haupt"
            breit
            disabled={laeuft}
            onClick={() => (erledigt ? gehe(naechster()) : aktion(() => kontrolleAbhaken(daten.fieldJobId, id), () => gehe(naechster())))}
          >
            {erledigt ? (
              <>
                Weiter <ArrowRight aria-hidden="true" />
              </>
            ) : (
              <>
                <Check aria-hidden="true" /> Erledigt
              </>
            )}
          </Knopf>
          <ZurueckKnopf flow={flow} />
        </>
      }
    >
      {teil === "c" && f.zuschalten_freigegeben_am && (
        <Liste>
          <Zeile erledigt ohneAngabe titel={freigegebenText(f.zuschalten_freigegeben_am)} zusatz={`Schalte nur ein und miss nur, wenn ${werPrueft(daten, true)} dabei ist.`} />
        </Liste>
      )}
      {p?.punkte && p.punkte.length > 0 && (
        <ul className="flex list-disc flex-col gap-1.5 pl-6 text-[17px] leading-relaxed">
          {p.punkte.map((punkt) => (
            <li key={punkt}>{punkt}</li>
          ))}
        </ul>
      )}
      {dateien.length > 0 && (
        <Liste>
          {dateien.map((d) => (
            <DateiZeile key={d.id} datei={d} />
          ))}
        </Liste>
      )}
      {p?.hinweis && <Text className="rounded-zeile border border-line bg-white px-4 py-3">{p.hinweis}</Text>}
    </Schritt>
  );
}

/** Freigabe zum Zuschalten (SR-65, SR-119): vorher und beim Warten steht groß, dass nichts eingeschaltet wird. */
function Zuschalten({ flow }: { flow: Flow }) {
  const { daten, f, gehe, naechster } = flow;
  const k = { ...flow.k, phase: "Freigabe", von: 1 };
  const wartet = daten.angefragt.includes("zuschalten");
  const nichtFrei = daten.nichtFreigegeben.zuschalten;
  const freigabe = useFreigabe(wartet, () => freigabeAnfragen(daten.fieldJobId, "zuschalten"));
  // Beim Nachsehen nicht mehr zum Einschalten auffordern
  const gemessen = new Set((f.kontrolle ?? []).map((e) => e.id));
  const vorbei = daten.phase !== "kontrollieren" || daten.pruefliste.unterSpannung.every((p) => gemessen.has(p.id));
  const sicht = f.zuschalten_freigegeben_am ? "frei" : wartet ? "wartet" : nichtFrei ? "nicht-frei" : "anfragen";
  return <FreigabeAnsicht sicht={sicht}>{inhalt()}</FreigabeAnsicht>;

  function inhalt() {
    if (f.zuschalten_freigegeben_am) {
      return (
        <Schritt
          k={k}
          frage={vorbei ? T.freiVorbeiTitel : T.freiTitel}
          aktionen={
            <>
              <Knopf art="haupt" breit onClick={() => gehe(naechster())}>
                {vorbei ? "Weiter" : "Weiter messen"} <ArrowRight aria-hidden="true" />
              </Knopf>
              <ZurueckKnopf flow={flow} />
            </>
          }
        >
          <Liste>
            <Zeile erledigt ohneAngabe titel={freigegebenText(f.zuschalten_freigegeben_am)} />
          </Liste>
          {!vorbei && <Text>Schalte nur ein und miss nur, wenn {werPrueft(daten, true)} dabei ist.</Text>}
        </Schritt>
      );
    }
    if (wartet) {
      return (
        <Schritt k={k} frage={`${werPrueft(daten)} prüft deine Anlage`} aktionen={<ZurueckKnopf flow={flow} />}>
          <Achtung>{T.wartenAchtung}</Achtung>
          <Wartet />
          <Text>{T.wartenText}</Text>
        </Schritt>
      );
    }
    return (
      <Schritt
        k={k}
        frage={T.freigabeTitel}
        aktionen={
          <>
            <Knopf art="haupt" breit disabled={freigabe.laeuft} onClick={freigabe.schicken}>
              {freigabe.laeuft ? "Wird geschickt …" : nichtFrei ? "Noch einmal anfragen" : "Freigabe anfragen"} <ArrowRight aria-hidden="true" />
            </Knopf>
            <ZurueckKnopf flow={flow} gesperrt={freigabe.laeuft} />
          </>
        }
      >
        {nichtFrei && (
          <>
            <NichtFreigegeben kommentar={nichtFrei.kommentar} />
            <Text>{T.nichtFreiText}</Text>
          </>
        )}
        <Achtung>Einschalten darfst du erst, wenn {werPrueft(daten, true)} deine Anlage geprüft hat und dabei ist.</Achtung>
        <UploadFehler fehler={freigabe.fehler ? [freigabe.fehler] : []} />
      </Schritt>
    );
  }
}

function Protokoll({ flow }: { flow: Flow }) {
  const { daten, offen, laeuft: speichert, gehe } = flow;
  const k = { ...flow.k, von: 1 };
  const { laeuft, fehler, hochladen, loeschen } = useDateiAblage(ablageVon(daten, "protokoll"));
  useFokusNach(laeuft);
  const eigene = daten.dateien.filter((x) => x.art === "protokoll");
  const einzig = eigene.length === 1 ? eigene[0] : null;
  const gesperrt = laeuft || speichert;
  const accept = UPLOAD_FORMATE.protokoll;
  if (eigene.length === 0) {
    return (
      <Schritt
        k={k}
        frage={T.protokollTitel}
        text={T.protokollText}
        aktionen={
          <>
            <FotoKnopf accept={accept} gesperrt={gesperrt} onDateien={hochladen} />
            <ZurueckKnopf flow={flow} gesperrt={laeuft} />
          </>
        }
      >
        <UploadFehler fehler={fehler} />
        <Laedt laeuft={laeuft} />
        <BlattZeichnung />
        <DateiKnopf art="text" breit={false} accept={accept} mehrere gesperrt={gesperrt} onDateien={hochladen} className="self-center not-pointer-coarse:hidden">
          Datei wählen
        </DateiKnopf>
      </Schritt>
    );
  }
  return (
    <Schritt
      k={k}
      frage={T.protokollDaTitel}
      aktionen={
        <>
          <Knopf art="haupt" breit disabled={gesperrt} onClick={() => gehe("handlung")}>
            Ja, weiter <ArrowRight aria-hidden="true" />
          </Knopf>
          <ZurueckKnopf flow={flow} gesperrt={laeuft} />
        </>
      }
    >
      <ul className="flex list-disc flex-col gap-1 pl-6 text-[17px]">
        {T.protokollPflicht.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
      <UploadFehler fehler={fehler} />
      <Laedt laeuft={laeuft} />
      <EigeneDateien dateien={eigene} name="Seite" offen={offen} gesperrt={gesperrt} accept={accept} dazu="Weitere Seite hinzufügen" hochladen={hochladen} loeschen={loeschen} />
      {offen && einzig && (
        <div className="flex justify-center">
          <ErsetzenKnopf datei={einzig} art="text" accept={accept} gesperrt={gesperrt} onDateien={(liste) => hochladen(liste, einzig)} foto="Neues Foto machen" sonst="Andere Datei wählen" />
        </div>
      )}
    </Schritt>
  );
}
