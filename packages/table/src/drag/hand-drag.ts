"use client"

import { useCallback, useRef } from "react"
import { centreOf, pointInFrame, type TableBox } from "../box"
import type { CardState } from "../card/states"
import type { Spot } from "../layout"
import type { Pose } from "../pose"
import { type Near, useTableHold } from "./held"
import { DRAG_SETTINGS } from "./settings"
import { type DropShape, rectShape } from "./shapes"
import type { DragSnapshot, ZoneId } from "./store"

type Key = string | number

/** A card that a player drags out of their hand, as `useHandDrag` makes it */
export type HandDragCard = {
  /** The card: its `id` on the table */
  key: Key
  /** Turns a pose of the table into the frame of the hand: `screen.local` of a `ScreenHand`. Left out for a card that lies on the table */
  local?: (pose: Pose) => Pose
  /** The size of the card once it lies on the table, the size of the cards there */
  scale: number
  /** Which way it lies on the table once it lies down (radians about the vertical axis, default 0): half a turn for a card held the other way up */
  yaw?: number
  /** The zones it may be let go on now. Empty: the card cannot be dragged */
  dropOn: readonly ZoneId[]
  /** It was let go on one of its zones: what a press on that zone does after a pick. A drop on no zone does nothing: the card goes back */
  onDrop: (target: ZoneId) => void
  /** It was picked up: what a press on it does, so that the places it may go light up as they do after a pick. A card that a press would put back is not put back */
  onDragStart?: () => void
  /** The cards carried with it: `hand`, every card of the hand in its order, and `picked`, the cards picked, which follow the one the pointer holds in a tight row, in the order of the hand. The one held may be among them or not */
  group?: { hand: readonly Key[]; picked: readonly Key[] }
  /** The room between two cards of the carried row, from the middle of one to the middle of the next, in table units (default: three quarters of the width the cards lie at) */
  gap?: number
  /** The width of a card at a scale of 1: what `gap` is worked out from */
  width?: number
}

/** What a card of a `Zone` takes to be dragged out of a hand: `draggable`, `dropOn`, `heldPose`, `carried` and the callbacks */
export type HandDragProps = {
  draggable: boolean
  dropOn: readonly ZoneId[]
  heldPose: (x: number, z: number, out: Pose, home: Pose, near?: Near | null) => Pose
  carried: () => { x: number; z: number; near?: Near } | null
  onDragStart: () => void
  onDrop: (drop: { target: ZoneId | null }) => void
  onDragCancel: () => void
}

/** The row a carried group makes: the place of the card `index` along x, in table units, with the card held, `lead`, under the pointer, and the height it floats over the one before it */
export function carriedOffset(order: readonly Key[], card: Key, lead: Key | null, gap: number): { x: number; y: number } | null {
  const i = order.indexOf(card)
  const l = lead === null ? -1 : order.indexOf(lead)
  if (i < 0 || l < 0) return null
  return { x: (i - l) * gap, y: 0.012 * i }
}

/** The cards carried: the ones of the group, and the one held if the group has not got it yet, in the order of `hand` */
export function carriedOrder(hand: readonly Key[], group: readonly Key[], lead: Key | null): Key[] {
  return hand.filter((key) => group.includes(key) || key === lead)
}

/**
 * Lets the cards of a hand be dragged onto the zones they may go on, the other way to say what a pick then a press on a zone says (the click then click stays). A card of a hand held on the screen keeps the way it stood in the hand near where it was
 * taken and lies down on the table under the pointer as it goes away from it (`useTableHold`); the cards picked with it come along in a tight row (`group`), and the group is let go on a zone. One hook for a hand: each card of it calls the function it gives.
 *
 * ```tsx
 * const drag = useHandDrag()
 * cards={hand.map((card) => ({ ...cardOf(card), ...drag({ key: card.id, local: screen.local, scale, dropOn: ["middle"], onDrop: () => play(card) }) }))}
 * ```
 */
export function useHandDrag(): (card: HandDragCard) => Partial<HandDragProps> {
  const hold = useTableHold()
  const carry = useRef<{ lead: Key | null; at: { x: number; z: number; near?: Near } | null }>({ lead: null, at: null })
  const end = useCallback(() => {
    carry.current = { lead: null, at: null }
  }, [])
  return (card): Partial<HandDragProps> => {
    if (card.dropOn.length === 0) return {}
    const { key, local, scale, group } = card
    const gap = card.gap ?? (card.width ?? 0) * scale * 0.75
    const orderOf = () => (group ? carriedOrder(group.hand, group.picked, carry.current.lead) : [key])
    return {
      draggable: true,
      dropOn: card.dropOn,
      onDragStart: () => {
        carry.current = { lead: key, at: null }
        card.onDragStart?.()
      },
      heldPose: (x, z, out, home, near) => {
        if (carry.current.lead === key) carry.current.at = near ? { x, z, near } : { x, z }
        const offset = group ? (carriedOffset(orderOf(), key, carry.current.lead, gap) ?? undefined) : undefined
        return hold(key, { ...(local ? { local } : {}), ...(card.yaw ? { yaw: card.yaw } : {}), lift: DRAG_SETTINGS.lift, scale: scale * DRAG_SETTINGS.grow, ...(offset ? { offset } : {}) })(x, z, out, home, near)
      },
      carried: () => {
        const { lead, at } = carry.current
        if (!group || lead === null || lead === key) return null
        return group.picked.includes(key) ? at : null
      },
      onDrop: ({ target }) => {
        end()
        if (target !== null) card.onDrop(target)
      },
      onDragCancel: end,
    }
  }
}

/**
 * The state a place of the table that a dragged card may go on is lit in: `hover` while the card is over it, `interactive` while a card that may go on it is held, else `state`, the light it has without a drag (a pick lights the places the picked card
 * may go on). For the `ZoneGlow`, the `LightPool` or the cards of a place that a drop and a press both play on.
 */
export function dropLit(drag: DragSnapshot, id: ZoneId, state: CardState | undefined): CardState | undefined {
  if (!drag.dragging || !(drag.legal?.includes(id) ?? true)) return state
  if (drag.over === id) return "hover"
  return state === "hover" || state === "pressed" ? state : "interactive"
}

/** The shape of a zone that covers a box of the table, drawn in the frame of a seat (or of the table): the area a press counts in (`hotspotOf`) is where a card is let go too */
export function boxShape(box: TableBox, frame?: Spot, pad = 0): DropShape {
  const at = frame ? pointInFrame(frame, centreOf(box)) : centreOf(box)
  return rectShape(at.x, at.z, box.maxX - box.minX + 2 * pad, box.maxZ - box.minZ + 2 * pad, { yaw: frame?.yaw ?? 0 })
}
