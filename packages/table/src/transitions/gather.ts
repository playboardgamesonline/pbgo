import { cubicBezier } from "@pbgo/core/components/game/easing"
import { Quaternion, Vector3 } from "three"
import type { CardSize } from "../card/geometry"
import { MOTION, staggerOf } from "../motion/motion"
import { onTable, type Pose } from "../pose"
import { LAYER, type PileAt, seeded } from "./pack"
import { TRANSITIONS } from "./settings"

/**
 * The end of a round: the cards on the table come together and go back to the draw pile, in three times.
 *
 * 1. **Come closer.** The nearest of the middle first, each card leaves its place, turns face down on the way and lies in a loose heap in the middle of the table, on the side it came from, a little turned, no two at the same place.
 * 2. **Group.** The heap closes into one pile, from the inside out.
 * 3. **Go back.** The pile rises, goes over the draw pile and pours onto it, one card after the other from the bottom.
 *
 * No card passes through another. A card that lies on another leaves before it and comes down after it, so that it is above it all the way; the nearest of the middle lies the lowest, and each card keeps its height from the heap to the pile. The heap lies over the piles that are in the middle.
 * Chance is the same on every screen of a table (`seeded`). Pure: where a card is at a given second. Tested in `gather.test.ts`; started by `Sweep`, drawn by `PackShuffle`.
 */

export type GatherSettings = Omit<typeof TRANSITIONS.roundEnd, "look" | "pause" | "least">
/** `pose` writes where the card `card` is at second `time`; `length` is the second the last card is on the draw pile */
export type GatherPlan = { length: number; pose: (out: Pose, card: number, time: number) => Pose }

const travel = cubicBezier(...MOTION.travel.curve)
/** Leaves gently and arrives gently: what is moved by a hand that never lets go of it */
const carry = cubicBezier(0.6, 0, 0.2, 1)
const Y = new Vector3(0, 1, 0)
const X = new Vector3(1, 0, 0)
const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v))
const share = (time: number, start: number, duration: number) => clamp((time - start) / Math.max(1e-3, duration))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (u: number) => u * u * (3 - 2 * u)

/** A pile that stays on the table while the cards gather: where it is and how high its top card lies */
export type LyingPile = { x: number; z: number; top: number }

export type GatherOptions = {
  /** The size of the cards, before their scale */
  size: Pick<CardSize, "width" | "height">
  /** Where the cards come together: the middle of the table */
  at: PileAt
  /** The game's draw pile, where they go (none: they lie down where they came together) */
  settle?: PileAt
  /** How high the top card of that draw pile lies while the cards gather, and how high it lies once they are on it. None: there is no card there yet */
  over?: number
  top?: number
  /** The piles that stay on the table meanwhile: the heap lies over those it covers */
  piles?: readonly LyingPile[]
  /** They end face up, where the game lays its cards so (default: face down) */
  up?: boolean
  /** How high each card is to lie in the end among the others, where the game shows them in an order: kept as far as no card has to pass through another */
  rank?: readonly number[]
  /** Seconds the table stays as it is first */
  wait?: number
}

/** The order to take the cards in, the nearest of the middle first (or by `rank`, the lowest first): from the `top`, never a card from under another; from the `bottom`, never one before those it lies on */
export function takeOrder(from: readonly Pose[], at: { x: number; z: number }, reach: number, end: "top" | "bottom", rank?: readonly number[]): number[] {
  const far = rank ?? from.map(({ position: p }) => Math.hypot(p.x - at.x, p.z - at.z))
  // how many cards each one waits for, and which ones wait for it
  const waits = from.map(() => 0)
  const frees: number[][] = from.map(() => [])
  from.forEach(({ position: a }, i) =>
    from.forEach(({ position: b }, j) => {
      if (i === j || Math.hypot(a.x - b.x, a.z - b.z) > reach || a.y - b.y < 1e-4) return
      const [first, then] = end === "top" ? [i, j] : [j, i]
      frees[first]!.push(then)
      waits[then]!++
    }),
  )
  const left = new Set(from.keys())
  const order: number[] = []
  while (left.size > 0) {
    let next = -1
    for (const card of left) if (waits[card] === 0 && (next < 0 || far[card]! < far[next]!)) next = card
    order.push(next)
    left.delete(next)
    for (const card of frees[next]!) waits[card]!--
  }
  return order
}

