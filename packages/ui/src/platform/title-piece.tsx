import * as React from "react"
import { cn } from "../utils"
import { TitleClip } from "./title-clip"

// What stands for a letter or an ornament in the home's title, in the pieces of a game table (the utilities `title-piece` and `title-cards` of `styles/platform.css`, sized in `em` so they follow the title and set on its
// baseline): a die, a coin or the suits of a deck for an "o", and two playing cards between two words. They are the platform's 3D pieces (`docs/design/02-foundations/11-3d-visuals.md`), each a short clip on a transparent
// ground, and they play, not often: the die drops out of sight and comes back thrown from above, a little from the left, rolling over the letters to its place, where it spins on a corner and falls on its six, the wheel of the suits goes round and stops on the heart, the coin is tossed, and the fan of the two cards closes and opens again
// (`TitleClip`). The letter a piece stands for stays in the page, for a screen reader and a search engine (`sr-only`), so the title reads as it is written; the cards stand for no letter, so they are `aria-hidden`.

type TitlePieceKind = "die" | "coin" | "suits"

/** When each piece plays, in milliseconds: one after the other, so that two are never seen moving at once for long. */
const BEATS = {
  die: { first: 4000, every: 15000 },
  cards: { first: 8000, every: 15000 },
  suits: { first: 11000, every: 15000 },
  coin: { first: 14500, every: 15000 },
} as const

/** A piece for a letter of the title, `children`: the letter itself, which is not drawn but is read. */
function TitlePiece({ kind, children, className, ...props }: Omit<React.ComponentProps<"span">, "children"> & { kind: TitlePieceKind; children: string }) {
  return (
    <span data-slot="title-piece" data-kind={kind} className={cn("title-piece", className)} {...props}>
      <span className="sr-only">{children}</span>
      <TitleClip name={kind} {...BEATS[kind]} />
    </span>
  )
}

/** The two cards of the title, an ornament between two words. */
function TitleCards({ className, ...props }: Omit<React.ComponentProps<"span">, "children" | "aria-hidden">) {
  return (
    <span data-slot="title-cards" aria-hidden="true" className={cn("title-cards", className)} {...props}>
      <TitleClip name="cards" {...BEATS.cards} />
    </span>
  )
}

export { TitleCards, TitlePiece }
export type { TitlePieceKind }
