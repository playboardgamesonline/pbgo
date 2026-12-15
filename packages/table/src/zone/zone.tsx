"use client"

import { type CardHint, showCardHint } from "@pbgo/core/components/game/card-hint"
import { type Key, useEffect, useId, useState } from "react"
import { Card, type CardProps } from "../card/card"
import type { CardSize } from "../card/geometry"
import { ZoneGizmo } from "../debug/gizmos"
import { useSettingsVersion } from "../debug/settings"
import { DEBUG_VIEW } from "../debug/view"
import type { Spot } from "../layout"
import type { Pose } from "../pose"
import { place } from "./place"
import { dealWait, useOpening } from "../transitions/opening-clock"

/** A card of a zone: whatever a `Card` takes but its `target` (the zone gives it a slot) and its `size` (the zone's), and the `key` that tells it apart from the others */
export type ZoneCard = Omit<CardProps, "target" | "size"> & {
  key: Key
  /**
   * What the card does, told above the viewer's hand while the card is under the pointer or `selected` (`CardHintHost` of core): the power of a card, in the
   * game's words from its Sanity project. Left out for a card with no power, which says nothing
   */
  hint?: CardHint | null
}

export type ZoneProps = {
  /** Where the zone lies on the table and which way it faces; the layout is drawn in its frame (default: the table itself) */
  frame?: Spot
  /** The slots, one pose per card, in the frame of the zone: `fan`, `row`, `pile`, `grid` or the game's own. Card `i` takes slot `i`; a card with no slot is not drawn */
  layout: Pose[]
  /** The size of every card of the zone */
  size: CardSize
  /** Where a card with no `from` of its own comes in from, on the table (not in the frame): the deck a hand is dealt from */
  enter?: Pose
  /** Seconds between two cards coming in from `enter`, counted from the first card of the zone: a card that joins later waits for its place in the list (default 0.08; 0 sends them together) */
  stagger?: number
  /** The cards, in the order of the slots. A card keeps its key from one render to the next, so it glides from slot to slot instead of flying in again */
  cards: ZoneCard[]
}

/**
 * Some cards on the table in a layout: the first takes the first slot, the second the second, and so on, all drawn in the frame of the zone.
 * A zone only places cards, it owns no state: the game decides which cards are in it and in what order, and a card that changes zone is the same `key` (and `id`) in another one.
 * The debug panel can outline it (`DEBUG_VIEW.zones`): its frame and every slot of its layout.
 */
export function Zone({ frame, layout, size, enter, stagger, cards }: ZoneProps) {
  // Re-renders when the panel switches the outline on or off
  useSettingsVersion()
  const hint = useZoneHint(cards)
  // a card dealt at the opening waits for everything of the opening to be in place (`dealWait`)
  const wait = dealWait(useOpening())
  const placed = place(
    cards.map((card) => card.from),
    { frame, layout, enter, stagger },
  ).map((one) => (wait > 0 && one.from ? { ...one, from: { ...one.from, delay: (one.from.delay ?? 0) + wait } } : one))
  return (
    <>
      {placed.map(({ target, from }, i) => {
        const { key, hint: _hint, ...card } = cards[i]
        return <Card key={key} {...card} target={target} from={from} size={size} onHover={hint.hover(key, card.onHover)} />
      })}
      {DEBUG_VIEW.zones && <ZoneGizmo frame={frame} layout={layout} size={size} />}
    </>
  )
}

/**
 * The hint of a zone: the card under the pointer tells what it does, else the first card that is `selected`; the zone stops telling it when neither is left,
 * and when it unmounts. Each zone is a source of its own, so a hand and a row of the table never take each other's hint away.
 */
function useZoneHint(cards: ZoneCard[]) {
  const source = useId()
  const [hovered, setHovered] = useState<Key | null>(null)
  const looked = (hovered !== null ? cards.find((card) => card.key === hovered) : undefined) ?? cards.find((card) => card.state === "selected")
  const hint = looked?.hint ?? null
  useEffect(() => showCardHint(source, hint), [source, hint])
  useEffect(() => () => showCardHint(source, null), [source])
  return {
    hover: (key: Key, own: ((over: boolean) => void) | undefined) =>
      cards.some((card) => card.hint)
        ? (over: boolean) => {
            setHovered((was) => (over ? key : was === key ? null : was))
            own?.(over)
          }
        : own,
  }
}