/** Where each card lies in the heap: on the side of the middle it comes from, pushed apart from the others until they are spread evenly without lying in lines */
export function heapPlaces(from: readonly Pose[], at: { x: number; z: number }, radius: number, random: () => number): { x: number; z: number }[] {
  const apart = radius * Math.sqrt(Math.PI / from.length) * 0.92
  const farthest = Math.max(1e-3, ...from.map(({ position: p }) => Math.hypot(p.x - at.x, p.z - at.z)))
  const places = from.map(({ position: p }) => {
    const angle = Math.atan2(p.z - at.z, p.x - at.x) + (random() - 0.5) * 0.9
    const far = radius * Math.sqrt(Math.hypot(p.x - at.x, p.z - at.z) / farthest) * (0.35 + 0.65 * random())
    return { x: Math.cos(angle) * far, z: Math.sin(angle) * far }
  })
  for (let turn = 0; turn < 40; turn++) {
    places.forEach((a, i) => {
      for (let j = i + 1; j < places.length; j++) {
        const b = places[j]!
        const gap = Math.hypot(b.x - a.x, b.z - a.z)
        if (gap >= apart) continue
        const push = (apart - gap) / 4
        const x = gap > 1e-4 ? (b.x - a.x) / gap : 1
        const z = gap > 1e-4 ? (b.z - a.z) / gap : 0
        a.x -= x * push
        a.z -= z * push
        b.x += x * push
        b.z += z * push
      }
    })
    for (const place of places) {
      const far = Math.hypot(place.x, place.z)
      if (far <= radius) continue
      place.x *= radius / far
      place.z *= radius / far
    }
  }
  return places.map((place) => ({ x: at.x + place.x, z: at.z + place.z }))
}

