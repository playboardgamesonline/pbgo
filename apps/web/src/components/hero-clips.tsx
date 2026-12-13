"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight01Icon } from "@hugeicons/core-free-icons"

import { useReducedMotion } from "@pbgo/ui/reduced-motion"
import { cn } from "@pbgo/ui/utils"

/** A clip of a live game being played, as the hero shows it: the game's page it leads to, its name, and the files of the clip from the CDN of the platform's Sanity project. */
export type HeroClip = { slug: string; name: string; video: string; poster: string | null }

/** The window from which the card is drawn: `--breakpoint-hero-clip` of the platform's theme, which `hero-clip:` reads too */
const WIDE = "(min-width: 93rem)"

/** Whether the window is wide enough for the card; false on the server and before the page is hydrated, so that no clip loads where it is not drawn */
function useWide(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(WIDE)
      query.addEventListener("change", onChange)
      return () => query.removeEventListener("change", onChange)
    },
    () => window.matchMedia(WIDE).matches,
    () => false,
  )
}

/**
 * The clips of the games being played, at the bottom right of the home's hero: one small card that plays a clip with no sound, then the next game's, and so on round the games (`clips`, in the
 * order of the catalog), with the game's name under it; a press on the card opens the game's page. Only one video is in the page at a time: the next one is made when its turn comes.
 * It is drawn only from `hero-clip`, the window wide enough to hold it at the right of the search bar (`--container-hero-clip`), so never on a phone or a narrow window. Below that
 * width the card is not rendered at all (`useWide`), since a hidden video still loads its file.
 * When less motion is asked for, nothing plays: the card shows the first clip's poster, or its first frame, and still opens the game's page.
 */
export function HeroClips({ clips, className }: { clips: readonly HeroClip[]; className?: string }) {
  const reduced = useReducedMotion()
  const wide = useWide()
  const [index, setIndex] = useState(0)
  const video = useRef<HTMLVideoElement>(null)
  const clip = clips[index % Math.max(clips.length, 1)]

  // A clip that cannot be played (a file gone, a browser that refuses it) passes its turn, like one that ended
  const next = (): void => setIndex((i) => (i + 1) % clips.length)

  // Play the clip that just came in, unless less motion is asked for (a browser may refuse even a muted play: the poster then stays)
  useEffect(() => {
    if (reduced) return
    void video.current?.play().catch(() => {})
  }, [index, reduced, wide])

  if (!clip || !wide) return null
  return (
    <figure className={cn("hidden w-hero-clip hero-clip:block", className)}>
      <a
        href={`/game/${clip.slug}`}
        aria-label={`${clip.name}: open the game's page`}
        className="group block overflow-hidden rounded-xl border bg-card shadow-float transition-colors duration-base ease-standard hover:border-ring focus-visible:outline-2 focus-visible:outline-ring"
      >
        <video
          key={clip.video}
          ref={video}
          src={clip.video}
          poster={clip.poster ?? undefined}
          muted
          playsInline
          autoPlay={!reduced}
          loop={clips.length === 1}
          preload={reduced ? "metadata" : "auto"}
          onEnded={next}
          onError={clips.length > 1 ? next : undefined}
          aria-hidden
          className="aspect-video w-full bg-muted object-cover"
        />
        <figcaption className="flex items-center justify-between gap-2 px-3 py-2 text-left text-sm">
          <span className="truncate font-medium text-foreground">{clip.name}</span>
          <span className="flex shrink-0 items-center gap-1 text-muted-foreground transition-colors duration-base ease-standard group-hover:text-foreground">
            Play
            <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" />
          </span>
        </figcaption>
      </a>
    </figure>
  )
}
