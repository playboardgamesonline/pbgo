"use client"

import * as React from "react"
import { cn } from "../utils"

/** The star alone, in the colour of its text: filled for a favourite, an outline for a game that is not one. For a button of another shape, or a mark beside the name of a favourite. */
function FavoriteStarIcon({ on, className }: { on: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.75} strokeLinejoin="round">
      <path d="M12 3.2l2.62 5.31 5.86.85-4.24 4.13 1 5.84L12 16.57l-5.24 2.76 1-5.84-4.24-4.13 5.86-.85L12 3.2z" />
    </svg>
  )
}

/**
 * The star of a favourite game, just right of its name, the way a music app marks a favourite song: filled in the red of the pieces when the game is one of the member's favourites, an outline that comes under the pointer
 * when it is not (none on a screen that cannot hover). A press adds the game to the favourites or takes it out (`onToggle`); it never follows the link of the card it sits in. The caller says what it does
 * in `label` ("Add to favorites", "Remove from favorites"); the card that holds it shows the outline on its own hover (`GameCard`'s `star`).
 */
function FavoriteStar({ on, label, onToggle, className }: { on: boolean; label: string; onToggle: () => void; className?: string }) {
  return (
    <button
      type="button"
      data-slot="favorite-star"
      data-on={on || undefined}
      aria-pressed={on}
      aria-label={label}
      title={label}
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
        onToggle()
      }}
      className={cn(
        "relative inline-flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none transition-[opacity,color,scale] hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 active:scale-90 data-on:text-piece-red data-on:hover:text-piece-red",
        className
      )}
    >
      <FavoriteStarIcon on={on} className="size-4.5" />
    </button>
  )
}

export { FavoriteStar, FavoriteStarIcon }
