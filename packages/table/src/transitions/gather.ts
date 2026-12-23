import { cubicBezier } from "@pbgo/core/components/game/easing"
import { Quaternion, Vector3 } from "three"
import type { CardSize } from "../card/geometry"
import { MOTION, staggerOf } from "../motion/motion"
import { LEAN_MOST, onTable, type Pose } from "../pose"
import { LAYER, type PileAt, seeded } from "./pack"
import { TRANSITIONS } from "./settings"

/**
 * The end of a round, the way a dealer puts the cards away. One gesture in four times, each flowing into the next:
 *
 * 1. **Gather.** From the left of the table to the right, one card after the other leaves its place, turns face down on the way and is laid in a ribbon, a wide regular arc in the middle of the table.
 * 2. **Close.** The ribbon closes on itself from both ends at once, into a pile whose edges are not quite even.
 * 3. **Square.** The pile stands up on its long edge, its back to the viewer, and is tapped twice on the table: at each tap the edges come together.
 * 4. **Put away.** It lies down again as it goes to the draw pile.
 *
 * The ribbon keeps the order of the cards from left to right and each card keeps its height in the pile from the ribbon on, so no card ever passes through another. Nothing is left to chance but the edges of the pile before it is tapped, a hair.
 * Pure: where a card is at a given second. Tested in `gather.test.ts`; started by `Sweep`, drawn by `PackShuffle`.
 */

export type GatherSettings = Omit<typeof TRANSITIONS.roundEnd, "look" | "pause" | "least">
/** `pose` writes where the card `card` is at second `time`; `length` is the second the pile is put away */
export type GatherPlan = { length: number; pose: (out: Pose, card: number, time: number) => Pose }

const travel = cubicBezier(...MOTION.travel.curve)
/** Leaves gently and arrives gently: what is moved by a hand that never lets go of it */
const carry = cubicBezier(0.6, 0, 0.2, 1)
const X = new Vector3(1, 0, 0)
const Y = new Vector3(0, 1, 0)
const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v))
const share = (time: number, start: number, duration: number) => clamp((time - start) / Math.max(1e-3, duration))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (u: number) => u * u * (3 - 2 * u)

export type GatherOptions = {
  /** The size of the cards, before their scale */
  size: Pick<CardSize, "width" | "height">
  /** Where the ribbon is laid and closes: the middle of the table */
  at: PileAt
  /** The game's draw pile, where the pile goes (none: it lies down where it was made) */
  settle?: PileAt
  /** How high the top card of that draw pile lies: a ribbon laid across it passes over it */
  over?: number
  /** Seconds the table stays as it is first */
  wait?: number
}

