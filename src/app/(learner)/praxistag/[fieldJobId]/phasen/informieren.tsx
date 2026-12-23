"use client";

import { ArrowRight, Camera, FileUp } from "lucide-react";

import { Knopf, KnopfLink } from "@/components/lernen/knopf";
import { Abschnitt, Text } from "@/components/lernen/text";
import { Liste } from "@/components/lernen/zeile";
import { FOKUS } from "@/components/praxisflow/stile";
import type { PraxisDateiArt } from "@/lib/database.types";
import { TEXTE, UPLOAD_FORMATE } from "@/lib/praxisflow-inhalte";
import type { PraxisflowDaten } from "@/lib/praxisflow-shared";
import { cn } from "@/lib/utils";

import { notizenSpeichern } from "../praxisflow-actions";
import { istBild, useDateiAblage } from "../praxisflow-dateien";
import type { Flow } from "../praxisflow-flow";
import { BlattZeichnung, DateiBild, DateiKnopf, DateiZeile, LinkZeile, Schritt, UploadFehler, useFokusNach } from "../praxisflow-schritt";

// Informieren: Auftrag, Hilfsunterlagen, Notizen.

const T = TEXTE.informieren;

type Teil = { flow: Flow };

export function Informieren({ flow, art, notizen, setNotizen }: Teil & { art: string; notizen: string; setNotizen: (text: string) => void }) {
  if (art === "auftrag") {
    // SR-124, SR-88 (0112): Auftragsblatt der Aufgabe ersetzt den eigenen Upload.
    const mitBlatt = flow.daten.dateien.some((x) => x.art === "auftrag" && x.vonAfcj);
    return mitBlatt ? <Auftragsblatt flow={flow} /> : <Auftrag flow={flow} />;
  }
  if (art === "hilfen") return <Hilfen flow={flow} />;
  if (art === "notizen") return <Notizen flow={flow} notizen={notizen} setNotizen={setNotizen} />;
  return null;
}

const ablage = (daten: PraxisflowDaten, art: PraxisDateiArt) => ({ art, fieldJobId: daten.fieldJobId, learnerId: daten.learnerId, organisationId: daten.organisationId });

function Laedt({ laeuft }: { laeuft: boolean }) {
  return (
    <p role="status" className={cn("text-[17px] font-semibold", !laeuft && "sr-only")}>
      {laeuft ? "Einen Moment, wird gespeichert …" : ""}
    </p>
  );
}

/** Der eigene Auftrag: erst das Foto, dann prüfen, ob man alles lesen kann. */
function Auftrag({ flow }: Teil) {
  const { daten, k, offen, laeuft: speichert, gehe } = flow;
  const { laeuft, fehler, hochladen, loeschen } = useDateiAblage(ablage(daten, "auftrag"));
  useFokusNach(laeuft);
  const eigene = daten.dateien.filter((x) => x.art === "auftrag");
  const gesperrt = laeuft || speichert;
  const accept = UPLOAD_FORMATE.auftrag;

  if (eigene.length === 0) {
    return (
      <Schritt
        k={k}
        frage={T.auftragTitel}
        text={T.auftragText}
        aktionen={
          <>
            {/* Mit Touch: Kamera und Dateien getrennt. Mit Maus: ein Knopf. */}
            <DateiKnopf art="haupt" accept="image/*" kamera gesperrt={gesperrt} onDateien={hochladen} className="not-pointer-coarse:hidden">
              <Camera aria-hidden="true" /> Foto machen
            </DateiKnopf>
            <DateiKnopf art="neben" accept={accept} mehrere gesperrt={gesperrt} onDateien={hochladen} className="not-pointer-coarse:hidden">
              Datei wählen
            </DateiKnopf>
            <DateiKnopf art="haupt" accept={accept} mehrere gesperrt={gesperrt} onDateien={hochladen} className="pointer-coarse:hidden">
              <FileUp aria-hidden="true" /> Foto oder Datei hochladen
            </DateiKnopf>
          </>
        }
      >
        <UploadFehler fehler={fehler} />
        <Laedt laeuft={laeuft} />
        <BlattZeichnung />
      </Schritt>
    );
  }

  const einzig = eigene.length === 1 ? eigene[0] : null;
  return (
    <Schritt
      k={k}
      frage={T.lesbarTitel}
      aktionen={
        <>
          <Knopf art="haupt" breit disabled={gesperrt} onClick={() => gehe("hilfen")}>
            {T.lesbarJa} <ArrowRight aria-hidden="true" />
          </Knopf>
          {offen && einzig && (
            <DateiKnopf
              art="neben"
              accept={istBild(einzig.mimeType) ? "image/*" : accept}
              kamera={istBild(einzig.mimeType)}
              gesperrt={gesperrt}
              onDateien={(liste) => hochladen(liste, einzig)}
            >
              {istBild(einzig.mimeType) ? T.lesbarNein : T.lesbarNeinDatei}
            </DateiKnopf>
          )}
        </>
      }
    >
      <UploadFehler fehler={fehler} />
      <Laedt laeuft={laeuft} />
      {einzig ? (
        <DateiBild key={`${einzig.id}${einzig.url}`} datei={einzig} />
      ) : (
        <Liste>
          {eigene.map((d, i) => (
            <DateiZeile key={d.id} datei={d} titel={`Seite ${i + 1}: ${d.dateiname}`} gesperrt={gesperrt} onLoeschen={offen ? () => loeschen(d) : undefined} />
          ))}
        </Liste>
      )}
      {offen && (
        <div className="flex flex-wrap justify-center gap-x-6">
          <DateiKnopf art="text" breit={false} accept={accept} mehrere gesperrt={gesperrt} onDateien={hochladen}>
            Weitere Seite hinzufügen
          </DateiKnopf>
          {/* Eigene Dateien lassen sich bis zum Abschluss löschen (SR-88) */}
          {einzig && (
            <Knopf art="text" disabled={gesperrt} onClick={() => loeschen(einzig)}>
              Löschen<span className="sr-only">: {einzig.dateiname}</span>
            </Knopf>
          )}
        </div>
      )}
    </Schritt>
  );
}

