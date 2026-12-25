"use client"

import { type CardHint, showCardHint } from "@pbgo/core/components/game/card-hint"
import { type Key, useEffect, useId, useState } from "react"
import { PackShuffle, type PackCard } from "../transitions/pack-shuffle"
import { dropPlanTo, towerTop, type PackPlan } from "../transitions/pack"
import { Card, type CardProps } from "../card/card"
import type { CardSize } from "../card/geometry"
import { ZoneGizmo } from "../debug/gizmos"
import { useSettingsVersion } from "../debug/settings"
import { DEBUG_VIEW } from "../debug/view"
import type { Spot } from "../layout"
import type { Pose } from "../pose"
import { place } from "./place"
import { dealtAgain, NEVER_DEALT, zoneKey } from "./dealt-again"
import { useTableRound } from "../table/round-context"
import { dealWait, openingElapsed, useOpening } from "../transitions/opening-clock"
import { roundWait, useTableMoments } from "../transitions/moments"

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
  /** The cards that lie on the table from the start (no `from`, no `enter`) fall down the tower with the draw pile at the opening of the table (default true). False for a zone that has an opening of its own */
  opening?: boolean
  /** The table remembers where each card was when it leaves, under the card's `id` or, without one, a name of the zone's own (default true): a card that leaves for good is then gathered with the others at the end of a round (`Sweep`). False for a pile, whose cards only count */
  remember?: boolean
  /** The cards, in the order of the slots. A card keeps its key from one render to the next, so it glides from slot to slot instead of flying in again */
  cards: ZoneCard[]
}

/**
 * Some cards on the table in a layout: the first takes the first slot, the second the second, and so on, all drawn in the frame of the zone.
 * A zone only places cards, it owns no state: the game decides which cards are in it and in what order, and a card that changes zone is the same `key` (and `id`) in another one.
 * The debug panel can outline it (`DEBUG_VIEW.zones`): its frame and every slot of its layout.
 */
export function Zone({ frame, layout, size, enter, stagger, cards, opening: joins = true, remember = true }: ZoneProps) {
  // Re-renders when the panel switches the outline on or off
  useSettingsVersion()
  const hint = useZoneHint(cards)
  // a card dealt at the opening waits for everything of the opening to be in place (`dealWait`)
  // and is not seen where it comes from meanwhile
  const opening = useOpening()
  const own = useId()
  const wait = dealWait(opening) + roundWait(useTableMoments())
  const placed = place(
    cards.map((card) => card.from),
    { frame, layout, enter, stagger },
  ).map((one) => (wait > 0 && one.from ? { ...one, from: { ...one.from, delay: (one.from.delay ?? 0) + wait }, waits: true } : { ...one, waits: false }))
  // a card of the last round that the next one deals to the same place goes back with the others, and comes anew
  const round = useTableRound()
  const [dealt, setDealt] = useState({ round, times: NEVER_DEALT })
  let times = dealt.times
  if (round !== dealt.round) {
    if (remember && dealt.round !== undefined) times = dealtAgain(times, cards.flatMap((card, i) => (placed[i]?.from ? [card.key] : [])))
    setDealt({ round, times })
  }
  // the cards that lie there from the start, when the zone is first drawn during the opening, fall down the tower with the draw pile (`dropPlanTo`), then lie as any card
  const [drop, setDrop] = useState<{ keys: Set<Key>; plan: PackPlan; cards: PackCard[] } | null>(null)
  const [looked, setLooked] = useState(false)
  if (!looked && joins && opening?.times && opening.start !== null) {
    setLooked(true)
    const gone = openingElapsed(opening) ?? 0
    const lying = placed.flatMap((one, i) => (one.from ? [] : [{ target: one.target, card: cards[i]! }]))
    if (gone < opening.times.deal && lying.length > 0)
      setDrop({
        keys: new Set(lying.map((one) => one.card.key)),
        plan: dropPlanTo(
          lying.map((one) => one.target),
          undefined,
          5,
          Math.max(0, opening.times.pile - gone),
        ),
        cards: lying.map((one) => ({ key: `fall-${String(one.card.key)}`, front: one.card.front, back: one.card.back, from: towerTop(one.target) })),
      })
  }
  return (
    <>
      {drop && <PackShuffle cards={drop.cards} size={size} plan={drop.plan} onDone={() => setDrop(null)} />}
      {placed.map(({ target, from, waits }, i) => {
        const { key, hint: _hint, ...card } = cards[i]
        if (drop?.keys.has(key)) return null
        return <Card key={zoneKey(key, times)} {...card} id={card.id ?? (remember ? `${own}:${String(key)}` : undefined)} target={target} from={from} unseenWhileWaiting={waits} size={size} onHover={hint.hover(key, card.onHover)} />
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
