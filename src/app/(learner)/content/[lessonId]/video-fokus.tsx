"use client";

// Fokus-Seite „Ansehen“: ein Video. Die Hauptaktion steht im Fuß: erst „Video
// laden“, danach der nächste Inhalt. „Video laden“ merkt „geöffnet“ (0085, nur
// mit Einschreibung), damit Liste und Panel den Stand zeigen. Bis dahin wird
// nichts von YouTube geladen (SR-102).

import { ArrowRight, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { MarkierterText, VokabelPlatz } from "@/components/fachsprache/vokabel-bereich";
import { Knopf, KnopfLink } from "@/components/lernen/knopf";
import { Text, Titel } from "@/components/lernen/text";
import { ausschnittText } from "@/lib/youtube";

import { FokusFuss } from "./fokus-seite";
import { materialGeoeffnet } from "./geoeffnet-actions";
import { AufYoutube, VideoFlaeche, VideoPlayer, YOUTUBE_HINWEIS, type LektionsVideo } from "./video-abschnitt";

export function VideoFokus({ video, lessonId, weiter }: { video: LektionsVideo; lessonId: string; weiter: { label: string; href: string } }) {
  const [geladen, setGeladen] = useState(false);
  const player = useRef<HTMLIFrameElement>(null);
  const ausschnitt = ausschnittText(video.url);

  // „Video laden“ verschwindet beim Klick: Fokus auf den Player, dort geht es weiter.
  useEffect(() => {
    if (geladen) player.current?.focus({ preventScroll: true });
  }, [geladen]);

  function laden() {
    setGeladen(true);
    void materialGeoeffnet(lessonId, video.id);
  }

  return (
    <>
      <VokabelPlatz>
        <Titel>
          <MarkierterText text={video.titel} />
        </Titel>
      </VokabelPlatz>
      {ausschnitt && <Text>{ausschnitt}</Text>}
      {/* Über dem Video, damit er vor dem Klick zu lesen ist. */}
      {!geladen && <p className="text-[16px]">{YOUTUBE_HINWEIS}</p>}
      <VideoFlaeche url={video.url}>
        {geladen ? (
          <VideoPlayer ref={player} video={video} />
        ) : (
          // Wer aufs Bild tippt, erwartet das Video. Für Tastatur und Screenreader gibt es nur den Knopf im Fuß.
          <button type="button" tabIndex={-1} aria-hidden="true" onClick={laden} className="absolute inset-0 flex size-full cursor-pointer items-center justify-center">
            <span className="flex size-16 items-center justify-center rounded-full bg-white text-ink">
              <Play className="size-7 fill-current" />
            </span>
          </button>
        )}
      </VideoFlaeche>
      <AufYoutube url={video.url} className="text-[16px] text-ink underline underline-offset-4" />
      <FokusFuss fertig={geladen}>
        {geladen ? (
          <KnopfLink art="haupt" breit href={weiter.href}>
            {weiter.label} <ArrowRight aria-hidden="true" />
          </KnopfLink>
        ) : (
          <Knopf art="haupt" breit onClick={laden}>
            Video laden <Play className="fill-current" aria-hidden="true" />
          </Knopf>
        )}
      </FokusFuss>
    </>
  );
}
