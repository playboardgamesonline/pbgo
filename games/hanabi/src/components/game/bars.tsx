"use client"

import { type CardFace, type Color, type Face, partsOf, VALUES } from "@hanabi/engine"
import { cn } from "@pbgo/ui/utils"
import type { CSSProperties, ReactNode } from "react"
import { cardName, type ClientCatalog } from "../../lib/catalog"
import { fill } from "../../lib/words"
import { sameTold, type Told } from "../board/turn"
import { useNumerals } from "./numerals"

/** The row at the foot of the screen, in the layer of the HUD, above the room of the cookie banner, clear of the chat at the bottom right: the buttons of a card of the viewer's hand that is picked, at the right of the hand */
const HAND_ROW = "pointer-events-none absolute bottom-6 left-[max(32%,24rem)] right-[24rem] z-20 flex justify-center"

type ClueProps = {
  catalog: ClientCatalog
  /** The teammate's nickname */
  player: string
  /** The colours a piece of information may name: the five of the base game (`clueColors` of the view) */
  colors: readonly Color[]
  /** The one kind of information a bonus tile gives (5 Flamboyants), the other row left out; both rows otherwise */
  only?: "color" | "value" | null
  /** What is chosen so far */
  told: Told | null
  onTell: (told: Told) => void
  onGive: () => void
}

/** A picture used as the mask of what it is set on, fitted in it and centred */
const maskOf = (url: string): CSSProperties => {
  const image = `url("${url}")`
  return { maskImage: image, WebkitMaskImage: image, maskSize: "contain", WebkitMaskSize: "contain", maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat", maskPosition: "center", WebkitMaskPosition: "center" }
}

/**
 * What to tell a teammate picked on the table, drawn in front of their hand (`TableOverlay` of the board), so that the pointer does not cross the screen (the owner, 2026-12-07): the five colours on one row, each its pictogram filled with the colour of its
 * numbers, as the owner's faces print it, the five values on the row under it, each the numeral the owner's cards print (`useNumerals`), on a pane of white, quite opaque, over a light blur of the table (the owner, 2026-12-09, then 2026-12-20: less blur, more opaque). The cards a choice points at stand out on
 * the table and the others are dimmed; the button that gives it shows once one is chosen
 */
export function ClueBar({ catalog, player, colors, only = null, told, onTell, onGive }: ClueProps) {
  const { words, suits } = catalog
  const numerals = useNumerals(catalog)
  const option = (choice: Told, label: string, content: ReactNode, key: string) => {
    const chosen = sameTold(told, choice)
    return (
      <button
        key={key}
        type="button"
        data-clue={key}
        aria-pressed={chosen}
        aria-label={label}
        onClick={() => onTell(choice)}
        className={cn(
          "group relative flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground/8 outline-none transition-[background-color,transform] duration-200 ease-out motion-reduce:transition-none",
          "focus-visible:ring-2 focus-visible:ring-foreground/60 hover:bg-foreground/18 active:scale-95",
          chosen && "bg-foreground/30 hover:bg-foreground/30",
        )}
      >
        {content}
      </button>
    )
  }
  return (
    <div data-clue-bar role="group" aria-label={fill(words.tellTeammate, { player })} className="flex flex-col items-center gap-2 rounded-[1.75rem] bg-foreground/40 p-3 ring-1 ring-foreground/15 backdrop-blur-[3px]">
      {only !== "value" && (
        <div className="flex items-center gap-2">
          {colors.map((color) => {
            const suit = suits[color]
            return option(
              { color },
              suit.name,
              suit.pictogram && suit.color ? (
                // the owner's pictogram filled with the colour of its numbers, as the faces print it (the owner, 2026-12-09): the picture is the mask of a block of that colour
                <span aria-hidden className="h-6 w-8" style={{ backgroundColor: suit.color, ...maskOf(suit.pictogram) }} />
              ) : suit.pictogram ? (
                // eslint-disable-next-line @next/next/no-img-element -- a picture of the game's Sanity project, drawn at the size of the button
                <img src={suit.pictogram} alt="" draggable={false} className="max-h-6 max-w-8 select-none" />
              ) : suit.color ? (
                <span className="size-5 rounded-full" style={{ background: suit.color }} />
              ) : (
                // nothing of the colour in Sanity yet: its name, which says what is missing
                <span className="max-w-10 truncate text-[0.5rem] text-foreground/70">{suit.name}</span>
              ),
              color,
            )
          })}
        </div>
      )}
      {only !== "color" && (
        <div className="flex items-center gap-2">
          {VALUES.map((value) => {
            const numeral = numerals[value]
            return option(
              { value },
              String(value),
              numeral ? (
                // eslint-disable-next-line @next/next/no-img-element -- the numeral of the owner's white card of this value, cut from its face in Sanity
                <img src={numeral} alt="" draggable={false} className="h-6 w-auto select-none" />
              ) : (
                <span className="font-display text-xl text-foreground">{value}</span>
              ),
              String(value),
            )
          })}
        </div>
      )}
      {told !== null && (
        <button
          type="button"
          data-clue-give
          onClick={onGive}
          className="mt-1 h-9 w-full rounded-full bg-foreground/15 font-display text-sm tracking-wide text-foreground outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-foreground/60 hover:bg-foreground/25"
        >
          {words.give}
        </button>
      )}
    </div>
  )
}

type DiscardProps = {
  catalog: ClientCatalog
  /** What the row is for, the name of the bonus tile: its label for a screen reader */
  label: string
  /** The cards of the discard pile that can be taken, oldest first */
  cards: readonly CardFace<Face>[]
  disabled: boolean
  onTake: (card: number) => void
}

/**
 * The cards of the discard pile a bonus tile of 5 Flamboyants takes one of (Recycle, Second chance), in a row at the foot of the screen: the discard pile is a stack on the table, so its cards are laid out here, each its face from Sanity (its name
 * where Sanity has no picture), pressed to take it
 */
export function DiscardChoice({ catalog, label, cards, disabled, onTake }: DiscardProps) {
  return (
    <div className={HAND_ROW}>
      <div data-discard-choice role="group" aria-label={label} className="pointer-events-auto flex max-w-full items-end gap-2 overflow-x-auto rounded-2xl bg-background/80 p-2 shadow-lg backdrop-blur">
        {cards.map((card) => {
          const { color, value } = partsOf(card.type)
          const name = cardName(catalog, color, value)
          const face = catalog.faces[card.type]
          return (
            <button
              key={card.id}
              type="button"
              data-discard-card={card.id}
              disabled={disabled}
              aria-label={name}
              title={name}
              onClick={() => onTake(card.id)}
              className="shrink-0 rounded-md outline-none transition-transform duration-200 ease-out focus-visible:ring-2 focus-visible:ring-foreground/60 enabled:hover:-translate-y-1 disabled:opacity-50 motion-reduce:transition-none"
            >
              {face ? (
                // eslint-disable-next-line @next/next/no-img-element -- the face of the card from the game's Sanity project, drawn at the size of the row
                <img src={face} alt="" draggable={false} className="h-24 w-auto select-none rounded-md" />
              ) : (
                <span className="flex h-24 w-9 items-center justify-center rounded-md bg-foreground/10 text-center text-[0.6rem] text-foreground/80">{name}</span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