/** What the cards lying at `from` do, one pose each, to end on one pile */
export function gatherPlan(from: readonly Pose[], { size, at, settle = at, over, top, piles = [], up: faceUp = false, rank, wait = 0 }: GatherOptions, s: GatherSettings = TRANSITIONS.roundEnd): GatherPlan {
  const count = from.length
  if (count === 0) return { length: 0, pose: (out) => out }
  const scale = at.scale ?? 1
  const width = size.width * scale
  const height = size.height * scale
  const lasting = faceUp ? Math.PI : 0
  const random = seeded(count * 31 + 7)

  const reach = Math.hypot(width, height)
  // the height of each card in the heap and in the pile, the lowest first
  const order = takeOrder(from, at, reach, "bottom", rank)
  const slotOf: number[] = []
  order.forEach((card, slot) => (slotOf[card] = slot))

  // the heap: wider with more cards, and above what lies where it goes
  const radius = Math.min(s.spread, s.loose * width * Math.sqrt(count))
  const places = heapPlaces(from, at, radius, random)
  const under = (p: { x: number; z: number }) => Math.abs(p.x - at.x) < radius + width && Math.abs(p.z - at.z) < radius + height
  const beds = [...from.filter(({ position: p }) => under(p) && p.y < 1).map((pose) => pose.position.y), ...piles.filter(under).map((pile) => pile.top)]
  const bed = Math.max(at.y ?? 0.02, ...beds.map((y) => y + LAYER))

  // how each card starts: the way it is turned, the face it shows, and what is left of its pose once these two are taken away (a card of a hand that stands, a lean)
  const starts = from.map((pose, card) => {
    const head = new Vector3(0, 1, 0).applyQuaternion(pose.quaternion)
    const over = new Vector3(0, 0, 1).applyQuaternion(pose.quaternion).y > 0 ? Math.PI : 0
    // the head of a card that lies face up is where the foot of one that lies face down is (`onTable`)
    const way = over ? -1 : 1
    const yaw = Math.hypot(head.x, head.z) > 0.05 ? Math.atan2(way * head.x, way * head.z) : 0
    const rest = lying(new Quaternion(), yaw, over).invert().multiply(pose.quaternion)
    // it keeps a little of the way it was turned, and chance does the rest
    const loose = clamp(yaw * 0.2, -s.turn, s.turn) + (random() * 2 - 1) * s.turn
    return { yaw, over, rest, loose, place: places[card]!, edge: { x: (random() * 2 - 1) * s.uneven, z: (random() * 2 - 1) * s.uneven, yaw: (random() * 2 - 1) * s.uneven } }
  })

  // when each time of the gesture begins
  const leaves: number[] = []
  // cards held in a hand, near the camera, come down to the table: the lowest leaves first, or the one above would go through it
  const isHeld = from.map((pose, card) => pose.position.y > bed + slotOf[card]! * LAYER + s.arch)
  const taken = takeOrder(from, at, reach, "top")
  const hands = taken.filter((card) => isHeld[card]).reverse()
  taken.map((card) => (isHeld[card] ? hands.shift()! : card)).forEach((card, rank) => (leaves[card] = wait + staggerOf(rank, count, { step: s.gatherStep, most: s.gatherMost })))
  // they come down one after the other from the lowest, each once it has had the time to come
  const downs: number[] = []
  let last = 0
  for (const card of order) downs[card] = last = Math.max(leaves[card]! + s.gather, last + Math.min(s.gatherStep, s.landMost / count))
  const groups = last + s.rest
  const inside = starts.map(({ place }) => Math.hypot(place.x - at.x, place.z - at.z) / Math.max(1e-3, radius))
  const rises = groups + s.groupMost + s.group
  const pours = rises + s.away
  const falls = (slot: number) => pours + staggerOf(slot, count, { step: s.pourStep, most: s.pourMost })
  const length = falls(count - 1) + s.fall

  // the draw pile they fall on, and the height of each one there
  const foot = over ?? (settle.y ?? 0.02) - LAYER
  const layer = over === undefined ? LAYER : Math.max(0.0005, ((top ?? over + count * LAYER) - over) / count)
  const above = Math.max(bed, foot) + s.rise

  const turned = new Quaternion()
  return {
    length,
    pose(out, card, time) {
      const slot = slotOf[card]!
      const start = from[card]!
      const { yaw, over: shows, rest, loose, place, edge } = starts[card]!
      const lies = bed + slot * LAYER
      if (time < groups) {
        const flight = downs[card]! - leaves[card]!
        const t = travel(share(time, leaves[card]!, flight))
        // up to its own height above the heap, along it, and down: the card that leaves first and comes down last is the highest all the way
        const ramp = s.gather * 0.45
        const up = smooth(share(time, leaves[card]!, ramp))
        const down = smooth(share(time, downs[card]! - ramp, ramp))
        // one held in the hand, near the camera, only comes down, all along its way: carried across at that height it would leave the screen
        const high = lies + s.arch
        out.position.set(mix(start.position.x, place.x, t), mix(mix(start.position.y, high, isHeld[card] ? t : up), lies, down), mix(start.position.z, place.z, t))
        lying(out.quaternion, mix(yaw, loose, t), mix(shows, lasting, smooth(share(time, leaves[card]! + ramp - s.flip / 2, s.flip)))).multiply(turned.identity().slerp(rest, 1 - smooth(clamp(t * 2))))
        out.scale = mix(start.scale, scale, t)
        return out
      }
      if (time < rises) {
        const t = carry(share(time, groups + s.groupMost * inside[card]!, s.group))
        out.position.set(mix(place.x, at.x + edge.x, t), lies, mix(place.z, at.z + edge.z, t))
        lying(out.quaternion, mix(loose, edge.yaw, t), lasting)
        out.scale = scale
        return out
      }
      const away = carry(share(time, rises, s.away))
      const fall = share(time, falls(slot), s.fall)
      const uneven = 1 - away
      out.position.set(mix(at.x, settle.x, away) + edge.x * uneven, mix(mix(lies, above + slot * LAYER, away), foot + (slot + 1) * layer, fall * fall), mix(at.z, settle.z, away) + edge.z * uneven)
      lying(out.quaternion, mix(edge.yaw, settle.yaw ?? 0, away), lasting)
      out.scale = mix(scale, settle.scale ?? 1, away)
      return out
    },
  }
}

const DOWN = onTable(0, 0, { face: "down" }).quaternion
const part = new Quaternion()
/** A card that lies on the table turned by `yaw`, its back up; `over` turns it head over foot, half a turn showing its front: it is then as `onTable` lays a card face up, with no turn on itself */
function lying(out: Quaternion, yaw: number, over: number): Quaternion {
  return out.setFromAxisAngle(Y, yaw).multiply(part.setFromAxisAngle(X, over)).multiply(DOWN)
}
