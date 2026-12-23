"use client";

import { MarkierterText, VokabelPlatz } from "@/components/fachsprache/vokabel-bereich";
import { useState, type ReactNode, type Ref } from "react";
import { ExternalLink, Play, Video } from "lucide-react";

import { cn } from "@/lib/utils";
import { ausschnittText, einbettAdresse, endSekunden, istShort, startSekunden, youtubeId } from "@/lib/youtube";

// YouTube-Videos einer Lektion (SR-102): Link-Einträge mit YouTube-Adresse
// erscheinen hier als Player statt in „Unterlagen“. Zwei-Klick-Lösung: bis
// zum Klick auf „Video laden“ wird nichts von YouTube geladen (kein
// Vorschaubild, kein Skript); danach nur über youtube-nocookie.com, mit
// Untertiteln (deutsch bevorzugt). Mit Endzeit im Link (`end`) spielt nur
// der Ausschnitt, mit Hinweis „Ausschnitt m:ss–m:ss“ (ergänzt 02.12.2026).
// Hier wird nicht erfasst, wer ein Video lädt. Die Fokus-Seite „Ansehen“
// (video-fokus.tsx) nutzt denselben Rahmen und Player und merkt „geöffnet“.

export type LektionsVideo = { id: string; titel: string; url: string };

export function VideoAbschnitt({ videos }: { videos: LektionsVideo[] }) {
  if (videos.length === 0) return null;
  return (
    <section aria-labelledby="videos-ueberschrift" className="flex flex-col gap-3">
      <h2 id="videos-ueberschrift" className="flex items-center gap-2 text-base font-bold text-ink">
        <Video className="size-[18px] text-brand" aria-hidden="true" />
        {videos.length === 1 ? "Video" : "Videos"}
      </h2>
      {videos.map((v) => (
        <VideoKarte key={v.id} video={v} />
      ))}
    </section>
  );
}

/** Fläche des Videos; Shorts hochkant, schmal und mittig (sonst große schwarze Ränder im 16:9-Player). */
export function VideoFlaeche({ url, children }: { url: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-xl bg-subtle",
        istShort(url) ? "mx-auto aspect-[9/16] max-w-[340px]" : "aspect-video"
      )}
    >
      {children}
    </div>
  );
}

/** Der Player von youtube-nocookie.com. Erst nach „Video laden“ einsetzen. */
export function VideoPlayer({ video, ref }: { video: LektionsVideo; ref?: Ref<HTMLIFrameElement> }) {
  const id = youtubeId(video.url);
  if (!id) return null;
  return (
    <iframe
      ref={ref}
      src={einbettAdresse(id, startSekunden(video.url), endSekunden(video.url))}
      title={`Video: ${video.titel}`}
      className="absolute inset-0 size-full"
      allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );
}

export const YOUTUBE_HINWEIS =
  "Das Video kommt von YouTube. Erst nach dem Klick werden Daten an YouTube (Google) übertragen, mehr dazu in der Datenschutzerklärung.";

export function AufYoutube({ url, className }: { url: string; className?: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex min-h-11 w-fit items-center gap-1.5 text-sm text-ink-muted outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-brand",
        className
      )}
    >
      <ExternalLink className="size-4" aria-hidden="true" />
      Auf YouTube öffnen
      <span className="sr-only">(neuer Tab)</span>
    </a>
  );
}

function VideoKarte({ video }: { video: LektionsVideo }) {
  const [geladen, setGeladen] = useState(false);
  if (!youtubeId(video.url)) return null;
  const ausschnitt = ausschnittText(video.url);
  return (
    <figure className="flex flex-col gap-2 rounded-karte bg-card p-4 shadow-card md:p-5">
      <figcaption className="flex flex-col gap-0.5">
        <VokabelPlatz>
          <span className="text-[15px] font-semibold text-ink">
            <MarkierterText text={video.titel} />
          </span>
        </VokabelPlatz>
        {ausschnitt && <span className="text-[13px] text-ink-muted">{ausschnitt}</span>}
      </figcaption>
      <VideoFlaeche url={video.url}>
        {geladen ? (
          <VideoPlayer video={video} />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center">
            <button
              type="button"
              onClick={() => setGeladen(true)}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-5 text-[15px] font-semibold text-white outline-none hover:bg-brand-2 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
            >
              <Play className="size-4 fill-current" aria-hidden="true" />
              Video laden
            </button>
            <p className="max-w-md text-[13px] text-ink-muted">{YOUTUBE_HINWEIS}</p>
          </div>
        )}
      </VideoFlaeche>
      <AufYoutube url={video.url} />
    </figure>
  );
}
