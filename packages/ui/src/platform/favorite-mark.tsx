"use client"

import * as React from "react"
import { cn } from "../utils"

/** The heart in the middle of the card, drawn in the box of the icon. */
const HEART = "M12 20.6C5.6 16.4 2.6 12.9 2.6 9.1 2.6 6.2 4.8 4 7.5 4c1.8 0 3.5 1 4.5 2.6C13 5 14.7 4 16.5 4c2.7 0 4.9 2.2 4.9 5.1 0 3.8-3 7.3-9.4 11.5z"

/**
 * The mark of a favourite game alone (the owner's pick, 2026-12-22): a playing card, tilted a little, with a heart on it. A favourite has the card filled with the pink of the favourites (`--favorite-top` to `--favorite-bottom`) and a white heart, whatever the colour of the text; a game that is
 * not one has it in outline with a small full heart, in the colour of its text. For a button of another shape, or beside the name of a favourite.
 */
function FavoriteMarkIcon({ on, className }: { on: boolean; className?: string }) {
  // Each icon has its own gradient: a page holds many, and one that is hidden would take a shared one with it
  const fill = React.useId()
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="none" strokeLinejoin="round">
      {on && (
        <linearGradient id={fill} gradientUnits="userSpaceOnUse" x1="5" y1="2" x2="18" y2="22">
          <stop style={{ stopColor: "var(--favorite-top)" }} />
          <stop offset="1" style={{ stopColor: "var(--favorite-bottom)" }} />
        </linearGradient>
      )}
      {/* The filled card is as large as the outline with its line, and its heart is larger, so that both read at 16px */}
      <g transform="rotate(10 12 12)">
        {on ? <rect x="3.9" y="1.7" width="16.2" height="20.6" rx="3.8" fill={`url(#${fill})`} /> : <rect x="4.7" y="2.5" width="14.6" height="19" rx="3.2" stroke="currentColor" strokeWidth={1.75} />}
        <path d={HEART} transform={`translate(12 12.2) scale(${on ? 0.54 : 0.4}) translate(-12 -12.3)`} fill={on ? "var(--favorite-heart)" : "currentColor"} />
      </g>
    </svg>
  )
}

/**
 * The mark of a favourite game as a button, just right of its name, the way a music app marks a favourite song: the pink card when the game is one of the member's favourites, an outline that comes under the pointer
 * when it is not (none on a screen that cannot hover). A press adds the game to the favourites or takes it out (`onToggle`); it never follows the link of the card it sits in. The caller says what it does
 * in `label` ("Add to favorites", "Remove from favorites"); the card that holds it shows the outline on its own hover (`GameCard`'s `mark`).
 */
function FavoriteMark({ on, label, onToggle, className }: { on: boolean; label: string; onToggle: () => void; className?: string }) {
  return (
    <button
      type="button"
      data-slot="favorite-mark"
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
        "relative inline-flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none transition-[opacity,color,scale] hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 active:scale-90",
        className
      )}
    >
      <FavoriteMarkIcon on={on} className="size-4.5" />
    </button>
  )
}

export { FavoriteMark, FavoriteMarkIcon }