/** What the cards lying at `from` do, one pose each, to end in one pile */
export function gatherPlan(from: readonly Pose[], { size, at, settle = at, over = 0, wait = 0 }: GatherOptions, s: GatherSettings = TRANSITIONS.roundEnd): GatherPlan {
  const count = from.length
  if (count === 0) return { length: 0, pose: (out) => out }
  const scale = at.scale ?? 1
  const floor = at.y ?? 0.02
  // the place of each card in the ribbon, and its height in the pile: from the left of the table to the right
  const slotOf: number[] = []
  from
    .map((pose, card) => ({ card, x: pose.position.x, y: pose.position.y }))
    .sort((a, b) => a.x - b.x || a.y - b.y || a.card - b.card)
    .forEach(({ card }, slot) => (slotOf[card] = slot))
  // the ribbon: an arc round a point in front of the viewer, its cards evenly apart
  // Of many cards, a few go together to each place: a place stays wide enough to see the back of the card, not its edge alone
  const places = Math.min(count, s.places)
  const half = Math.min(s.spread, (size.width * scale * s.overlap * (places - 1)) / 2) / s.radius
  const angleOf = (slot: number) => (places === 1 ? 0 : mix(-half, half, Math.floor((slot * places) / count) / (places - 1)))
  // it is laid above the cards that still lie where it goes, and above the draw pile when it crosses it
  const reach = { x: s.spread + size.width * scale, z: size.height * scale }
  const under = (p: { x: number; z: number }) => Math.abs(p.x - at.x) < reach.x && Math.abs(p.z - at.z) < reach.z
  const lying = from.filter(({ position: p }) => under(p) && p.y < 1).map((pose) => pose.position.y)
  const bed = Math.max(floor, ...[...lying, ...(under(settle) ? [over] : [])].map((y) => y + LAYER))

  // when each time of the gesture begins
  const leaves = (slot: number) => wait + staggerOf(slot, count, { step: s.gatherStep, most: s.gatherMost })
  const closes = leaves(count - 1) + s.gather + s.rest
  const stands = closes + s.close
  const taps = stands + s.stand
  const goes = taps + s.tap * 2
  const length = goes + s.away

  // the edges of the pile before the taps
  const random = seeded(count * 31 + 7)
  const uneven = from.map(() => ({ x: (random() - 0.5) * 2 * s.uneven, z: (random() - 0.5) * 2 * s.uneven, yaw: (random() - 0.5) * 2 * LEAN_MOST }))

  // the ribbon at a share of its closing: 0 wide open, 1 a pile
  const ribbon = (out: Pose, slot: number, closed: number) => {
    const open = half * (1 - closed)
    const angle = clamp(angleOf(slot), -open, open)
    const edge = uneven[slot]!
    out.position.set(at.x + Math.sin(angle) * s.radius + edge.x * closed, bed + slot * LAYER, at.z + (1 - Math.cos(angle)) * s.radius + edge.z * closed)
    out.quaternion.setFromAxisAngle(Y, -angle + edge.yaw * closed).multiply(DOWN)
    out.scale = scale
    return out
  }
  const laid = from.map((_, card) => ribbon(blank(), slotOf[card]!, 0))

  const up = new Vector3()
  const side = new Vector3()
  const turn = new Quaternion()
  const tip = new Quaternion()

  return {
    length,
    pose(out, card, time) {
      const slot = slotOf[card]!
      const start = from[card]!
      if (time < closes) {
        const to = laid[card]!
        const u = share(time, leaves(slot), s.gather)
        const t = travel(u)
        const lift = 4 * t * (1 - t)
        out.position.copy(start.position).lerp(to.position, t)
        // it curves a little to its left on the way, every card the same, so that together they turn as one
        side.copy(to.position).sub(start.position).setY(0)
        out.position.addScaledVector(side.set(side.z, 0, -side.x), s.bow * lift)
        out.position.y += s.arch * lift
        out.quaternion.copy(start.quaternion).slerp(to.quaternion, smooth(clamp(t * 1.15)))
        out.scale = mix(start.scale, to.scale, t)
        return out
      }
      if (time < stands) return ribbon(out, slot, carry(share(time, closes, s.close)))

      // from here the pile moves as one thing: how far it stands, how high it is, where it goes, and what is left of its uneven edges
      const away = carry(share(time, goes, s.away))
      const standing = carry(share(time, stands, s.stand)) * (1 - away)
      const tapped = share(time, taps, s.tap * 2) * 2
      const hop = tapped > 0 && tapped < 2 ? 4 * (tapped % 1) * (1 - (tapped % 1)) * (tapped < 1 ? s.hop : s.hop * 0.5) : 0
      // each tap brings the edges together as the pile meets the table
      const meets = (n: number) => smooth(clamp((tapped - n + 0.12) / 0.12))
      const left = 1 - 0.65 * meets(1) - 0.35 * meets(2)
      const angle = s.tilt * standing
      const edge = uneven[slot]!
      const size1 = mix(scale, settle.scale ?? 1, away)
      const yaw = (settle.yaw ?? 0) * away
      tip.setFromAxisAngle(X, angle)
      turn.setFromAxisAngle(Y, yaw)
      up.set(edge.x * left, slot * LAYER, edge.z * left).applyQuaternion(tip).applyQuaternion(turn)
      const base = mix(mix(bed, floor, carry(share(time, stands, s.stand))), settle.y ?? floor, away)
      out.position.set(mix(at.x, settle.x, away) + up.x, base + ((size.height * size1) / 2) * Math.sin(angle) + hop + s.arch * 0.5 * 4 * away * (1 - away) + up.y, mix(at.z, settle.z, away) + up.z)
      out.quaternion.copy(turn).multiply(tip).multiply(turn.setFromAxisAngle(Y, edge.yaw * left)).multiply(DOWN)
      out.scale = size1
      return out
    },
  }
}

const DOWN = onTable(0, 0, { face: "down" }).quaternion
const blank = (): Pose => ({ position: new Vector3(), quaternion: new Quaternion(), scale: 1 })
