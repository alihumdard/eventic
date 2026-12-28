import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Text of the active slide rises in; the others wait below, invisible. */
export const RISE =
  "translate-y-5 opacity-0 transition duration-700 ease-out group-data-[active=true]/slide:translate-y-0 group-data-[active=true]/slide:opacity-100 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none";

/** Background of the active slide slowly zooms out (Ken Burns), like the GMA hero. */
export const ZOOM =
  "scale-110 transition-transform duration-[7000ms] ease-out group-data-[active=true]/slide:scale-100 motion-reduce:scale-100 motion-reduce:transition-none";

/** Shared frame: text block on the left, above the search card that overlaps the bottom of the hero. */
export function SlideFrame({ children, background }: { children: ReactNode; background: ReactNode }) {
  return (
    <div className="relative isolate flex h-full items-center overflow-hidden">
      {background}
      <div className="container-page w-full pb-24 pt-10 sm:pb-28 sm:pt-20 lg:pb-20 lg:pt-6">
        <div className="max-w-xl lg:max-w-2xl">{children}</div>
      </div>
    </div>
  );
}

/** Badge, title with a coloured end, text and buttons: the same layout on every presentation slide. */
export function SlideText({
  badge,
  badgeIcon,
  title,
  highlight,
  text,
  actions,
  as: Heading = "h2",
}: {
  badge: string;
  badgeIcon: ReactNode;
  title: string;
  highlight: string;
  text: string;
  actions: ReactNode;
  as?: "h1" | "h2";
}) {
  return (
    <>
      <p className={cn(RISE, "inline-flex items-center gap-2 rounded-md bg-brand-600/40 px-3 py-1.5 text-xs font-semibold text-brand-100 ring-1 ring-brand-400/40 backdrop-blur")}>
        {badgeIcon}
        {badge}
      </p>
      <Heading className={cn(RISE, "mt-5 font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-white delay-100 sm:text-5xl lg:text-[46px] xl:text-[52px]")}>
        {title}{" "}
        <span className="bg-gradient-to-r from-fuchsia-400 via-brand-400 to-violet-300 bg-clip-text text-transparent">{highlight}</span>
      </Heading>
      <p className={cn(RISE, "mt-5 max-w-lg text-base leading-relaxed text-brand-100 delay-200 lg:mt-4")}>{text}</p>
      <div className={cn(RISE, "mt-8 flex flex-wrap gap-3 delay-300")}>{actions}</div>
    </>
  );
}

/**
 * Photo slide. `side="right"`: on large screens the photo fills only the right part and fades into the
 * purple on the left, so the people in it are not hidden behind the text.
 */
export function PhotoBackground({ src, side = "full", position = "center" }: { src: StaticImageData; side?: "full" | "right"; position?: string }) {
  return (
    <>
      <div className={cn("absolute inset-0 -z-10 overflow-hidden", side === "right" && "lg:left-[38%]")}>
        <Image src={src} alt="" fill sizes="100vw" placeholder="blur" className={cn(ZOOM, "object-cover")} style={{ objectPosition: position }} />
      </div>
      <div
        className={cn(
          "absolute inset-0 -z-10 bg-gradient-to-b from-brand-950/90 via-brand-950/80 to-brand-950/70",
          side === "right"
            ? "lg:bg-gradient-to-r lg:from-brand-950 lg:from-[38%] lg:via-brand-950/40 lg:via-[55%] lg:to-transparent"
            : "lg:bg-gradient-to-r lg:from-brand-950 lg:via-brand-950/60 lg:to-brand-950/5",
        )}
        aria-hidden
      />
    </>
  );
}

/**
 * Advertisement slide (client request): the ad poster on a blurred crowd, marked "Publicité".
 * TODO(admin, week 4): ads come from the super admin panel (image, link, dates) instead of this file.
 */
export function AdSlide({ ad, background, label }: { ad: { src: StaticImageData; alt: string; href?: string }; background: StaticImageData; label: string }) {
  const poster = (
    <Image
      src={ad.src}
      alt={ad.alt}
      sizes="260px"
      className="h-[260px] w-auto rounded-2xl bg-white shadow-[0_24px_60px_rgb(0_0_0/0.45)] ring-1 ring-white/20 sm:h-[300px] lg:h-[330px]"
    />
  );
  return (
    <div className="relative isolate flex h-full items-center justify-center overflow-hidden">
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <Image src={background} alt="" fill sizes="100vw" placeholder="blur" className={cn(ZOOM, "object-cover blur-[3px]")} />
      </div>
      <div className="absolute inset-0 -z-10 bg-brand-950/60" aria-hidden />
      <div className="flex flex-col items-center pb-28 pt-10 sm:pb-28 lg:pb-24 lg:pt-4">
        <p className={cn(RISE, "mb-3 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-white ring-1 ring-white/25 backdrop-blur")}>
          {label}
        </p>
        <div className={cn(RISE, "delay-100")}>
          {ad.href ? (
            <a href={ad.href} target="_blank" rel="noopener sponsored" className="block transition hover:scale-[1.02]">
              {poster}
            </a>
          ) : (
            poster
          )}
        </div>
      </div>
    </div>
  );
}

/** Logo and slogan on white (client request: the third page of the home slider). */
export function LogoSlide({ src, alt, slogan }: { src: StaticImageData; alt: string; slogan: string }) {
  return (
    <div className="relative isolate flex h-full items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_center,#ffffff_0%,#ffffff_45%,#eef4ff_100%)]">
      <h2 className="sr-only">{slogan}</h2>
      <div className="px-6 pb-28 pt-10 lg:pb-24 lg:pt-4">
        <Image
          src={src}
          alt={alt}
          sizes="(min-width: 1024px) 600px, 85vw"
          className="h-auto w-[min(85vw,600px)] scale-90 opacity-0 transition duration-1000 ease-out group-data-[active=true]/slide:scale-100 group-data-[active=true]/slide:opacity-100 motion-reduce:scale-100 motion-reduce:opacity-100 motion-reduce:transition-none"
        />
      </div>
    </div>
  );
}
