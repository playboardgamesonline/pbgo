"use client"

import { useSyncExternalStore } from "react"

import { useReducedMotion } from "@pbgo/ui/reduced-motion"
import { cn } from "@pbgo/ui/utils"

/** The window from which the clip is drawn: Tailwind's `xl`, where the head has room for it at the right of its text */
const WIDE = "(min-width: 80rem)"

/** Whether the window is wide enough for the clip; false on the server and before the page is hydrated, so that no clip loads where it is not drawn */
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
 * A short clip of the game being played, at the bottom right of the head of its page (`GameHead`): a small card that plays it in a loop with no sound, so that a visitor sees the game before
 * they sit down. It is the first clip of the game's gallery in the platform's Sanity project (`clipOf`). It is drawn from `xl` only, where the head has room for it at the right of its text;
 * below that width it is not rendered at all, since a hidden video still loads its file. When less motion is asked for, it does not play: the card shows its poster, or its first frame.
 */
export function GameClip({ video, poster, name, className }: { video: string; poster: string | null; name: string; className?: string }) {
  const reduced = useReducedMotion()
  const wide = useWide()
  if (!wide) return null

  return (
    <figure className={cn("overflow-hidden rounded-xl border bg-card shadow-float", className)}>
      <video
        key={reduced ? "still" : "playing"}
        src={video}
        poster={poster ?? undefined}
        muted
        loop
        playsInline
        autoPlay={!reduced}
        preload={reduced ? "metadata" : "auto"}
        aria-label={`A game of ${name} being played`}
        className="aspect-video w-full bg-muted object-cover"
      />
    </figure>
  )
}
