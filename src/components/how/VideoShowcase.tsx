"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { cn } from "@/lib/cn";

export type Clip = { title: string; text: string; duration: string | null; url: string };

/** YouTube and Vimeo links become embeds; anything else plays in a <video>. */
function embedUrl(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0`;
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}?autoplay=1`;
  return null;
}

/**
 * "Watch it in action": the main video plus an optional list of short clips (set by the admin).
 * Nothing loads from the video host until the visitor presses play.
 */
export function VideoShowcase({ videoUrl, clips, poster, playLabel }: { videoUrl: string; clips: Clip[]; poster: string; playLabel: string }) {
  const [current, setCurrent] = useState(videoUrl);
  const [playing, setPlaying] = useState(false);
  const embed = embedUrl(current);

  return (
    <div className={cn("grid grid-cols-1 gap-8", clips.length > 0 && "lg:grid-cols-[1.15fr_1fr] lg:gap-10")}>
      <div className="relative aspect-video overflow-hidden rounded-3xl bg-brand-950 shadow-[0_20px_50px_rgb(46_16_101/0.25)]">
        {playing ? (
          embed ? (
            <iframe
              src={embed}
              title={playLabel}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              className="size-full border-0"
            />
          ) : (
            <video src={current} controls autoPlay className="size-full bg-black object-contain" />
          )
        ) : (
          <button type="button" onClick={() => setPlaying(true)} className="group relative block size-full" aria-label={playLabel}>
            {/* eslint-disable-next-line @next/next/no-img-element -- local static poster */}
            <img src={poster} alt="" className="size-full object-cover opacity-80 transition-opacity group-hover:opacity-95" />
            <span className="absolute inset-0 bg-gradient-to-t from-brand-950/60 to-transparent" aria-hidden />
            <span className="absolute left-1/2 top-1/2 grid size-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/20 ring-4 ring-white/40 backdrop-blur transition-transform group-hover:scale-110">
              <span className="grid size-14 place-items-center rounded-full bg-gradient-to-br from-brand-600 to-fuchsia-600 text-white">
                <Play className="ml-1 size-7 fill-white" aria-hidden />
              </span>
            </span>
          </button>
        )}
      </div>

      {clips.length > 0 && (
        <ol className="relative flex flex-col justify-center gap-3 before:absolute before:bottom-6 before:left-[7px] before:top-6 before:w-px before:bg-brand-200">
          {clips.map((clip) => {
            const active = playing && current === clip.url;
            return (
              <li key={clip.url} className="relative pl-8">
                <span
                  className={cn(
                    "absolute left-0 top-1/2 size-[15px] -translate-y-1/2 rounded-full border-2 bg-white",
                    active ? "border-brand-600 bg-brand-600" : "border-brand-400",
                  )}
                  aria-hidden
                />
                <button
                  type="button"
                  onClick={() => {
                    setCurrent(clip.url);
                    setPlaying(true);
                  }}
                  className={cn(
                    "flex w-full items-center gap-4 rounded-2xl p-3 text-left transition-colors",
                    active ? "bg-brand-50 ring-1 ring-brand-200" : "hover:bg-brand-50/60",
                  )}
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-600">
                    <Play className="ml-0.5 size-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-[15px] font-bold text-ink-900">{clip.title}</span>
                    {clip.text && <span className="mt-0.5 block text-sm text-ink-500">{clip.text}</span>}
                  </span>
                  {clip.duration && (
                    <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 ring-1 ring-brand-100">
                      {clip.duration}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
