"use client"

import { COLORS, type HandCard, VALUES } from "@hanabi/engine"
import { Button } from "@pbgo/ui/game/button"
import { cn } from "@pbgo/ui/utils"
import { ArrowDownIcon, ArrowUpIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import type { ReactNode } from "react"
import type { ClientCatalog } from "../../lib/catalog"
import { fill } from "../../lib/words"
import { pointedBy, sameTold, type Told } from "../board/turn"

/**
 * The rows at the foot of the screen, in the layer of the HUD, above the room of the cookie banner, clear of the chat at the bottom right. One of two at a time: what a teammate picked can be told, in the place of the viewer's hand, which steps aside for
 * it while a teammate is picked (Love Letter's row of the characters a Guard names); or the buttons of a card of the viewer's hand that is picked, at the right of the hand.
 */
const CLUE_ROW = "pointer-events-none absolute bottom-6 left-6 right-[24rem] z-20 flex justify-center"
const HAND_ROW = "pointer-events-none absolute bottom-6 left-[max(32%,24rem)] right-[24rem] z-20 flex justify-center"

type ClueProps = {
  catalog: ClientCatalog
  /** The teammate's nickname, and their hand as the viewer sees it: which cards each choice would point at */
  player: string
  hand: readonly HandCard[]
  /** What is chosen so far */
  told: Told | null
  disabled: boolean
  onTell: (told: Told) => void
  onGive: () => void
}

/**
 * What to tell a teammate picked on the table: the five colours, each its pictogram as the owner's faces print it over the colour of its numbers, then the five values, each with the number of the teammate's cards it would point at (none is a piece of
 * information too, 2019 booklet, p. 3), and the button that gives it once one is chosen. The cards it would point at stand out on the table, and the others are dimmed.
 */
export function ClueBar({ catalog, player, hand, told, disabled, onTell, onGive }: ClueProps) {
  const { words, suits } = catalog
  const option = (choice: Told, label: string, content: ReactNode, accent: string | null, key: string) => {
    const chosen = sameTold(told, choice)
    const count = pointedBy(hand, choice).length
    return (
      <button
        key={key}
        type="button"
        data-clue={key}
        disabled={disabled}
        aria-pressed={chosen}
        aria-label={`${label} · ${count}`}
        onClick={() => onTell(choice)}
        className={cn(
          "group relative flex size-14 shrink-0 items-center justify-center rounded-xl bg-background/90 shadow-lg ring-offset-2 ring-offset-background outline-none transition-[transform,box-shadow] duration-200 ease-out motion-reduce:transition-none",
          "focus-visible:ring-2 focus-visible:ring-ring enabled:hover:-translate-y-1 disabled:opacity-60",
          chosen && "-translate-y-2 ring-3 ring-primary enabled:hover:-translate-y-2",
        )}
      >
        {content}
        {accent && <span aria-hidden className="absolute inset-x-2 bottom-1 h-1 rounded-full" style={{ background: accent }} />}
        <span className={cn("absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full bg-foreground font-display text-xs text-background", count === 0 && "opacity-50")}>{count}</span>
      </button>
    )
  }
  return (
    <div className={CLUE_ROW}>
      <div data-clue-bar role="group" aria-label={fill(words.tellTeammate, { player })} className="pointer-events-auto flex flex-col items-center gap-4">
        <div className="flex flex-wrap items-center justify-center gap-3">
          {COLORS.map((color) => {
            const suit = suits[color]
            return option(
              { color },
              suit.name,
              suit.pictogram ? (
                // eslint-disable-next-line @next/next/no-img-element -- a picture of the game's Sanity project, drawn at the size of the button
                <img src={suit.pictogram} alt="" draggable={false} className="max-h-8 max-w-10 select-none" />
              ) : suit.color ? (
                <span className="size-6 rounded-full" style={{ background: suit.color }} />
              ) : (
                // nothing of the colour in Sanity yet: its name, which says what is missing
                <span className="max-w-12 truncate text-[0.55rem] text-foreground/70">{suit.name}</span>
              ),
              suit.color,
              color,
            )
          })}
          <span aria-hidden className="mx-1 h-10 w-px bg-foreground/20" />
          {VALUES.map((value) => option({ value }, String(value), <span className="font-display text-2xl text-foreground">{value}</span>, null, String(value)))}
        </div>
        <Button data-clue-give size="lg" disabled={disabled || told === null} onClick={onGive} className="min-w-48 font-display text-base tracking-wide">
          {words.give}
        </Button>
      </div>
    </div>
  )
}

type HandProps = {
  catalog: ClientCatalog
  /** Whether the card picked has a place to its left and to its right, and whether it is shifted out of line */
  left: boolean
  right: boolean
  shifted: boolean
  disabled: boolean
  onMove: (by: -1 | 1) => void
  onShift: () => void
}

/** The buttons of a card of the viewer's hand that is picked, at any moment of a game that runs: one place to the left, one place to the right, out of line or back in it (2019 booklet, p. 7). None of them is a move of a turn: they cost nothing */
export function HandBar({ catalog, left, right, shifted, disabled, onMove, onShift }: HandProps) {
  const { words } = catalog
  return (
    <div className={HAND_ROW}>
      <div data-hand-bar role="group" aria-label={words.moveOwnCard} className="pointer-events-auto flex items-center gap-2 rounded-2xl bg-background/80 p-2 shadow-lg backdrop-blur">
        <Button data-hand-move="left" variant="secondary" size="lg" disabled={disabled || !left} onClick={() => onMove(-1)} aria-label={words.moveLeft} title={words.moveLeft}>
          <ChevronLeftIcon />
          <span className="font-display">{words.moveLeft}</span>
        </Button>
        <Button data-hand-move="right" variant="secondary" size="lg" disabled={disabled || !right} onClick={() => onMove(1)} aria-label={words.moveRight} title={words.moveRight}>
          <span className="font-display">{words.moveRight}</span>
          <ChevronRightIcon />
        </Button>
        <Button data-hand-shift variant="secondary" size="lg" disabled={disabled} onClick={onShift} aria-label={shifted ? words.unshift : words.shift} title={shifted ? words.unshift : words.shift}>
          {shifted ? <ArrowDownIcon /> : <ArrowUpIcon />}
          <span className="font-display">{shifted ? words.unshift : words.shift}</span>
        </Button>
      </div>
    </div>
  )
}