/** Das Blatt liegt schon in der Plattform: kein Foto nötig. */
function Auftragsblatt({ flow }: Teil) {
  const { daten, k, laeuft, gehe } = flow;
  const blatt = daten.dateien.filter((x) => x.art === "auftrag" && x.vonAfcj);
  const link = blatt.length === 1 ? blatt[0].url : null;
  return (
    <Schritt
      k={k}
      frage={T.blattTitel}
      text={T.blattText}
      aktionen={
        <>
          <Knopf art="haupt" breit disabled={laeuft} onClick={() => gehe("hilfen")}>
            Weiter <ArrowRight aria-hidden="true" />
          </Knopf>
          {link && (
            <KnopfLink art="neben" breit href={link} target="_blank" rel="noopener noreferrer">
              Blatt öffnen<span className="sr-only">, öffnet in neuem Tab</span>
            </KnopfLink>
          )}
        </>
      }
    >
      <Liste>
        {blatt.map((d) => (
          <DateiZeile key={d.id} datei={d} />
        ))}
      </Liste>
    </Schritt>
  );
}

function Hilfen({ flow }: Teil) {
  const { daten, k, offen, laeuft: speichert, gehe } = flow;
  const { laeuft, fehler, hochladen, loeschen } = useDateiAblage(ablage(daten, "hilfe"));
  useFokusNach(laeuft);
  const hilfen = daten.dateien.filter((x) => x.art === "hilfe");
  const vonAfcj = hilfen.filter((x) => x.vonAfcj);
  const eigene = hilfen.filter((x) => !x.vonAfcj);
  const gesperrt = laeuft || speichert;
  return (
    <Schritt
      k={k}
      frage={T.hilfenTitel}
      text={daten.beschreibung || undefined}
      aktionen={
        <>
          <Knopf art="haupt" breit disabled={speichert} onClick={() => gehe("notizen")}>
            Weiter <ArrowRight aria-hidden="true" />
          </Knopf>
          <Knopf art="neben" breit disabled={speichert} onClick={k.zurueck}>
            Zurück
          </Knopf>
        </>
      }
    >
      {(vonAfcj.length > 0 || daten.hilfeLinks.length > 0) && (
        <Liste>
          {[
            ...vonAfcj.map((d) => <DateiZeile key={d.id} datei={d} />),
            ...daten.hilfeLinks.map((l) => <LinkZeile key={l.id} titel={l.titel} url={l.url} />),
          ]}
        </Liste>
      )}
      {(offen || eigene.length > 0) && (
        <Abschnitt id="eigene-hilfen" titel={T.eigeneHilfen} angabe="Freiwillig">
          {eigene.length === 0 && <Text>{T.eigeneHilfenText}</Text>}
          {eigene.length > 0 && (
            <Liste>
              {eigene.map((d) => (
                <DateiZeile key={d.id} datei={d} gesperrt={gesperrt} onLoeschen={offen ? () => loeschen(d) : undefined} />
              ))}
            </Liste>
          )}
          <UploadFehler fehler={fehler} />
          <Laedt laeuft={laeuft} />
          {offen && (
            <DateiKnopf art="neben" breit={false} accept={UPLOAD_FORMATE.hilfe} mehrere gesperrt={gesperrt} onDateien={hochladen} className="self-start max-md:w-full">
              <FileUp aria-hidden="true" /> Datei hinzufügen
            </DateiKnopf>
          )}
        </Abschnitt>
      )}
    </Schritt>
  );
}

function Notizen({ flow, notizen, setNotizen }: Teil & { notizen: string; setNotizen: (text: string) => void }) {
  const { daten, k, laeuft, aktion, phaseAbschliessen } = flow;
  return (
    <Schritt
      k={k}
      frage={T.notizenTitel}
      text={T.notizenText}
      aktionen={
        <>
          <Knopf
            art="haupt"
            breit
            disabled={laeuft}
            onClick={() => aktion(() => notizenSpeichern(daten.fieldJobId, notizen), () => phaseAbschliessen("informieren", "plaene"))}
          >
            {daten.phase === "informieren" ? "Informieren abschließen" : "Weiter"} <ArrowRight aria-hidden="true" />
          </Knopf>
          <Knopf art="neben" breit disabled={laeuft} onClick={k.zurueck}>
            Zurück
          </Knopf>
        </>
      }
    >
      <textarea
        rows={6}
        maxLength={4000}
        aria-label="Deine Notizen"
        value={notizen}
        onChange={(ev) => setNotizen(ev.target.value)}
        className={cn("rounded-zeile border-[1.5px] border-control bg-white px-4 py-3 text-[17px]", FOKUS)}
      />
    </Schritt>
  );
}
